-- Run this once in Supabase Dashboard -> SQL Editor (hjlqpkpehoxfjhfujjvz)
-- to permanently drop all legacy tables, functions, and stale 2026-07 / 2026-08 auth rows
-- left over from the earlier unrelated app in this Supabase project.

begin;

drop table if exists public.player_reports cascade;
drop table if exists public.cut_resources cascade;
drop table if exists public.crafted_items cascade;
drop table if exists public.world_tree_donors cascade;
drop table if exists public.world_tree cascade;
drop table if exists public.friend_requests cascade;
drop table if exists public.friends cascade;
drop table if exists public.plots cascade;
drop table if exists public.rocks cascade;
drop table if exists public.trees cascade;
drop table if exists public.players cascade;

drop function if exists public.accept_friend_request(uuid) cascade;
drop function if exists public.admin_set_ban(uuid, boolean, text) cascade;
drop function if exists public.as_i32(bigint) cascade;
drop function if exists public.broadcast_chunk_event(text, real, real, jsonb) cascade;
drop function if exists public.buy_cosmetic(text, text, text) cascade;
drop function if exists public.buy_custom_plot(uuid, smallint, real, real, real, real) cascade;
drop function if exists public.check_chat_rate_limit() cascade;
drop function if exists public.check_name_available(text) cascade;
drop function if exists public.check_rate_limit() cascade;
drop function if exists public.check_region_chat(text) cascade;
drop function if exists public.check_tree_limit() cascade;
drop function if exists public.claim_daily_bonus() cascade;
drop function if exists public.claim_offline_gold() cascade;
drop function if exists public.cut_procedural_resource(text, text, text) cascade;
drop function if exists public.cut_tree(uuid) cascade;
drop function if exists public.decline_friend_request(uuid) cascade;
drop function if exists public.discover_landmark(text) cascade;
drop function if exists public.donate_to_world_tree(integer) cascade;
drop function if exists public.dye_tree(uuid, text, integer) cascade;
drop function if exists public.enforce_clean_player_name() cascade;
drop function if exists public.ensure_profile(text, text) cascade;
drop function if exists public.get_nearby_world(integer, integer) cascade;
drop function if exists public.get_player_profile(uuid) cascade;
drop function if exists public.get_social_data() cascade;
drop function if exists public.growth_seconds(integer) cascade;
drop function if exists public.imul32(integer, integer) cascade;
drop function if exists public.mulberry32_next(integer) cascade;
drop function if exists public.name_contains_profanity(text) cascade;
drop function if exists public.place_crafted_item(uuid, text, real, real, real, integer, integer) cascade;
drop function if exists public.place_rock(uuid, real, real, real, smallint, real, real, real, smallint) cascade;
drop function if exists public.plant_spell_level(integer) cascade;
drop function if exists public.plant_tree(uuid, real, real, smallint, smallint, real) cascade;
drop function if exists public.plant_tree(uuid, integer, integer, real, real, smallint, real) cascade;
drop function if exists public.procedural_chunk_count(text, text) cascade;
drop function if exists public.prune_far_abandoned(integer) cascade;
drop function if exists public.release_overgrown_item(uuid, text) cascade;
drop function if exists public.remove_crafted_item(uuid) cascade;
drop function if exists public.remove_rock(uuid) cascade;
drop function if exists public.report_player(uuid, text, text) cascade;
drop function if exists public.require_near(real, real, real) cascade;
drop function if exists public.sanitize_chat(text) cascade;
drop function if exists public.send_friend_request(uuid) cascade;
drop function if exists public.send_friend_request_by_name(text) cascade;
drop function if exists public.send_region_chat(text) cascade;
drop function if exists public.send_world_chat(text) cascade;
drop function if exists public.set_spawn(real, real) cascade;
drop function if exists public.teleport_to_landmark(text) cascade;
drop function if exists public.toggle_block(uuid) cascade;
drop function if exists public.unfriend(uuid) cascade;
drop function if exists public.update_position(real, real) cascade;
drop function if exists public.update_profile(text, text, text, text, text, text) cascade;
drop function if exists public.water_tree(uuid) cascade;
drop function if exists public.zone_at(real, real) cascade;

-- Remove stale pre-Guild-Base 2026-07 / 2026-08 auth accounts
delete from auth.users
where created_at < '2026-12-01'::timestamptz;

commit;
