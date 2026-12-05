-- GUILD BASE — 007 Guard triggers MUST be SECURITY INVOKER so current_user reflects the caller
-- Direct PostgREST client calls run as 'authenticated'/'anon'; server RPCs (SECURITY DEFINER) run as 'postgres'.

create or replace function public.guard_profile_xp_columns()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.xp := old.xp;
    new.level := old.level;
    new.rank := old.rank;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.guard_event_rsvp_status()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.rsvp_status := old.rsvp_status;
  end if;
  return new;
end;
$$;

create or replace function public.guard_quest_lifecycle_status()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and new.lifecycle_status = 'Completed'
     and old.lifecycle_status <> 'Completed' then
    raise exception 'Completed status requires verified submission approval';
  end if;
  return new;
end;
$$;
