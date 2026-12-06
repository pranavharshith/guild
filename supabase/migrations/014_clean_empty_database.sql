-- 014_clean_empty_database.sql
-- Clear all sample/seed/interaction rows so only clean Guild Base database structure remains,
-- and guard achievement inserts when achievements table is empty.

delete from public.reviews;
delete from public.submissions;
delete from public.quest_members;
delete from public.quests;
delete from public.project_comments;
delete from public.project_updates;
delete from public.project_milestones;
delete from public.project_tasks;
delete from public.project_members;
delete from public.projects;
delete from public.event_rsvps;
delete from public.events;
delete from public.post_reactions;
delete from public.comments;
delete from public.posts;
delete from public.poll_votes;
delete from public.poll_options;
delete from public.polls;
delete from public.collaboration_invites;
delete from public.notifications;
delete from public.xp_transactions;
delete from public.user_achievements;
delete from public.achievements;
delete from public.reports;
delete from public.memberships;
delete from public.profile_private;
delete from public.profiles;

alter table public.projects alter column image_url set default './images/projects-banner.jpg';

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
begin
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
  values (new.id, 'member')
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
      'Welcome aboard, ' || v_username || '!',
      'You earned +100 XP for joining Guild Base.',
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
begin
  if v_uid is null then
    return false;
  end if;

  if exists (select 1 from public.profiles where id = v_uid) then
    return true;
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
  values (v_uid, 'member')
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
