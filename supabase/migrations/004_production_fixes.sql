-- GUILD BASE — 004 Production Readiness Security & Auth Trigger Fixes

-- 1. Auto-provision profile, private record, member role, welcome XP, and notification on auth.users signup
create or replace function public.handle_new_guild_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_country text;
  v_flag text;
  v_avatar text;
begin
  v_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    'explorer_' || substr(replace(new.id::text, '-', ''), 1, 8)
  );
  v_country := coalesce(nullif(trim(new.raw_user_meta_data ->> 'country'), ''), 'Global');
  v_flag := coalesce(nullif(trim(new.raw_user_meta_data ->> 'flag'), ''), '🌍');
  v_avatar := coalesce(nullif(trim(new.raw_user_meta_data ->> 'avatar_id'), ''), 'pranav');

  insert into public.profiles (id, username, display_name, country, flag, avatar_id, xp, level, rank)
  values (new.id, v_username, v_username, v_country, v_flag, v_avatar, 100, 1, 'Newcomer')
  on conflict (id) do nothing;

  insert into public.profile_private (profile_id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (profile_id) do nothing;

  insert into public.memberships (profile_id, role)
  values (new.id, 'member')
  on conflict (profile_id) do nothing;

  insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
  values (new.id, 100, 'welcome', new.id::text, 'Joined Guild Base & unlocked First Spark');

  insert into public.user_achievements (member_id, achievement_id)
  values (new.id, 'first-spark')
  on conflict do nothing;

  insert into public.notifications (member_id, title, detail, kind)
  values (
    new.id,
    'Welcome aboard, ' || v_username || '!',
    'You earned +100 XP & the First Spark badge for joining Guild Base.',
    'welcome'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_guild on auth.users;
create trigger on_auth_user_created_guild
  after insert on auth.users
  for each row execute function public.handle_new_guild_user();

revoke execute on function public.handle_new_guild_user() from anon, authenticated, public;

-- 2. Prevent self-approval in review_quest_submission (even for reviewers)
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

  if v_sub.member_id = v_reviewer then
    raise exception 'Reviewers cannot approve or review their own submission';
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

revoke execute on function public.review_quest_submission(uuid, text, text) from anon, public;
grant execute on function public.review_quest_submission(uuid, text, text) to authenticated;

-- 3. Tighten project_members INSERT policy: applicants can only insert Pending unless they own the project
drop policy if exists "Users apply to projects" on public.project_members;
create policy "Users apply to projects" on public.project_members
  for insert to authenticated
  with check (
    (select auth.uid()) = member_id
    and (
      application_status = 'Pending'
      or exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
    )
  );

-- 4. Allow submission resubmit (UPDATE) only by submission owner when Changes Requested
create policy "Members update own pending/returned submission" on public.submissions
  for update to authenticated
  using ((select auth.uid()) = member_id and status <> 'Approved')
  with check ((select auth.uid()) = member_id and status = 'Pending');

-- 5. Allow event RSVP reminder toggle by owner (without altering rsvp_status)
create policy "Users update own event reminder" on public.event_rsvps
  for update to authenticated
  using ((select auth.uid()) = member_id)
  with check ((select auth.uid()) = member_id);

-- 6. Seed active Guild Poll & starter project tasks if missing
do $$
declare
  v_poll_id uuid;
  v_proj_meadow uuid;
  v_proj_optix uuid;
begin
  if not exists (select 1 from public.polls where is_active = true) then
    insert into public.polls (question, is_active)
    values ('Next event theme?', true)
    returning id into v_poll_id;

    insert into public.poll_options (poll_id, label) values
      (v_poll_id, 'Game Night'),
      (v_poll_id, 'Hackathon'),
      (v_poll_id, 'Art Contest'),
      (v_poll_id, 'Other');
  end if;

  select id into v_proj_meadow from public.projects where slug = 'proj-meadow';
  if v_proj_meadow is not null and not exists (select 1 from public.project_tasks where project_id = v_proj_meadow) then
    insert into public.project_tasks (project_id, title, status, assignee_name) values
      (v_proj_meadow, 'Build interactive lantern light cycle', 'done', 'SakuraDev'),
      (v_proj_meadow, 'Add multiplayer cursor fireflies', 'doing', 'DevArjun'),
      (v_proj_meadow, 'Design 6 botanical badge seedlings', 'todo', 'Open');
  end if;

  select id into v_proj_optix from public.projects where slug = 'proj-optix';
  if v_proj_optix is not null and not exists (select 1 from public.project_tasks where project_id = v_proj_optix) then
    insert into public.project_tasks (project_id, title, status, assignee_name) values
      (v_proj_optix, 'QR peer-pairing handshake', 'done', 'Zenith'),
      (v_proj_optix, 'Chunked binary transfer resume', 'doing', 'Rizwen');
  end if;
end $$;
