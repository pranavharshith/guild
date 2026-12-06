-- 010_scrub_legacy_references.sql: Normalize default task assignees & project banners for Guild Base

update public.project_tasks
set assignee_name = 'Open'
where assignee_name in ('SakuraDev', 'DevArjun', 'Zenith', 'Rizwen');

update public.projects
set image_url = './images/projects-banner.jpg'
where image_url like './images/project-%';
