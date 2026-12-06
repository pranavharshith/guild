-- ============================================================================
-- Migration 020: Atomic Idempotent Post Reaction Toggle
-- Uses SECURITY INVOKER so RLS on public.post_reactions remains enforced
-- while eliminating double-click / stale-state post_reactions_pkey conflicts.
-- ============================================================================

create or replace function public.toggle_post_reaction(
  p_post_id uuid,
  p_emoji text
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_emoji text := pg_catalog.btrim(coalesce(p_emoji, ''));
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if v_emoji = '' or pg_catalog.char_length(v_emoji) > 16 then
    raise exception 'Invalid reaction emoji';
  end if;

  delete from public.post_reactions
  where post_id = p_post_id
    and profile_id = v_uid
    and emoji = v_emoji;

  if found then
    return jsonb_build_object('reacted', false, 'emoji', v_emoji);
  end if;

  insert into public.post_reactions (post_id, profile_id, emoji)
  values (p_post_id, v_uid, v_emoji)
  on conflict (post_id, profile_id, emoji) do nothing;

  return jsonb_build_object('reacted', true, 'emoji', v_emoji);
end;
$$;

revoke all on function public.toggle_post_reaction(uuid, text) from public, anon;
grant execute on function public.toggle_post_reaction(uuid, text) to authenticated;
