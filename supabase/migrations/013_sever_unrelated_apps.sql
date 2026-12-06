-- 013_sever_unrelated_apps.sql
-- Isolate legacy unrelated tables/functions out of public schema and remove legacy slug/image references

create schema if not exists legacy_archive;
revoke all on schema legacy_archive from public, anon, authenticated;

alter table if exists public.player_reports set schema legacy_archive;
alter table if exists public.cut_resources set schema legacy_archive;
alter table if exists public.crafted_items set schema legacy_archive;
alter table if exists public.world_tree_donors set schema legacy_archive;
alter table if exists public.world_tree set schema legacy_archive;
alter table if exists public.friend_requests set schema legacy_archive;
alter table if exists public.friends set schema legacy_archive;
alter table if exists public.plots set schema legacy_archive;
alter table if exists public.rocks set schema legacy_archive;
alter table if exists public.trees set schema legacy_archive;
alter table if exists public.players set schema legacy_archive;

do $$
declare
  r record;
  legacy_funcs text[] := array[
    'accept_friend_request','admin_set_ban','as_i32','broadcast_chunk_event',
    'buy_cosmetic','buy_custom_plot','check_chat_rate_limit','check_name_available',
    'check_rate_limit','check_region_chat','check_tree_limit','claim_daily_bonus',
    'claim_offline_gold','cut_procedural_resource','cut_tree','decline_friend_request',
    'discover_landmark','donate_to_world_tree','dye_tree','enforce_clean_player_name',
    'ensure_profile','get_nearby_world','get_player_profile','get_social_data',
    'growth_seconds','imul32','mulberry32_next','name_contains_profanity',
    'place_crafted_item','place_rock','plant_spell_level','plant_tree',
    'procedural_chunk_count','prune_far_abandoned','release_overgrown_item',
    'remove_crafted_item','remove_rock','report_player','require_near',
    'sanitize_chat','send_friend_request','send_friend_request_by_name',
    'send_region_chat','send_world_chat','set_spawn','teleport_to_landmark',
    'toggle_block','unfriend','update_position','update_profile','water_tree','zone_at'
  ];
begin
  for r in
    select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(legacy_funcs)
  loop
    execute format('revoke all on function %I.%I(%s) from public, anon, authenticated', r.nspname, r.proname, r.args);
    execute format('alter function %I.%I(%s) set schema legacy_archive', r.nspname, r.proname, r.args);
  end loop;
end $$;

delete from auth.users where email is null and created_at < '2026-12-01'::timestamptz;

alter table public.projects alter column image_url set default './images/project-solstice.jpg';

update public.projects
set slug = 'proj-solstice',
    image_url = './images/project-solstice.jpg',
    github_url = null,
    demo_url = null
where slug = 'proj-meadow';

update public.projects
set github_url = null,
    demo_url = null
where slug in ('proj-optix', 'proj-interconnect', 'proj-creature');

update public.events
set host_name = 'Guild Council'
where host_name in ('LunaRaven', 'Zenith & Guild Council', 'SakuraDev', 'Meera');
