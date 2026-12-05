import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Settings,
  Star,
  User,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { getNextRankForXp, getRankForXp } from '../data/ranks';
import { COUNTRIES_LIST } from '../data/members';
import { MemberAvatar } from '../components/illustrations/GuildArtwork';

type BaseTab =
  | 'dashboard'
  | 'quests'
  | 'projects'
  | 'events'
  | 'notifications'
  | 'profile'
  | 'settings';

export const MyBasePage: React.FC = () => {
  const {
    currentUser,
    quests,
    joinedQuestIds,
    completedQuestIds,
    savedQuestIds,
    projects,
    joinedProjectIds,
    events,
    registeredEventIds,
    activities,
    notifications,
    markAllNotificationsRead,
    updateProfile,
    logout,
    resetDemoState,
  } = useGuild();

  const [activeTab, setActiveTab] = useState<BaseTab>('dashboard');
  const navigate = useNavigate();

  // Editable Profile State
  const [bioDraft, setBioDraft] = useState(currentUser?.bio ?? '');
  const [skillsDraft, setSkillsDraft] = useState(currentUser?.skills.join(', ') ?? '');
  const [countryDraft, setCountryDraft] = useState(currentUser?.country ?? 'India');
  const [savedToast, setSavedToast] = useState(false);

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

  const sidebarItems: { id: BaseTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'quests', label: 'My Quests', icon: Compass, badge: myQuests.length },
    { id: 'projects', label: 'My Projects', icon: FolderKanban, badge: myProjects.length },
    { id: 'events', label: 'My Events', icon: Calendar, badge: myEvents.length },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.read).length || undefined,
    },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const countryObj = COUNTRIES_LIST.find((c) => c.name === countryDraft);
    updateProfile({
      bio: bioDraft.trim(),
      skills: skillsDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      country: countryDraft,
      flag: countryObj?.flag ?? currentUser.flag,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
          MY BASE
        </h1>
        <p className="text-base font-medium text-[#475569] mt-0.5">Your personal hub.</p>
      </div>

      {/* Sidebar + Content Grid matching the picture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Cobalt Sidebar */}
        <aside className="lg:col-span-3 rounded-3xl bg-[#1557D0] text-white p-4 border-2 border-[#162447] shadow-[0_6px_0_0_#162447] flex flex-col justify-between min-h-[460px]">
          <nav className="space-y-1.5" aria-label="My Base navigation">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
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
              logout();
              navigate('/');
            }}
            className="mt-6 w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-blue-100 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>
        </aside>

        {/* Right Workspace Panel */}
        <div className="lg:col-span-9 space-y-5">
          {activeTab === 'dashboard' && (
            <>
              {/* Profile Summary Card */}
              <div className="guild-card p-6 bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <MemberAvatar avatarId={currentUser.avatarId} size="lg" />
                    <div>
                      <h2 className="font-display font-black text-2xl text-[#162447]">
                        {currentUser.displayName}
                      </h2>
                      <p className="text-sm font-bold text-[#64748B]">
                        {currentUser.flag} {currentUser.country} · {currentRank.name} · Level{' '}
                        {currentUser.level}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="guild-pill-btn bg-[#FDF6E9] hover:bg-[#F5E8D0] text-[#162447] border border-[#DCE4F0] px-4 py-2 text-xs font-extrabold self-start sm:self-center"
                  >
                    Edit Profile
                  </button>
                </div>

                {/* XP Bar */}
                <div className="mt-5">
                  <div className="w-full h-3.5 rounded-full bg-[#E9F2FF] border border-[#CFE0F7] overflow-hidden">
                    <div
                      className="h-full bg-[#185ADB] rounded-full transition-all duration-500"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs font-bold text-[#64748B]">
                    <span>{currentUser.xp.toLocaleString()} XP</span>
                    <span>
                      {nextRank
                        ? `${nextRank.minXp.toLocaleString()} XP to ${nextRank.name}`
                        : 'Guild Legend Summit'}
                    </span>
                  </div>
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
                      {myQuests.length + 12}
                    </div>
                    <div className="text-xs font-bold text-[#EA580C] mt-1">Quests</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] text-center">
                    <div className="font-display font-black text-3xl text-[#162447]">
                      {myEvents.length + 11}
                    </div>
                    <div className="text-xs font-bold text-[#059669] mt-1">Events</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#EFF6FF] border border-[#BFDBFE] text-center">
                    <div className="font-display font-black text-3xl text-[#162447]">
                      {(currentUser.xp / 1000).toFixed(1)}K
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
                            done
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#FFF7ED] text-[#EA580C]'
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
                <h2 className="font-display font-black text-2xl text-[#162447]">My Projects &amp; Teams</h2>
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
                      <img
                        src={p.image}
                        alt={p.title}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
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
                <h2 className="font-display font-black text-2xl text-[#162447]">My Registered Events</h2>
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
            <div className="guild-card p-6 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-black text-2xl text-[#162447]">Notifications</h2>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-extrabold text-[#185ADB] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              </div>
              <div className="space-y-2.5">
                {notifications.map((n) => (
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
                ))}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="guild-card p-6 bg-white space-y-4">
              <h2 className="font-display font-black text-2xl text-[#162447]">My Profile</h2>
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
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  className="guild-pill-btn bg-[#185ADB] text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                >
                  Save Profile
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
              <h2 className="font-display font-black text-2xl text-[#162447]">Settings</h2>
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

              <div className="pt-3 border-t border-[#EEF2F7] flex items-center justify-between gap-4">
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
