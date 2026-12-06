-- 015_ranks_roles_mentions_and_forums.sql
-- Hierarchical Guild Governance Roles (guildmaster, submaster, moderator, reviewer, member),
-- Rank/Role-gated Announcements & Events, @username Mentions, and Post Pinning.

-- 1. Upgrade memberships role constraint to support Guildmaster hierarchy
update public.memberships set role = 'guildmaster' where role = 'council';

alter table public.memberships drop constraint if exists memberships_role_check;
alter table public.memberships
  add constraint memberships_role_check
  check (role in ('guildmaster', 'submaster', 'moderator', 'reviewer', 'member'));

-- Publicly expose only role membership status (zero PII: only id, profile_id, role, joined_at)
-- so UI badges and mention cards show Guildmaster / Submaster / Moderator / Reviewer roles cleanly.
drop policy if exists "Memberships readable by owner or reviewers" on public.memberships;
drop policy if exists "Memberships public roles readable" on public.memberships;
create policy "Memberships public roles readable" on public.memberships
  for select to anon, authenticated
  using (true);

-- 2. Forum columns for distinct Discussions, Announcements & Introductions + @mentions
alter table public.posts add column if not exists title text;
alter table public.posts drop constraint if exists posts_title_len_check;
alter table public.posts
  add constraint posts_title_len_check
  check (title is null or char_length(title) <= 140);

alter table public.posts add column if not exists mentions text[] not null default '{}';
alter table public.comments add column if not exists mentions text[] not null default '{}';

create index if not exists idx_posts_pinned_created on public.posts(tab, pinned desc, created_at desc);

-- 3. Role-gated RLS for Announcements, Events, Submissions, and Reports
drop policy if exists "Authenticated users create posts" on public.posts;
create policy "Authenticated users create posts" on public.posts
  for insert to authenticated
  with check (
    (select auth.uid()) = author_id
    and (
      tab <> 'Announcements'
      or exists (
        select 1 from public.memberships m
        where m.profile_id = (select auth.uid())
          and m.role in ('guildmaster', 'submaster', 'moderator')
      )
    )
  );

drop policy if exists "Submissions readable by author or reviewers" on public.submissions;
create policy "Submissions readable by author or reviewers" on public.submissions
  for select to authenticated
  using (
    (select auth.uid()) = member_id
    or exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster', 'moderator', 'reviewer')
    )
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.xp >= 1000
    )
  );

drop policy if exists "Moderators view reports" on public.reports;
create policy "Moderators view reports" on public.reports
  for select to authenticated
  using (
    (select auth.uid()) = reporter_id
    or exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster', 'moderator')
    )
  );

drop policy if exists "Guild officers create events" on public.events;
create policy "Guild officers create events" on public.events
  for insert to authenticated
  with check (
    exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster')
    )
  );

-- 4. Founding Guildmaster assignment + safe signup triggers
create or replace function public.handle_new_guild_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_raw_name text;
  v_username text;
  v_country text;
  v_flag text;
  v_avatar text;
  v_skills text[];
  v_interests text[];
  v_languages text[];
  v_is_public boolean;
  v_assigned_role text := 'member';
begin
  perform pg_advisory_xact_lock(hashtext('guildmaster_bootstrap'));

  if not exists (select 1 from public.memberships where role = 'guildmaster') then
    v_assigned_role := 'guildmaster';
  end if;

  v_raw_name := regexp_replace(
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'preferred_username'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      'explorer_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    '\s+',
    ' ',
    'g'
  );
  if char_length(v_raw_name) < 2 then
    v_raw_name := 'explorer_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  v_username := left(v_raw_name, 32);

  if exists (select 1 from public.profiles p where p.id <> new.id and lower(p.username) = lower(v_username)) then
    v_username := left(v_raw_name, 25) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  v_country := coalesce(nullif(trim(new.raw_user_meta_data ->> 'country'), ''), 'Global');
  v_flag := coalesce(nullif(trim(new.raw_user_meta_data ->> 'flag'), ''), '🌍');
  v_avatar := coalesce(nullif(trim(new.raw_user_meta_data ->> 'avatar_id'), ''), 'pranav');
  v_is_public := coalesce((new.raw_user_meta_data ->> 'is_public')::boolean, true);

  if jsonb_typeof(new.raw_user_meta_data -> 'skills') = 'array' then
    select coalesce(array_agg(elem), '{}') into v_skills
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'skills') as elem;
  else
    v_skills := '{}';
  end if;

  if jsonb_typeof(new.raw_user_meta_data -> 'interests') = 'array' then
    select coalesce(array_agg(elem), '{}') into v_interests
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'interests') as elem;
  else
    v_interests := '{}';
  end if;

  if jsonb_typeof(new.raw_user_meta_data -> 'languages') = 'array' then
    select coalesce(array_agg(elem), '{English}') into v_languages
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'languages') as elem;
  else
    v_languages := '{English}';
  end if;

  insert into public.profiles (id, username, display_name, country, flag, avatar_id, skills, interests, languages, is_public, xp, level, rank)
  values (new.id, v_username, v_username, v_country, v_flag, v_avatar, v_skills, v_interests, v_languages, v_is_public, 100, 1, 'Newcomer')
  on conflict (id) do nothing;

  insert into public.profile_private (profile_id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (profile_id) do nothing;

  insert into public.memberships (profile_id, role)
  values (new.id, v_assigned_role)
  on conflict (profile_id) do nothing;

  if not exists (
    select 1 from public.xp_transactions
    where member_id = new.id and source_type = 'welcome' and source_id = new.id::text
  ) then
    insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
    values (new.id, 100, 'welcome', new.id::text, 'Joined Guild Base');
  end if;

  if exists (select 1 from public.achievements where id = 'first-spark') then
    insert into public.user_achievements (member_id, achievement_id)
    values (new.id, 'first-spark')
    on conflict do nothing;
  end if;

  if not exists (
    select 1 from public.notifications
    where member_id = new.id and kind = 'welcome'
  ) then
    insert into public.notifications (member_id, title, detail, kind)
    values (
      new.id,
      case when v_assigned_role = 'guildmaster'
        then 'Founded Guild Base as Guildmaster!'
        else 'Welcome aboard, ' || v_username || '!'
      end,
      case when v_assigned_role = 'guildmaster'
        then 'You are the founding Guildmaster (+100 XP) with governance, announcements, and event powers.'
        else 'You earned +100 XP for joining Guild Base.'
      end,
      'welcome'
    );
  end if;

  return new;
end;
$function$;

create or replace function public.ensure_guild_profile(
  p_username text default null,
  p_country text default null,
  p_flag text default null,
  p_avatar text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_uid uuid := auth.uid();
  v_email text := '';
  v_meta jsonb := '{}'::jsonb;
  v_raw_name text;
  v_username text;
  v_country text;
  v_flag text;
  v_avatar text;
  v_skills text[];
  v_interests text[];
  v_languages text[];
  v_is_public boolean;
  v_assigned_role text := 'member';
begin
  if v_uid is null then
    return false;
  end if;

  if exists (select 1 from public.profiles where id = v_uid) then
    return true;
  end if;

  perform pg_advisory_xact_lock(hashtext('guildmaster_bootstrap'));
  if not exists (select 1 from public.memberships where role = 'guildmaster') then
    v_assigned_role := 'guildmaster';
  end if;

  select coalesce(u.email, ''), coalesce(u.raw_user_meta_data, '{}'::jsonb)
    into v_email, v_meta
  from auth.users u
  where u.id = v_uid;

  v_raw_name := regexp_replace(
    coalesce(
      nullif(trim(p_username), ''),
      nullif(trim(v_meta ->> 'username'), ''),
      nullif(trim(v_meta ->> 'user_name'), ''),
      nullif(trim(v_meta ->> 'preferred_username'), ''),
      nullif(trim(v_meta ->> 'full_name'), ''),
      nullif(trim(v_meta ->> 'name'), ''),
      nullif(split_part(v_email, '@', 1), ''),
      'explorer_' || substr(replace(v_uid::text, '-', ''), 1, 6)
    ),
    '\s+',
    ' ',
    'g'
  );
  if char_length(v_raw_name) < 2 then
    v_raw_name := 'explorer_' || substr(replace(v_uid::text, '-', ''), 1, 6);
  end if;
  v_username := left(v_raw_name, 32);

  if exists (select 1 from public.profiles p where p.id <> v_uid and lower(p.username) = lower(v_username)) then
    v_username := left(v_raw_name, 25) || '_' || substr(replace(v_uid::text, '-', ''), 1, 6);
  end if;

  v_country := coalesce(nullif(trim(p_country), ''), nullif(trim(v_meta ->> 'country'), ''), 'Global');
  v_flag := coalesce(nullif(trim(p_flag), ''), nullif(trim(v_meta ->> 'flag'), ''), '🌍');
  v_avatar := coalesce(nullif(trim(p_avatar), ''), nullif(trim(v_meta ->> 'avatar_id'), ''), 'pranav');
  v_is_public := coalesce((v_meta ->> 'is_public')::boolean, true);

  if jsonb_typeof(v_meta -> 'skills') = 'array' then
    select coalesce(array_agg(elem), '{}') into v_skills
    from jsonb_array_elements_text(v_meta -> 'skills') as elem;
  else
    v_skills := '{}';
  end if;

  if jsonb_typeof(v_meta -> 'interests') = 'array' then
    select coalesce(array_agg(elem), '{}') into v_interests
    from jsonb_array_elements_text(v_meta -> 'interests') as elem;
  else
    v_interests := '{}';
  end if;

  if jsonb_typeof(v_meta -> 'languages') = 'array' then
    select coalesce(array_agg(elem), '{English}') into v_languages
    from jsonb_array_elements_text(v_meta -> 'languages') as elem;
  else
    v_languages := '{English}';
  end if;

  insert into public.profiles (id, username, display_name, country, flag, avatar_id, skills, interests, languages, is_public, xp, level, rank)
  values (v_uid, v_username, v_username, v_country, v_flag, v_avatar, v_skills, v_interests, v_languages, v_is_public, 100, 1, 'Newcomer')
  on conflict (id) do nothing;

  insert into public.profile_private (profile_id, email)
  values (v_uid, v_email)
  on conflict (profile_id) do nothing;

  insert into public.memberships (profile_id, role)
  values (v_uid, v_assigned_role)
  on conflict (profile_id) do nothing;

  if not exists (
    select 1 from public.xp_transactions
    where member_id = v_uid and source_type = 'welcome' and source_id = v_uid::text
  ) then
    insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
    values (v_uid, 100, 'welcome', v_uid::text, 'Joined Guild Base');
  end if;

  if exists (select 1 from public.achievements where id = 'first-spark') then
    insert into public.user_achievements (member_id, achievement_id)
    values (v_uid, 'first-spark')
    on conflict do nothing;
  end if;

  return true;
end;
$function$;

-- 5. Updated role-aware RPCs for moderation, quest review, pinning, governance & mentions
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
    where profile_id = v_mod and role in ('guildmaster', 'submaster', 'moderator')
  ) then
    raise exception 'Moderator, Submaster, or Guildmaster permissions required';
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
    where profile_id = v_mod and role in ('guildmaster', 'submaster', 'moderator')
  ) then
    raise exception 'Moderator, Submaster, or Guildmaster permissions required';
  end if;

  delete from public.posts where id = p_post_id;
  if not found then
    raise exception 'Post not found';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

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
    where profile_id = v_reviewer and role in ('guildmaster', 'submaster', 'moderator', 'reviewer')
  ) and not exists (
    select 1 from public.profiles
    where id = v_reviewer and xp >= 1000
  ) then
    raise exception 'Reviewer role or Contributor rank (1,000+ XP) required';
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

    if v_quest.duration_label in ('48 Hours', '7 Days')
       and exists (select 1 from public.achievements where id = '48h-sprinter')
       and not exists (select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = '48h-sprinter') then
      insert into public.user_achievements (member_id, achievement_id) values (v_sub.member_id, '48h-sprinter') on conflict do nothing;
      insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
      values (v_sub.member_id, 150, 'achievement', '48h-sprinter', 'Unlocked badge: 48h Sprinter');
      v_bonus := v_bonus + 150;
    end if;

    select count(*) into v_completed_count
    from public.quest_members
    where member_id = v_sub.member_id and lifecycle_status = 'Completed';

    if v_completed_count >= 3
       and exists (select 1 from public.achievements where id = 'open-builder')
       and not exists (select 1 from public.user_achievements where member_id = v_sub.member_id and achievement_id = 'open-builder') then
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

-- 6. Toggle post pin (Guildmaster, Submaster, Moderator)
create or replace function public.toggle_pin_post(p_post_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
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

  return v_next;
end;
$$;

revoke all on function public.toggle_pin_post(uuid) from public, anon;
grant execute on function public.toggle_pin_post(uuid) to authenticated;

-- 7. Hierarchical Role Governance RPC (Guildmaster & Submaster)
create or replace function public.set_guild_member_role(
  p_target_profile_id uuid,
  p_new_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public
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

  if p_new_role not in ('guildmaster', 'submaster', 'moderator', 'reviewer', 'member') then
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
  where m.profile_id = p_target_profile_id;

  if v_target_role is null then
    raise exception 'Target member not found';
  end if;

  if v_actor_role = 'submaster' then
    if v_target_role in ('guildmaster', 'submaster') or p_new_role in ('guildmaster', 'submaster') then
      raise exception 'Submasters can only manage Moderator, Reviewer, and Member roles';
    end if;
  end if;

  if p_new_role = 'guildmaster' then
    if v_actor_role <> 'guildmaster' then
      raise exception 'Only the Guildmaster can transfer Guildmastership';
    end if;
    update public.memberships set role = 'submaster' where profile_id = v_actor;
  end if;

  update public.memberships set role = p_new_role where profile_id = p_target_profile_id;

  insert into public.notifications (member_id, title, detail, kind)
  values (
    p_target_profile_id,
    'Guild Role Updated: ' || initcap(p_new_role),
    'Your Guild governance role is now ' || initcap(p_new_role) || '.',
    'rank'
  );

  return jsonb_build_object('ok', true, 'username', v_target_username, 'role', p_new_role);
end;
$$;

revoke all on function public.set_guild_member_role(uuid, text) from public, anon;
grant execute on function public.set_guild_member_role(uuid, text) to authenticated;

-- 8. Mention Notification RPC (creates notifications cleanly for tagged @usernames)
create or replace function public.notify_post_mentions(
  p_target_usernames text[],
  p_context text,
  p_tab text default 'Discussions'
)
returns integer
language plpgsql
security definer
set search_path = public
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
          select distinct lower(trim(u))
          from unnest(p_target_usernames) as u
          where trim(u) <> ''
          limit 5
        )
      )
    limit 5
  loop
    insert into public.notifications (member_id, title, detail, kind)
    values (
      v_target.id,
      '@' || v_actor_name || ' mentioned you in ' || coalesce(nullif(trim(p_tab), ''), 'Guild Hall'),
      left(coalesce(trim(p_context), 'Tagged you in a guild thread.'), 180),
      'quest'
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.notify_post_mentions(text[], text, text) from public, anon;
grant execute on function public.notify_post_mentions(text[], text, text) to authenticated;
