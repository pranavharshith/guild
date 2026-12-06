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
- **08 — Join the Guild (`/#/join`)**: Real Supabase Auth registration and sign-in protected by Cloudflare Turnstile, 12+ character strong-password enforcement, Forgot Password recovery, and privacy visibility controls.
- **09 — My Base (`/#/my-base`)**: Daily *"What To Do Next"* cards, **Guild Passport** portfolio tab, active quests/teams/events, notifications, profile editor, and live Supabase backend configuration.

## Backend Setup (Supabase + GitHub Pages)

Guild Base connects directly to **Supabase** (Auth + Turnstile CAPTCHA, PostgreSQL, RLS, Atomic RPCs, Realtime, Edge Functions):

1. Configure your Supabase project (`supabase/migrations/001_initial_schema.sql` through `014_clean_empty_database.sql`).
2. In **Supabase Dashboard → Authentication → URL Configuration**, set **Site URL** to `https://pranavharshith.github.io/guild/` and add `https://pranavharshith.github.io/guild/**`, `https://pranavharshith.github.io/guild/`, `http://localhost:5173/**`, and `http://127.0.0.1:4173/**` to **Redirect URLs** (removing any old app URLs so password resets and confirmation emails never fall back to another domain).
3. Deploy the trusted review Edge Function (`supabase/functions/award-quest-xp/index.ts`).
4. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_TURNSTILE_SITE_KEY` in `.env.production` / `.env.local` and GitHub Repository Secrets.

> **Security:** Never place a Supabase `service_role` key or Turnstile Secret Key in frontend code. Only use public/publishable keys; all XP awards, quest slot claims, and private fields are protected by Postgres RLS and `SECURITY DEFINER` RPCs.

## Development & Testing

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # TypeScript typecheck
npm test         # Run Vitest unit tests
npm run test:e2e # Run Playwright browser regression suite
npm run build    # Production bundle
```
