-- ============================================================================
-- Migration 022: Align guard_profile_xp_columns with real created_at column
-- ============================================================================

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
       or new.created_at is distinct from old.created_at then
      raise exception 'Protected profile fields (id, username, created_at, xp, level, rank) cannot be modified directly';
    end if;
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function public.guard_profile_xp_columns() from public, anon, authenticated;
