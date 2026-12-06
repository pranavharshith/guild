-- ============================================================================
-- Migration 017: Phase 1 & Phase 3 Identity, Provisioning & RLS Hardening
-- Preserves any existing Guildmaster & officer assignments in public.memberships.
-- Fixes:
--   1. Removes count/existence-based auto-Guildmaster privilege escalation.
--   2. Every public signup defaults strictly to 'member' + idempotent onboarding.
--   3. Removes XP-based automatic authorization (>= 1000 XP) for quest reviews.
--   4. Hardens SECURITY DEFINER search_path = '' and minimal EXECUTE grants.
-- ============================================================================

-- Ensure unique constraint on xp_transactions (member_id, source_type, source_id)
-- so welcome & achievement & quest XP cannot be duplicated on retries or races.
create unique index if not exists ux_xp_transactions_member_source
  on public.xp_transactions (member_id, source_type, source_id)
  where source_id is not null;

-- Immutable security audit log table (created early so bootstrap & triggers can log into it)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

drop policy if exists "Audit logs readable by officers only" on public.audit_logs;
create policy "Audit logs readable by officers only"
  on public.audit_logs for select
  to authenticated
  using (
    exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster', 'moderator')
    )
  );

-- ----------------------------------------------------------------------------
-- 1. Authoritative auth.users signup trigger: ALWAYS provisions role='member'.
-- Never derives administrative privilege from user count or user_metadata.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_guild_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
  v_raw_name := pg_catalog.regexp_replace(
    coalesce(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'username'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'user_name'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'preferred_username'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'name'), ''),
      'explorer_' || substr(replace(new.id::text, '-', ''), 1, 8)
    ),
    '\s+',
    ' ',
    'g'
  );
  if pg_catalog.char_length(v_raw_name) < 2 then
    v_raw_name := 'explorer_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  v_username := left(v_raw_name, 32);

  if exists (
    select 1 from public.profiles p
    where p.id <> new.id and lower(p.username) = lower(v_username)
  ) then
    v_username := left(v_raw_name, 25) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  v_country := coalesce(nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'country'), ''), 'Global');
  v_flag := coalesce(nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'flag'), ''), '🌍');
  v_avatar := coalesce(nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'avatar_id'), ''), 'pranav');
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

  -- Strictly idempotent provisioning; XP/level/rank initialized server-side only
  insert into public.profiles (
    id, username, display_name, country, flag, avatar_id,
    skills, interests, languages, is_public, xp, level, rank
  )
  values (
    new.id, v_username, v_username, v_country, v_flag, v_avatar,
    v_skills, v_interests, v_languages, v_is_public, 100, 1, 'Newcomer'
  )
  on conflict (id) do nothing;

  insert into public.profile_private (profile_id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (profile_id) do nothing;

  insert into public.memberships (profile_id, role)
  values (new.id, 'member')
  on conflict (profile_id) do nothing;

  insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
  values (new.id, 100, 'welcome', new.id::text, 'Joined Guild Base')
  on conflict (member_id, source_type, source_id) where source_id is not null do nothing;

  if exists (select 1 from public.achievements where id = 'first-spark') then
    insert into public.user_achievements (member_id, achievement_id)
    values (new.id, 'first-spark')
    on conflict do nothing;
  end if;

  begin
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
  exception when others then
    -- Notification delivery issues must never block auth.users signup
    null;
  end;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Idempotent fallback backfill RPC: also strictly defaults to 'member'.
-- ----------------------------------------------------------------------------
create or replace function public.ensure_guild_profile(
  p_username text default null,
  p_country text default null,
  p_flag text default null,
  p_avatar text default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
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
    -- Still guarantee membership row exists cleanly on conflict without elevating role
    insert into public.memberships (profile_id, role)
    values (v_uid, 'member')
    on conflict (profile_id) do nothing;
    return true;
  end if;

  select coalesce(u.email, ''), coalesce(u.raw_user_meta_data, '{}'::jsonb)
    into v_email, v_meta
  from auth.users u
  where u.id = v_uid;

  if not found then
    return false;
  end if;

  v_raw_name := pg_catalog.regexp_replace(
    coalesce(
      nullif(pg_catalog.btrim(p_username), ''),
      nullif(pg_catalog.btrim(v_meta ->> 'username'), ''),
      nullif(pg_catalog.btrim(v_meta ->> 'user_name'), ''),
      nullif(pg_catalog.btrim(v_meta ->> 'preferred_username'), ''),
      nullif(pg_catalog.btrim(v_meta ->> 'full_name'), ''),
      nullif(pg_catalog.btrim(v_meta ->> 'name'), ''),
      nullif(split_part(v_email, '@', 1), ''),
      'explorer_' || substr(replace(v_uid::text, '-', ''), 1, 6)
    ),
    '\s+',
    ' ',
    'g'
  );
  if pg_catalog.char_length(v_raw_name) < 2 then
    v_raw_name := 'explorer_' || substr(replace(v_uid::text, '-', ''), 1, 6);
  end if;
  v_username := left(v_raw_name, 32);

  if exists (
    select 1 from public.profiles p
    where p.id <> v_uid and lower(p.username) = lower(v_username)
  ) then
    v_username := left(v_raw_name, 25) || '_' || substr(replace(v_uid::text, '-', ''), 1, 6);
  end if;

  v_country := coalesce(nullif(pg_catalog.btrim(p_country), ''), nullif(pg_catalog.btrim(v_meta ->> 'country'), ''), 'Global');
  v_flag := coalesce(nullif(pg_catalog.btrim(p_flag), ''), nullif(pg_catalog.btrim(v_meta ->> 'flag'), ''), '🌍');
  v_avatar := coalesce(nullif(pg_catalog.btrim(p_avatar), ''), nullif(pg_catalog.btrim(v_meta ->> 'avatar_id'), ''), 'pranav');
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

  insert into public.profiles (
    id, username, display_name, country, flag, avatar_id,
    skills, interests, languages, is_public, xp, level, rank
  )
  values (
    v_uid, v_username, v_username, v_country, v_flag, v_avatar,
    v_skills, v_interests, v_languages, v_is_public, 100, 1, 'Newcomer'
  )
  on conflict (id) do nothing;

  insert into public.profile_private (profile_id, email)
  values (v_uid, v_email)
  on conflict (profile_id) do nothing;

  insert into public.memberships (profile_id, role)
  values (v_uid, 'member')
  on conflict (profile_id) do nothing;

  insert into public.xp_transactions (member_id, amount, source_type, source_id, description)
  values (v_uid, 100, 'welcome', v_uid::text, 'Joined Guild Base')
  on conflict (member_id, source_type, source_id) where source_id is not null do nothing;

  if exists (select 1 from public.achievements where id = 'first-spark') then
    insert into public.user_achievements (member_id, achievement_id)
    values (v_uid, 'first-spark')
    on conflict do nothing;
  end if;

  return true;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Trusted manual admin-only Guildmaster provisioning / break-glass procedure
-- ----------------------------------------------------------------------------
create or replace function public.provision_guildmaster(
  p_target_profile_id uuid,
  p_reason text default 'Trusted administrative provisioning'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
begin
  select username into v_username from public.profiles where id = p_target_profile_id;
  if v_username is null then
    raise exception 'Target profile does not exist';
  end if;

  insert into public.memberships (profile_id, role)
  values (p_target_profile_id, 'guildmaster')
  on conflict (profile_id) do update set role = 'guildmaster';

  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    null,
    'provision_guildmaster',
    'membership',
    p_target_profile_id::text,
    jsonb_build_object('username', v_username, 'reason', left(coalesce(p_reason, ''), 240))
  );

  return jsonb_build_object('ok', true, 'username', v_username, 'role', 'guildmaster');
end;
$$;

revoke all on function public.provision_guildmaster(uuid, text) from public, anon, authenticated;
grant execute on function public.provision_guildmaster(uuid, text) to postgres, service_role;

-- ----------------------------------------------------------------------------
-- 4. Remove automatic XP >= 1000 reviewer privilege from RLS policies
-- Reviewer permission comes ONLY from an appointed governance role.
-- ----------------------------------------------------------------------------
drop policy if exists "Submissions readable by author or reviewers" on public.submissions;
create policy "Submissions readable by author or reviewers"
  on public.submissions for select
  to authenticated
  using (
    (select auth.uid()) = member_id
    or exists (
      select 1 from public.memberships m
      where m.profile_id = (select auth.uid())
        and m.role in ('guildmaster', 'submaster', 'moderator', 'reviewer')
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Lock down search_path = '' on existing helpers & counts + revoke excess grants
-- ----------------------------------------------------------------------------
create or replace function public.compute_rank_for_xp(p_xp integer)
returns text
language sql
immutable
set search_path = ''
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

create or replace function public.get_event_rsvp_counts()
returns table (event_id uuid, confirmed_count bigint, waitlist_count bigint)
language sql
security definer
set search_path = ''
as $$
  select
    e.id as event_id,
    count(r.member_id) filter (where r.rsvp_status = 'Confirmed') as confirmed_count,
    count(r.member_id) filter (where r.rsvp_status = 'Waitlisted') as waitlist_count
  from public.events e
  left join public.event_rsvps r on r.event_id = e.id
  group by e.id;
$$;

create or replace function public.get_poll_vote_counts()
returns table (poll_id uuid, option_id uuid, vote_count bigint)
language sql
security definer
set search_path = ''
as $$
  select
    po.poll_id,
    po.id as option_id,
    count(pv.profile_id) as vote_count
  from public.poll_options po
  left join public.poll_votes pv on pv.option_id = po.id
  group by po.poll_id, po.id;
$$;

-- Tighten function execution privileges
revoke all on function public.ensure_guild_profile(text, text, text, text) from public, anon;
grant execute on function public.ensure_guild_profile(text, text, text, text) to authenticated;

revoke all on function public.handle_new_guild_user() from public, anon, authenticated;
grant execute on function public.handle_new_guild_user() to postgres, service_role;

revoke all on function public.guard_profile_xp_columns() from public, anon, authenticated;
revoke all on function public.guard_project_member_update() from public, anon, authenticated;
revoke all on function public.guard_quest_lifecycle_status() from public, anon, authenticated;
revoke all on function public.guard_event_rsvp_status() from public, anon, authenticated;
revoke all on function public.enforce_post_rate_limit() from public, anon, authenticated;
revoke all on function public.enforce_comment_rate_limit() from public, anon, authenticated;
revoke all on function public.enforce_report_rate_limit() from public, anon, authenticated;
