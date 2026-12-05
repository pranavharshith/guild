# GUILD BASE — A Home for People Across the World

A modern global guild headquarters: part community, part social hub, part collaborative playground. Built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS** in a warm neo-brutalist adventure theme.

> **Nobody needs to be invited. Nobody needs to belong to a particular country, game or profession. You join because you want to be part of something.**

## Features & Pages

- **01 — Home (`/`)**: Hero floating sky-castle showcase, live guild stats (`248K+ Members`, `12K+ Projects`, `120+ Countries`, `8.5K+ Quests`), featured quests, project showcase, interactive Global Community Map, and Guild-Wide Monthly Mission tracker.
- **02 — Guild Hall (`/#/guild-hall`)**: Pinned announcements, filterable community feed (`Announcements`, `Discussions`, `Introductions`, `Activity`, `Polls`), live post composer, inline replies, likes, Live Activity stream, and interactive Guild Poll.
- **03 — Quest Board (`/#/quests`)**: Category filters (`Creative`, `Technical`, `Social`, `Knowledge`, `Community`), quest bookmarking, interactive quest brief & submission flow that awards real XP, and a **Propose a Quest** builder.
- **04 — Projects (`/#/projects`)**: Collaborative project showcase (`Meadow — 3D Social Garden`, `OptiX — Offline Transfer`, `Interconnect Hub`, `Creature Fusion AI`, etc.), cross-border team filter, interactive Progress Board, team discussion, and **New Project** launcher.
- **05 — Events (`/#/events`)**: Upcoming, Past, and Global Calendar views with automatic local timezone conversion (`Intl.DateTimeFormat`) and live timezone preview switcher.
- **06 — Member Directory (`/#/members`)**: Search and filter global members by name, country, skills, and team availability, with full profile modals.
- **07 — Ranks & Achievements (`/#/ranks`)**: Contribution-based 6-tier progression (`Newcomer` → `Guild Legend`), Achievement Badges, and **The Hall of Fame**.
- **08 — Join the Guild (`/#/join`)**: Open registration with avatar picker, country selector, interest tags, and instant login switcher.
- **09 — My Base (`/#/my-base`)**: Personal hub with XP progress, stats, saved/active quests, teams, events, notifications, profile editor, and settings (persisted in `localStorage`).

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 6** + **Tailwind CSS v4**
- **React Router (HashRouter)** + **Lucide Icons**

## Getting Started

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

## Project Structure

```text
├── public/
│   ├── favicon.svg
│   └── images/              # Custom generated guild illustrations
├── src/
│   ├── components/
│   │   ├── illustrations/   # Vector crest, robot mascot, badges, avatars
│   │   ├── layout/          # Navbar, Footer, Layout shell
│   │   └── ui/              # Modal, Interactive World Map
│   ├── context/             # GuildContext reactive community state store
│   ├── data/                # Seed data for quests, projects, events, members, ranks
│   ├── pages/               # All 9 guild pages
│   ├── types/               # TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```
