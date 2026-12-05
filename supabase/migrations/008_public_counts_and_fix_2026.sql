-- GUILD BASE — 008 Fix Buildathon 2026 title and provide safe real aggregate event RSVP counts

update public.events
set title = 'Buildathon 2026'
where slug = 'evt-buildathon' and title = 'Buildathon 2025';

-- Safe aggregate-only RPC so public UI displays real RSVP/waitlist counts without exposing individual attendees
create or replace function public.get_event_rsvp_counts()
returns table (
  event_id uuid,
  confirmed_count bigint,
  waitlist_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    e.id as event_id,
    count(r.member_id) filter (where r.rsvp_status = 'Confirmed') as confirmed_count,
    count(r.member_id) filter (where r.rsvp_status = 'Waitlisted') as waitlist_count
  from public.events e
  left join public.event_rsvps r on r.event_id = e.id
  group by e.id;
$$;

revoke all on function public.get_event_rsvp_counts() from public;
grant execute on function public.get_event_rsvp_counts() to anon, authenticated;
