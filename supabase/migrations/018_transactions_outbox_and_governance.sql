-- ============================================================================
-- Migration 018: Phases 2, 3, 5 & 6
-- Atomic Transactions, Idempotency Keys, State Machines, Notification Outbox,
-- Governance Transfer & Audit Trail, Rate Limits, User Blocks & Poll Closing.
-- ============================================================================

-- 1. Idempotency table (server-managed by SECURITY DEFINER RPCs only)
create table if not exists public.mutation_idempotency (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  operation text not null,
  idempotency_key text not null check (char_length(idempotency_key) between 8 and 128),
  response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (actor_id, operation, idempotency_key)
);

alter table public.mutation_idempotency enable row level security;
revoke all on table public.mutation_idempotency from anon, authenticated;

-- 2. Persistent Notification Outbox with dedup & safe retry
create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  detail text not null,
  kind text not null,
  dedup_key text unique,
  status text not null default 'pending' check (status in ('pending', 'delivered', 'failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

alter table public.notification_outbox enable row level security;
revoke all on table public.notification_outbox from anon, authenticated;

create or replace function public.enqueue_outbox_notification(
  p_recipient_id uuid,
  p_title text,
  p_detail text,
  p_kind text,
  p_dedup_key text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_outbox_id uuid;
begin
  if p_recipient_id is null then
    return;
  end if;

  if p_dedup_key is not null then
    insert into public.notification_outbox (recipient_id, title, detail, kind, dedup_key, status)
    values (p_recipient_id, p_title, p_detail, p_kind, p_dedup_key, 'pending')
    on conflict (dedup_key) do nothing
    returning id into v_outbox_id;
  else
    insert into public.notification_outbox (recipient_id, title, detail, kind, status)
    values (p_recipient_id, p_title, p_detail, p_kind, 'pending')
    returning id into v_outbox_id;
  end if;

  -- Already queued previously under same dedup key
  if v_outbox_id is null then
    return;
  end if;

  -- Delivery is failure-isolated: failures record in outbox without rolling back primary transaction
  begin
    insert into public.notifications (member_id, title, detail, kind)
    values (p_recipient_id, p_title, p_detail, p_kind);

    update public.notification_outbox
    set status = 'delivered',
        attempts = attempts + 1,
        delivered_at = pg_catalog.now()
    where id = v_outbox_id;
  exception when others then
    update public.notification_outbox
    set status = 'failed',
        attempts = attempts + 1,
        last_error = left(SQLERRM, 300)
    where id = v_outbox_id;
  end;
end;
$$;

revoke all on function public.enqueue_outbox_notification(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.enqueue_outbox_notification(uuid, text, text, text, text) to postgres, service_role;

create or replace function public.retry_pending_outbox_notifications(p_limit integer default 50)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_processed integer := 0;
begin
  for v_row in
    select id, recipient_id, title, detail, kind
    from public.notification_outbox
    where status in ('pending', 'failed')
      and attempts < 5
    order by created_at asc
    limit greatest(1, least(p_limit, 200))
    for update skip locked
  loop
    begin
      insert into public.notifications (member_id, title, detail, kind)
      values (v_row.recipient_id, v_row.title, v_row.detail, v_row.kind);

      update public.notification_outbox
      set status = 'delivered',
          attempts = attempts + 1,
          delivered_at = pg_catalog.now(),
          last_error = null
      where id = v_row.id;
      v_processed := v_processed + 1;
    exception when others then
      update public.notification_outbox
      set status = 'failed',
          attempts = attempts + 1,
          last_error = left(SQLERRM, 300)
      where id = v_row.id;
    end;
  end loop;
  return v_processed;
end;
$$;

revoke all on function public.retry_pending_outbox_notifications(integer) from public, anon, authenticated;
grant execute on function public.retry_pending_outbox_notifications(integer) to postgres, service_role;

-- 3. Immutable XP ledger attribution + Submission State Machine
alter table public.xp_transactions
  add column if not exists awarded_by uuid references public.profiles(id) on delete set null;

alter table public.submissions
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

alter table public.submissions drop constraint if exists submissions_status_check;
alter table public.submissions add constraint submissions_status_check
  check (status in ('Pending', 'Under Review', 'Approved', 'Changes Requested'));

create or replace function public.guard_submission_state_machine()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'Approved' and (new.status <> 'Approved' or new.notes <> old.notes or new.evidence_url is distinct from old.evidence_url) then
    raise exception 'Approved quest submissions are immutable';
  end if;

  if current_user in ('authenticated', 'anon') then
    if new.status not in ('Pending') then
      raise exception 'Only appointed reviewers may change submission review status';
    end if;
    if new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Review metadata cannot be modified directly';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_submission_state_machine on public.submissions;
create trigger trg_guard_submission_state_machine
  before update on public.submissions
  for each row execute function public.guard_submission_state_machine();

revoke all on function public.guard_submission_state_machine() from public, anon, authenticated;

-- Strict Quest Member lifecycle state transitions
create or replace function public.guard_quest_lifecycle_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if old.lifecycle_status = 'Completed' and new.lifecycle_status <> 'Completed' then
      raise exception 'Completed quests cannot be reverted';
    end if;
    if new.lifecycle_status in ('Completed', 'Reviewed') and new.lifecycle_status <> old.lifecycle_status then
      raise exception 'Verified quest status transitions require review approval';
    end if;
    if old.lifecycle_status = 'Joined' and new.lifecycle_status not in ('Joined', 'In Progress', 'Submitted') then
      raise exception 'Invalid quest lifecycle transition from Joined';
    end if;
    if old.lifecycle_status = 'In Progress' and new.lifecycle_status not in ('In Progress', 'Submitted') then
      raise exception 'Invalid quest lifecycle transition from In Progress';
    end if;
    if old.lifecycle_status = 'Submitted' and new.lifecycle_status not in ('Submitted') then
      raise exception 'Submitted quest awaiting review cannot skip back without reviewer action';
    end if;
    new.quest_id := old.quest_id;
    new.member_id := old.member_id;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_quest_lifecycle_status() from public, anon, authenticated;

-- 4. Atomic Idempotent RPCs (DROP old overload signatures first so PostgREST stays unambiguous)
drop function if exists public.claim_quest_slot(uuid);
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
  v_cached jsonb;
  v_max_slots integer;
  v_deadline timestamptz;
  v_current_count integer;
  v_res jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    select response into v_cached
    from public.mutation_idempotency
    where actor_id = v_uid and operation = 'claim_quest_slot' and idempotency_key = p_idempotency_key;
    if found then
      return v_cached;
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
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, response)
    values (v_uid, 'claim_quest_slot', p_idempotency_key, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.claim_quest_slot(uuid, text) from public, anon;
grant execute on function public.claim_quest_slot(uuid, text) to authenticated;

drop function if exists public.review_quest_submission(uuid, text, text);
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
  v_cached jsonb;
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

  -- Strictly role-based review authorization (no XP >= 1000 auto-bypass)
  if not exists (
    select 1 from public.memberships
    where profile_id = v_reviewer and role in ('guildmaster', 'submaster', 'moderator', 'reviewer')
  ) then
    raise exception 'Appointed Reviewer, Moderator, Submaster, or Guildmaster role required';
  end if;

  if p_idempotency_key is not null and pg_catalog.char_length(p_idempotency_key) >= 8 then
    select response into v_cached
    from public.mutation_idempotency
    where actor_id = v_reviewer and operation = 'review_quest_submission' and idempotency_key = p_idempotency_key;
    if found then
      return v_cached;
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
      insert into public.mutation_idempotency (actor_id, operation, idempotency_key, response)
      values (v_reviewer, 'review_quest_submission', p_idempotency_key, v_res)
      on conflict (actor_id, operation, idempotency_key) do nothing;
    end if;
    return v_res;
  end if;

  select * into v_quest from public.quests where id = v_sub.quest_id;

  -- Brief intermediate lock transition recorded in reviews + outbox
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

    -- Reconcile profile XP strictly from immutable ledger sum so totals cannot drift or double-count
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
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, response)
    values (v_reviewer, 'review_quest_submission', p_idempotency_key, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.review_quest_submission(uuid, text, text, text) from public, anon;
grant execute on function public.review_quest_submission(uuid, text, text, text) to authenticated;

drop function if exists public.rsvp_event(uuid);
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
  v_cached jsonb;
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
    select response into v_cached
    from public.mutation_idempotency
    where actor_id = v_uid and operation = 'rsvp_event' and idempotency_key = p_idempotency_key;
    if found then
      return v_cached;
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
    insert into public.mutation_idempotency (actor_id, operation, idempotency_key, response)
    values (v_uid, 'rsvp_event', p_idempotency_key, v_res)
    on conflict (actor_id, operation, idempotency_key) do nothing;
  end if;

  return v_res;
end;
$$;

revoke all on function public.rsvp_event(uuid, text) from public, anon;
grant execute on function public.rsvp_event(uuid, text) to authenticated;

-- 5. Governance Audit Logs, Handover Continuity (Two-Person Approval), Pin & Moderation Hardening
create table if not exists public.governance_transfer_requests (
  id uuid primary key default gen_random_uuid(),
  from_profile_id uuid not null references public.profiles(id) on delete cascade,
  to_profile_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Cancelled', 'Expired')),
  cosigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (from_profile_id <> to_profile_id)
);

alter table public.governance_transfer_requests enable row level security;

drop policy if exists "Officers view transfer requests" on public.governance_transfer_requests;
create policy "Officers view transfer requests"
  on public.governance_transfer_requests for select
  to authenticated
  using (
    (select auth.uid()) = from_profile_id
    or (select auth.uid()) = to_profile_id
    or exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster')
    )
  );

create or replace function public.set_guild_member_role(
  p_target_profile_id uuid,
  p_new_role text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  v_target_role text;
  v_target_username text;
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;

  if p_new_role not in ('submaster', 'moderator', 'reviewer', 'member') then
    if p_new_role = 'guildmaster' then
      raise exception 'Guildmaster transfers require a two-step confirmed handover request';
    end if;
    raise exception 'Invalid Guild role';
  end if;

  if p_target_profile_id = v_actor then
    raise exception 'You cannot change your own Guild role directly';
  end if;

  select role into v_actor_role from public.memberships where profile_id = v_actor;
  if v_actor_role is null or v_actor_role not in ('guildmaster', 'submaster') then
    raise exception 'Only Guildmaster or Submaster can assign Guild roles';
  end if;

  select m.role, p.username
    into v_target_role, v_target_username
  from public.memberships m
  join public.profiles p on p.id = m.profile_id
  where m.profile_id = p_target_profile_id
  for update;

  if v_target_role is null then
    raise exception 'Target member not found';
  end if;

  if v_actor_role = 'submaster' then
    if v_target_role in ('guildmaster', 'submaster') or p_new_role in ('guildmaster', 'submaster') then
      raise exception 'Submasters can only manage Moderator, Reviewer, and Member roles';
    end if;
  end if;

  update public.memberships set role = p_new_role where profile_id = p_target_profile_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_actor,
    'set_guild_member_role',
    'membership',
    p_target_profile_id::text,
    jsonb_build_object('username', v_target_username, 'from_role', v_target_role, 'to_role', p_new_role)
  );

  perform public.enqueue_outbox_notification(
    p_target_profile_id,
    'Guild Role Updated: ' || initcap(p_new_role),
    'Your Guild governance role is now ' || initcap(p_new_role) || '.',
    'rank',
    null
  );

  return jsonb_build_object('ok', true, 'username', v_target_username, 'role', p_new_role);
end;
$$;

revoke all on function public.set_guild_member_role(uuid, text) from public, anon;
grant execute on function public.set_guild_member_role(uuid, text) to authenticated;

create or replace function public.request_guildmaster_transfer(
  p_target_profile_id uuid,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  v_target_name text;
  v_req_id uuid;
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;
  select role into v_actor_role from public.memberships where profile_id = v_actor;
  if v_actor_role <> 'guildmaster' then
    raise exception 'Only the current Guildmaster may initiate a Guildmaster handover';
  end if;
  if p_target_profile_id = v_actor then
    raise exception 'Target successor must be another Guild member';
  end if;

  select username into v_target_name from public.profiles where id = p_target_profile_id;
  if v_target_name is null then
    raise exception 'Target member not found';
  end if;

  update public.governance_transfer_requests
  set status = 'Cancelled', resolved_at = pg_catalog.now()
  where from_profile_id = v_actor and status = 'Pending';

  insert into public.governance_transfer_requests (from_profile_id, to_profile_id, reason)
  values (v_actor, p_target_profile_id, left(coalesce(p_reason, ''), 240))
  returning id into v_req_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_actor,
    'request_guildmaster_transfer',
    'governance_transfer',
    v_req_id::text,
    jsonb_build_object('to_profile_id', p_target_profile_id, 'to_username', v_target_name)
  );

  perform public.enqueue_outbox_notification(
    p_target_profile_id,
    'Guildmaster Handover Proposed',
    'The Guildmaster invited you to accept Guildmaster stewardship in My Base Governance.',
    'rank',
    'gm-transfer:' || v_req_id::text
  );

  return jsonb_build_object('ok', true, 'request_id', v_req_id, 'to_username', v_target_name);
end;
$$;

revoke all on function public.request_guildmaster_transfer(uuid, text) from public, anon;
grant execute on function public.request_guildmaster_transfer(uuid, text) to authenticated;

create or replace function public.confirm_guildmaster_transfer(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_role text;
  v_req public.governance_transfer_requests%rowtype;
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;

  select * into v_req
  from public.governance_transfer_requests
  where id = p_request_id
  for update;

  if not found or v_req.status <> 'Pending' then
    raise exception 'Pending handover request not found';
  end if;

  select role into v_actor_role from public.memberships where profile_id = v_actor;
  -- Two-person confirmation: either the named successor accepts OR an existing Submaster co-signs (never sender self-confirm)
  if v_actor = v_req.from_profile_id then
    raise exception 'Two-person handover requires acceptance by the designated successor or co-signature by a Submaster';
  end if;
  if v_actor <> v_req.to_profile_id and coalesce(v_actor_role, 'member') <> 'submaster' then
    raise exception 'Only the designated successor or an existing Submaster may confirm this handover';
  end if;

  update public.memberships set role = 'submaster' where profile_id = v_req.from_profile_id;
  update public.memberships set role = 'guildmaster' where profile_id = v_req.to_profile_id;

  update public.governance_transfer_requests
  set status = 'Approved',
      cosigned_by = v_actor,
      resolved_at = pg_catalog.now()
  where id = p_request_id;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_actor,
    'confirm_guildmaster_transfer',
    'governance_transfer',
    p_request_id::text,
    jsonb_build_object('from_profile_id', v_req.from_profile_id, 'to_profile_id', v_req.to_profile_id)
  );

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.confirm_guildmaster_transfer(uuid) from public, anon;
grant execute on function public.confirm_guildmaster_transfer(uuid) to authenticated;

-- Harden moderation, pin & mention notifications with outbox + audit logs + search_path = ''
create or replace function public.toggle_pin_post(p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_next boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.memberships
    where profile_id = v_uid and role in ('guildmaster', 'submaster', 'moderator')
  ) then
    raise exception 'Officer permissions required to pin posts';
  end if;

  update public.posts
  set pinned = not pinned
  where id = p_post_id
  returning pinned into v_next;

  if not found then
    raise exception 'Post not found';
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'toggle_pin_post', 'post', p_post_id::text, jsonb_build_object('pinned', v_next));

  return v_next;
end;
$$;

revoke all on function public.toggle_pin_post(uuid) from public, anon;
grant execute on function public.toggle_pin_post(uuid) to authenticated;

create or replace function public.resolve_moderation_report(
  p_report_id uuid,
  p_status text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mod uuid := auth.uid();
begin
  if v_mod is null then
    raise exception 'Authentication required';
  end if;
  if p_status not in ('Reviewed', 'Resolved') then
    raise exception 'Invalid report status';
  end if;
  if not exists (
    select 1 from public.memberships
    where profile_id = v_mod and role in ('guildmaster', 'submaster', 'moderator')
  ) then
    raise exception 'Moderator, Submaster, or Guildmaster permissions required';
  end if;

  update public.reports
  set status = p_status,
      moderator_note = nullif(pg_catalog.btrim(p_note), ''),
      resolved_by = v_mod
  where id = p_report_id;

  if not found then
    raise exception 'Report not found';
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_mod, 'resolve_moderation_report', 'report', p_report_id::text, jsonb_build_object('status', p_status));

  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

revoke all on function public.resolve_moderation_report(uuid, text, text) from public, anon;
grant execute on function public.resolve_moderation_report(uuid, text, text) to authenticated;

create or replace function public.moderator_remove_post(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mod uuid := auth.uid();
begin
  if v_mod is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.memberships
    where profile_id = v_mod and role in ('guildmaster', 'submaster', 'moderator')
  ) then
    raise exception 'Moderator, Submaster, or Guildmaster permissions required';
  end if;

  delete from public.posts where id = p_post_id;
  if not found then
    raise exception 'Post not found';
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_mod, 'moderator_remove_post', 'post', p_post_id::text, '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.moderator_remove_post(uuid) from public, anon;
grant execute on function public.moderator_remove_post(uuid) to authenticated;

create or replace function public.notify_on_collaboration_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender_name text;
begin
  select username into v_sender_name from public.profiles where id = new.sender_id;
  perform public.enqueue_outbox_notification(
    new.receiver_id,
    'Collaboration Invite from ' || coalesce(v_sender_name, 'a Guild Explorer'),
    new.message,
    'project',
    'collab-invite:' || new.id::text
  );
  return new;
end;
$$;

revoke all on function public.notify_on_collaboration_invite() from public, anon, authenticated;

create or replace function public.notify_on_post_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post_author uuid;
  v_commenter text;
begin
  select author_id into v_post_author from public.posts where id = new.post_id;
  if v_post_author is not null and v_post_author <> new.author_id then
    select username into v_commenter from public.profiles where id = new.author_id;
    perform public.enqueue_outbox_notification(
      v_post_author,
      coalesce(v_commenter, 'A guild member') || ' replied in Guild Hall',
      left(new.content, 140),
      'welcome',
      'post-comment:' || new.id::text
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_on_post_comment() from public, anon, authenticated;

create or replace function public.notify_post_mentions(
  p_target_usernames text[],
  p_context text,
  p_tab text default 'Discussions'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_name text;
  v_count integer := 0;
  v_target record;
begin
  if v_actor is null or p_target_usernames is null or array_length(p_target_usernames, 1) is null then
    return 0;
  end if;

  select username into v_actor_name from public.profiles where id = v_actor;
  if v_actor_name is null then
    return 0;
  end if;

  for v_target in
    select distinct p.id
    from public.profiles p
    where p.id <> v_actor
      and lower(p.username) = any(
        array(
          select distinct lower(pg_catalog.btrim(u))
          from unnest(p_target_usernames) as u
          where pg_catalog.btrim(u) <> ''
          limit 5
        )
      )
    limit 5
  loop
    perform public.enqueue_outbox_notification(
      v_target.id,
      '@' || v_actor_name || ' mentioned you in ' || coalesce(nullif(pg_catalog.btrim(p_tab), ''), 'Guild Hall'),
      left(coalesce(pg_catalog.btrim(p_context), 'Tagged you in a guild thread.'), 180),
      'quest',
      null
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.notify_post_mentions(text[], text, text) from public, anon;
grant execute on function public.notify_post_mentions(text[], text, text) to authenticated;

-- 6. User Blocks, Spam Rate Limits & Poll Closing Enforcement
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;

drop policy if exists "Users manage own block list" on public.user_blocks;
create policy "Users manage own block list"
  on public.user_blocks for all
  to authenticated
  using ((select auth.uid()) = blocker_id)
  with check ((select auth.uid()) = blocker_id);

create or replace function public.enforce_invite_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if exists (
    select 1 from public.user_blocks
    where (blocker_id = new.receiver_id and blocked_id = new.sender_id)
       or (blocker_id = new.sender_id and blocked_id = new.receiver_id)
  ) then
    raise exception 'Collaboration invite cannot be sent because a member block is active';
  end if;

  if exists (
    select 1 from public.collaboration_invites
    where sender_id = new.sender_id and receiver_id = new.receiver_id and status = 'Pending'
  ) then
    raise exception 'You already have a pending collaboration invite to this member';
  end if;

  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.collaboration_invites
    where sender_id = new.sender_id
      and created_at > pg_catalog.now() - interval '10 minutes';
    if v_recent >= 8 then
      raise exception 'Rate limit exceeded: please wait before sending more collaboration invites';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_invite_rate_limit on public.collaboration_invites;
create trigger trg_enforce_invite_rate_limit
  before insert on public.collaboration_invites
  for each row execute function public.enforce_invite_rate_limit();

revoke all on function public.enforce_invite_rate_limit() from public, anon, authenticated;

create or replace function public.enforce_project_comment_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.project_comments
    where author_id = new.author_id
      and created_at > pg_catalog.now() - interval '2 minutes';
    if v_recent >= 10 then
      raise exception 'Rate limit exceeded: please wait a moment before commenting again';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_project_comment_rate_limit on public.project_comments;
create trigger trg_enforce_project_comment_rate_limit
  before insert on public.project_comments
  for each row execute function public.enforce_project_comment_rate_limit();

revoke all on function public.enforce_project_comment_rate_limit() from public, anon, authenticated;

alter table public.polls add column if not exists closes_at timestamptz;

drop policy if exists "Users cast own vote" on public.poll_votes;
create policy "Users cast own vote"
  on public.poll_votes for insert
  to authenticated
  with check (
    (select auth.uid()) = profile_id
    and exists (
      select 1 from public.polls pl
      where pl.id = poll_id and (pl.closes_at is null or pl.closes_at > now())
    )
  );

drop policy if exists "Users update own vote" on public.poll_votes;
create policy "Users update own vote"
  on public.poll_votes for update
  to authenticated
  using ((select auth.uid()) = profile_id)
  with check (
    (select auth.uid()) = profile_id
    and exists (
      select 1 from public.polls pl
      where pl.id = poll_id and (pl.closes_at is null or pl.closes_at > now())
    )
  );

-- 7. Safe account offboarding / deletion continuity check
create or replace function public.delete_my_guild_account()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_other_leaders integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select role into v_role from public.memberships where profile_id = v_uid;
  if v_role = 'guildmaster' then
    select count(*) into v_other_leaders
    from public.memberships
    where profile_id <> v_uid and role in ('guildmaster', 'submaster');
    if v_other_leaders = 0 then
      raise exception 'Sole Guildmaster must appoint or transfer leadership before closing this account';
    end if;
  end if;

  -- Clean personal data and remove public directory exposure; preserve immutable audit trail
  delete from public.profile_private where profile_id = v_uid;
  delete from public.notifications where member_id = v_uid;
  update public.profiles
    set is_public = false,
        available_for_team = false,
        open_table_opted_in = false,
        bio = '',
        display_name = 'Departed Explorer'
  where id = v_uid;

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'deactivate_account', 'profile', v_uid::text, '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.delete_my_guild_account() from public, anon;
grant execute on function public.delete_my_guild_account() to authenticated;
