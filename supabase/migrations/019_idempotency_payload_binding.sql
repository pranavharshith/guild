-- ============================================================================
-- Migration 019: Bind mutation_idempotency keys to request payload hashes
-- Ensures reusing an existing idempotency key with a different payload fails
-- deterministically rather than returning a stale cached response.
-- ============================================================================

alter table public.mutation_idempotency
  add column if not exists payload_hash text not null default '';

drop function if exists public.claim_quest_slot(uuid, text);
create or replace function public.claim_quest_slot(
  p_quest_id uuid,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cached record;
  v_payload_hash text := md5(coalesce(p_quest_id::text, ''));
  v_max_slots integer;
  v_deadline timestamptz;
  v_current_count integer;
  v_res jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    select response, payload_hash into v_cached
    from public.mutation_idempotency
    where actor_id = v_uid and operation = 'claim_quest_slot' and idempotency_key = p_idempotency_key;
    if found then
      if v_cached.payload_hash <> '' and v_cached.payload_hash is distinct from v_payload_hash then
        raise exception 'Idempotency key reused with a different request payload';
      end if;
      return v_cached.response;
    end if;
  end if;

  select max_slots, deadline_at
    into v_max_slots, v_deadline
  from public.quests
  where id = p_quest_id
  for update;

  if not found then
    raise exception 'Quest not found';
  end if;

  if v_deadline is not null and v_deadline < pg_catalog.now() then
    raise exception 'Quest deadline has passed';
  end if;

  if exists (select 1 from public.quest_members where quest_id = p_quest_id and member_id = v_uid) then
    v_res := jsonb_build_object('status', 'already_joined', 'quest_id', p_quest_id);
  else
    if v_max_slots is not null then
      select count(*) into v_current_count from public.quest_members where quest_id = p_quest_id;
      if v_current_count >= v_max_slots then
        raise exception 'All quest slots are filled';
      end if;
    end if;

    insert into public.quest_members (quest_id, member_id, lifecycle_status)
    values (p_quest_id, v_uid, 'Joined');

    v_res := jsonb_build_object('status', 'joined', 'quest_id', p_quest_id);
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, payload_hash, response)
    values (v_uid, 'claim_quest_slot', p_idempotency_key, v_payload_hash, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.claim_quest_slot(uuid, text) from public, anon;
grant execute on function public.claim_quest_slot(uuid, text) to authenticated;

drop function if exists public.review_quest_submission(uuid, text, text, text);
create or replace function public.review_quest_submission(
  p_submission_id uuid,
  p_decision text,
  p_feedback text default '',
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reviewer uuid := auth.uid();
  v_cached record;
  v_payload_hash text := md5(coalesce(p_submission_id::text, '') || '|' || coalesce(p_decision, '') || '|' || coalesce(p_feedback, ''));
  v_sub public.submissions%rowtype;
  v_quest public.quests%rowtype;
  v_new_xp integer;
  v_new_rank text;
  v_completed_count integer;
  v_bonus integer := 0;
  v_res jsonb;
begin
  if v_reviewer is null then
    raise exception 'Authentication required';
  end if;

  if p_decision not in ('Approved', 'Changes Requested') then
    raise exception 'Invalid review decision';
  end if;

  if not exists (
    select 1 from public.memberships
    where profile_id = v_reviewer and role in ('guildmaster', 'submaster', 'moderator', 'reviewer')
  ) then
    raise exception 'Appointed Reviewer, Moderator, Submaster, or Guildmaster role required';
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    select response, payload_hash into v_cached
    from public.mutation_idempotency
    where actor_id = v_reviewer and operation = 'review_quest_submission' and idempotency_key = p_idempotency_key;
    if found then
      if v_cached.payload_hash <> '' and v_cached.payload_hash is distinct from v_payload_hash then
        raise exception 'Idempotency key reused with a different request payload';
      end if;
      return v_cached.response;
    end if;
  end if;

  select * into v_sub from public.submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission not found';
  end if;

  if v_sub.member_id = v_reviewer then
    raise exception 'Reviewers cannot approve or review their own submission';
  end if;

  if v_sub.status = 'Approved' then
    v_res := jsonb_build_object('status', 'already_approved');
    if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
      insert into public.mutation_idempotency (actor_id, operation, idempotency_key, payload_hash, response)
      values (v_reviewer, 'review_quest_submission', p_idempotency_key, v_payload_hash, v_res)
      on conflict (actor_id, operation, idempotency_key) do nothing;
    end if;
    return v_res;
  end if;

  select * into v_quest from public.quests where id = v_sub.quest_id;

  insert into public.reviews (submission_id, reviewer_id, decision, feedback)
  values (p_submission_id, v_reviewer, p_decision, coalesce(p_feedback, ''));

  update public.submissions
  set status = p_decision,
      reviewed_by = v_reviewer,
      reviewed_at = pg_catalog.now()
  where id = p_submission_id;

  if p_decision = 'Approved' then
    update public.quest_members
      set lifecycle_status = 'Completed'
    where quest_id = v_sub.quest_id and member_id = v_sub.member_id;

    insert into public.xp_transactions (member_id, amount, source_type, source_id, description, awarded_by)
    values (v_sub.member_id, v_quest.xp, 'quest', v_quest.id::text, 'Completed quest: ' || v_quest.title, v_reviewer)
    on conflict (member_id, source_type, source_id) where source_id is not null do nothing;

    if v_quest.duration_label in ('48 Hours', '7 Days')
       and exists (select 1 from public.achievements where id = '48h-sprinter')
       and not exists (select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = '48h-sprinter') then
      insert into public.user_achievements (member_id, achievement_id) values (v_sub.member_id, '48h-sprinter') on conflict do nothing;
      insert into public.xp_transactions (member_id, amount, source_type, source_id, description, awarded_by)
      values (v_sub.member_id, 150, 'achievement', '48h-sprinter', 'Unlocked badge: 48h Sprinter', v_reviewer)
      on conflict (member_id, source_type, source_id) where source_id is not null do nothing;
    end if;

    select count(*) into v_completed_count
    from public.quest_members
    where member_id = v_sub.member_id and lifecycle_status = 'Completed';

    if v_completed_count >= 3
       and exists (select 1 from public.achievements where id = 'open-builder')
       and not exists (select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = 'open-builder') then
      insert into public.user_achievements (member_id, achievement_id) values (v_sub.member_id, 'open-builder') on conflict do nothing;
      insert into public.xp_transactions (member_id, amount, source_type, source_id, description, awarded_by)
      values (v_sub.member_id, 300, 'achievement', 'open-builder', 'Unlocked badge: Open Builder', v_reviewer)
      on conflict (member_id, source_type, source_id) where source_id is not null do nothing;
    end if;

    select coalesce(sum(amount), 0) into v_bonus
    from public.xp_transactions
    where member_id = v_sub.member_id;

    update public.profiles
      set xp = v_bonus,
          level = greatest(1, floor(v_bonus / 600.0)::integer + 1),
          rank = public.compute_rank_for_xp(v_bonus)
    where id = v_sub.member_id
    returning xp, rank into v_new_xp, v_new_rank;

    perform public.enqueue_outbox_notification(
      v_sub.member_id,
      'Quest Approved! +' || v_quest.xp || ' XP',
      'Your submission for "' || v_quest.title || '" was approved. Rank: ' || v_new_rank || '.',
      'quest',
      'quest-approved:' || p_submission_id::text
    );
  else
    update public.quest_members
      set lifecycle_status = 'In Progress'
    where quest_id = v_sub.quest_id and member_id = v_sub.member_id;

    perform public.enqueue_outbox_notification(
      v_sub.member_id,
      'Quest Feedback Received',
      'Reviewer requested updates on "' || v_quest.title || '": ' || coalesce(p_feedback, ''),
      'quest',
      'quest-feedback:' || p_submission_id::text || ':' || extract(epoch from pg_catalog.now())::bigint::text
    );
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_reviewer,
    'review_quest_submission',
    'submission',
    p_submission_id::text,
    jsonb_build_object('decision', p_decision, 'member_id', v_sub.member_id, 'quest_id', v_sub.quest_id)
  );

  v_res := jsonb_build_object('status', p_decision, 'new_xp', v_new_xp, 'new_rank', v_new_rank);
  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, payload_hash, response)
    values (v_reviewer, 'review_quest_submission', p_idempotency_key, v_payload_hash, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.review_quest_submission(uuid, text, text, text) from public, anon;
grant execute on function public.review_quest_submission(uuid, text, text, text) to authenticated;

drop function if exists public.rsvp_event(uuid, text);
create or replace function public.rsvp_event(
  p_event_id uuid,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cached record;
  v_payload_hash text := md5(coalesce(p_event_id::text, ''));
  v_capacity integer;
  v_confirmed_count integer;
  v_existing text;
  v_next_status text;
  v_res jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    select response, payload_hash into v_cached
    from public.mutation_idempotency
    where actor_id = v_uid and operation = 'rsvp_event' and idempotency_key = p_idempotency_key;
    if found then
      if v_cached.payload_hash <> '' and v_cached.payload_hash is distinct from v_payload_hash then
        raise exception 'Idempotency key reused with a different request payload';
      end if;
      return v_cached.response;
    end if;
  end if;

  select capacity into v_capacity from public.events where id = p_event_id for update;
  if not found then
    raise exception 'Event not found';
  end if;

  select rsvp_status into v_existing
  from public.event_rsvps
  where event_id = p_event_id and member_id = v_uid;

  if v_existing in ('Confirmed', 'Waitlisted') then
    delete from public.event_rsvps where event_id = p_event_id and member_id = v_uid;
    if v_existing = 'Confirmed' then
      update public.event_rsvps
        set rsvp_status = 'Confirmed'
      where event_id = p_event_id
        and member_id = (
          select member_id from public.event_rsvps
          where event_id = p_event_id and rsvp_status = 'Waitlisted'
          order by created_at asc
          limit 1
        );
    end if;
    v_res := jsonb_build_object('status', 'Cancelled');
  else
    select count(*) into v_confirmed_count
    from public.event_rsvps
    where event_id = p_event_id and rsvp_status = 'Confirmed';

    if v_confirmed_count >= v_capacity then
      v_next_status := 'Waitlisted';
    else
      v_next_status := 'Confirmed';
    end if;

    insert into public.event_rsvps (event_id, member_id, rsvp_status)
    values (p_event_id, v_uid, v_next_status)
    on conflict (event_id, member_id) do update set rsvp_status = excluded.rsvp_status;

    v_res := jsonb_build_object('status', v_next_status);
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, payload_hash, response)
    values (v_uid, 'rsvp_event', p_idempotency_key, v_payload_hash, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.rsvp_event(uuid, text) from public, anon;
grant execute on function public.rsvp_event(uuid, text) to authenticated;
