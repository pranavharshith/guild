-- GUILD BASE — 011 Security Hardening, FK Indexes, Persistent Collaboration & Full Realtime

-- 1. Covering indexes for all Guild Base foreign keys
create index if not exists idx_comments_author_id on public.comments(author_id);
create index if not exists idx_event_rsvps_member_id on public.event_rsvps(member_id);
create index if not exists idx_poll_options_poll_id on public.poll_options(poll_id);
create index if not exists idx_poll_votes_option_id on public.poll_votes(option_id);
create index if not exists idx_poll_votes_profile_id on public.poll_votes(profile_id);
create index if not exists idx_post_reactions_profile_id on public.post_reactions(profile_id);
create index if not exists idx_project_members_member_id on public.project_members(member_id);
create index if not exists idx_projects_owner_id on public.projects(owner_id);
create index if not exists idx_quests_proposed_by on public.quests(proposed_by);
create index if not exists idx_reports_reporter_id on public.reports(reporter_id);
create index if not exists idx_reviews_reviewer_id on public.reviews(reviewer_id);
create index if not exists idx_reviews_submission_id on public.reviews(submission_id);
create index if not exists idx_submissions_member_id on public.submissions(member_id);
create index if not exists idx_user_achievements_achievement_id on public.user_achievements(achievement_id);

-- 2. URL & input length security constraints
alter table public.projects drop constraint if exists chk_projects_github_url;
alter table public.projects add constraint chk_projects_github_url
  check (github_url is null or github_url ~* '^https?://');

alter table public.projects drop constraint if exists chk_projects_demo_url;
alter table public.projects add constraint chk_projects_demo_url
  check (demo_url is null or demo_url ~* '^https?://');

alter table public.projects drop constraint if exists chk_projects_lengths;
alter table public.projects add constraint chk_projects_lengths
  check (char_length(title) between 2 and 140 and char_length(tagline) between 2 and 240 and char_length(description) between 2 and 3000);

alter table public.submissions drop constraint if exists chk_submissions_evidence_url;
alter table public.submissions add constraint chk_submissions_evidence_url
  check (evidence_url is null or evidence_url ~* '^https?://');

alter table public.submissions drop constraint if exists chk_submissions_notes_len;
alter table public.submissions add constraint chk_submissions_notes_len
  check (char_length(notes) between 5 and 3000);

alter table public.quests drop constraint if exists chk_quests_lengths;
alter table public.quests add constraint chk_quests_lengths
  check (char_length(title) between 3 and 140 and char_length(description) between 5 and 500 and char_length(full_brief) between 5 and 3000);

alter table public.project_tasks drop constraint if exists chk_project_tasks_title_len;
alter table public.project_tasks add constraint chk_project_tasks_title_len
  check (char_length(title) between 2 and 200);

alter table public.profiles drop constraint if exists chk_profiles_lengths;
alter table public.profiles add constraint chk_profiles_lengths
  check (char_length(display_name) between 1 and 60 and char_length(bio) <= 600);

-- 3. Poll vote privacy + aggregate RPC
drop policy if exists "Poll votes readable" on public.poll_votes;
drop policy if exists "Users read own poll votes" on public.poll_votes;
create policy "Users read own poll votes" on public.poll_votes
  for select to authenticated
  using ((select auth.uid()) = profile_id);

create or replace function public.get_poll_vote_counts()
returns table (
  poll_id uuid,
  option_id uuid,
  vote_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    po.poll_id,
    po.id as option_id,
    count(pv.profile_id) as vote_count
  from public.poll_options po
  left join public.poll_votes pv on pv.option_id = po.id
  group by po.poll_id, po.id;
$$;

revoke all on function public.get_poll_vote_counts() from public;
grant execute on function public.get_poll_vote_counts() to anon, authenticated;

-- 4. Lock down ensure_guild_profile from public/anon
revoke all on function public.ensure_guild_profile(text, text, text, text) from public, anon;
grant execute on function public.ensure_guild_profile(text, text, text, text) to authenticated;

-- 5. Authors can delete own comments
drop policy if exists "Authors delete own comments" on public.comments;
create policy "Authors delete own comments" on public.comments
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- 6. Users can withdraw own Pending project applications & protect project_members key columns
drop policy if exists "Users withdraw own pending application" on public.project_members;
create policy "Users withdraw own pending application" on public.project_members
  for delete to authenticated
  using ((select auth.uid()) = member_id and application_status = 'Pending');

create or replace function public.guard_project_member_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.project_id := old.project_id;
    new.member_id := old.member_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_project_member_update on public.project_members;
create trigger trg_guard_project_member_update
  before update on public.project_members
  for each row execute function public.guard_project_member_update();

-- 7. Harden quest lifecycle guard: cannot revert Completed rows or forge Reviewed/Completed client-side
create or replace function public.guard_quest_lifecycle_status()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if old.lifecycle_status = 'Completed' and new.lifecycle_status <> 'Completed' then
      raise exception 'Completed quests cannot be reverted';
    end if;
    if new.lifecycle_status in ('Completed', 'Reviewed') and new.lifecycle_status <> old.lifecycle_status then
      raise exception 'Verified quest status transitions require review approval';
    end if;
    new.quest_id := old.quest_id;
    new.member_id := old.member_id;
  end if;
  return new;
end;
$$;

-- 8. Database-level rate-limiting triggers (anti-spam)
create or replace function public.enforce_post_rate_limit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.posts
    where author_id = new.author_id
      and created_at > now() - interval '5 minutes';
    if v_recent >= 5 then
      raise exception 'Rate limit exceeded: please wait a moment before posting again.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_post_rate_limit on public.posts;
create trigger trg_enforce_post_rate_limit
  before insert on public.posts
  for each row execute function public.enforce_post_rate_limit();

create or replace function public.enforce_comment_rate_limit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.comments
    where author_id = new.author_id
      and created_at > now() - interval '2 minutes';
    if v_recent >= 10 then
      raise exception 'Rate limit exceeded: please wait a moment before replying again.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_comment_rate_limit on public.comments;
create trigger trg_enforce_comment_rate_limit
  before insert on public.comments
  for each row execute function public.enforce_comment_rate_limit();

create or replace function public.enforce_report_rate_limit()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.reports
    where reporter_id = new.reporter_id
      and created_at > now() - interval '10 minutes';
    if v_recent >= 5 then
      raise exception 'Rate limit exceeded: too many reports submitted recently.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_report_rate_limit on public.reports;
create trigger trg_enforce_report_rate_limit
  before insert on public.reports
  for each row execute function public.enforce_report_rate_limit();

-- 9. Persistent Project Milestones, Updates & Comments
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  due_date text not null default 'TBD' check (char_length(due_date) <= 40),
  done boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists idx_project_milestones_project on public.project_milestones(project_id);
create index if not exists idx_project_milestones_creator on public.project_milestones(created_by);

alter table public.project_milestones enable row level security;
drop policy if exists "Project milestones readable" on public.project_milestones;
create policy "Project milestones readable" on public.project_milestones
  for select to anon, authenticated using (true);
drop policy if exists "Accepted members insert milestones" on public.project_milestones;
create policy "Accepted members insert milestones" on public.project_milestones
  for insert to authenticated
  with check (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_milestones.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );
drop policy if exists "Accepted members update milestones" on public.project_milestones;
create policy "Accepted members update milestones" on public.project_milestones
  for update to authenticated
  using (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_milestones.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  )
  with check (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_milestones.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );
drop policy if exists "Accepted members delete milestones" on public.project_milestones;
create policy "Accepted members delete milestones" on public.project_milestones
  for delete to authenticated
  using (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_milestones.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );

create table if not exists public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists idx_project_updates_project on public.project_updates(project_id, created_at desc);
create index if not exists idx_project_updates_author on public.project_updates(author_id);

alter table public.project_updates enable row level security;
drop policy if exists "Project updates readable" on public.project_updates;
create policy "Project updates readable" on public.project_updates
  for select to anon, authenticated using (true);
drop policy if exists "Accepted members post updates" on public.project_updates;
create policy "Accepted members post updates" on public.project_updates
  for insert to authenticated
  with check (
    (select auth.uid()) = author_id
    and exists (
      select 1 from public.project_members pm
      where pm.project_id = project_updates.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );
drop policy if exists "Authors delete own project updates" on public.project_updates;
create policy "Authors delete own project updates" on public.project_updates
  for delete to authenticated
  using ((select auth.uid()) = author_id);

create table if not exists public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists idx_project_comments_project on public.project_comments(project_id, created_at asc);
create index if not exists idx_project_comments_author on public.project_comments(author_id);

alter table public.project_comments enable row level security;
drop policy if exists "Project comments readable" on public.project_comments;
create policy "Project comments readable" on public.project_comments
  for select to anon, authenticated using (true);
drop policy if exists "Authenticated members comment on projects" on public.project_comments;
create policy "Authenticated members comment on projects" on public.project_comments
  for insert to authenticated
  with check ((select auth.uid()) = author_id);
drop policy if exists "Authors delete own project comments" on public.project_comments;
create policy "Authors delete own project comments" on public.project_comments
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- 10. Real Collaboration Invites & Notification Triggers
create table if not exists public.collaboration_invites (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  message text not null default 'Would love to collaborate on a Guild project or quest!' check (char_length(message) between 2 and 500),
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Declined')),
  created_at timestamptz not null default now(),
  constraint chk_no_self_invite check (sender_id <> receiver_id)
);
create index if not exists idx_collab_invites_sender on public.collaboration_invites(sender_id, created_at desc);
create index if not exists idx_collab_invites_receiver on public.collaboration_invites(receiver_id, created_at desc);
create index if not exists idx_collab_invites_project on public.collaboration_invites(project_id);

alter table public.collaboration_invites enable row level security;
drop policy if exists "Participants view invites" on public.collaboration_invites;
create policy "Participants view invites" on public.collaboration_invites
  for select to authenticated
  using ((select auth.uid()) = sender_id or (select auth.uid()) = receiver_id);
drop policy if exists "Authenticated users send invites" on public.collaboration_invites;
create policy "Authenticated users send invites" on public.collaboration_invites
  for insert to authenticated
  with check ((select auth.uid()) = sender_id and status = 'Pending');
drop policy if exists "Receivers respond to invites" on public.collaboration_invites;
create policy "Receivers respond to invites" on public.collaboration_invites
  for update to authenticated
  using ((select auth.uid()) = receiver_id)
  with check ((select auth.uid()) = receiver_id and status in ('Accepted', 'Declined'));

create or replace function public.notify_on_collaboration_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_name text;
begin
  select username into v_sender_name from public.profiles where id = new.sender_id;
  insert into public.notifications (member_id, title, detail, kind)
  values (
    new.receiver_id,
    'Collaboration Invite from ' || coalesce(v_sender_name, 'a Guild Explorer'),
    new.message,
    'project'
  );
  return new;
end;
$$;

revoke all on function public.notify_on_collaboration_invite() from public, anon, authenticated;

drop trigger if exists trg_notify_collab_invite on public.collaboration_invites;
create trigger trg_notify_collab_invite
  after insert on public.collaboration_invites
  for each row execute function public.notify_on_collaboration_invite();

create or replace function public.notify_on_post_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_author uuid;
  v_commenter text;
begin
  select author_id into v_post_author from public.posts where id = new.post_id;
  if v_post_author is not null and v_post_author <> new.author_id then
    select username into v_commenter from public.profiles where id = new.author_id;
    insert into public.notifications (member_id, title, detail, kind)
    values (
      v_post_author,
      coalesce(v_commenter, 'A guild member') || ' replied in Guild Hall',
      left(new.content, 140),
      'welcome'
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_on_post_comment() from public, anon, authenticated;

drop trigger if exists trg_notify_post_comment on public.comments;
create trigger trg_notify_post_comment
  after insert on public.comments
  for each row execute function public.notify_on_post_comment();

-- 11. Moderation Resolution & Auto-Achievements
alter table public.reports add column if not exists moderator_note text;
alter table public.reports add column if not exists resolved_by uuid references public.profiles(id) on delete set null;
create index if not exists idx_reports_resolved_by on public.reports(resolved_by);

create or replace function public.resolve_moderation_report(
  p_report_id uuid,
  p_status text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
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
    where profile_id = v_mod and role in ('moderator', 'council')
  ) then
    raise exception 'Moderator or Council permissions required';
  end if;

  update public.reports
  set status = p_status,
      moderator_note = nullif(trim(p_note), ''),
      resolved_by = v_mod
  where id = p_report_id;

  if not found then
    raise exception 'Report not found';
  end if;

  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

revoke all on function public.resolve_moderation_report(uuid, text, text) from public, anon;
grant execute on function public.resolve_moderation_report(uuid, text, text) to authenticated;

create or replace function public.moderator_remove_post(p_post_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mod uuid := auth.uid();
begin
  if v_mod is null then
    raise exception 'Authentication required';
  end if;
  if not exists (
    select 1 from public.memberships
    where profile_id = v_mod and role in ('moderator', 'council')
  ) then
    raise exception 'Moderator or Council permissions required';
  end if;

  delete from public.posts where id = p_post_id;
  if not found then
    raise exception 'Post not found';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.moderator_remove_post(uuid) from public, anon;
grant execute on function public.moderator_remove_post(uuid) to authenticated;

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
  v_completed_count integer;
  v_bonus integer := 0;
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

    if v_quest.duration_label in ('48 Hours', '7 Days') and not exists (
      select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = '48h-sprinter'
    ) then
      insert into public.user_achievements (member_id, achievement_id) values (v_sub.member_id, '48h-sprinter') on conflict do nothing;
      insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
      values (v_sub.member_id, 150, 'achievement', '48h-sprinter', 'Unlocked badge: 48h Sprinter');
      v_bonus := v_bonus + 150;
    end if;

    select count(*) into v_completed_count
    from public.quest_members
    where member_id = v_sub.member_id and lifecycle_status = 'Completed';

    if v_completed_count >= 3 and not exists (
      select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = 'open-builder'
    ) then
      insert into public.user_achievements (member_id, achievement_id) values (v_sub.member_id, 'open-builder') on conflict do nothing;
      insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
      values (v_sub.member_id, 300, 'achievement', 'open-builder', 'Unlocked badge: Open Builder');
      v_bonus := v_bonus + 300;
    end if;

    update public.profiles
      set xp = xp + v_quest.xp + v_bonus,
          level = greatest(1, floor((xp + v_quest.xp + v_bonus) / 600) + 1),
          rank = public.compute_rank_for_xp(xp + v_quest.xp + v_bonus)
    where id = v_sub.member_id
    returning xp, rank into v_new_xp, v_new_rank;

    insert into public.notifications (member_id, title, detail, kind)
    values (
      v_sub.member_id,
      'Quest Approved! +' || (v_quest.xp + v_bonus) || ' XP',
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

revoke all on function public.review_quest_submission(uuid, text, text) from public, anon;
grant execute on function public.review_quest_submission(uuid, text, text) to authenticated;

-- 12. Seed starter milestones & enable full Guild Base Realtime
do $$
declare
  v_proj_meadow uuid;
  v_proj_optix uuid;
  t text;
  tables text[] := array[
    'posts', 'comments', 'post_reactions', 'poll_votes',
    'notifications', 'xp_transactions', 'project_tasks',
    'project_milestones', 'project_updates', 'project_comments',
    'project_members', 'quest_members', 'collaboration_invites', 'event_rsvps'
  ];
begin
  select id into v_proj_meadow from public.projects where slug = 'proj-meadow';
  if v_proj_meadow is not null and not exists (select 1 from public.project_milestones where project_id = v_proj_meadow) then
    insert into public.project_milestones (project_id, title, due_date, done) values
      (v_proj_meadow, 'Release interactive lantern garden prototype', 'Dec 18', true),
      (v_proj_meadow, 'Ship cross-border WebAudio firefly sync', 'Dec 30', false);
  end if;

  select id into v_proj_optix from public.projects where slug = 'proj-optix';
  if v_proj_optix is not null and not exists (select 1 from public.project_milestones where project_id = v_proj_optix) then
    insert into public.project_milestones (project_id, title, due_date, done) values
      (v_proj_optix, 'Complete QR peer handshake protocol', 'Dec 15', true),
      (v_proj_optix, 'Offline bundle transfer beta', 'Jan 10', false);
  end if;

  foreach t in array tables loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
