-- 010_scrub_legacy_references.sql: Scrub fake demo assignees & unrelated naming from Guild Base tables

update public.project_tasks
set assignee_name = 'Open'
where assignee_name in ('SakuraDev', 'DevArjun', 'Zenith', 'Rizwen');

update public.projects
set title = 'Solstice Garden — 3D Social Space',
    description = 'Solstice Garden is an open-source Three.js & WebAudio sanctuary where members from around the world plant virtual trees when they ship quests.'
where slug = 'proj-meadow';
