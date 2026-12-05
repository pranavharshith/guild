-- GUILD BASE — Starter Seed Data for Supabase
insert into public.achievements (id, name, description, icon, category, xp_bonus) values
  ('first-spark', 'First Spark', 'Joined Guild Base and introduced yourself in the Guild Hall.', '🌟', 'Community', 50),
  ('48h-sprinter', '48h Sprinter', 'Completed a timed creative or technical sprint quest.', '⚡', 'Contribution', 150),
  ('borderless-ally', 'Borderless Ally', 'Collaborated on a project with members from 3+ countries.', '🌍', 'Collaboration', 250),
  ('warm-welcomer', 'Warm Welcomer', 'Welcomed 5 new guild members and helped them find their footing.', '🤝', 'Community', 200),
  ('open-builder', 'Open Builder', 'Shipped a working tool or deliverable to the Guild Archive.', '🛠️', 'Milestone', 300),
  ('knowledge-keeper', 'Knowledge Keeper', 'Taught a workshop, guide, or teardown session for the guild.', '📚', 'Contribution', 220)
on conflict (id) do nothing;

insert into public.quests (slug, title, short_title, description, full_brief, category, xp, max_slots, deadline_at, duration_label, icon_type, deliverables) values
  ('quest-design-48h', 'Design something in 48 hours', 'Design a cool odyssey UI (48h)', 'Show your creativity and build something awesome.', 'Pick any everyday object, app screen, or micro-world and reimagine it with bold colors, clear hierarchy, and playful energy in 48 hours.', 'Creative', 500, 6000, now() + interval '14 days', '48 Hours', 'palette', array['1-3 visual frames or live prototype link', 'Short design note on what inspired it']),
  ('quest-web-tool', 'Build a useful web tool', 'Build a useful tool in Python', 'Create a simple tool that helps the community.', 'Build a focused utility such as a timezone converter, contrast checker, study timer, or CLI script.', 'Technical', 450, 4000, now() + interval '21 days', '7 Days', 'code', array['Working repository or live demo link', 'Brief README explaining how another member can use it']),
  ('quest-welcome-5', 'Welcome 5 new members', 'Welcome 5 new members', 'Help grow our guild!', 'Head over to the Guild Hall Introductions tab, greet 5 newcomers, and suggest a quest or project.', 'Social', 300, null, null, 'Ongoing', 'handshake', array['Reply warmly to 5 newcomer intros', 'Share one helpful quest suggestion']),
  ('quest-teach-new', 'Teach something new', null, 'Share your knowledge with others.', 'Write a crisp mini-guide or 3-minute walkthrough teaching one concept you love.', 'Knowledge', 350, null, null, 'Flexible', 'book', array['Written guide or short walkthrough link', 'One practical takeaway exercise']),
  ('quest-cross-border', 'Collaborate across borders', null, 'Team up with someone from another country.', 'Pair up with a guild member in another country and co-create a tiny artifact together.', 'Community', 600, 1500, now() + interval '30 days', '14 Days', 'globe', array['Co-authored output credited to both members', '1 reflection note on async collaboration'])
on conflict (slug) do nothing;

insert into public.events (slug, title, description, starts_at_utc, iana_timezone, duration_minutes, is_all_day, format, category, host_name, host_country, capacity) values
  ('evt-game-night', 'Global Game Night', 'Play, chat and have fun with guild members worldwide.', '2026-12-06T12:30:00Z', 'America/Toronto', 120, false, 'Online', 'Game Night', 'LunaRaven', 'Canada', 250),
  ('evt-buildathon', 'Buildathon 2025', 'Team up and build something amazing!', '2026-12-13T09:00:00Z', 'UTC', 720, true, 'Online', 'Hackathon', 'Zenith & Guild Council', 'Global', 700),
  ('evt-showcase', 'Creative Showcase', 'Showcase your best work from the guild.', '2026-12-20T13:30:00Z', 'Asia/Tokyo', 90, false, 'Online', 'Showcase', 'SakuraDev', 'Japan', 300)
on conflict (slug) do nothing;
