-- 012_auth_metadata_and_profile_sync.sql
-- Preserve signup skills/interests/languages/is_public across email confirmation and read OAuth metadata in ensure_guild_profile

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
    values (new.id, 100, 'welcome', new.id::text, 'Joined Guild Base & unlocked First Spark');
  end if;

  insert into public.user_achievements (member_id, achievement_id)
  values (new.id, 'first-spark')
  on conflict do nothing;

  if not exists (
    select 1 from public.notifications
    where member_id = new.id and kind = 'welcome'
  ) then
    insert into public.notifications (member_id, title, detail, kind)
    values (
      new.id,
      'Welcome aboard, ' || v_username || '!',
      'You earned +100 XP & the First Spark badge for joining Guild Base.',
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
    values (v_uid, 100, 'welcome', v_uid::text, 'Joined Guild Base & unlocked First Spark');
  end if;

  insert into public.user_achievements (member_id, achievement_id)
  values (v_uid, 'first-spark')
  on conflict do nothing;

  return true;
end;
$function$;

revoke all on function public.ensure_guild_profile(text, text, text, text) from public, anon;
grant execute on function public.ensure_guild_profile(text, text, text, text) to authenticated;
