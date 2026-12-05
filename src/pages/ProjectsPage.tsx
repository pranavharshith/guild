import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Globe2,
  MessageSquare,
  Plus,
  Send,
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

export const ProjectsPage: React.FC = () => {
  const {
    projects,
    joinedProjectIds,
    joinProject,
    createProject,
    toggleProjectTask,
    addProjectComment,
  } = useGuild();

  const [activeStatus, setActiveStatus] = useState<'All Projects' | ProjectStatus>('All Projects');
  const [crossBorderOnly, setCrossBorderOnly] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDomain, setNewDomain] = useState<GuildProject['domain']>('Web');
  const [newLookingFor, setNewLookingFor] = useState('Frontend Dev, Designer');
  const [newCrossBorder, setNewCrossBorder] = useState(true);

  const filteredProjects = projects.filter((p) => {
    if (activeStatus !== 'All Projects' && p.status !== activeStatus) return false;
    if (crossBorderOnly && !p.crossBorder) return false;
    return true;
  });

  const activeProject = projects.find((p) => p.id === selectedProjectId) || null;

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
      crossBorder: newCrossBorder,
    });
    setNewTitle('');
    setNewTagline('');
    setNewDescription('');
    setCreateOpen(false);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !commentText.trim()) return;
    addProjectComment(activeProject.id, commentText);
    setCommentText('');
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

      {/* 2-Column Project Cards Grid matching the picture */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProjects.map((project) => {
          const isJoined = joinedProjectIds.includes(project.id);
          return (
            <article
              key={project.id}
              onClick={() => setSelectedProjectId(project.id)}
              className="guild-card guild-card-interactive overflow-hidden bg-white cursor-pointer flex flex-col"
            >
              <div className="relative h-48 sm:h-52 overflow-hidden bg-[#E9F2FF]">
                <img
                  src={project.image}
                  alt={project.title}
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
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#185ADB]">
                    {project.domain} · {project.status}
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
                      <Users className="w-3.5 h-3.5" /> {project.memberCount} members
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

      {/* Project Workspace Modal */}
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
          <div className="space-y-6">
            <div className="rounded-2xl overflow-hidden border-2 border-[#DCE4F0] h-48">
              <img
                src={activeProject.image}
                alt={activeProject.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                {activeProject.description}
              </p>
              {activeProject.lookingFor.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase text-[#64748B]">
                    Looking for:
                  </span>
                  {activeProject.lookingFor.map((role) => (
                    <span
                      key={role}
                      className="px-3 py-1 rounded-full bg-[#FFF7ED] border border-[#FDBA74] text-[#C2410C] text-xs font-bold"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Team Roster + Join CTA */}
            <div className="p-4 rounded-2xl bg-[#FDF6E9] border-2 border-[#E8DEC8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-display font-extrabold text-sm uppercase text-[#162447] mb-2">
                  Team Roster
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

              {joinedProjectIds.includes(activeProject.id) ? (
                <span className="guild-pill-btn bg-[#DCFCE7] text-[#15803D] border-2 border-[#22C55E] px-5 py-2.5 text-sm shrink-0">
                  <CheckCircle2 className="w-4 h-4" /> Team Member
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => joinProject(activeProject.id)}
                  className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] text-white px-5 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447] shrink-0"
                >
                  Join Team
                </button>
              )}
            </div>

            {/* Interactive Progress Board */}
            <div>
              <h4 className="font-display font-extrabold text-sm uppercase text-[#162447] mb-2.5">
                Progress Board (click a task to cycle status)
              </h4>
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
            </div>

            {/* Project Discussion */}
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
