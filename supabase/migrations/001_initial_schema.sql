-- GUILD BASE — 001 Initial PostgreSQL Schema & Row Level Security (RLS)
-- Follows Supabase Postgres & RLS Security Best Practices

create extension if not exists "pgcrypto";

-- 1. PROFILES (public identity separate from private contact/preferences)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 2 and 32),
  display_name text not null,
  country text not null default 'Global',
  flag text not null default '🌍',
  avatar_id text not null default 'pranav',
  bio text not null default '',
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  languages text[] not null default '{English}',
  available_for_team boolean not null default true,
  is_public boolean not null default true,
  xp integer not null default 100 check (xp >= 0),
  level integer not null default 1 check (level >= 1),
  rank text not null default 'Newcomer',
  open_table_opted_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Private user preferences/contact (never publicly readable via RLS)
create table if not exists public.profile_private (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  timezone text not null default 'UTC',
  email_notifications boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. MEMBERSHIPS
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'reviewer', 'moderator', 'council')),
  joined_at timestamptz not null default now()
);

-- 3. GUILD HALL POSTS, COMMENTS & REACTIONS
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  tab text not null check (tab in ('Announcements', 'Discussions', 'Introductions')),
  content text not null check (char_length(content) between 1 and 2000),
  tag text,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_posts_tab_created on public.posts(tab, created_at desc);
create index if not exists idx_posts_author on public.posts(author_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_post_created on public.comments(post_id, created_at asc);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null default '❤️',
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id, emoji)
);

-- 4. POLLS
create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null
);

create table if not exists public.poll_votes (
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, profile_id)
);

-- 5. QUESTS, QUEST MEMBERS, SUBMISSIONS & REVIEWS
create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  short_title text,
  description text not null,
  full_brief text not null,
  category text not null check (category in ('Creative', 'Technical', 'Social', 'Knowledge', 'Community')),
  xp integer not null check (xp between 50 and 5000),
  max_slots integer,
  deadline_at timestamptz,
  duration_label text not null default 'Flexible',
  icon_type text not null default 'globe',
  deliverables text[] not null default '{}',
  status text not null default 'Open' check (status in ('Open', 'Closed')),
  proposed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.quest_members (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  lifecycle_status text not null default 'Joined'
    check (lifecycle_status in ('Joined', 'In Progress', 'Submitted', 'Reviewed', 'Completed')),
  saved boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (quest_id, member_id)
);

create index if not exists idx_quest_members_member on public.quest_members(member_id);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  notes text not null check (char_length(notes) >= 5),
  evidence_url text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Changes Requested')),
  submitted_at timestamptz not null default now(),
  unique (quest_id, member_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null check (decision in ('Approved', 'Changes Requested')),
  feedback text not null default '',
  reviewed_at timestamptz not null default now()
);

-- 6. PROJECTS & COLLABORATION
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  tagline text not null,
  description text not null,
  domain text not null check (domain in ('Web', 'Mobile', 'Game', 'AI', 'Design', 'Community')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Completed')),
  image_url text not null default './images/projects-banner.jpg',
  github_url text,
  demo_url text,
  cross_border boolean not null default true,
  looking_for text[] not null default '{}',
  tags text[] not null default '{}',
  owner_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'Collaborator',
  application_status text not null default 'Accepted' check (application_status in ('Pending', 'Accepted', 'Declined')),
  pitch text,
  joined_at timestamptz not null default now(),
  primary key (project_id, member_id)
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  assignee_name text not null default 'Open',
  created_at timestamptz not null default now()
);

create index if not exists idx_project_tasks_project on public.project_tasks(project_id);

-- 7. EVENTS & CAPACITY/WAITLIST RSVPS
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  starts_at_utc timestamptz not null,
  iana_timezone text not null default 'UTC',
  duration_minutes integer not null default 90,
  is_all_day boolean not null default false,
  format text not null default 'Online',
  category text not null,
  host_name text not null,
  host_country text not null default 'Global',
  capacity integer not null default 500 check (capacity > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  rsvp_status text not null default 'Confirmed' check (rsvp_status in ('Confirmed', 'Waitlisted', 'Cancelled')),
  reminder_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);

-- 8. XP LEDGER & ACHIEVEMENTS (Server-authoritative)
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount <> 0),
  source_type text not null check (source_type in ('quest', 'achievement', 'welcome', 'event', 'project')),
  source_id text,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_tx_member on public.xp_transactions(member_id, created_at desc);

create table if not exists public.achievements (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  category text not null,
  xp_bonus integer not null default 50
);

create table if not exists public.user_achievements (
  member_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (member_id, achievement_id)
);

-- 9. NOTIFICATIONS & MODERATION REPORTS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  detail text not null,
  kind text not null default 'welcome',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_member on public.notifications(member_id, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'project', 'member')),
  target_id text not null,
  reason text not null check (char_length(reason) >= 5),
  status text not null default 'Open' check (status in ('Open', 'Reviewed', 'Resolved')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.memberships enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.post_reactions enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.quests enable row level security;
alter table public.quest_members enable row level security;
alter table public.submissions enable row level security;
alter table public.reviews enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_tasks enable row level security;
alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- Profiles
create policy "Public profiles viewable" on public.profiles
  for select to anon, authenticated
  using (is_public = true or (select auth.uid()) = id);
create policy "Users insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "Users update own profile fields" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Private contact strictly owner-only
create policy "Private profile owner only" on public.profile_private
  for all to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

-- Memberships (read-only for authenticated)
create policy "Memberships readable by owner or reviewers" on public.memberships
  for select to authenticated
  using ((select auth.uid()) = profile_id);

-- Guild Hall posts & comments
create policy "Posts readable by all" on public.posts
  for select to anon, authenticated using (true);
create policy "Authenticated users create posts" on public.posts
  for insert to authenticated
  with check ((select auth.uid()) = author_id);
create policy "Authors delete own posts" on public.posts
  for delete to authenticated
  using ((select auth.uid()) = author_id);

create policy "Comments readable" on public.comments
  for select to anon, authenticated using (true);
create policy "Authenticated users create comments" on public.comments
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "Reactions readable" on public.post_reactions
  for select to anon, authenticated using (true);
create policy "Users manage own reactions" on public.post_reactions
  for all to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

-- Polls
create policy "Polls readable" on public.polls for select to anon, authenticated using (true);
create policy "Poll options readable" on public.poll_options for select to anon, authenticated using (true);
create policy "Poll votes readable" on public.poll_votes for select to anon, authenticated using (true);
create policy "Users cast/change own vote" on public.poll_votes
  for all to authenticated
  using ((select auth.uid()) = profile_id)
  with check ((select auth.uid()) = profile_id);

-- Quests & Submissions
create policy "Quests readable" on public.quests for select to anon, authenticated using (true);
create policy "Authenticated propose quests" on public.quests
  for insert to authenticated
  with check ((select auth.uid()) = proposed_by);
create policy "Quest members readable" on public.quest_members for select to anon, authenticated using (true);
create policy "Users update own quest progress" on public.quest_members
  for update to authenticated
  using ((select auth.uid()) = member_id)
  with check ((select auth.uid()) = member_id);

create policy "Submissions readable by author or reviewers" on public.submissions
  for select to authenticated
  using (
    (select auth.uid()) = member_id
    or exists (select 1 from public.memberships m where m.profile_id = (select auth.uid()) and m.role in ('reviewer', 'moderator', 'council'))
  );
create policy "Members submit own quest work" on public.submissions
  for insert to authenticated
  with check ((select auth.uid()) = member_id);

create policy "Reviews readable" on public.reviews
  for select to authenticated using (true);

-- Projects
create policy "Projects readable" on public.projects for select to anon, authenticated using (true);
create policy "Authenticated create projects" on public.projects
  for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Project owners update projects" on public.projects
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Project members readable" on public.project_members for select to anon, authenticated using (true);
create policy "Users apply to projects" on public.project_members
  for insert to authenticated
  with check ((select auth.uid()) = member_id);
create policy "Project owners manage members" on public.project_members
  for update to authenticated
  using (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
  )
  with check (
    exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
  );

create policy "Project tasks readable" on public.project_tasks for select to anon, authenticated using (true);
create policy "Accepted team members manage tasks" on public.project_tasks
  for all to authenticated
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

-- Events
create policy "Events readable" on public.events for select to anon, authenticated using (true);
create policy "Event RSVPs readable by owner" on public.event_rsvps
  for select to authenticated
  using ((select auth.uid()) = member_id);

-- XP Ledger & Achievements: READ-ONLY for clients; only server RPC writes!
create policy "XP transactions readable by owner" on public.xp_transactions
  for select to authenticated
  using ((select auth.uid()) = member_id);
create policy "Achievements readable" on public.achievements for select to anon, authenticated using (true);
create policy "User achievements readable" on public.user_achievements for select to anon, authenticated using (true);

-- Notifications: owner only
create policy "Notifications owner only" on public.notifications
  for all to authenticated
  using ((select auth.uid()) = member_id)
  with check ((select auth.uid()) = member_id);

-- Reports: reporter creates, moderators read
create policy "Users submit reports" on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id);
create policy "Moderators view reports" on public.reports
  for select to authenticated
  using (
    (select auth.uid()) = reporter_id
    or exists (select 1 from public.memberships m where m.profile_id = (select auth.uid()) and m.role in ('moderator', 'council'))
  );
