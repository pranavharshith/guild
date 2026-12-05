-- GUILD BASE — 005 Protect event_rsvps.rsvp_status and quest_members.lifecycle_status from direct client bypass
create or replace function public.guard_event_rsvp_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) = 'authenticated' then
    new.rsvp_status := old.rsvp_status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_event_rsvp_status on public.event_rsvps;
create trigger trg_guard_event_rsvp_status
  before update on public.event_rsvps
  for each row execute function public.guard_event_rsvp_status();

revoke execute on function public.guard_event_rsvp_status() from anon, authenticated, public;

create or replace function public.guard_quest_lifecycle_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) = 'authenticated' and new.lifecycle_status = 'Completed' and old.lifecycle_status <> 'Completed' then
    raise exception 'Completed status requires verified submission approval';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_quest_lifecycle on public.quest_members;
create trigger trg_guard_quest_lifecycle
  before update on public.quest_members
  for each row execute function public.guard_quest_lifecycle_status();

revoke execute on function public.guard_quest_lifecycle_status() from anon, authenticated, public;
