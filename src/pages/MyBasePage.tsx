import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  Crown,
  Database,
  Download,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Star,
  User,
  Users,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { ACHIEVEMENT_BADGES, getNextRankForXp, getRankForXp } from '../data/ranks';
import { COUNTRIES_LIST } from '../data/members';
import { computeProfileCompletion } from '../lib/guildUtils';
import { downloadGuildPassportPng } from '../lib/passportExport';
import { isEnvSupabaseConfigured } from '../lib/supabase';
import { GuildRole } from '../types/guild';
import {
  getAssignableRoles,
  getGuildPermissions,
  GUILD_ROLE_META,
  normalizeGuildRole,
} from '../lib/permissions';
import { MemberAvatar } from '../components/illustrations/GuildArtwork';
import {
  GuildLoadingCard,
  GuildProgressBar,
  GuildStarSpinner,
  GuildWidgetProgress,
  WidgetSyncPhase,
} from '../components/ui/GuildLoaders';
import { RoleBadge } from '../components/ui/RoleBadge';

type BaseTab =
  | 'dashboard'
  | 'passport'
  | 'quests'
  | 'projects'
  | 'events'
  | 'notifications'
  | 'moderation'
  | 'governance'
  | 'profile'
  | 'settings';

export const MyBasePage: React.FC = () => {
  const {
    currentUser,
    authLoading,
    quests,
    joinedQuestIds,
    completedQuestIds,
    savedQuestIds,
    pendingReviewQueue,
    projects,
    joinedProjectIds,
    events,
    registeredEventIds,
    activities,
    members,
    notifications,
    xpTransactions,
    collaborationInvites,
    reports,
    auditLogs,
    governanceTransfers,
    userAchievements,
    supabaseConnected,
    supabaseUrl,
    lastError,
    connectSupabase,
    disconnectSupabase,
    markAllNotificationsRead,
    respondCollaborationInvite,
    resolveReport,
    setMemberRole,
    requestGuildmasterTransfer,
    confirmGuildmasterTransfer,
    deactivateAccount,
    updateProfile,
    logout,
    resetDemoState,
  } = useGuild();

  const [activeTab, setActiveTab] = useState<BaseTab>('dashboard');
  const navigate = useNavigate();

  const [displayNameDraft, setDisplayNameDraft] = useState(currentUser?.displayName ?? '');
  const [avatarDraft, setAvatarDraft] = useState(currentUser?.avatarId ?? 'pranav');
  const [bioDraft, setBioDraft] = useState(currentUser?.bio ?? '');
  const [skillsDraft, setSkillsDraft] = useState(currentUser?.skills.join(', ') ?? '');
  const [langsDraft, setLangsDraft] = useState(currentUser?.languages.join(', ') ?? 'English');
  const [countryDraft, setCountryDraft] = useState(currentUser?.country ?? 'India');
  const [savedToast, setSavedToast] = useState(false);

  const [sbUrlInput, setSbUrlInput] = useState(supabaseUrl || '');
  const [sbKeyInput, setSbKeyInput] = useState('');
  const [sbStatusMsg, setSbStatusMsg] = useState('');
  const [showAdvancedBackend, setShowAdvancedBackend] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSyncPhase, setProfileSyncPhase] = useState<WidgetSyncPhase>('idle');
  const [connectingBackend, setConnectingBackend] = useState(false);
  const [roleSearch, setRoleSearch] = useState('');
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null);
  const [rolePhase, setRolePhase] = useState<WidgetSyncPhase>('idle');
  const [roleError, setRoleError] = useState<string | null>(null);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const [deactivateConfirm, setDeactivateConfirm] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const envConfigured = isEnvSupabaseConfigured();
  const perms = useMemo(() => getGuildPermissions(currentUser), [currentUser]);
  const isModerator = perms.canModeratePosts;
  const incomingInvites = collaborationInvites.filter(
    (inv) => currentUser && inv.receiverId === currentUser.id && inv.status === 'Pending',
  );

  useEffect(() => {
    if (!currentUser) return;
    setDisplayNameDraft(currentUser.displayName || currentUser.username);
    setAvatarDraft(currentUser.avatarId || 'pranav');
    setBioDraft(currentUser.bio ?? '');
    setSkillsDraft(currentUser.skills.join(', '));
    setLangsDraft(currentUser.languages.join(', ') || 'English');
    setCountryDraft(currentUser.country || 'India');
  }, [currentUser]);

  const completion = useMemo(() => computeProfileCompletion(currentUser), [currentUser]);

  if (authLoading && !currentUser) {
    return (
      <GuildLoadingCard
        title="Loading your Guild Passport..."
        subtitle="Restoring your verified profile, quests, projects, and XP ledger."
        progressLabel="Syncing Guild Passport..."
      />
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="guild-card p-8 bg-white space-y-4">
          <h1 className="font-display font-black text-3xl text-[#162447]">
            YOU ARE CURRENTLY EXPLORING AS A GUEST
          </h1>
          <p className="text-sm text-[#475569]">
            Create a guild passport or sign back in to unlock your personal My Base dashboard.
          </p>
          <Link
            to="/join"
            className="guild-pill-btn bg-[#185ADB] text-white px-6 py-3 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
          >
            Join or Log In →
          </Link>
        </div>
      </div>
    );
  }

  const currentRank = getRankForXp(currentUser.xp);
  const nextRank = getNextRankForXp(currentUser.xp);
  const xpPct = nextRank
    ? Math.min(100, Math.round((currentUser.xp / nextRank.minXp) * 100))
    : 100;

  const myQuests = quests.filter(
    (q) => joinedQuestIds.includes(q.id) || completedQuestIds.includes(q.id),
  );
  const savedQuests = quests.filter((q) => savedQuestIds.includes(q.id));
  const myProjects = projects.filter((p) => joinedProjectIds.includes(p.id));
  const myEvents = events.filter((e) => registeredEventIds.includes(e.id));

  const sidebarItems: {
    id: BaseTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'passport', label: 'Guild Passport', icon: Award },
    { id: 'quests', label: 'My Quests', icon: Compass, badge: myQuests.length },
    { id: 'projects', label: 'My Projects', icon: FolderKanban, badge: myProjects.length },
    { id: 'events', label: 'My Events', icon: Calendar, badge: myEvents.length },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge:
        notifications.filter((n) => !n.read).length + incomingInvites.length || undefined,
    },
    ...(isModerator
      ? [
          {
            id: 'moderation' as BaseTab,
            label: 'Moderation',
            icon: Shield,
            badge: reports.filter((r) => r.status === 'Open').length || undefined,
          },
        ]
      : []),
    ...(perms.canManageRoles
      ? [
          {
            id: 'governance' as BaseTab,
            label: 'Governance',
            icon: Crown,
          },
        ]
      : []),
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileSyncPhase('saving');
    const countryObj = COUNTRIES_LIST.find((c) => c.name === countryDraft);
    const res = await updateProfile({
      displayName: displayNameDraft.trim() || currentUser.username,
      avatarId: avatarDraft,
      bio: bioDraft.trim(),
      skills: skillsDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      languages: langsDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      country: countryDraft,
      flag: countryObj?.flag ?? currentUser.flag,
    });
    setSavingProfile(false);
    if (res.ok) {
      setProfileSyncPhase('propagating');
      setSavedToast(true);
      window.setTimeout(() => {
        setProfileSyncPhase('synced');
        window.setTimeout(() => setProfileSyncPhase('idle'), 1300);
      }, 450);
      setTimeout(() => setSavedToast(false), 2500);
    } else {
      setProfileSyncPhase('idle');
    }
  };

  const handleAssignRole = async (memberId: string, nextRole: GuildRole) => {
    setRoleError(null);
    setRoleBusyId(memberId);
    setRolePhase('saving');
    const res = await setMemberRole(memberId, nextRole);
    setRoleBusyId(null);
    if (!res.ok) {
      setRolePhase('idle');
      setRoleError(res.error || 'Could not update Guild role.');
      return;
    }
    setRolePhase('propagating');
    window.setTimeout(() => {
      setRolePhase('synced');
      window.setTimeout(() => setRolePhase('idle'), 1300);
    }, 450);
  };

  const handleConnectSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (connectingBackend) return;
    setConnectingBackend(true);
    const ok = await connectSupabase(sbUrlInput, sbKeyInput);
    setConnectingBackend(false);
    setSbStatusMsg(
      ok
        ? 'Connected! Supabase client initialized cleanly.'
        : 'Could not connect — verify URL and publishable anon key.',
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      <div className="mb-6">
        <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
          MY BASE
        </h1>
        <p className="text-base font-medium text-[#475569] mt-0.5">Your daily guild headquarters.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Cobalt Sidebar */}
        <aside className="lg:col-span-3 min-w-0 rounded-3xl bg-[#1557D0] text-white p-4 border-2 border-[#162447] shadow-[0_6px_0_0_#162447] flex flex-col justify-between lg:min-h-[500px]">
          <nav className="space-y-1.5" aria-label="My Base navigation">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3B82F6] text-white shadow-inner'
                      : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FFD43B] text-[#162447] text-[11px] font-extrabold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              void logout();
              navigate('/');
            }}
            className="mt-6 w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-blue-100 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </aside>

        {/* Right Workspace Panel */}
        <div className="lg:col-span-9 min-w-0 space-y-5">
          {activeTab === 'dashboard' && (
            <>
              {/* Profile Summary Card */}
              <div className="guild-card p-6 bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <MemberAvatar avatarId={currentUser.avatarId} size="lg" className="shrink-0" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display font-black text-2xl text-[#162447]">
                          {currentUser.displayName}
                        </h2>
                        <RoleBadge role={currentUser.role} hideMember={false} />
                      </div>
                      <p className="text-sm font-bold text-[#64748B]">
                        {currentUser.flag} {currentUser.country} · {currentRank.name} · Level{' '}
                        {currentUser.level}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('passport')}
                      className="guild-pill-btn bg-[#EFF6FF] text-[#185ADB] border border-[#BFDBFE] px-4 py-2 text-xs font-extrabold"
                    >
                      View Passport
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="guild-pill-btn bg-[#FDF6E9] hover:bg-[#F5E8D0] text-[#162447] border border-[#DCE4F0] px-4 py-2 text-xs font-extrabold"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>

                <div className="mt-5">
                  <GuildProgressBar
                    value={xpPct}
                    label={`${currentUser.xp.toLocaleString()} XP · ${
                      nextRank
                        ? `${nextRank.minXp.toLocaleString()} XP to ${nextRank.name}`
                        : 'Guild Legend Summit'
                    }`}
                  />
                </div>
              </div>

              {/* WHAT TO DO NEXT — Actionable Daily Prompt */}
              <div className="guild-brutal-card p-5 bg-[#FFFBEB]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-display font-black text-lg text-[#162447] flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#FF7A1A]" /> What To Do Next
                  </h3>
                  <span className="text-xs font-extrabold text-[#185ADB]">
                    Profile {completion.percent}% complete
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Link
                    to="/quests"
                    className="p-3.5 rounded-2xl bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors flex flex-col justify-between"
                  >
                    <div className="text-xs font-extrabold text-[#FF7A1A]">ACTIVE QUEST</div>
                    <div className="font-bold text-sm text-[#162447] mt-1">
                      Submit evidence for {myQuests[0]?.title || 'a new quest'}
                    </div>
                    <span className="text-xs font-bold text-[#185ADB] mt-2 inline-flex items-center gap-1">
                      Go to Quest Board <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>

                  <Link
                    to="/quests"
                    className="p-3.5 rounded-2xl bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors flex flex-col justify-between"
                  >
                    <div className="text-xs font-extrabold text-[#10B981]">PEER REVIEW</div>
                    <div className="font-bold text-sm text-[#162447] mt-1">
                      {pendingReviewQueue.length} guild submissions waiting for feedback
                    </div>
                    <span className="text-xs font-bold text-[#185ADB] mt-2 inline-flex items-center gap-1">
                      Open Review Queue <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>

                  <Link
                    to="/members"
                    className="p-3.5 rounded-2xl bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors flex flex-col justify-between"
                  >
                    <div className="text-xs font-extrabold text-[#185ADB]">CROSS-BORDER MATCH</div>
                    <div className="font-bold text-sm text-[#162447] mt-1">
                      Meet your recommended global teammates &amp; Open Table
                    </div>
                    <span className="text-xs font-bold text-[#185ADB] mt-2 inline-flex items-center gap-1">
                      Explore Matches <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                </div>
              </div>

              {/* Your Stats */}
              <div className="guild-card p-6 bg-white">
                <h3 className="font-display font-black text-lg text-[#162447] mb-3.5">
                  Your Stats
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FFF7ED] border border-[#FED7AA] text-center">
                    <div className="font-display font-black text-3xl text-[#162447]">
                      {myQuests.length}
                    </div>
                    <div className="text-xs font-bold text-[#EA580C] mt-1">Quests</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-center">
                    <div className="font-display font-black text-3xl text-[#162447]">
                      {myEvents.length}
                    </div>
                    <div className="text-xs font-bold text-[#059669] mt-1">Events</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-center">
                    <div className="font-display font-black text-3xl text-[#162447]">
                      {currentUser.xp.toLocaleString()}
                    </div>
                    <div className="text-xs font-bold text-[#185ADB] mt-1">XP</div>
                  </div>
                </div>
              </div>

              {/* Recent Activity + Saved Quests */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="guild-card p-5 bg-white">
                  <h3 className="font-display font-black text-lg text-[#162447] mb-3">
                    Recent Activity
                  </h3>
                  {activities.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      Activity from quests, projects, and events will appear here as you participate.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activities.slice(0, 4).map((act) => (
                        <div key={act.id} className="flex items-start gap-3 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] mt-0.5 shrink-0" />
                          <div>
                            <span className="font-bold text-[#162447]">{act.actor}</span>{' '}
                            <span className="text-[#475569]">{act.action}</span>{' '}
                            {act.target && <strong className="text-[#185ADB]">{act.target}</strong>}
                            <div className="text-[11px] text-[#94A3B8]">{act.timeAgo}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="guild-card p-5 bg-white">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-black text-lg text-[#162447] flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-[#F59E0B]" /> Saved Quests
                    </h3>
                    <Link to="/quests" className="text-xs font-bold text-[#185ADB] hover:underline">
                      Browse Board
                    </Link>
                  </div>
                  {savedQuests.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      Bookmark quests on the Quest Board to keep them handy here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {savedQuests.map((q) => (
                        <Link
                          key={q.id}
                          to="/quests"
                          className="block p-3 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] hover:border-[#185ADB] transition-colors"
                        >
                          <div className="font-bold text-sm text-[#162447]">{q.title}</div>
                          <div className="text-xs text-[#64748B] mt-0.5 flex items-center gap-2">
                            <span>{q.category}</span> ·{' '}
                            <span className="text-[#D97706] font-bold inline-flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-[#FFD43B]" /> {q.xp} XP
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'passport' && (
            <div className="guild-brutal-card p-6 sm:p-7 bg-[#FFFDF8] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DEC8] pb-5">
                <div className="flex items-center gap-4">
                  <MemberAvatar avatarId={currentUser.avatarId} size="xl" />
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#185ADB]">
                      GUILD PASSPORT · PORTABLE PORTFOLIO
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-black text-3xl text-[#162447]">
                        {currentUser.displayName}
                      </h2>
                      <RoleBadge role={currentUser.role} hideMember={false} />
                    </div>
                    <p className="text-xs font-bold text-[#64748B]">
                      {currentUser.flag} {currentUser.country} · {currentRank.name} · Joined{' '}
                      {currentUser.joinedDate}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="px-4 py-2 rounded-2xl bg-[#FFD43B] border-2 border-[#162447] text-center">
                    <div className="font-display font-black text-2xl text-[#162447]">
                      {currentUser.xp.toLocaleString()} XP
                    </div>
                    <div className="text-[10px] font-extrabold uppercase text-[#162447]">
                      Verified Ledger
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadGuildPassportPng({
                        username: currentUser.username,
                        country: currentUser.country,
                        flag: currentUser.flag,
                        rank: currentRank.name,
                        level: currentUser.level,
                        xp: currentUser.xp,
                        questsCompleted: completedQuestIds.length,
                        projectsJoined: myProjects.length,
                        skills: currentUser.skills,
                        joinedDate: currentUser.joinedDate,
                      })
                    }
                    className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2.5 text-xs border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                  >
                    <Download className="w-3.5 h-3.5" /> Export PNG
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {ACHIEVEMENT_BADGES.filter((b) => userAchievements.includes(b.id)).map((badge) => (
                  <span
                    key={badge.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#B45309]"
                  >
                    <span>{badge.icon}</span> {badge.name}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="font-display font-black text-sm uppercase text-[#64748B] mb-2">
                    Verified XP History
                  </h3>
                  <div className="space-y-2">
                    {xpTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-3 rounded-xl bg-white border border-[#DCE4F0] flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#162447]">{tx.description}</div>
                          <div className="text-[#94A3B8]">{tx.createdAt}</div>
                        </div>
                        <span className="font-extrabold text-[#16A34A]">+{tx.amount} XP</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display font-black text-sm uppercase text-[#64748B] mb-2">
                    Active Collaborations &amp; Skills
                  </h3>
                  <div className="p-4 rounded-2xl bg-white border border-[#DCE4F0] space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {currentUser.skills.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#185ADB] text-xs font-bold"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-[#475569]">
                      Projects joined: <strong>{myProjects.length}</strong> · Completed quests:{' '}
                      <strong>{completedQuestIds.length}</strong> · Languages:{' '}
                      <strong>{currentUser.languages.join(', ')}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quests' && (
            <div className="guild-card p-6 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-black text-2xl text-[#162447]">My Quests</h2>
                <Link to="/quests" className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs">
                  Find More Quests
                </Link>
              </div>
              {myQuests.length === 0 ? (
                <p className="text-sm text-[#64748B]">You haven&apos;t joined any quests yet.</p>
              ) : (
                <div className="space-y-3">
                  {myQuests.map((q) => {
                    const done = completedQuestIds.includes(q.id);
                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl border-2 border-[#DCE4F0] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-display font-extrabold text-base text-[#162447]">
                            {q.title}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {q.category} · +{q.xp} XP
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            done ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#FFF7ED] text-[#EA580C]'
                          }`}
                        >
                          {done ? 'Completed ✓' : 'In Progress'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="guild-card p-6 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-black text-2xl text-[#162447]">
                  My Projects &amp; Teams
                </h2>
                <Link to="/projects" className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs">
                  Explore Projects
                </Link>
              </div>
              {myProjects.length === 0 ? (
                <p className="text-sm text-[#64748B]">Join a project team to see it here!</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {myProjects.map((p) => (
                    <Link
                      key={p.id}
                      to="/projects"
                      className="p-4 rounded-2xl border-2 border-[#DCE4F0] hover:border-[#185ADB] transition-colors flex items-center gap-3.5"
                    >
                      <img src={p.image} alt={p.title} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                      <div>
                        <div className="font-display font-extrabold text-sm text-[#162447]">
                          {p.title}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          {p.domain} · {p.status}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="guild-card p-6 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-black text-2xl text-[#162447]">
                  My Registered Events
                </h2>
                <Link to="/events" className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs">
                  View Schedule
                </Link>
              </div>
              {myEvents.length === 0 ? (
                <p className="text-sm text-[#64748B]">No upcoming event RSVPs yet.</p>
              ) : (
                <div className="space-y-3">
                  {myEvents.map((e) => (
                    <div
                      key={e.id}
                      className="p-4 rounded-2xl border-2 border-[#DCE4F0] flex items-center justify-between"
                    >
                      <div>
                        <div className="font-display font-extrabold text-base text-[#162447]">
                          {e.title}
                        </div>
                        <div className="text-xs text-[#64748B]">{e.description}</div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-extrabold">
                        Registered ✓
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="guild-card p-6 bg-white space-y-5">
              {incomingInvites.length > 0 && (
                <div className="space-y-2.5 pb-4 border-b border-[#EEF2F7]">
                  <h3 className="font-display font-black text-base text-[#162447]">
                    Pending Collaboration Invites ({incomingInvites.length})
                  </h3>
                  {incomingInvites.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="text-xs">
                        <div className="font-extrabold text-[#162447]">
                          {inv.senderFlag} {inv.senderUsername} invited you to collaborate
                        </div>
                        <p className="text-[#475569] mt-0.5">{inv.message}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void respondCollaborationInvite(inv.id, 'Declined')}
                          className="px-3 py-1.5 rounded-full border border-[#FCA5A5] text-[#B91C1C] text-xs font-bold cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => void respondCollaborationInvite(inv.id, 'Accepted')}
                          className="px-3 py-1.5 rounded-full bg-[#22C55E] text-white text-xs font-bold cursor-pointer"
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <h2 className="font-display font-black text-2xl text-[#162447]">Notifications</h2>
                <button
                  type="button"
                  onClick={() => void markAllNotificationsRead()}
                  className="text-xs font-extrabold text-[#185ADB] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>
              <div className="space-y-2.5">
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#64748B]">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-4 rounded-2xl border ${
                        n.read ? 'bg-[#F8FAFC] border-[#E2E8F0]' : 'bg-[#EFF6FF] border-[#BFDBFE]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#162447]">{n.title}</span>
                        <span className="text-xs text-[#94A3B8]">{n.timeAgo}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#475569] mt-1">{n.detail}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'moderation' && isModerator && (
            <div className="guild-card p-6 bg-white space-y-4">
              <h2 className="font-display font-black text-2xl text-[#162447]">
                Moderation Queue
              </h2>
              {reports.length === 0 ? (
                <p className="text-sm text-[#64748B]">All clear — no moderation reports right now.</p>
              ) : (
                <div className="space-y-3">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-4 rounded-2xl border-2 border-[#DCE4F0] bg-[#FFFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="text-xs space-y-1">
                        <div className="font-extrabold text-[#162447]">
                          {rep.targetLabel} ·{' '}
                          <span className="text-[#185ADB]">{rep.status || 'Open'}</span>
                        </div>
                        <p className="text-[#334155]">{rep.reason}</p>
                        <div className="text-[#94A3B8]">{rep.createdAt}</div>
                      </div>
                      {rep.status === 'Open' && (
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void resolveReport(rep.id, 'Reviewed', 'Reviewed by moderator')}
                            className="px-3 py-1.5 rounded-full border border-[#DCE4F0] text-xs font-bold text-[#162447] cursor-pointer"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            type="button"
                            onClick={() => void resolveReport(rep.id, 'Resolved', 'Resolved by moderator')}
                            className="px-3 py-1.5 rounded-full bg-[#22C55E] text-white text-xs font-bold cursor-pointer"
                          >
                            Resolve
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'governance' && perms.canManageRoles && (
            <div className="guild-card p-6 bg-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-black text-2xl text-[#162447] flex items-center gap-2">
                    <Crown className="w-6 h-6 text-[#F59E0B]" /> Guild Role Governance
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Promote or update Guild roles ({GUILD_ROLE_META[perms.role].label} permissions active).
                  </p>
                </div>
                <RoleBadge role={currentUser.role} hideMember={false} />
              </div>

              <input
                type="text"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Filter members by @username or country..."
                className="w-full px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-[#FFFDF8]"
              />

              {roleError && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#B91C1C]">
                  {roleError}
                </div>
              )}

              <GuildWidgetProgress
                phase={rolePhase}
                savingLabel="Updating member role in Guild roster..."
                propagatingLabel="Notifying member & updating permissions..."
                syncedLabel="Role updated across Guild ✓"
              />

              <div className="space-y-2.5">
                {members
                  .filter(
                    (m) =>
                      !roleSearch.trim() ||
                      `${m.username} ${m.country} ${m.role ?? 'member'}`
                        .toLowerCase()
                        .includes(roleSearch.trim().toLowerCase()),
                  )
                  .map((m) => {
                    const memberRole = normalizeGuildRole(m.role);
                    const isSelf = m.id === currentUser.id;
                    const assignable = isSelf ? [] : getAssignableRoles(perms.role, memberRole);

                    return (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl border-2 border-[#DCE4F0] bg-[#FFFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <MemberAvatar avatarId={m.avatarId} size="sm" />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-extrabold text-sm text-[#162447]">
                                @{m.username}
                              </span>
                              <RoleBadge role={memberRole} hideMember={false} compact />
                              {isSelf && (
                                <span className="text-[10px] font-bold text-[#64748B]">(You)</span>
                              )}
                            </div>
                            <div className="text-xs text-[#64748B]">
                              {m.flag} {m.country} · {m.xp.toLocaleString()} XP ({m.rank})
                            </div>
                          </div>
                        </div>

                        {assignable.length > 0 ? (
                          <div className="flex items-center gap-2">
                            {roleBusyId === m.id && <GuildStarSpinner size="xs" label="Updating role" />}
                            <select
                              value={memberRole}
                              disabled={roleBusyId === m.id}
                              onChange={(e) => void handleAssignRole(m.id, e.target.value as GuildRole)}
                              aria-label={`Role for ${m.username}`}
                              className="px-3 py-1.5 rounded-xl border-2 border-[#DCE4F0] text-xs font-extrabold bg-white text-[#162447]"
                            >
                              {assignable.map((r) => (
                                <option key={r} value={r}>
                                  {GUILD_ROLE_META[r].label}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-[#94A3B8] inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> {isSelf ? 'Current account' : 'Protected role'}
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Two-Step Guildmaster Handover & Security Audit Trail */}
              <div className="pt-4 border-t border-[#EEF2F7] space-y-4">
                <div className="p-4 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE68A] space-y-3">
                  <div className="font-display font-black text-sm text-[#162447]">
                    Two-Step Guildmaster Handover
                  </div>
                  <p className="text-xs text-[#475569]">
                    Leadership transfers require explicit acceptance by the successor or Submaster co-signature and are logged to the immutable Governance Audit Trail.
                  </p>

                  {governanceTransfers
                    .filter((tr) => tr.status === 'Pending')
                    .map((tr) => (
                      <div
                        key={tr.id}
                        className="p-3 rounded-xl bg-white border border-[#FCD34D] flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <strong className="text-[#162447]">
                            Pending transfer: @{tr.fromUsername} → @{tr.toUsername}
                          </strong>
                          <div className="text-[#64748B]">{tr.createdAt}</div>
                        </div>
                        {(perms.role === 'submaster' || tr.toProfileId === currentUser.id) && (
                          <button
                            type="button"
                            disabled={transferBusy}
                            onClick={async () => {
                              setTransferBusy(true);
                              await confirmGuildmasterTransfer(tr.id);
                              setTransferBusy(false);
                            }}
                            className="guild-pill-btn bg-[#22C55E] text-white px-4 py-1.5 text-xs border border-[#162447]"
                          >
                            Confirm Handover
                          </button>
                        )}
                      </div>
                    ))}

                  {perms.canTransferGuildmaster && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={transferTargetId}
                        onChange={(e) => setTransferTargetId(e.target.value)}
                        aria-label="Select successor for Guildmaster handover"
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-bold bg-white text-[#162447]"
                      >
                        <option value="">Choose successor member...</option>
                        {members
                          .filter((m) => m.id !== currentUser.id)
                          .map((m) => (
                            <option key={m.id} value={m.id}>
                              @{m.username} ({GUILD_ROLE_META[normalizeGuildRole(m.role)].label})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!transferTargetId || transferBusy}
                        onClick={async () => {
                          setTransferBusy(true);
                          await requestGuildmasterTransfer(transferTargetId, 'Official Guildmaster handover');
                          setTransferTargetId('');
                          setTransferBusy(false);
                        }}
                        className="guild-pill-btn bg-[#185ADB] disabled:opacity-50 text-white px-4 py-2 text-xs border border-[#162447]"
                      >
                        {transferBusy ? 'Proposing...' : 'Propose Handover'}
                      </button>
                    </div>
                  )}
                </div>

                {auditLogs.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-display font-black text-sm uppercase text-[#162447]">
                      Security &amp; Governance Audit Trail
                    </h3>
                    <div className="divide-y divide-[#EEF2F7] rounded-2xl border border-[#DCE4F0] bg-[#FFFDF8]">
                      {auditLogs.slice(0, 8).map((entry) => (
                        <div key={entry.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                          <span>
                            <strong className="text-[#162447]">@{entry.actorUsername}</strong>{' '}
                            <span className="text-[#475569]">{entry.action}</span>{' '}
                            <span className="font-semibold text-[#185ADB]">({entry.targetType})</span>
                          </span>
                          <span className="text-[11px] text-[#94A3B8] shrink-0">{entry.createdAt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="guild-card p-6 bg-white space-y-4">
              <h2 className="font-display font-black text-2xl text-[#162447]">My Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#162447] mb-1">Display Name</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={displayNameDraft}
                    onChange={(e) => setDisplayNameDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#162447] mb-1">Passport Avatar</label>
                  <select
                    value={avatarDraft}
                    onChange={(e) => setAvatarDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm font-semibold bg-white"
                  >
                    {['pranav', 'zenith', 'devarjun', 'lunaraven', 'sakuradev', 'rizwen', 'meera', 'mateosol', 'elenav', 'kai'].map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#162447] mb-1">Country</label>
                  <select
                    value={countryDraft}
                    onChange={(e) => setCountryDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm font-semibold bg-white"
                  >
                    {COUNTRIES_LIST.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.flag} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#162447] mb-1">
                    Languages (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={langsDraft}
                    onChange={(e) => setLangsDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#162447] mb-1">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsDraft}
                  onChange={(e) => setSkillsDraft(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#162447] mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] text-sm bg-white"
                />
              </div>
              <GuildWidgetProgress
                phase={profileSyncPhase}
                savingLabel="Saving profile inside My Base..."
                propagatingLabel="Syncing updates to Member Directory..."
                syncedLabel="Profile saved & synced ✓"
              />
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447] disabled:opacity-70"
                >
                  {savingProfile ? (
                    <>
                      <GuildStarSpinner size="xs" label="Saving Profile" /> Saving Profile...
                    </>
                  ) : (
                    'Save Profile'
                  )}
                </button>
                {savedToast && (
                  <span className="text-xs font-extrabold text-[#16A34A]">
                    ✓ Saved &amp; updated in Member Directory!
                  </span>
                )}
              </div>
            </form>
          )}

          {activeTab === 'settings' && (
            <div className="guild-card p-6 bg-white space-y-5">
              <h2 className="font-display font-black text-2xl text-[#162447]">Settings &amp; Backend</h2>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] flex items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-sm text-[#162447]">Public Directory Visibility</div>
                    <div className="text-xs text-[#64748B]">
                      Allow members to discover your skills and country (email is never exposed).
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={currentUser.isPublic}
                    onChange={(e) => updateProfile({ isPublic: e.target.checked })}
                    className="w-5 h-5 accent-[#185ADB] cursor-pointer"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] flex items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-sm text-[#162447]">
                      Available for Cross-Border Teams
                    </div>
                    <div className="text-xs text-[#64748B]">
                      Show &ldquo;Open to team up&rdquo; badge on your Member Directory card.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={currentUser.availableForTeam}
                    onChange={(e) => updateProfile({ availableForTeam: e.target.checked })}
                    className="w-5 h-5 accent-[#185ADB] cursor-pointer"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-[#FDF6E9] border border-[#E8DEC8] flex items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-sm text-[#162447]">
                      The Open Table Weekly Pairing
                    </div>
                    <div className="text-xs text-[#64748B]">
                      Get matched once a week with a random international member for a short chat.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={currentUser.openTableOptedIn}
                    onChange={(e) => updateProfile({ openTableOptedIn: e.target.checked })}
                    className="w-5 h-5 accent-[#185ADB] cursor-pointer"
                  />
                </div>
              </div>

              {/* Supabase Live Backend Connector & Release Health Identity */}
              <div className="p-5 rounded-2xl bg-[#EFF6FF] border-2 border-[#BFDBFE] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-display font-black text-base text-[#162447] flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#185ADB]" /> Release Identity &amp; Backend Health
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      supabaseConnected
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-white text-[#64748B] border border-[#DCE4F0]'
                    }`}
                  >
                    {supabaseConnected ? 'Connected' : 'Local Demo Mode'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-white/90 rounded-xl p-2.5 border border-[#BFDBFE]">
                  <div>
                    <span className="text-[#64748B] block font-semibold">Build Commit</span>
                    <strong className="font-mono text-[#162447]" title={__GUILD_BUILD_INFO__.commitSha}>
                      {__GUILD_BUILD_INFO__.commitSha.slice(0, 12)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block font-semibold">Frontend Version</span>
                    <strong className="text-[#162447]">v{__GUILD_BUILD_INFO__.version}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block font-semibold">Target Migration</span>
                    <strong className="text-[#162447]">{__GUILD_BUILD_INFO__.expectedMigration.slice(0, 14)}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block font-semibold">Turnstile Gate</span>
                    <strong className={import.meta.env.VITE_TURNSTILE_SITE_KEY ? 'text-[#15803D]' : 'text-[#D97706]'}>
                      {import.meta.env.VITE_TURNSTILE_SITE_KEY ? 'Active ✓' : 'Unconfigured'}
                    </strong>
                  </div>
                </div>
                {envConfigured && !showAdvancedBackend ? (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                    <span>Connected via verified production build environment.</span>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedBackend(true)}
                      className="font-bold text-[#185ADB] hover:underline cursor-pointer"
                    >
                      Advanced
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-[#475569]">
                      Paste your Supabase Project URL and <strong>publishable anon key</strong> (never a{' '}
                      <code>service_role</code> key) after running <code>supabase/migrations/*.sql</code>.
                    </p>

                    {lastError && (
                      <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#B91C1C]">
                        {lastError}
                      </div>
                    )}

                    <form onSubmit={handleConnectSupabase} className="space-y-2.5">
                      <input
                        type="url"
                        required
                        value={sbUrlInput}
                        onChange={(e) => setSbUrlInput(e.target.value)}
                        placeholder="https://your-project-ref.supabase.co"
                        className="w-full px-3.5 py-2 rounded-xl border border-[#BFDBFE] bg-white text-xs font-medium"
                      />
                      <input
                        type="password"
                        required
                        value={sbKeyInput}
                        onChange={(e) => setSbKeyInput(e.target.value)}
                        placeholder="Publishable anon key (eyJ...)"
                        className="w-full px-3.5 py-2 rounded-xl border border-[#BFDBFE] bg-white text-xs font-medium"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={connectingBackend}
                          className="guild-pill-btn bg-[#185ADB] text-white px-4 py-2 text-xs border border-[#162447] disabled:opacity-70"
                        >
                          {connectingBackend ? (
                            <>
                              <GuildStarSpinner size="xs" label="Connecting" /> Connecting...
                            </>
                          ) : (
                            'Connect Supabase'
                          )}
                        </button>
                        {supabaseConnected && !envConfigured && (
                          <button
                            type="button"
                            onClick={disconnectSupabase}
                            className="guild-pill-btn bg-white text-[#475569] px-4 py-2 text-xs border border-[#DCE4F0]"
                          >
                            Disconnect
                          </button>
                        )}
                        {sbStatusMsg && <span className="text-xs font-bold text-[#185ADB]">{sbStatusMsg}</span>}
                      </div>
                    </form>
                  </>
                )}
              </div>

              <div className="pt-3 border-t border-[#EEF2F7] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-sm text-[#162447]">Reset Local Demo Data</div>
                  <div className="text-xs text-[#64748B]">
                    Restore default quests, projects, polls, and XP in your browser.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetDemoState}
                  className="guild-pill-btn bg-white border-2 border-[#DCE4F0] hover:border-[#FF7A1A] px-4 py-2 text-xs font-bold text-[#162447]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
                </button>
              </div>

              <div className="pt-3 border-t border-[#FEE2E2] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-bold text-sm text-[#B91C1C]">Deactivate Account &amp; Scrub Contact Info</div>
                    <div className="text-xs text-[#64748B]">
                      Removes private email and hides directory visibility cleanly while preserving governance continuity.
                    </div>
                  </div>
                  {!deactivateConfirm ? (
                    <button
                      type="button"
                      onClick={() => setDeactivateConfirm(true)}
                      className="guild-pill-btn bg-white border-2 border-[#FCA5A5] text-[#B91C1C] px-4 py-2 text-xs font-bold"
                    >
                      Deactivate Account...
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDeactivateConfirm(false)}
                        className="px-3 py-1.5 rounded-full text-xs font-bold border border-[#DCE4F0] text-[#475569]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setDeactivateError(null);
                          const res = await deactivateAccount();
                          if (!res.ok) {
                            setDeactivateError(res.error || 'Could not deactivate account.');
                          } else {
                            navigate('/');
                          }
                        }}
                        className="px-4 py-1.5 rounded-full text-xs font-extrabold bg-[#E11D48] text-white"
                      >
                        Confirm Deactivation
                      </button>
                    </div>
                  )}
                </div>
                {deactivateError && (
                  <p role="alert" className="text-xs font-bold text-[#DC2626]">
                    {deactivateError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
