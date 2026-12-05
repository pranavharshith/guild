-- GUILD BASE — 003 Eliminate Duplicate Permissive Policies & Lock Down Anon RPC Execution
drop policy if exists "Users manage own reactions" on public.post_reactions;
create policy "Users add own reactions" on public.post_reactions
  for insert to authenticated with check ((select auth.uid()) = profile_id);
create policy "Users remove own reactions" on public.post_reactions
  for delete to authenticated using ((select auth.uid()) = profile_id);

drop policy if exists "Users cast/change own vote" on public.poll_votes;
create policy "Users cast own vote" on public.poll_votes
  for insert to authenticated with check ((select auth.uid()) = profile_id);
create policy "Users update own vote" on public.poll_votes
  for update to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);
create policy "Users delete own vote" on public.poll_votes
  for delete to authenticated using ((select auth.uid()) = profile_id);

drop policy if exists "Accepted team members manage tasks" on public.project_tasks;
create policy "Accepted team members insert tasks" on public.project_tasks
  for insert to authenticated
  with check (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_tasks.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );
create policy "Accepted team members update tasks" on public.project_tasks
  for update to authenticated
  using (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_tasks.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  )
  with check (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_tasks.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );
create policy "Accepted team members delete tasks" on public.project_tasks
  for delete to authenticated
  using (
    exists (
      select 1 from public.project_members pm
      where pm.project_id = project_tasks.project_id
        and pm.member_id = (select auth.uid())
        and pm.application_status = 'Accepted'
    )
  );

revoke execute on function public.claim_quest_slot(uuid) from anon, public;
grant execute on function public.claim_quest_slot(uuid) to authenticated;

revoke execute on function public.review_quest_submission(uuid, text, text) from anon, public;
grant execute on function public.review_quest_submission(uuid, text, text) to authenticated;

revoke execute on function public.rsvp_event(uuid) from anon, public;
grant execute on function public.rsvp_event(uuid) to authenticated;

revoke execute on function public.guard_profile_xp_columns() from anon, public;
