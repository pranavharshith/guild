# GUILD BASE — A Home for People Across the World

A modern global guild headquarters: part community, part social hub, part collaborative playground. Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Supabase** in a warm neo-brutalist adventure theme.

> **Nobody needs to be invited. Nobody needs to belong to a particular country, game or profession. You join because you want to be part of something.**

## Features & Architecture

- **01 — Home (`/#/`)**: Live community aggregates, Global Activity Pulse ticker, featured quests, *Built by the Guild* project showcase, interactive Global Hub Map, and Great Guild Mission tracker.
- **02 — Guild Hall (`/#/guild-hall`)**: Pinned announcements, paginated Discussions & Introductions, emoji reactions, threaded replies, moderation reporting, Live Activity stream, and live Guild Polls.
- **03 — Quest Board (`/#/quests`)**: Full 6-stage quest lifecycle (`Open → Joined → In Progress → Submitted → Reviewed → Completed`), slot capacity limits & deadlines, evidence submissions, Peer Review Queue, and **Propose a Quest**.
- **04 — Projects (`/#/projects`)**: GitHub repository integration, interactive task board, milestones & progress updates, collaborator applications (`Apply with Role & Pitch` + `Accept/Decline`), and team discussion.
- **05 — Events (`/#/events`)**: UTC-backed scheduling with preserved IANA timezones and local conversion, capacity + automatic waitlist, `.ics` calendar download, and event reminders.
- **06 — Member Directory (`/#/members`)**: **Cross-Border Collaborator Matching Engine**, **The Open Table** weekly 1:1 global chat pairing, **Guild Passport** portfolio modal, and search/filtering by country, skills, languages, and team availability.
- **07 — Ranks & Achievements (`/#/ranks`)**: Contribution-based 6-tier progression (`Newcomer` → `Guild Legend`), verified **XP Contribution Ledger**, Achievement Badges, and **The Hall of Fame**.
- **08 — Join the Guild (`/#/join`)**: Progressive 2-step onboarding with optional privacy controls (emails are never publicly exposed).
- **09 — My Base (`/#/my-base`)**: Daily *"What To Do Next"* cards, **Guild Passport** portfolio tab, active quests/teams/events, notifications, profile editor, and live Supabase backend connector.

## Backend Setup (Supabase + GitHub Pages)

The frontend runs cleanly in **Local Demo Mode** out of the box and connects directly to **Supabase** (Auth, PostgreSQL, RLS, Atomic RPCs, Realtime, Edge Functions) when configured:

1. Create a free project on [Supabase](https://supabase.com/).
2. Run the SQL files in `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_rpc_and_triggers.sql`, and `supabase/seed.sql` in your Supabase SQL Editor.
3. Optional: Deploy the trusted review Edge Function (`supabase/functions/award-quest-xp/index.ts`).
4. Copy `.env.example` to `.env.local` (or set `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` in GitHub Repository Secrets, or connect directly inside **My Base → Settings**).

> **Security:** Never place a Supabase `service_role` key in frontend code. Only use the publishable `anon` key; all XP awards, quest slot claims, and private fields are protected by Postgres RLS and `SECURITY DEFINER` RPCs.

## Development & Testing

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # TypeScript typecheck
npm test         # Run Vitest unit tests
npm run build    # Production bundle
```
