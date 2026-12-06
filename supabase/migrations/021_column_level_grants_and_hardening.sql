-- ============================================================================
-- Migration 021: Column-Level PostgreSQL Privilege Hardening & Strict Triggers
-- Closes blanket UPDATE grants across profiles, quest_members, submissions,
-- event_rsvps, and project_members so protected columns fail immediately with
-- SQLSTATE 42501 (permission denied) even before triggers evaluate.
-- Also sets search_path = '' across all remaining public trigger helpers.
-- ============================================================================

-- 1. Profiles: ONLY allow safe user-editable columns to be updated by clients
revoke update on table public.profiles from public, anon, authenticated;
grant update (
  display_name,
  country,
  flag,
  avatar_id,
  bio,
  skills,
  interests,
  languages,
  available_for_team,
  is_public,
  open_table_opted_in,
  updated_at
) on table public.profiles to authenticated;

create or replace function public.guard_profile_xp_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.xp is distinct from old.xp
       or new.level is distinct from old.level
       or new.rank is distinct from old.rank
       or new.username is distinct from old.username
       or new.id is distinct from old.id
       or new.joined_date is distinct from old.joined_date then
      raise exception 'Protected profile fields (id, username, joined_date, xp, level, rank) cannot be modified directly';
    end if;
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.guard_profile_xp_columns() from public, anon, authenticated;

-- 2. Event RSVPs: clients may toggle reminders ONLY (never rsvp_status or timestamps)
revoke update on table public.event_rsvps from public, anon, authenticated;
grant update (reminder_enabled) on table public.event_rsvps to authenticated;

create or replace function public.guard_event_rsvp_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.rsvp_status is distinct from old.rsvp_status
       or new.event_id is distinct from old.event_id
       or new.member_id is distinct from old.member_id then
      raise exception 'Event RSVP status is managed atomically by rsvp_event()';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_event_rsvp_status() from public, anon, authenticated;

-- 3. Quest members: clients may update lifecycle_status / saved ONLY
revoke update on table public.quest_members from public, anon, authenticated;
grant update (lifecycle_status, saved) on table public.quest_members to authenticated;

-- 4. Submissions: clients may update notes, evidence_url, and resubmission status ONLY
revoke update on table public.submissions from public, anon, authenticated;
grant update (notes, evidence_url, status) on table public.submissions to authenticated;

-- 5. Project members: owners may update application_status / role ONLY
revoke update on table public.project_members from public, anon, authenticated;
grant update (application_status, role) on table public.project_members to authenticated;

create or replace function public.guard_project_member_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.project_id is distinct from old.project_id
       or new.member_id is distinct from old.member_id then
      raise exception 'Project membership keys cannot be altered';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_project_member_update() from public, anon, authenticated;

-- 6. Harden remaining rate-limit trigger functions to search_path = ''
create or replace function public.enforce_post_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.posts
    where author_id = new.author_id
      and created_at > pg_catalog.now() - interval '5 minutes';
    if v_recent >= 5 then
      raise exception 'Rate limit exceeded: please wait a moment before posting again.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.enforce_comment_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.comments
    where author_id = new.author_id
      and created_at > pg_catalog.now() - interval '2 minutes';
    if v_recent >= 10 then
      raise exception 'Rate limit exceeded: please wait a moment before replying again.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.enforce_report_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_recent integer;
begin
  if current_user = 'authenticated' then
    select count(*) into v_recent
    from public.reports
    where reporter_id = new.reporter_id
      and created_at > pg_catalog.now() - interval '10 minutes';
    if v_recent >= 5 then
      raise exception 'Rate limit exceeded: too many reports submitted recently.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_post_rate_limit() from public, anon, authenticated;
revoke all on function public.enforce_comment_rate_limit() from public, anon, authenticated;
revoke all on function public.enforce_report_rate_limit() from public, anon, authenticated;
