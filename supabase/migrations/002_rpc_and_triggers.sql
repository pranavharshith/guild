-- GUILD BASE — 002 Server-Side RPCs, Atomic Slot Claims, XP Ledger & Realtime

create or replace function public.compute_rank_for_xp(p_xp integer)
returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_xp >= 10000 then 'Guild Legend'
    when p_xp >= 5000 then 'Vanguard'
    when p_xp >= 2500 then 'Specialist'
    when p_xp >= 1000 then 'Contributor'
    when p_xp >= 250 then 'Explorer'
    else 'Newcomer'
  end;
$$;

-- Protect profiles.xp, profiles.level, profiles.rank from direct client tampering
create or replace function public.guard_profile_xp_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) = 'authenticated' then
    new.xp := old.xp;
    new.level := old.level;
    new.rank := old.rank;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_xp on public.profiles;
create trigger trg_guard_profile_xp
  before update on public.profiles
  for each row execute function public.guard_profile_xp_columns();

-- Atomic quest slot claim (prevents two people claiming the last slot simultaneously)
create or replace function public.claim_quest_slot(p_quest_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_max_slots integer;
  v_deadline timestamptz;
  v_current_count integer;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select max_slots, deadline_at
    into v_max_slots, v_deadline
  from public.quests
  where id = p_quest_id
  for update;

  if not found then
    raise exception 'Quest not found';
  end if;

  if v_deadline is not null and v_deadline < now() then
    raise exception 'Quest deadline has passed';
  end if;

  if exists (select 1 from public.quest_members where quest_id = p_quest_id and member_id = v_uid) then
    return jsonb_build_object('status', 'already_joined');
  end if;

  if v_max_slots is not null then
    select count(*) into v_current_count from public.quest_members where quest_id = p_quest_id;
    if v_current_count >= v_max_slots then
      raise exception 'All quest slots are filled';
    end if;
  end if;

  insert into public.quest_members (quest_id, member_id, lifecycle_status)
  values (p_quest_id, v_uid, 'Joined');

  return jsonb_build_object('status', 'joined', 'quest_id', p_quest_id);
end;
$$;

revoke all on function public.claim_quest_slot(uuid) from public;
grant execute on function public.claim_quest_slot(uuid) to authenticated;

-- Trusted server-side review & XP ledger credit
create or replace function public.review_quest_submission(
  p_submission_id uuid,
  p_decision text,
  p_feedback text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reviewer uuid := auth.uid();
  v_sub public.submissions%rowtype;
  v_quest public.quests%rowtype;
  v_new_xp integer;
  v_new_rank text;
begin
  if v_reviewer is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.memberships
    where profile_id = v_reviewer and role in ('reviewer', 'moderator', 'council')
  ) then
    raise exception 'Reviewer permissions required';
  end if;

  select * into v_sub from public.submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission not found';
  end if;

  if v_sub.status = 'Approved' then
    return jsonb_build_object('status', 'already_approved');
  end if;

  select * into v_quest from public.quests where id = v_sub.quest_id;

  insert into public.reviews (submission_id, reviewer_id, decision, feedback)
  values (p_submission_id, v_reviewer, p_decision, p_feedback);

  update public.submissions set status = p_decision where id = p_submission_id;

  if p_decision = 'Approved' then
    update public.quest_members
      set lifecycle_status = 'Completed'
    where quest_id = v_sub.quest_id and member_id = v_sub.member_id;

    insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
    values (v_sub.member_id, v_quest.xp, 'quest', v_quest.id::text, 'Completed quest: ' || v_quest.title);

    update public.profiles
      set xp = xp + v_quest.xp,
          level = greatest(1, floor((xp + v_quest.xp) / 600) + 1),
          rank = public.compute_rank_for_xp(xp + v_quest.xp)
    where id = v_sub.member_id
    returning xp, rank into v_new_xp, v_new_rank;

    insert into public.notifications (member_id, title, detail, kind)
    values (
      v_sub.member_id,
      'Quest Approved! +' || v_quest.xp || ' XP',
      'Your submission for "' || v_quest.title || '" was approved. Rank: ' || v_new_rank || '.',
      'quest'
    );
  else
    update public.quest_members
      set lifecycle_status = 'In Progress'
    where quest_id = v_sub.quest_id and member_id = v_sub.member_id;

    insert into public.notifications (member_id, title, detail, kind)
    values (
      v_sub.member_id,
      'Quest Feedback Received',
      'Reviewer requested updates on "' || v_quest.title || '": ' || p_feedback,
      'quest'
    );
  end if;

  return jsonb_build_object('status', p_decision, 'new_xp', v_new_xp, 'new_rank', v_new_rank);
end;
$$;

revoke all on function public.review_quest_submission(uuid, text, text) from public;
grant execute on function public.review_quest_submission(uuid, text, text) to authenticated;

-- Atomic Event RSVP with Capacity & Waitlist
create or replace function public.rsvp_event(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_capacity integer;
  v_confirmed_count integer;
  v_existing text;
  v_next_status text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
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
    return jsonb_build_object('status', 'Cancelled');
  end if;

  select count(*) into v_confirmed_count
  from public.event_rsvps
  where event_id = p_event_id and rsvp_status = 'Confirmed';

  if v_confirmed_count >= v_capacity then
    v_next_status := 'Waitlisted';
  else
    v_next_status := 'Confirmed';
  end if;

  insert into public.event_rsvps (event_id, member_id, rsvp_status)
  values (p_event_id, v_uid, v_next_status);

  return jsonb_build_object('status', v_next_status);
end;
$$;

revoke all on function public.rsvp_event(uuid) from public;
grant execute on function public.rsvp_event(uuid) to authenticated;

-- Enable Supabase Realtime for live community feed & notifications
do $$
begin
  alter publication supabase_realtime add table public.posts;
  alter publication supabase_realtime add table public.notifications;
  alter publication supabase_realtime add table public.xp_transactions;
exception when others then
  null;
end $$;
