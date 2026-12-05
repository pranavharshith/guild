import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Flag,
  GitBranch,
  Globe2,
  MessageSquare,
  Plus,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { GuildProject, ProjectStatus } from '../types/guild';
import { MemberAvatar } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';

const STATUS_TABS: ('All Projects' | ProjectStatus)[] = [
  'All Projects',
  'Open',
  'In Progress',
  'Completed',
];

const STATUS_STYLE: Record<ProjectStatus, string> = {
  Open: 'bg-[#DCFCE7] text-[#15803D]',
  'In Progress': 'bg-[#DBEAFE] text-[#1D4ED8]',
  Completed: 'bg-[#FEF3C7] text-[#B45309]',
};

type WorkspaceTab = 'tasks' | 'milestones' | 'team' | 'discussion';

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    joinedProjectIds,
    joinProject,
    applyToProject,
    decideProjectApplication,
    createProject,
    toggleProjectTask,
    addProjectTask,
    toggleProjectMilestone,
    addProjectUpdate,
    addProjectComment,
  } = useGuild();

  const [activeStatus, setActiveStatus] = useState<'All Projects' | ProjectStatus>('All Projects');
  const [crossBorderOnly, setCrossBorderOnly] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [wsTab, setWsTab] = useState<WorkspaceTab>('tasks');

  const [commentText, setCommentText] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newUpdateText, setNewUpdateText] = useState('');
  const [applyRole, setApplyRole] = useState('Contributor');
  const [applyPitch, setApplyPitch] = useState('');
  const [applySent, setApplySent] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDomain, setNewDomain] = useState<GuildProject['domain']>('Web');
  const [newLookingFor, setNewLookingFor] = useState('Frontend Dev, Designer');
  const [newGithubUrl, setNewGithubUrl] = useState('');
  const [newCrossBorder, setNewCrossBorder] = useState(true);

  const filteredProjects = projects.filter((p) => {
    if (activeStatus !== 'All Projects' && p.status !== activeStatus) return false;
    if (crossBorderOnly && !p.crossBorder) return false;
    return true;
  });

  const activeProject = projects.find((p) => p.id === selectedProjectId) || null;

  const openProjectModal = (proj: GuildProject) => {
    setSelectedProjectId(proj.id);
    setWsTab('tasks');
    setApplyRole(proj.lookingFor[0] || 'Collaborator');
    setApplyPitch('');
    setApplySent(false);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newTagline.trim()) return;
    createProject({
      title: newTitle,
      tagline: newTagline,
      description: newDescription.trim() || newTagline,
      domain: newDomain,
      lookingFor: newLookingFor
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      githubUrl: newGithubUrl,
      crossBorder: newCrossBorder,
    });
    setNewTitle('');
    setNewTagline('');
    setNewDescription('');
    setNewGithubUrl('');
    setCreateOpen(false);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !commentText.trim()) return;
    addProjectComment(activeProject.id, commentText);
    setCommentText('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTaskTitle.trim()) return;
    addProjectTask(activeProject.id, newTaskTitle);
    setNewTaskTitle('');
  };

  const handleAddUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newUpdateText.trim()) return;
    addProjectUpdate(activeProject.id, newUpdateText);
    setNewUpdateText('');
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !applyPitch.trim()) return;
    applyToProject(activeProject.id, applyRole, applyPitch);
    setApplyPitch('');
    setApplySent(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Banner Header */}
      <div className="rounded-3xl bg-[#FFFDF8] border-2 border-[#DCE4F0] overflow-hidden mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-6 sm:p-8">
            <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
              PROJECTS
            </h1>
            <p className="text-base sm:text-lg font-medium text-[#475569] mt-1">
              Build together. Create greater.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
              >
                <Plus className="w-4 h-4" /> New Project
              </button>
              <button
                type="button"
                onClick={() => setCrossBorderOnly((v) => !v)}
                className={`guild-pill-btn px-4 py-2.5 text-xs border-2 ${
                  crossBorderOnly
                    ? 'bg-[#FFD43B] border-[#162447] text-[#162447]'
                    : 'bg-white border-[#DCE4F0] text-[#475569]'
                }`}
              >
                <Globe2 className="w-4 h-4" /> Cross-Border Teams Only
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 h-48 sm:h-56 bg-[#FDF6E9]">
            <img
              src="./images/projects-banner.jpg"
              alt="Guild members collaborating around laptops and idea cards"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 mb-7">
        {STATUS_TABS.map((tab) => {
          const isActive = activeStatus === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveStatus(tab)}
              className={`guild-pill-btn px-4 py-2 text-sm border-2 ${
                isActive
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0] hover:border-[#185ADB]'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 2-Column Project Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProjects.map((project) => {
          const isJoined = joinedProjectIds.includes(project.id);
          const doneTasks = project.tasks.filter((t) => t.status === 'done').length;
          return (
            <article
              key={project.id}
              onClick={() => openProjectModal(project)}
              className="guild-card guild-card-interactive overflow-hidden bg-white cursor-pointer flex flex-col"
            >
              <div className="relative h-48 sm:h-52 overflow-hidden bg-[#E9F2FF]">
                <img
                  src={project.image}
                  alt={project.title}
                  loading="lazy"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border border-[#162447]/15 ${STATUS_STYLE[project.status]}`}
                  >
                    {project.status}
                  </span>
                  {project.crossBorder && (
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#162447] text-[11px] font-extrabold border border-[#DCE4F0] inline-flex items-center gap-1">
                      <Globe2 className="w-3 h-3 text-[#185ADB]" /> Cross-Border
                    </span>
                  )}
                </div>
                {isJoined && (
                  <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#185ADB] text-white text-xs font-extrabold shadow">
                    Joined ✓
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#185ADB]">
                      {project.domain} · {project.status}
                    </span>
                    {project.githubUrl && (
                      <span className="text-[11px] font-bold text-[#475569] inline-flex items-center gap-1">
                        <GitBranch className="w-3 h-3" /> GitHub Linked
                      </span>
                    )}
                  </div>
                  <h2 className="font-display font-black text-xl text-[#162447] mt-1">
                    {project.title}
                  </h2>
                  <p className="text-sm text-[#475569] mt-1 line-clamp-2">{project.tagline}</p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#EEF2F7] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-2">
                      {project.teamMembers.slice(0, 3).map((tm, i) => (
                        <MemberAvatar
                          key={`${tm.name}-${i}`}
                          avatarId={tm.avatarId}
                          size="sm"
                          className="w-7 h-7 ring-2 ring-white"
                        />
                      ))}
                    </div>
                    <span className="text-xs font-bold text-[#64748B] inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {project.memberCount} · {doneTasks}/{project.tasks.length} tasks
                    </span>
                  </div>

                  <span className="text-xs font-extrabold text-[#185ADB] inline-flex items-center gap-1">
                    Open Workspace <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Rich Project Workspace Modal */}
      <Modal
        open={Boolean(activeProject)}
        onClose={() => setSelectedProjectId(null)}
        title={activeProject?.title}
        subtitle={
          activeProject
            ? `${activeProject.domain} · ${activeProject.status} · ${activeProject.memberCount} collaborators`
            : ''
        }
        maxWidth="max-w-3xl"
      >
        {activeProject && (
          <div className="space-y-5">
            <div className="rounded-2xl overflow-hidden border-2 border-[#DCE4F0] h-44 relative">
              <img
                src={activeProject.image}
                alt={activeProject.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                {activeProject.githubUrl && (
                  <a
                    href={activeProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="guild-pill-btn bg-[#162447] text-white px-3.5 py-1.5 text-xs border border-white/20"
                  >
                    <GitBranch className="w-3.5 h-3.5" /> GitHub Repo <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
              {activeProject.description}
            </p>

            {/* Workspace Section Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-[#EEF2F7] pb-3">
              {[
                { id: 'tasks' as const, label: `Tasks (${activeProject.tasks.length})` },
                { id: 'milestones' as const, label: `Milestones & Updates (${activeProject.milestones.length})` },
                { id: 'team' as const, label: `Team & Apply (${activeProject.applications.length} pending)` },
                { id: 'discussion' as const, label: `Discussion (${activeProject.comments.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWsTab(t.id)}
                  className={`guild-pill-btn px-3.5 py-1.5 text-xs border ${
                    wsTab === t.id
                      ? 'bg-[#185ADB] text-white border-[#162447]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#DCE4F0] hover:border-[#185ADB]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {wsTab === 'tasks' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {activeProject.tasks.map((task) => {
                    const badge =
                      task.status === 'done'
                        ? { label: 'Done', cls: 'bg-[#DCFCE7] text-[#15803D]', Icon: CheckCircle2 }
                        : task.status === 'doing'
                          ? { label: 'In Progress', cls: 'bg-[#DBEAFE] text-[#1D4ED8]', Icon: Clock }
                          : { label: 'To Do', cls: 'bg-[#F1F5F9] text-[#475569]', Icon: Circle };
                    const StatusIcon = badge.Icon;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleProjectTask(activeProject.id, task.id)}
                        className="w-full text-left p-3 rounded-xl border-2 border-[#DCE4F0] hover:border-[#185ADB] bg-white flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <StatusIcon className="w-4 h-4 text-[#185ADB] shrink-0" />
                          <span
                            className={`text-sm font-semibold ${
                              task.status === 'done' ? 'line-through text-[#94A3B8]' : 'text-[#162447]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-medium text-[#64748B]">{task.assignee}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a new task to the board..."
                    className="flex-1 px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-xs font-medium bg-white"
                  />
                  <button
                    type="submit"
                    className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs border border-[#162447]"
                  >
                    + Add Task
                  </button>
                </form>
              </div>
            )}

            {wsTab === 'milestones' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-display font-extrabold text-xs uppercase text-[#64748B]">
                    Milestones (click to toggle)
                  </h4>
                  {activeProject.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() => toggleProjectMilestone(activeProject.id, ms.id)}
                      className="w-full text-left p-3 rounded-xl border-2 border-[#DCE4F0] hover:border-[#185ADB] bg-white flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-[#162447]">
                        <Flag className={`w-4 h-4 ${ms.done ? 'text-[#22C55E]' : 'text-[#FF7A1A]'}`} />
                        <span className={ms.done ? 'line-through text-[#94A3B8]' : ''}>{ms.title}</span>
                      </span>
                      <span className="text-xs font-bold text-[#64748B]">{ms.dueDate}</span>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <h4 className="font-display font-extrabold text-xs uppercase text-[#64748B]">
                    Progress Updates
                  </h4>
                  {activeProject.updates.map((u) => (
                    <div key={u.id} className="p-3 rounded-xl bg-[#FDF6E9] border border-[#E8DEC8] text-xs">
                      <span className="font-extrabold text-[#162447]">{u.author}</span>{' '}
                      <span className="text-[#94A3B8]">· {u.createdAt}</span>
                      <p className="text-[#334155] mt-1">{u.text}</p>
                    </div>
                  ))}
                  <form onSubmit={handleAddUpdate} className="flex gap-2">
                    <input
                      type="text"
                      value={newUpdateText}
                      onChange={(e) => setNewUpdateText(e.target.value)}
                      placeholder="Post a build milestone or progress log..."
                      className="flex-1 px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs bg-white"
                    />
                    <button
                      type="submit"
                      className="guild-pill-btn bg-[#FF7A1A] text-white px-4 py-2 text-xs border border-[#162447]"
                    >
                      Post Update
                    </button>
                  </form>
                </div>
              </div>
            )}

            {wsTab === 'team' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#FDF6E9] border-2 border-[#E8DEC8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="font-display font-extrabold text-sm uppercase text-[#162447] mb-2">
                      Active Team
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {activeProject.teamMembers.map((tm, idx) => (
                        <div
                          key={`${tm.name}-${idx}`}
                          className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-[#DCE4F0] text-xs"
                        >
                          <MemberAvatar avatarId={tm.avatarId} size="sm" className="w-6 h-6" />
                          <span className="font-bold text-[#162447]">{tm.name}</span>
                          <span>{tm.flag}</span>
                          <span className="text-[#64748B]">· {tm.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {!joinedProjectIds.includes(activeProject.id) && (
                    <button
                      type="button"
                      onClick={() => joinProject(activeProject.id)}
                      className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs border-2 border-[#162447] shrink-0"
                    >
                      Quick Join
                    </button>
                  )}
                </div>

                {/* Pending Applications */}
                {activeProject.applications.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-display font-extrabold text-xs uppercase text-[#64748B]">
                      Collaborator Applications
                    </h4>
                    {activeProject.applications.map((app) => (
                      <div
                        key={app.id}
                        className="p-3.5 rounded-2xl border-2 border-[#DCE4F0] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <MemberAvatar avatarId={app.avatarId} size="sm" />
                          <div className="text-xs">
                            <div className="font-extrabold text-[#162447]">
                              {app.applicant} {app.flag} ·{' '}
                              <span className="text-[#185ADB]">{app.role}</span>
                            </div>
                            <p className="text-[#475569] mt-0.5">{app.pitch}</p>
                          </div>
                        </div>
                        {app.status === 'Pending' ? (
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => decideProjectApplication(activeProject.id, app.id, 'Declined')}
                              className="px-3 py-1.5 rounded-full border border-[#FCA5A5] text-[#B91C1C] text-xs font-bold cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => decideProjectApplication(activeProject.id, app.id, 'Accepted')}
                              className="px-3 py-1.5 rounded-full bg-[#22C55E] text-white text-xs font-bold cursor-pointer"
                            >
                              Accept
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-extrabold text-[#16A34A]">{app.status}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Apply Form */}
                <form onSubmit={handleApply} className="p-4 rounded-2xl border-2 border-[#DCE4F0] bg-white space-y-2.5">
                  <div className="font-display font-extrabold text-xs uppercase text-[#162447] flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#185ADB]" /> Apply with a Role &amp; Pitch
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={applyRole}
                      onChange={(e) => setApplyRole(e.target.value)}
                      placeholder="Role (e.g. Designer)"
                      className="px-3 py-2 rounded-xl border border-[#DCE4F0] text-xs font-semibold"
                    />
                    <input
                      type="text"
                      required
                      value={applyPitch}
                      onChange={(e) => setApplyPitch(e.target.value)}
                      placeholder="How would you love to contribute?"
                      className="sm:col-span-2 px-3 py-2 rounded-xl border border-[#DCE4F0] text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    {applySent ? (
                      <span className="text-xs font-bold text-[#16A34A]">
                        ✓ Application submitted to team!
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs border border-[#162447]"
                    >
                      Send Application
                    </button>
                  </div>
                </form>
              </div>
            )}

            {wsTab === 'discussion' && (
              <div>
                <h4 className="font-display font-extrabold text-sm uppercase text-[#162447] mb-2.5 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#185ADB]" /> Team Discussion
                </h4>
                <div className="space-y-2.5 mb-3">
                  {activeProject.comments.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">No comments yet — start the conversation!</p>
                  ) : (
                    activeProject.comments.map((c) => (
                      <div key={c.id} className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                        <MemberAvatar avatarId={c.avatarId} size="sm" />
                        <div className="text-xs">
                          <div className="font-bold text-[#162447]">
                            {c.author} {c.countryFlag}{' '}
                            <span className="font-normal text-[#94A3B8]">· {c.createdAt}</span>
                          </div>
                          <p className="text-[#334155] mt-0.5">{c.text}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write an update or offer to help..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
                  />
                  <button
                    type="submit"
                    className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2.5 text-sm border-2 border-[#162447]"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* New Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Launch a Guild Project"
        subtitle="Publish an idea and recruit collaborators from across the world."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">Project Name</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Global Soundscape Map"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">Domain</label>
              <select
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value as GuildProject['domain'])}
                className="w-full px-3 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm font-semibold bg-white"
              >
                {(['Web', 'Mobile', 'Game', 'AI', 'Design', 'Community'] as const).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#162447] mb-1">
                Looking For (comma-separated)
              </label>
              <input
                type="text"
                value={newLookingFor}
                onChange={(e) => setNewLookingFor(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">One-Line Tagline</label>
            <input
              type="text"
              required
              value={newTagline}
              onChange={(e) => setNewTagline(e.target.value)}
              placeholder="What are we building together?"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">
              GitHub Repository URL (optional)
            </label>
            <input
              type="url"
              value={newGithubUrl}
              onChange={(e) => setNewGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#162447] mb-1">Full Description</label>
            <textarea
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Share the vision, milestones, and how teammates can jump in..."
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-[#162447] cursor-pointer">
            <input
              type="checkbox"
              checked={newCrossBorder}
              onChange={(e) => setNewCrossBorder(e.target.checked)}
              className="accent-[#185ADB] w-4 h-4"
            />
            Seeking cross-border collaborators across timezones
          </label>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="guild-pill-btn bg-white border-2 border-[#DCE4F0] px-4 py-2.5 text-sm text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
            >
              Publish Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
