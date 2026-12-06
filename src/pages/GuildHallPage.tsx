import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ChevronDown,
  Crown,
  Flag,
  Heart,
  Lock,
  Megaphone,
  MessageSquare,
  Pin,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useGuild } from '../context/GuildContext';
import { GuildHallTab, GuildPost } from '../types/guild';
import { MemberAvatar } from '../components/illustrations/GuildArtwork';
import { Modal } from '../components/ui/Modal';
import {
  GuildStarSpinner,
  GuildWidgetProgress,
  GuildWidgetSkeleton,
  WidgetSyncPhase,
} from '../components/ui/GuildLoaders';
import { MentionComposerInput, MentionText } from '../components/ui/MentionTools';
import { RoleBadge } from '../components/ui/RoleBadge';
import { getGuildPermissions } from '../lib/permissions';

const TABS: {
  id: GuildHallTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'Announcements',
    label: 'Announcements',
    subtitle: 'Official updates, releases & rules posted by Guild Leadership',
    icon: Megaphone,
  },
  {
    id: 'Discussions',
    label: 'Discussions',
    subtitle: 'Open forum threads, questions & showcases — type @username to tag members',
    icon: MessageSquare,
  },
  {
    id: 'Introductions',
    label: 'Introductions',
    subtitle: 'Meet new Guild Explorers around the world and wave hello',
    icon: UserPlus,
  },
  { id: 'Activity', label: 'Activity', subtitle: 'Live stream of guild events', icon: Activity },
  { id: 'Polls', label: 'Polls', subtitle: 'Vote on upcoming community decisions', icon: BarChart3 },
];

const ANNOUNCEMENT_TAGS = ['Release', 'Policy', 'Event', 'Milestone'];
const DISCUSSION_TAGS = ['Question', 'Showcase', 'Idea', 'Collaboration'];
const INTRO_TAGS = ['Builder', 'Designer', 'Explorer', 'Mentor'];

const REACTION_EMOJIS = ['🔥', '🎉', '👏', '💡'];
const PAGE_SIZE = 4;

export const GuildHallPage: React.FC = () => {
  const {
    currentUser,
    initialHydrated,
    members,
    posts,
    activities,
    pollOptions,
    votedPollOptionId,
    onlineCount,
    onlineMembers,
    createPost,
    deletePost,
    togglePinPost,
    toggleLikePost,
    toggleReaction,
    addPostReply,
    deleteComment,
    votePoll,
    submitReport,
  } = useGuild();

  const perms = useMemo(() => getGuildPermissions(currentUser), [currentUser]);

  const [activeTab, setActiveTab] = useState<GuildHallTab>('Announcements');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  // Per-tab composer fields
  const [composerTitle, setComposerTitle] = useState('');
  const [composerTag, setComposerTag] = useState('Question');
  const [composerText, setComposerText] = useState('');
  const [composerPhase, setComposerPhase] = useState<WidgetSyncPhase>('idle');
  const [composerError, setComposerError] = useState<string | null>(null);

  // Poll widget-local progress
  const [selectedPollOption, setSelectedPollOption] = useState<string>(
    votedPollOptionId || pollOptions[0]?.id || '',
  );
  const [pollPhase, setPollPhase] = useState<WidgetSyncPhase>('idle');

  // Replies, pinning & moderation
  const [openReplyPostId, setOpenReplyPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyPhaseByPost, setReplyPhaseByPost] = useState<Record<string, WidgetSyncPhase>>({});
  const [pinBusyId, setPinBusyId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<GuildPost | null>(null);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    if (votedPollOptionId && pollOptions.some((o) => o.id === votedPollOptionId)) {
      setSelectedPollOption(votedPollOptionId);
      return;
    }
    if (!pollOptions.some((o) => o.id === selectedPollOption)) {
      setSelectedPollOption(pollOptions[0]?.id || '');
    }
  }, [pollOptions, votedPollOptionId, selectedPollOption]);

  const filteredPosts = useMemo(() => {
    const tabPosts =
      activeTab === 'Announcements'
        ? posts.filter((p) => p.tab === 'Announcements')
        : activeTab === 'Discussions'
          ? posts.filter((p) => p.tab === 'Discussions')
          : activeTab === 'Introductions'
            ? posts.filter((p) => p.tab === 'Introductions')
            : posts;

    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? tabPosts
      : tabPosts.filter((p) =>
          `${p.author} ${p.country} ${p.title ?? ''} ${p.content} ${p.tag ?? ''}`
            .toLowerCase()
            .includes(q),
        );

    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [posts, activeTab, searchQuery]);

  const paginatedPosts = filteredPosts.slice(0, visibleLimit);
  const hasMorePosts = filteredPosts.length > visibleLimit;

  const composerTargetTab: GuildPost['tab'] =
    activeTab === 'Discussions' || activeTab === 'Introductions' ? activeTab : 'Announcements';

  const handleTabChange = (tab: GuildHallTab) => {
    setActiveTab(tab);
    setVisibleLimit(PAGE_SIZE);
    setComposerError(null);
    if (tab === 'Announcements') setComposerTag(ANNOUNCEMENT_TAGS[0]);
    if (tab === 'Discussions') setComposerTag(DISCUSSION_TAGS[0]);
    if (tab === 'Introductions') setComposerTag(INTRO_TAGS[0]);
  };

  const runPhasedPhase = (setter: (p: WidgetSyncPhase) => void, doneMs = 1300) => {
    setter('propagating');
    window.setTimeout(() => {
      setter('synced');
      window.setTimeout(() => setter('idle'), doneMs);
    }, 450);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim() || composerPhase === 'saving') return;
    setComposerError(null);
    setComposerPhase('saving');
    const chosenTag =
      composerTargetTab === 'Announcements'
        ? ANNOUNCEMENT_TAGS.includes(composerTag)
          ? composerTag
          : ANNOUNCEMENT_TAGS[0]
        : composerTargetTab === 'Discussions'
          ? DISCUSSION_TAGS.includes(composerTag)
            ? composerTag
            : DISCUSSION_TAGS[0]
          : INTRO_TAGS.includes(composerTag)
            ? composerTag
            : INTRO_TAGS[0];

    const res = await createPost(composerTargetTab, composerText, chosenTag, composerTitle.trim() || undefined);
    if (!res.ok) {
      setComposerPhase('idle');
      setComposerError(res.error || 'Could not publish post.');
      return;
    }
    setComposerTitle('');
    setComposerText('');
    runPhasedPhase(setComposerPhase);
  };

  const handleReplySubmit = async (postId: string) => {
    const draft = replyDrafts[postId];
    if (!draft?.trim()) return;
    setReplyPhaseByPost((prev) => ({ ...prev, [postId]: 'saving' }));
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    await addPostReply(postId, draft);
    setReplyPhaseByPost((prev) => ({ ...prev, [postId]: 'propagating' }));
    window.setTimeout(() => {
      setReplyPhaseByPost((prev) => ({ ...prev, [postId]: 'synced' }));
      window.setTimeout(() => {
        setReplyPhaseByPost((prev) => ({ ...prev, [postId]: 'idle' }));
      }, 1200);
    }, 450);
  };

  const handleVote = async () => {
    if (!selectedPollOption || pollPhase === 'saving') return;
    setPollPhase('saving');
    await votePoll(selectedPollOption);
    runPhasedPhase(setPollPhase);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;
    await submitReport('post', reportTarget.id, `Post by ${reportTarget.author}`, reportReason);
    setReportTarget(null);
    setReportReason('');
  };

  const totalVotes = pollOptions.reduce((sum, o) => sum + o.votes, 0);

  const dotColors: Record<string, string> = {
    green: 'bg-[#22C55E]',
    blue: 'bg-[#185ADB]',
    orange: 'bg-[#FF7A1A]',
    yellow: 'bg-[#FACC15]',
  };

  const activeTabMeta = TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      {/* Banner Header */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#162447] shadow-[0_6px_0_0_#162447] bg-[#FFF8EB] mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 p-6 sm:p-8 z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD43B] border border-[#162447] text-xs font-extrabold text-[#162447] mb-3">
              <Sparkles className="w-3.5 h-3.5" /> THE HEARTBEAT
            </div>
            <h1 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#162447] tracking-tight">
              GUILD HALL
            </h1>
            <p className="text-base font-medium text-[#475569] mt-1">
              {activeTabMeta.subtitle}
            </p>
          </div>
          <div className="lg:col-span-7 h-44 sm:h-52 lg:h-60 relative">
            <img
              src="./images/guild-hall-banner.jpg"
              alt="Sunlit circular Guild Hall interior with glowing star crest"
              className="w-full h-full object-cover"
            />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#FFF8EB] to-transparent" />
          </div>
        </div>
      </div>

      {/* Sub-nav Pill Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`guild-pill-btn px-4 py-2.5 text-sm border-2 transition-all ${
                isActive
                  ? 'bg-[#185ADB] text-white border-[#162447] shadow-[0_3px_0_0_#162447]'
                  : 'bg-white text-[#162447] border-[#DCE4F0] hover:border-[#185ADB]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {activeTab === 'Announcements' && (
            <div className="rounded-3xl bg-[#FFFBEB] border-2 border-[#F59E0B] p-5 sm:p-6 shadow-[0_4px_0_0_#FDE68A]">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#FFD43B] border border-[#162447] flex items-center justify-center shrink-0">
                    <Megaphone className="w-4 h-4 text-[#162447]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B45309] block">
                      OFFICIAL BROADCAST CHANNEL
                    </span>
                    <h2 className="font-display font-black text-xl text-[#162447]">
                      Welcome to Guild Base!
                    </h2>
                  </div>
                </div>
                <Star className="w-6 h-6 text-[#F59E0B] fill-[#FFD43B] shrink-0" />
              </div>
              <p className="text-sm sm:text-base text-[#334155] mt-2.5 leading-relaxed">
                Announcements are published strictly by Guildmasters, Submasters &amp; Moderators. Head to{' '}
                <button
                  type="button"
                  onClick={() => handleTabChange('Discussions')}
                  className="font-extrabold text-[#185ADB] underline cursor-pointer"
                >
                  Discussions
                </button>{' '}
                to open forum topics with <code className="px-1 rounded bg-white/80">@username</code> tags, or{' '}
                <button
                  type="button"
                  onClick={() => handleTabChange('Introductions')}
                  className="font-extrabold text-[#185ADB] underline cursor-pointer"
                >
                  Introductions
                </button>{' '}
                to share your story!
              </p>
              <div className="mt-3 flex items-center justify-between text-xs font-bold text-[#64748B]">
                <span>— Guild Base Council</span>
                <span>Pinned Charter</span>
              </div>
            </div>
          )}

          {activeTab === 'Activity' ? (
            <div className="guild-card p-6 bg-white space-y-3">
              <h3 className="font-display font-black text-xl text-[#162447]">
                Full Guild Activity Stream
              </h3>
              {!initialHydrated ? (
                <GuildWidgetSkeleton label="Loading Guild Activity..." rows={3} />
              ) : activities.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No activity recorded yet. Sign in, post in the Guild Hall, or join a quest to appear here!
                </p>
              ) : (
                <div className="divide-y divide-[#EEF2F7]">
                  {activities.map((act) => (
                    <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className={`w-2.5 h-2.5 rounded-full ${dotColors[act.dotColor]}`} />
                        <span className="text-sm text-[#162447]">
                          <strong>{act.actor}</strong> {act.action}{' '}
                          {act.target && <strong className="text-[#185ADB]">{act.target}</strong>}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#94A3B8]">{act.timeAgo}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'Polls' ? (
            <div className="guild-card p-6 bg-white space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[11px] font-extrabold text-[#185ADB] mb-2">
                  <BarChart3 className="w-3.5 h-3.5" /> ACTIVE GUILD POLL
                </div>
                <h2 className="font-display font-black text-2xl text-[#162447]">
                  Next Guild-Wide Event Theme?
                </h2>
                <p className="text-sm text-[#64748B] mt-1">
                  Every signed-in member gets one vote ({totalVotes} total {totalVotes === 1 ? 'vote' : 'votes'}).
                </p>
              </div>

              {!initialHydrated ? (
                <GuildWidgetSkeleton label="Loading Active Guild Poll..." rows={2} />
              ) : pollOptions.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No community polls are open right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {pollOptions.map((opt) => {
                    const pct = totalVotes ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const isSelected = selectedPollOption === opt.id;
                    const isVoted = votedPollOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedPollOption(opt.id)}
                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          isSelected || isVoted
                            ? 'border-[#185ADB] bg-[#EFF6FF]'
                            : 'border-[#DCE4F0] hover:border-[#185ADB] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-bold text-[#162447] mb-2">
                          <span>
                            {opt.label} {isVoted && '✓ (Your Vote)'}
                          </span>
                          <span className="text-[#185ADB]">
                            {pct}% ({opt.votes} {opt.votes === 1 ? 'vote' : 'votes'})
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                          <div
                            className="h-full bg-[#185ADB] rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}

                  <GuildWidgetProgress
                    phase={pollPhase}
                    savingLabel="Recording vote inside Poll widget..."
                    propagatingLabel="Syncing tallies to Guild Hall..."
                    syncedLabel="Vote recorded & synced ✓"
                  />

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                    {currentUser ? (
                      <button
                        type="button"
                        disabled={pollPhase === 'saving' || !selectedPollOption}
                        onClick={() => void handleVote()}
                        className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-70 text-white px-6 py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                      >
                        {pollPhase === 'saving' ? (
                          <>
                            <GuildStarSpinner size="xs" label="Voting" /> Recording Vote...
                          </>
                        ) : votedPollOptionId ? (
                          'Update My Vote'
                        ) : (
                          'Cast Vote'
                        )}
                      </button>
                    ) : (
                      <Link
                        to="/join"
                        className="guild-pill-btn bg-[#FFD43B] text-[#162447] px-5 py-2.5 text-xs font-extrabold border-2 border-[#162447]"
                      >
                        Sign in on Join the Guild to vote →
                      </Link>
                    )}
                    <span className="text-xs font-semibold text-[#64748B]">
                      Saved to live database poll tallies
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Search & Count */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  placeholder={`Search ${activeTab.toLowerCase()} by title, @member, keyword, or country...`}
                  aria-label="Search Guild Hall posts"
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-medium bg-white"
                />
              </div>

              {/* Distinct Tab-Specific Composer ABOVE or BELOW Feed (clean, visible for active participation) */}
              {composerTargetTab === 'Announcements' ? (
                currentUser && perms.canPostAnnouncements ? (
                  <form
                    onSubmit={handleCreatePost}
                    className="guild-brutal-card p-5 bg-[#FFFDF8] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#162447]">
                        <Crown className="w-4 h-4 text-[#F59E0B]" /> Publish Official Announcement
                      </span>
                      <RoleBadge role={currentUser.role} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        maxLength={140}
                        value={composerTitle}
                        onChange={(e) => setComposerTitle(e.target.value)}
                        placeholder="Announcement headline..."
                        className="sm:col-span-2 px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-bold bg-white"
                      />
                      <select
                        value={ANNOUNCEMENT_TAGS.includes(composerTag) ? composerTag : ANNOUNCEMENT_TAGS[0]}
                        onChange={(e) => setComposerTag(e.target.value)}
                        aria-label="Announcement category"
                        className="px-3 py-2 rounded-xl border-2 border-[#DCE4F0] text-xs font-extrabold bg-white text-[#162447]"
                      >
                        {ANNOUNCEMENT_TAGS.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <MentionComposerInput
                      multiline
                      rows={2}
                      value={composerText}
                      onChange={setComposerText}
                      members={members}
                      placeholder="Write the official update (type @username to notify members)..."
                      ariaLabel="Compose a post in Announcements"
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
                    />
                    {composerError && <p className="text-xs font-bold text-[#DC2626]">{composerError}</p>}
                    <GuildWidgetProgress
                      phase={composerPhase}
                      savingLabel="Publishing official announcement..."
                      propagatingLabel="Notifying tagged members & syncing feed..."
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={composerPhase === 'saving' || !composerText.trim()}
                        className="guild-pill-btn bg-[#FFD43B] hover:bg-[#FACC15] disabled:opacity-50 text-[#162447] px-5 py-2 text-xs font-extrabold border-2 border-[#162447] shadow-[0_2px_0_0_#162447]"
                      >
                        {composerPhase === 'saving' ? (
                          <>
                            <GuildStarSpinner size="xs" label="Publishing" /> Broadcasting...
                          </>
                        ) : (
                          <>
                            <Megaphone className="w-3.5 h-3.5" /> Broadcast Announcement
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-2xl border-2 border-[#DCE4F0] bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#475569]">
                    <div className="flex items-start gap-2 font-semibold leading-relaxed min-w-0">
                      <Lock className="w-4 h-4 text-[#185ADB] shrink-0 mt-0.5" />
                      <span>
                        Official Announcements are restricted to <strong>Guildmaster</strong>,{' '}
                        <strong>Submaster</strong>, and <strong>Moderators</strong>. Members can react &amp; reply below.
                      </span>
                    </div>
                    {!currentUser && (
                      <Link
                        to="/join"
                        className="font-extrabold text-[#185ADB] hover:underline shrink-0 self-start sm:self-center"
                      >
                        Sign In →
                      </Link>
                    )}
                  </div>
                )
              ) : null}

              {/* Feed Posts */}
              {!initialHydrated ? (
                <GuildWidgetSkeleton label={`Loading ${activeTab}...`} rows={3} />
              ) : paginatedPosts.length === 0 ? (
                <div className="guild-card p-8 bg-white text-center space-y-2">
                  <p className="font-display font-black text-lg text-[#162447]">
                    {searchQuery.trim()
                      ? `No ${activeTab.toLowerCase()} match "${searchQuery.trim()}"`
                      : `No ${activeTab.toLowerCase()} yet`}
                  </p>
                  <p className="text-sm text-[#64748B]">
                    {searchQuery.trim()
                      ? 'Try a different keyword or clear your search filter.'
                      : activeTab === 'Announcements'
                        ? 'Official announcements from Guild Leadership will appear here.'
                        : `Be the first member to post in ${activeTab} using the composer below!`}
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {paginatedPosts.map((post) => {
                    const replyOpen = openReplyPostId === post.id;
                    const replyPhase = replyPhaseByPost[post.id] ?? 'idle';
                    const isIntro = post.tab === 'Introductions';
                    const isAnnouncement = post.tab === 'Announcements';

                    return (
                      <article
                        key={post.id}
                        className={`guild-card p-5 transition-all ${
                          isAnnouncement
                            ? 'bg-[#FFFDF6] border-[#F59E0B]'
                            : isIntro
                              ? 'bg-[#F8FBFF] border-[#BFDBFE]'
                              : 'bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <Link
                            to={`/members?member=${encodeURIComponent(post.author)}`}
                            title={`View @${post.author}'s Guild Passport`}
                            className="shrink-0"
                          >
                            <MemberAvatar avatarId={post.avatarId} size="md" />
                          </Link>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/members?member=${encodeURIComponent(post.author)}`}
                                  className="font-display font-extrabold text-base text-[#162447] hover:text-[#185ADB] transition-colors"
                                >
                                  @{post.author}
                                </Link>
                                <RoleBadge role={post.authorRole} compact />
                                <span className="text-xs font-bold text-[#64748B]">
                                  {post.flag} {post.country}
                                </span>
                                <span className="text-xs text-[#94A3B8]">· {post.timeAgo}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {post.pinned && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-[11px] font-bold inline-flex items-center gap-1">
                                    <Pin className="w-3 h-3" /> Pinned
                                  </span>
                                )}
                                {post.tag && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#DCE4F0] text-[#475569] text-[11px] font-bold">
                                    {post.tag}
                                  </span>
                                )}
                                {perms.canPinPosts && (
                                  <button
                                    type="button"
                                    disabled={pinBusyId === post.id}
                                    onClick={async () => {
                                      setPinBusyId(post.id);
                                      await togglePinPost(post.id);
                                      setPinBusyId(null);
                                    }}
                                    className={`p-1 rounded-full transition-colors cursor-pointer ${
                                      post.pinned
                                        ? 'text-[#D97706] bg-[#FFFBEB]'
                                        : 'text-[#94A3B8] hover:text-[#185ADB]'
                                    }`}
                                    title={post.pinned ? 'Unpin post' : 'Pin post'}
                                    aria-label={post.pinned ? 'Unpin post' : 'Pin post'}
                                  >
                                    {pinBusyId === post.id ? (
                                      <GuildStarSpinner size="xs" label="Toggling pin" />
                                    ) : (
                                      <Pin className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setReportTarget(post)}
                                  className="p-1 rounded-full text-[#94A3B8] hover:text-[#E11D48] transition-colors cursor-pointer"
                                  title="Report post"
                                  aria-label="Report post"
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                </button>
                                {currentUser && post.authorId === currentUser.id && (
                                  <button
                                    type="button"
                                    onClick={() => void deletePost(post.id)}
                                    className="p-1 rounded-full text-[#94A3B8] hover:text-[#E11D48] transition-colors cursor-pointer"
                                    title="Delete post"
                                    aria-label="Delete post"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {post.title && (
                              <h3 className="font-display font-black text-lg text-[#162447] mt-1.5">
                                {post.title}
                              </h3>
                            )}

                            <p className="text-sm sm:text-[15px] text-[#1E293B] mt-1.5 leading-relaxed">
                              <MentionText text={post.content} members={members} />
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              {isIntro ? (
                                <button
                                  type="button"
                                  onClick={() => void toggleReaction(post.id, '👋')}
                                  className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                                    post.myReactions.includes('👋')
                                      ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#B45309]'
                                      : 'bg-white border-[#BFDBFE] text-[#185ADB] hover:bg-[#EFF6FF]'
                                  }`}
                                >
                                  <span>👋</span>
                                  <span>
                                    Wave Welcome {(post.reactions['👋'] ?? 0) > 0 ? `(${post.reactions['👋']})` : ''}
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleLikePost(post.id)}
                                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                                    post.likedByMe
                                      ? 'bg-[#FFF0F0] border-[#FF6B6B] text-[#E11D48]'
                                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-[#FF7A1A]'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-current' : ''}`} />
                                  {post.likes}
                                </button>
                              )}

                              {REACTION_EMOJIS.map((emoji) => {
                                const count = post.reactions[emoji] ?? 0;
                                const active = post.myReactions.includes(emoji);
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => void toggleReaction(post.id, emoji)}
                                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[#EFF6FF] border-[#185ADB] text-[#185ADB]'
                                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-[#185ADB]'
                                    }`}
                                  >
                                    <span>{emoji}</span>
                                    {count > 0 && <span>{count}</span>}
                                  </button>
                                );
                              })}

                              {isIntro && (
                                <Link
                                  to={`/members?member=${encodeURIComponent(post.author)}`}
                                  className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-full bg-white border border-[#DCE4F0] text-[#162447] hover:border-[#185ADB] hover:text-[#185ADB]"
                                >
                                  Passport →
                                </Link>
                              )}

                              <button
                                type="button"
                                onClick={() => setOpenReplyPostId(replyOpen ? null : post.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:border-[#185ADB] hover:text-[#185ADB] transition-colors cursor-pointer ml-auto"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
                              </button>
                            </div>

                            {replyOpen && (
                              <div className="mt-4 pt-3 border-t border-[#EEF2F7] space-y-3">
                                {post.replies.map((rep) => (
                                  <div
                                    key={rep.id}
                                    className="flex items-start justify-between gap-2.5 bg-[#FDF6E9] p-3 rounded-2xl"
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <MemberAvatar avatarId={rep.avatarId} size="sm" />
                                      <div className="text-xs">
                                        <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#162447]">
                                          <Link
                                            to={`/members?member=${encodeURIComponent(rep.author)}`}
                                            className="hover:text-[#185ADB]"
                                          >
                                            @{rep.author}
                                          </Link>
                                          <RoleBadge role={rep.authorRole} compact />
                                          <span>{rep.flag}</span>
                                          <span className="font-normal text-[#94A3B8]">· {rep.timeAgo}</span>
                                        </div>
                                        <p className="text-[#334155] mt-0.5">
                                          <MentionText text={rep.text} members={members} />
                                        </p>
                                      </div>
                                    </div>
                                    {currentUser && rep.authorId === currentUser.id && (
                                      <button
                                        type="button"
                                        onClick={() => void deleteComment(rep.id)}
                                        className="p-1 rounded-full text-[#94A3B8] hover:text-[#E11D48] cursor-pointer"
                                        aria-label="Delete reply"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                ))}

                                <GuildWidgetProgress
                                  phase={replyPhase}
                                  savingLabel="Posting reply & notifying @mentions..."
                                  propagatingLabel="Syncing thread replies..."
                                />

                                <div className="flex gap-2 items-center">
                                  <MentionComposerInput
                                    value={replyDrafts[post.id] || ''}
                                    onChange={(next) =>
                                      setReplyDrafts((prev) => ({ ...prev, [post.id]: next }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') void handleReplySubmit(post.id);
                                    }}
                                    members={members}
                                    placeholder={
                                      currentUser
                                        ? 'Write a warm reply (type @username to tag)...'
                                        : 'Sign in to reply...'
                                    }
                                    ariaLabel="Reply to post"
                                    className="w-full px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-xs font-medium bg-white"
                                  />
                                  <button
                                    type="button"
                                    disabled={replyPhase === 'saving' || !(replyDrafts[post.id] || '').trim()}
                                    onClick={() => void handleReplySubmit(post.id)}
                                    className="guild-pill-btn bg-[#185ADB] disabled:opacity-50 text-white px-4 py-2 text-xs shrink-0"
                                  >
                                    {replyPhase === 'saving' ? (
                                      <GuildStarSpinner size="xs" label="Sending reply" />
                                    ) : (
                                      'Reply'
                                    )}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {hasMorePosts && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                    className="guild-pill-btn bg-white border-2 border-[#DCE4F0] hover:border-[#185ADB] px-5 py-2 text-xs font-extrabold text-[#162447]"
                  >
                    <ChevronDown className="w-4 h-4" /> Load more ({filteredPosts.length - visibleLimit} remaining)
                  </button>
                </div>
              )}

              {/* Forum & Introduction Composer (below feed on Discussions / Introductions) */}
              {composerTargetTab !== 'Announcements' && (
                currentUser ? (
                  <form onSubmit={handleCreatePost} className="guild-card p-5 bg-white space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <MemberAvatar avatarId={currentUser.avatarId || 'pranav'} size="sm" />
                        <span className="font-display font-black text-sm text-[#162447]">
                          {composerTargetTab === 'Discussions'
                            ? 'Start a Forum Discussion'
                            : 'Introduce Yourself to the Guild'}
                        </span>
                      </div>
                      <select
                        value={
                          composerTargetTab === 'Discussions'
                            ? DISCUSSION_TAGS.includes(composerTag)
                              ? composerTag
                              : DISCUSSION_TAGS[0]
                            : INTRO_TAGS.includes(composerTag)
                              ? composerTag
                              : INTRO_TAGS[0]
                        }
                        onChange={(e) => setComposerTag(e.target.value)}
                        aria-label="Post topic tag"
                        className="px-3 py-1.5 rounded-xl border-2 border-[#DCE4F0] text-xs font-extrabold text-[#162447] bg-[#FFFDF8]"
                      >
                        {(composerTargetTab === 'Discussions' ? DISCUSSION_TAGS : INTRO_TAGS).map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      maxLength={140}
                      value={composerTitle}
                      onChange={(e) => setComposerTitle(e.target.value)}
                      placeholder={
                        composerTargetTab === 'Discussions'
                          ? 'Thread topic title (e.g. Looking for TypeScript & Figma teammates)...'
                          : 'Your headline (e.g. Building open audio tools from Tokyo)...'
                      }
                      className="w-full px-3.5 py-2 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm font-bold bg-[#FFFDF8]"
                    />

                    <MentionComposerInput
                      multiline
                      rows={2}
                      value={composerText}
                      onChange={setComposerText}
                      members={members}
                      placeholder={
                        composerTargetTab === 'Discussions'
                          ? 'Share ideas, ask a question, or tag someone with @username...'
                          : 'Share your origin story, skills, and what you want to build together...'
                      }
                      ariaLabel={`Compose a post in ${composerTargetTab}`}
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
                    />

                    {composerError && <p className="text-xs font-bold text-[#DC2626]">{composerError}</p>}

                    <GuildWidgetProgress
                      phase={composerPhase}
                      savingLabel={`Posting to ${composerTargetTab}...`}
                      propagatingLabel="Notifying @mentions & syncing feed..."
                    />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#64748B]">
                        Tip: type <code className="font-bold text-[#185ADB]">@username</code> to link directly to a Guild Passport
                      </span>
                      <button
                        type="submit"
                        disabled={composerPhase === 'saving' || !composerText.trim()}
                        className="guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 text-sm border-2 border-[#162447] shadow-[0_2px_0_0_#162447]"
                      >
                        {composerPhase === 'saving' ? (
                          <>
                            <GuildStarSpinner size="xs" label="Posting" /> Posting...
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" /> Post
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="guild-card p-4 bg-[#FFFDF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm font-semibold text-[#475569]">
                      Sign in with a verified Guild Passport to post in{' '}
                      <strong className="text-[#162447]">{composerTargetTab}</strong>, mention{' '}
                      <code>@members</code>, or reply to threads.
                    </div>
                    <Link
                      to="/join"
                      className="guild-pill-btn bg-[#FFD43B] hover:bg-[#FACC15] text-[#162447] px-4 py-2 text-xs font-extrabold border-2 border-[#162447] shrink-0"
                    >
                      Sign In to Post →
                    </Link>
                  </div>
                )
              )}
            </>
          )}
        </div>

        {/* Right Sidebar: Live Activity + Guild Poll */}
        <aside className="lg:col-span-4 min-w-0 space-y-5">
          <div className="guild-card p-5 bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-black text-lg text-[#162447]">Live Activity</h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#16A34A] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" /> {onlineCount} ONLINE
              </span>
            </div>
            {onlineMembers.length > 0 && (
              <div className="mb-3 pb-3 border-b border-[#EEF2F7] flex flex-wrap items-center gap-1.5">
                {onlineMembers.slice(0, 6).map((om) => (
                  <Link
                    key={om.username}
                    to={`/members?member=${encodeURIComponent(om.username)}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#185ADB] text-[11px] font-bold"
                  >
                    {om.flag} @{om.username}
                  </Link>
                ))}
              </div>
            )}
            {!initialHydrated ? (
              <GuildWidgetSkeleton label="Syncing live activity..." rows={2} />
            ) : activities.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                Activity will stream here as members join and post.
              </p>
            ) : (
              <div className="space-y-3.5">
                {activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="flex items-start gap-2.5 text-sm">
                    <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dotColors[act.dotColor]}`} />
                    <div className="leading-snug">
                      <span className="font-bold text-[#162447]">{act.actor}</span>{' '}
                      <span className="text-[#475569]">{act.action}</span>{' '}
                      {act.target && <span className="font-bold text-[#185ADB]">{act.target}</span>}
                      <div className="text-[11px] font-semibold text-[#94A3B8] mt-0.5">{act.timeAgo}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="guild-card p-5 bg-white space-y-3">
            <h3 className="font-display font-black text-lg text-[#162447]">Guild Poll</h3>
            {!initialHydrated ? (
              <GuildWidgetSkeleton label="Syncing Guild Poll..." rows={2} />
            ) : pollOptions.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No active community poll right now.
              </p>
            ) : (
              <>
                <p className="text-sm font-bold text-[#334155]">Next event theme?</p>

                <div className="space-y-2.5">
                  {pollOptions.map((opt) => {
                    const pct = totalVotes ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const isSelected = selectedPollOption === opt.id;
                    const showResults = totalVotes > 0 || Boolean(votedPollOptionId);
                    return (
                      <label
                        key={opt.id}
                        className={`block p-2.5 rounded-xl border-2 cursor-pointer transition-colors ${
                          isSelected ? 'border-[#185ADB] bg-[#EFF6FF]' : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#162447]">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="guild-sidebar-poll"
                              checked={isSelected}
                              onChange={() => setSelectedPollOption(opt.id)}
                              className="accent-[#185ADB]"
                            />
                            <span>{opt.label}</span>
                          </div>
                          {showResults && <span className="text-xs font-extrabold text-[#185ADB]">{pct}%</span>}
                        </div>
                        {showResults && (
                          <div className="w-full h-1.5 rounded-full bg-[#DCE4F0] mt-2 overflow-hidden">
                            <div className="h-full bg-[#185ADB] rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </label>
                    );
                  })}
                </div>

                <GuildWidgetProgress
                  phase={pollPhase}
                  savingLabel="Recording vote..."
                  propagatingLabel="Syncing poll tally..."
                  syncedLabel="Vote synced ✓"
                />

                <button
                  type="button"
                  disabled={pollPhase === 'saving' || !selectedPollOption}
                  onClick={() => void handleVote()}
                  className="w-full guild-pill-btn bg-[#185ADB] hover:bg-[#0F43B0] disabled:opacity-70 text-white py-2.5 text-sm border-2 border-[#162447] shadow-[0_3px_0_0_#162447]"
                >
                  {pollPhase === 'saving' ? (
                    <>
                      <GuildStarSpinner size="xs" label="Saving Vote" /> Voting...
                    </>
                  ) : votedPollOptionId ? (
                    'Update Vote'
                  ) : (
                    'Vote'
                  )}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Moderation Report Modal */}
      <Modal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        title="Report Content"
        subtitle={reportTarget ? `Flagging post by @${reportTarget.author}` : ''}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <textarea
            rows={3}
            required
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe why this should be reviewed by Guild moderators..."
            className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#DCE4F0] focus:border-[#185ADB] focus:outline-none text-sm bg-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="guild-pill-btn bg-white border-2 border-[#DCE4F0] px-4 py-2 text-xs text-[#475569]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="guild-pill-btn bg-[#E11D48] text-white px-5 py-2 text-xs border-2 border-[#162447]"
            >
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
