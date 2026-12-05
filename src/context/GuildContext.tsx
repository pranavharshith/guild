import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityItem,
  EventRsvpStatus,
  GuildEvent,
  GuildMember,
  GuildNotification,
  GuildPost,
  GuildProject,
  ModerationReport,
  PollOption,
  ProjectStatus,
  Quest,
  QuestCategory,
  QuestLifecycleStatus,
  QuestSubmission,
  RankName,
  UserProfile,
  XpTransaction,
} from '../types/guild';
import { INITIAL_QUESTS } from '../data/quests';
import { INITIAL_PROJECTS } from '../data/projects';
import { INITIAL_EVENTS } from '../data/events';
import { INITIAL_MEMBERS } from '../data/members';
import { INITIAL_ACTIVITY, INITIAL_POLL_OPTIONS, INITIAL_POSTS } from '../data/guildHall';
import { getLevelForXp, getRankForXp } from '../data/ranks';
import { getSupabaseClient, getSupabaseConfig, saveSupabaseConfig } from '../lib/supabase';

interface GuildState {
  currentUser: UserProfile | null;
  quests: Quest[];
  questLifecycle: Record<string, QuestLifecycleStatus>;
  joinedQuestIds: string[];
  completedQuestIds: string[];
  savedQuestIds: string[];
  questSubmissions: Record<string, QuestSubmission>;
  pendingReviewQueue: QuestSubmission[];
  projects: GuildProject[];
  joinedProjectIds: string[];
  events: GuildEvent[];
  registeredEventIds: string[];
  eventRsvpStatuses: Record<string, EventRsvpStatus>;
  eventReminders: string[];
  members: GuildMember[];
  posts: GuildPost[];
  activities: ActivityItem[];
  pollOptions: PollOption[];
  votedPollOptionId: string | null;
  notifications: GuildNotification[];
  xpTransactions: XpTransaction[];
  reports: ModerationReport[];
  monthlyMissionProgress: number;
}

const DEFAULT_DEMO_USER: UserProfile = {
  id: 'user-pranav',
  username: 'PranavHarshith',
  displayName: 'Pranav Harshith',
  email: 'pranav@guildbase.world',
  country: 'India',
  flag: '🇮🇳',
  avatarId: 'pranav',
  interests: ['Web Dev', 'Creative Design', 'AI Tools', 'Open Source'],
  skills: ['React', 'TypeScript', 'UI/UX', 'Python'],
  languages: ['English', 'Hindi', 'Telugu'],
  bio: 'Builder & explorer creating welcoming digital worlds across borders.',
  xp: 2400,
  level: 5,
  joinedDate: '2025-09-14',
  availableForTeam: true,
  isPublic: true,
  openTableOptedIn: true,
  role: 'reviewer',
};

const INITIAL_NOTIFICATIONS: GuildNotification[] = [
  {
    id: 'notif-1',
    title: 'Welcome to Guild Base!',
    detail: 'Your Explorer passport is active. Pick a quest on the Quest Board to earn XP.',
    timeAgo: '1h ago',
    read: false,
    type: 'welcome',
  },
  {
    id: 'notif-2',
    title: 'Buildathon 2025 waitlist open',
    detail: 'Main seats are full, but Waitlist RSVPs auto-promote whenever spots open!',
    timeAgo: '3h ago',
    read: false,
    type: 'event',
  },
];

const INITIAL_XP_LEDGER: XpTransaction[] = [
  {
    id: 'xp-1',
    amount: 100,
    sourceType: 'welcome',
    description: 'Joined Guild Base & unlocked First Spark',
    createdAt: 'Sep 14, 2025',
  },
  {
    id: 'xp-2',
    amount: 450,
    sourceType: 'quest',
    description: 'Approved quest: Build a useful web tool',
    createdAt: '2d ago',
  },
  {
    id: 'xp-3',
    amount: 600,
    sourceType: 'project',
    description: 'Shipped Meadow — 3D Social Garden M1',
    createdAt: '5d ago',
  },
];

const INITIAL_PENDING_QUEUE: QuestSubmission[] = [
  {
    id: 'sub-peer-1',
    questId: 'quest-design-48h',
    memberUsername: 'Meera',
    submittedAt: '35m ago',
    notes: 'Designed a warm neo-brutalist climate dashboard concept with accessible contrast tokens.',
    link: 'https://github.com/pranavharshith/guild',
    status: 'Pending',
  },
  {
    id: 'sub-peer-2',
    questId: 'quest-cross-border',
    memberUsername: 'MateoSol',
    submittedAt: '2h ago',
    notes: 'Co-created a Brazil × Japan rhythm postcard loop with SakuraDev.',
    link: 'https://github.com/pranavharshith/guild',
    status: 'Pending',
  },
];

const STORAGE_KEY = 'guild_base_state_v2';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val?: string | null): val is string {
  return Boolean(val && UUID_RE.test(val));
}

function buildInitialState(): GuildState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GuildState;
      if (parsed && Array.isArray(parsed.quests) && Array.isArray(parsed.projects)) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt storage
  }
  return {
    currentUser: null,
    quests: INITIAL_QUESTS,
    questLifecycle: {},
    joinedQuestIds: [],
    completedQuestIds: [],
    savedQuestIds: [],
    questSubmissions: {},
    pendingReviewQueue: INITIAL_PENDING_QUEUE,
    projects: INITIAL_PROJECTS,
    joinedProjectIds: [],
    events: INITIAL_EVENTS,
    registeredEventIds: [],
    eventRsvpStatuses: {},
    eventReminders: [],
    members: INITIAL_MEMBERS,
    posts: INITIAL_POSTS,
    activities: INITIAL_ACTIVITY,
    pollOptions: INITIAL_POLL_OPTIONS,
    votedPollOptionId: null,
    notifications: INITIAL_NOTIFICATIONS,
    xpTransactions: INITIAL_XP_LEDGER,
    reports: [],
    monthlyMissionProgress: 7420,
  };
}

interface JoinPayload {
  username: string;
  email: string;
  password?: string;
  captchaToken?: string;
  country: string;
  flag: string;
  avatarId: string;
  interests: string[];
  skills: string[];
  languages?: string[];
  isPublic?: boolean;
}

interface JoinResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  error?: string;
}

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface NewQuestPayload {
  title: string;
  description: string;
  category: QuestCategory;
  xp: number;
  durationLabel: string;
  maxSlots?: number;
}

interface NewProjectPayload {
  title: string;
  tagline: string;
  description: string;
  domain: GuildProject['domain'];
  lookingFor: string[];
  githubUrl?: string;
  crossBorder: boolean;
}

interface GuildContextValue extends GuildState {
  supabaseConnected: boolean;
  supabaseUrl: string | null;
  authUserId: string | null;
  authLoading: boolean;
  lastError: string | null;
  clearError: () => void;
  connectSupabase: (url: string, anonKey: string) => Promise<boolean>;
  disconnectSupabase: () => void;
  joinGuild: (payload: JoinPayload) => Promise<JoinResult>;
  loginDemoUser: (usernameOrEmail?: string, password?: string, captchaToken?: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  joinQuest: (questId: string) => Promise<{ ok: boolean; reason?: string }>;
  markQuestInProgress: (questId: string) => Promise<void>;
  toggleSaveQuest: (questId: string) => Promise<void>;
  submitQuest: (questId: string, notes: string, link?: string) => Promise<{ ok: boolean; error?: string }>;
  reviewSubmission: (
    submissionId: string,
    decision: 'Approved' | 'Changes Requested',
    feedback?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  proposeQuest: (payload: NewQuestPayload) => Promise<void>;
  joinProject: (projectId: string) => Promise<void>;
  applyToProject: (projectId: string, role: string, pitch: string) => Promise<void>;
  decideProjectApplication: (projectId: string, appId: string, status: 'Accepted' | 'Declined') => Promise<void>;
  createProject: (payload: NewProjectPayload) => Promise<void>;
  toggleProjectTask: (projectId: string, taskId: string) => Promise<void>;
  addProjectTask: (projectId: string, title: string) => Promise<void>;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  addProjectUpdate: (projectId: string, text: string) => void;
  addProjectComment: (projectId: string, text: string) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => Promise<void>;
  toggleEventRegistration: (eventId: string) => Promise<EventRsvpStatus | 'Cancelled'>;
  toggleEventReminder: (eventId: string) => Promise<void>;
  createPost: (tab: GuildPost['tab'], content: string, tag?: string) => Promise<void>;
  toggleLikePost: (postId: string) => void;
  toggleReaction: (postId: string, emoji: string) => Promise<void>;
  addPostReply: (postId: string, text: string) => Promise<void>;
  votePoll: (optionId: string) => Promise<void>;
  submitReport: (
    targetType: ModerationReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDemoState: () => void;
}

const GuildContext = createContext<GuildContextValue | null>(null);

export const GuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GuildState>(() => buildInitialState());
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(() => Boolean(getSupabaseConfig()));
  const [supabaseUrl, setSupabaseUrl] = useState<string | null>(() => getSupabaseConfig()?.url ?? null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getSupabaseConfig()));
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const hydrateFromSupabase = useCallback(async (userId: string | null, userEmail?: string) => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const [questsRes, eventsRes, projectsRes, tasksRes, pollsRes, pollOptsRes, pollVotesRes, profilesRes, postsRes, commentsRes, reactionsRes] =
      await Promise.all([
        sb.from('quests').select('id,slug,title,short_title,description,full_brief,category,xp,max_slots,deadline_at,duration_label,icon_type,deliverables').order('created_at', { ascending: true }).limit(50),
        sb.from('events').select('id,slug,title,description,starts_at_utc,iana_timezone,duration_minutes,is_all_day,format,category,host_name,host_country,capacity').order('starts_at_utc', { ascending: true }).limit(50),
        sb.from('projects').select('id,slug,owner_id,title,tagline,description,domain,status,image_url,github_url,demo_url,cross_border,looking_for,tags').order('created_at', { ascending: false }).limit(50),
        sb.from('project_tasks').select('id,project_id,title,status,assignee_name').limit(200),
        sb.from('polls').select('id,question').eq('is_active', true).limit(1),
        sb.from('poll_options').select('id,poll_id,label').limit(20),
        sb.from('poll_votes').select('poll_id,option_id,profile_id').limit(500),
        sb.from('profiles').select('id,username,display_name,country,flag,avatar_id,bio,skills,interests,languages,available_for_team,is_public,xp,level,rank,open_table_opted_in,created_at').eq('is_public', true).limit(100),
        sb.from('posts').select('id,author_id,tab,content,tag,pinned,created_at').order('created_at', { ascending: false }).limit(50),
        sb.from('comments').select('id,post_id,author_id,content,created_at').order('created_at', { ascending: true }).limit(200),
        sb.from('post_reactions').select('post_id,profile_id,emoji').limit(500),
      ]);

    // Authenticated user-scoped reads
    let myProfileData: Record<string, unknown> | null = null;
    let myRole: UserProfile['role'] = 'member';
    let myQuestMembers: { quest_id: string; lifecycle_status: QuestLifecycleStatus; saved: boolean }[] = [];
    let mySubmissions: { id: string; quest_id: string; member_id: string; notes: string; evidence_url: string | null; status: QuestSubmission['status']; submitted_at: string }[] = [];
    let myRsvps: { event_id: string; rsvp_status: string; reminder_enabled: boolean }[] = [];
    let myXpTx: { id: string; amount: number; source_type: XpTransaction['sourceType']; description: string; created_at: string }[] = [];
    let myNotifs: { id: string; title: string; detail: string; kind: GuildNotification['type']; read: boolean; created_at: string }[] = [];
    let myProjMembers: { project_id: string; member_id: string; role: string; application_status: string; pitch: string | null }[] = [];

    if (userId) {
      const [profRes, memRes, qmRes, subRes, rsvpRes, xpRes, notifRes, pmRes] = await Promise.all([
        sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
        sb.from('memberships').select('role').eq('profile_id', userId).maybeSingle(),
        sb.from('quest_members').select('quest_id,lifecycle_status,saved').eq('member_id', userId),
        sb.from('submissions').select('id,quest_id,member_id,notes,evidence_url,status,submitted_at').limit(50),
        sb.from('event_rsvps').select('event_id,rsvp_status,reminder_enabled').eq('member_id', userId),
        sb.from('xp_transactions').select('id,amount,source_type,description,created_at').eq('member_id', userId).order('created_at', { ascending: false }).limit(50),
        sb.from('notifications').select('id,title,detail,kind,read,created_at').eq('member_id', userId).order('created_at', { ascending: false }).limit(30),
        sb.from('project_members').select('project_id,member_id,role,application_status,pitch').limit(200),
      ]);

      myProfileData = (profRes.data as Record<string, unknown> | null) ?? null;
      myRole = (memRes.data?.role as UserProfile['role']) ?? 'member';
      myQuestMembers = (qmRes.data as typeof myQuestMembers) ?? [];
      mySubmissions = (subRes.data as typeof mySubmissions) ?? [];
      myRsvps = (rsvpRes.data as typeof myRsvps) ?? [];
      myXpTx = (xpRes.data as typeof myXpTx) ?? [];
      myNotifs = (notifRes.data as typeof myNotifs) ?? [];
      myProjMembers = (pmRes.data as typeof myProjMembers) ?? [];
    }

    setState((prev) => {
      // Map quests & preserve rich defaults
      const questBySlug = new Map(prev.quests.map((q) => [q.id, q]));
      const questSlugByUuid = new Map<string, string>();
      if (questsRes.data && questsRes.data.length > 0) {
        for (const r of questsRes.data) {
          questSlugByUuid.set(r.id, r.slug);
          const ex = questBySlug.get(r.slug);
          questBySlug.set(r.slug, {
            id: r.slug,
            dbId: r.id,
            title: r.title,
            shortTitle: r.short_title ?? ex?.shortTitle,
            description: r.description,
            fullBrief: r.full_brief,
            category: r.category,
            xp: r.xp,
            joinedCount: ex?.joinedCount ?? 0,
            maxSlots: r.max_slots ?? undefined,
            deadlineIso: r.deadline_at ?? undefined,
            durationLabel: r.duration_label,
            featuredColor: ex?.featuredColor,
            iconType: r.icon_type,
            deliverables: r.deliverables ?? [],
          });
        }
      }
      const nextQuests = Array.from(questBySlug.values());

      // Events
      const eventBySlug = new Map(prev.events.map((e) => [e.id, e]));
      const eventSlugByUuid = new Map<string, string>();
      if (eventsRes.data && eventsRes.data.length > 0) {
        for (const r of eventsRes.data) {
          eventSlugByUuid.set(r.id, r.slug);
          const ex = eventBySlug.get(r.slug);
          eventBySlug.set(r.slug, {
            id: r.slug,
            dbId: r.id,
            title: r.title,
            description: r.description,
            isoStart: r.starts_at_utc,
            ianaTimezone: r.iana_timezone,
            durationMinutes: r.duration_minutes,
            isAllDay: r.is_all_day,
            format: r.format,
            category: r.category,
            host: r.host_name,
            hostCountry: r.host_country,
            attendeeCount: ex?.attendeeCount ?? 0,
            capacity: r.capacity,
            waitlistCount: ex?.waitlistCount ?? 0,
            ctaLabel: ex?.ctaLabel ?? 'Register',
            isPast: ex?.isPast,
          });
        }
      }
      const nextEvents = Array.from(eventBySlug.values());

      // Profiles map for author lookups
      const dbProfilesById = new Map<string, Record<string, unknown>>();
      for (const p of profilesRes.data ?? []) {
        dbProfilesById.set(p.id, p);
      }

      // Projects + tasks + project_members
      const projBySlug = new Map(prev.projects.map((p) => [p.id, p]));
      const projSlugByUuid = new Map<string, string>();
      if (projectsRes.data && projectsRes.data.length > 0) {
        for (const r of projectsRes.data) {
          projSlugByUuid.set(r.id, r.slug);
          const ex = projBySlug.get(r.slug);
          const dbTasks = (tasksRes.data ?? [])
            .filter((t) => t.project_id === r.id)
            .map((t) => ({
              id: t.id,
              dbId: t.id,
              title: t.title,
              status: t.status as 'todo' | 'doing' | 'done',
              assignee: t.assignee_name,
            }));

          const dbMembers = myProjMembers.filter((m) => m.project_id === r.id);
          const acceptedTeam = dbMembers
            .filter((m) => m.application_status === 'Accepted')
            .map((m) => {
              const prof = dbProfilesById.get(m.member_id);
              return {
                name: String(prof?.username ?? 'GuildMember'),
                role: m.role,
                country: String(prof?.country ?? 'Global'),
                flag: String(prof?.flag ?? '🌍'),
                avatarId: String(prof?.avatar_id ?? 'pranav'),
              };
            });
          const pendingApps = dbMembers
            .filter((m) => m.application_status === 'Pending')
            .map((m) => {
              const prof = dbProfilesById.get(m.member_id);
              return {
                id: `${m.project_id}:${m.member_id}`,
                memberId: m.member_id,
                applicant: String(prof?.username ?? 'Explorer'),
                flag: String(prof?.flag ?? '🌍'),
                avatarId: String(prof?.avatar_id ?? 'pranav'),
                role: m.role,
                pitch: m.pitch || 'Ready to collaborate!',
                status: 'Pending' as const,
              };
            });

          projBySlug.set(r.slug, {
            id: r.slug,
            dbId: r.id,
            ownerId: r.owner_id ?? ex?.ownerId,
            title: r.title,
            tagline: r.tagline,
            description: r.description,
            domain: r.domain,
            status: r.status,
            image: r.image_url,
            githubUrl: r.github_url ?? ex?.githubUrl,
            demoUrl: r.demo_url ?? ex?.demoUrl,
            memberCount: acceptedTeam.length > 0 ? acceptedTeam.length : ex?.memberCount ?? 1,
            teamMembers: acceptedTeam.length > 0 ? acceptedTeam : ex?.teamMembers ?? [],
            lookingFor: r.looking_for ?? [],
            tags: r.tags ?? [],
            tasks: dbTasks.length > 0 ? dbTasks : ex?.tasks ?? [],
            milestones: ex?.milestones ?? [],
            applications: pendingApps.length > 0 ? pendingApps : ex?.applications ?? [],
            updates: ex?.updates ?? [],
            comments: ex?.comments ?? [],
            crossBorder: r.cross_border,
          });
        }
      }
      const nextProjects = Array.from(projBySlug.values());

      // Public members merged with seeded showcase members
      const memberByUsername = new Map(prev.members.map((m) => [m.username.toLowerCase(), m]));
      for (const p of profilesRes.data ?? []) {
        const uname = String(p.username);
        memberByUsername.set(uname.toLowerCase(), {
          id: String(p.id),
          username: uname,
          displayName: String(p.display_name || uname),
          country: String(p.country || 'Global'),
          flag: String(p.flag || '🌍'),
          skills: (p.skills as string[])?.length ? (p.skills as string[]) : ['Explorer'],
          interests: (p.interests as string[]) ?? [],
          languages: (p.languages as string[]) ?? ['English'],
          xp: Number(p.xp ?? 100),
          questsCompleted: 0,
          eventsAttended: 0,
          projectsJoined: 0,
          rank: (p.rank as RankName) || 'Newcomer',
          level: Number(p.level ?? 1),
          avatarId: String(p.avatar_id || 'pranav'),
          bio: String(p.bio || ''),
          availableForTeam: Boolean(p.available_for_team),
          isPublic: Boolean(p.is_public),
          openTableOptedIn: Boolean(p.open_table_opted_in),
          joinedDate: String(p.created_at || '').slice(0, 10) || '2026-12-05',
          badges: ['first-spark'],
        });
      }

      // Live Guild Hall posts merged above seed posts
      let nextPosts = prev.posts;
      if (postsRes.data && postsRes.data.length > 0) {
        const dbPosts: GuildPost[] = postsRes.data.map((p) => {
          const prof = dbProfilesById.get(p.author_id);
          const postComments = (commentsRes.data ?? [])
            .filter((c) => c.post_id === p.id)
            .map((c) => {
              const cp = dbProfilesById.get(c.author_id);
              return {
                id: c.id,
                author: String(cp?.username ?? 'Explorer'),
                flag: String(cp?.flag ?? '🌍'),
                avatarId: String(cp?.avatar_id ?? 'pranav'),
                text: c.content,
                timeAgo: new Date(c.created_at).toLocaleDateString(),
              };
            });
          const postReacts = (reactionsRes.data ?? []).filter((r) => r.post_id === p.id);
          const reactions: Record<string, number> = {};
          const myReactions: string[] = [];
          for (const r of postReacts) {
            reactions[r.emoji] = (reactions[r.emoji] ?? 0) + 1;
            if (userId && r.profile_id === userId) myReactions.push(r.emoji);
          }
          return {
            id: p.id,
            dbId: p.id,
            tab: p.tab as GuildPost['tab'],
            author: String(prof?.username ?? 'Explorer'),
            country: String(prof?.country ?? 'Global'),
            flag: String(prof?.flag ?? '🌍'),
            avatarId: String(prof?.avatar_id ?? 'pranav'),
            timeAgo: new Date(p.created_at).toLocaleDateString(),
            content: p.content,
            likes: postReacts.filter((r) => r.emoji === '❤️').length,
            likedByMe: myReactions.includes('❤️'),
            pinned: Boolean(p.pinned),
            reactions,
            myReactions,
            replies: postComments,
            tag: p.tag ?? undefined,
          };
        });
        const dbIds = new Set(dbPosts.map((d) => d.id));
        nextPosts = [...dbPosts, ...prev.posts.filter((p) => !dbIds.has(p.id) && !isUuid(p.id))];
      }

      // Active Poll from DB
      let nextPollOptions = prev.pollOptions;
      let nextVotedOptionId = prev.votedPollOptionId;
      const activePoll = pollsRes.data?.[0];
      if (activePoll && pollOptsRes.data && pollOptsRes.data.length > 0) {
        const opts = pollOptsRes.data.filter((o) => o.poll_id === activePoll.id);
        if (opts.length > 0) {
          nextPollOptions = opts.map((o) => ({
            id: o.id,
            dbId: o.id,
            pollDbId: activePoll.id,
            label: o.label,
            votes: (pollVotesRes.data ?? []).filter((v) => v.option_id === o.id).length,
          }));
          if (userId) {
            const myVote = (pollVotesRes.data ?? []).find(
              (v) => v.poll_id === activePoll.id && v.profile_id === userId,
            );
            nextVotedOptionId = myVote?.option_id ?? null;
          }
        }
      }

      // Authenticated user hydration
      let nextUser = prev.currentUser;
      let nextLifecycle = prev.questLifecycle;
      let nextJoinedQuests = prev.joinedQuestIds;
      let nextCompletedQuests = prev.completedQuestIds;
      let nextSavedQuests = prev.savedQuestIds;
      let nextSubmissions = prev.questSubmissions;
      let nextPendingQueue = prev.pendingReviewQueue;
      let nextJoinedProjects = prev.joinedProjectIds;
      let nextRegEvents = prev.registeredEventIds;
      let nextEventStatuses = prev.eventRsvpStatuses;
      let nextReminders = prev.eventReminders;
      let nextXpTx = prev.xpTransactions;
      let nextNotifs = prev.notifications;

      if (userId && myProfileData) {
        nextUser = {
          id: userId,
          username: String(myProfileData.username),
          displayName: String(myProfileData.display_name || myProfileData.username),
          email: userEmail || '',
          country: String(myProfileData.country || 'Global'),
          flag: String(myProfileData.flag || '🌍'),
          avatarId: String(myProfileData.avatar_id || 'pranav'),
          interests: (myProfileData.interests as string[]) ?? [],
          skills: (myProfileData.skills as string[]) ?? [],
          languages: (myProfileData.languages as string[]) ?? ['English'],
          bio: String(myProfileData.bio || ''),
          xp: Number(myProfileData.xp ?? 100),
          level: Number(myProfileData.level ?? 1),
          joinedDate: String(myProfileData.created_at || '').slice(0, 10),
          availableForTeam: Boolean(myProfileData.available_for_team),
          isPublic: Boolean(myProfileData.is_public),
          openTableOptedIn: Boolean(myProfileData.open_table_opted_in),
          role: myRole,
        };

        nextLifecycle = {};
        nextJoinedQuests = [];
        nextCompletedQuests = [];
        nextSavedQuests = [];
        for (const qm of myQuestMembers) {
          const slug = questSlugByUuid.get(qm.quest_id) || qm.quest_id;
          nextLifecycle[slug] = qm.lifecycle_status;
          nextJoinedQuests.push(slug);
          if (qm.lifecycle_status === 'Completed') nextCompletedQuests.push(slug);
          if (qm.saved) nextSavedQuests.push(slug);
        }

        nextSubmissions = {};
        const pendingDbSubs: QuestSubmission[] = [];
        for (const s of mySubmissions) {
          const slug = questSlugByUuid.get(s.quest_id) || s.quest_id;
          const prof = dbProfilesById.get(s.member_id);
          const subObj: QuestSubmission = {
            id: s.id,
            dbId: s.id,
            questId: slug,
            memberId: s.member_id,
            memberUsername: String(prof?.username ?? nextUser.username),
            submittedAt: new Date(s.submitted_at).toLocaleDateString(),
            notes: s.notes,
            link: s.evidence_url ?? undefined,
            status: s.status,
          };
          if (s.member_id === userId) {
            nextSubmissions[slug] = subObj;
          }
          if (s.status === 'Pending') {
            pendingDbSubs.push(subObj);
          }
        }
        nextPendingQueue = pendingDbSubs;

        nextJoinedProjects = myProjMembers
          .filter((pm) => pm.member_id === userId && pm.application_status === 'Accepted')
          .map((pm) => projSlugByUuid.get(pm.project_id) || pm.project_id);

        nextRegEvents = [];
        nextEventStatuses = {};
        nextReminders = [];
        for (const r of myRsvps) {
          const slug = eventSlugByUuid.get(r.event_id) || r.event_id;
          if (r.rsvp_status === 'Confirmed' || r.rsvp_status === 'Waitlisted') {
            nextRegEvents.push(slug);
            nextEventStatuses[slug] = r.rsvp_status;
          }
          if (r.reminder_enabled) nextReminders.push(slug);
        }

        nextXpTx = myXpTx.map((t) => ({
          id: t.id,
          amount: t.amount,
          sourceType: t.source_type,
          description: t.description,
          createdAt: new Date(t.created_at).toLocaleDateString(),
        }));

        nextNotifs = myNotifs.map((n) => ({
          id: n.id,
          title: n.title,
          detail: n.detail,
          type: n.kind,
          read: n.read,
          timeAgo: new Date(n.created_at).toLocaleDateString(),
        }));
      }

      return {
        ...prev,
        currentUser: nextUser,
        quests: nextQuests,
        questLifecycle: nextLifecycle,
        joinedQuestIds: nextJoinedQuests,
        completedQuestIds: nextCompletedQuests,
        savedQuestIds: nextSavedQuests,
        questSubmissions: nextSubmissions,
        pendingReviewQueue: nextPendingQueue,
        projects: nextProjects,
        joinedProjectIds: nextJoinedProjects,
        events: nextEvents,
        registeredEventIds: nextRegEvents,
        eventRsvpStatuses: nextEventStatuses,
        eventReminders: nextReminders,
        members: Array.from(memberByUsername.values()),
        posts: nextPosts,
        pollOptions: nextPollOptions,
        votedPollOptionId: nextVotedOptionId,
        xpTransactions: nextXpTx,
        notifications: nextNotifs,
      };
    });
  }, []);

  // Initialize Supabase Auth listener & Realtime subscription
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    void sb.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const uid = data.session?.user?.id ?? null;
      setAuthUserId(uid);
      await hydrateFromSupabase(uid, data.session?.user?.email ?? undefined);
      if (mounted) setAuthLoading(false);
    });

    const { data: authSub } = sb.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setAuthUserId(uid);
      void hydrateFromSupabase(uid, session?.user?.email ?? undefined);
    });

    const channel = sb
      .channel('guild-base-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, () => {
        void hydrateFromSupabase(authUserId);
      })
      .subscribe();

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
      sb.removeChannel(channel);
    };
  }, [supabaseConnected, hydrateFromSupabase, authUserId]);

  const clearError = () => setLastError(null);

  const connectSupabase = async (url: string, anonKey: string): Promise<boolean> => {
    try {
      saveSupabaseConfig({ url, anonKey });
      const client = getSupabaseClient();
      if (!client) {
        setSupabaseConnected(false);
        return false;
      }
      const { error } = await client.from('achievements').select('id').limit(1);
      if (error && error.code !== 'PGRST116') {
        setLastError(`Connected URL, but schema check returned: ${error.message}`);
      } else {
        setLastError(null);
      }
      setSupabaseConnected(true);
      setSupabaseUrl(url.trim());
      return true;
    } catch (err) {
      setLastError(String(err));
      return false;
    }
  };

  const disconnectSupabase = () => {
    saveSupabaseConfig(null);
    setSupabaseConnected(false);
    setSupabaseUrl(null);
    setAuthUserId(null);
  };

  const pushActivity = (
    activities: ActivityItem[],
    actor: string,
    action: string,
    target: string | undefined,
    dotColor: ActivityItem['dotColor'],
  ): ActivityItem[] => {
    const entry: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor,
      action,
      target,
      timeAgo: 'Just now',
      dotColor,
    };
    return [entry, ...activities].slice(0, 12);
  };

  const joinGuild = async (payload: JoinPayload): Promise<JoinResult> => {
    const cleanUsername = payload.username.trim() || 'Explorer';
    const sb = getSupabaseClient();

    if (sb) {
      const pw = payload.password || '';
      const strongPw =
        pw.length >= 12 &&
        /[a-z]/.test(pw) &&
        /[A-Z]/.test(pw) &&
        /[0-9]/.test(pw) &&
        /[^A-Za-z0-9]/.test(pw);
      if (!strongPw) {
        const msg =
          'Password must be at least 12 characters and include uppercase, lowercase, a number, and a special character.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const { data, error } = await sb.auth.signUp({
        email: payload.email.trim(),
        password: pw,
        options: {
          emailRedirectTo: window.location.origin + window.location.pathname,
          captchaToken: payload.captchaToken,
          data: {
            username: cleanUsername,
            country: payload.country,
            flag: payload.flag,
            avatar_id: payload.avatarId || 'pranav',
          },
        },
      });

      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }

      // If email confirmation is enabled on Supabase Auth, session is null until email verified
      if (!data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }

      if (data.user) {
        setAuthUserId(data.user.id);
        await sb
          .from('profiles')
          .update({
            skills: payload.skills,
            interests: payload.interests,
            languages: payload.languages ?? ['English'],
            is_public: payload.isPublic ?? true,
          })
          .eq('id', data.user.id);

        await hydrateFromSupabase(data.user.id, data.user.email ?? undefined);
        setLastError(null);
        return { ok: true };
      }
    }

    // Local demo fallback when Supabase is not configured
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      username: cleanUsername,
      displayName: cleanUsername,
      email: payload.email.trim() || `${cleanUsername.toLowerCase()}@guildbase.world`,
      country: payload.country,
      flag: payload.flag,
      avatarId: payload.avatarId || 'pranav',
      interests: payload.interests.length > 0 ? payload.interests : ['Community', 'Building'],
      skills: payload.skills.length > 0 ? payload.skills : ['Explorer'],
      languages: payload.languages?.length ? payload.languages : ['English'],
      bio: `New guild explorer arriving from ${payload.country}!`,
      xp: 100,
      level: 1,
      joinedDate: new Date().toISOString().slice(0, 10),
      availableForTeam: true,
      isPublic: payload.isPublic ?? true,
      openTableOptedIn: false,
      role: 'member',
    };

    const newMember: GuildMember = {
      id: newUser.id,
      username: newUser.username,
      displayName: newUser.displayName,
      country: newUser.country,
      flag: newUser.flag,
      skills: newUser.skills.slice(0, 2),
      interests: newUser.interests,
      languages: newUser.languages,
      xp: 100,
      questsCompleted: 0,
      eventsAttended: 0,
      projectsJoined: 0,
      rank: 'Newcomer',
      level: 1,
      avatarId: newUser.avatarId,
      bio: newUser.bio,
      availableForTeam: true,
      isPublic: newUser.isPublic,
      openTableOptedIn: false,
      joinedDate: newUser.joinedDate,
      badges: ['first-spark'],
    };

    setState((prev) => ({
      ...prev,
      currentUser: newUser,
      questLifecycle: {},
      joinedQuestIds: [],
      completedQuestIds: [],
      savedQuestIds: [],
      questSubmissions: {},
      joinedProjectIds: [],
      registeredEventIds: [],
      eventRsvpStatuses: {},
      xpTransactions: [
        {
          id: `xp-${Date.now()}`,
          amount: 100,
          sourceType: 'welcome',
          description: 'Joined Guild Base & unlocked First Spark',
          createdAt: 'Just now',
        },
      ],
      members: [newMember, ...prev.members.filter((m) => m.username !== cleanUsername)],
      activities: pushActivity(prev.activities, cleanUsername, 'joined the guild', undefined, 'green'),
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: `Welcome aboard, ${cleanUsername}!`,
          detail: 'You earned +100 XP & the First Spark badge for joining Guild Base.',
          timeAgo: 'Just now',
          read: false,
          type: 'welcome',
        },
        ...prev.notifications,
      ],
    }));
    return { ok: true };
  };

  const loginDemoUser = async (
    usernameOrEmail?: string,
    password?: string,
    captchaToken?: string,
  ): Promise<LoginResult> => {
    const sb = getSupabaseClient();
    if (sb && usernameOrEmail?.includes('@') && password) {
      const { data, error } = await sb.auth.signInWithPassword({
        email: usernameOrEmail.trim(),
        password,
        options: { captchaToken },
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      if (data.user) {
        setAuthUserId(data.user.id);
        await hydrateFromSupabase(data.user.id, data.user.email ?? undefined);
        setLastError(null);
        return { ok: true };
      }
    }

    if (sb && (!usernameOrEmail || !password)) {
      // Allow explicit demo preview fallback only if user didn't enter email+password
      if (usernameOrEmail?.includes('@')) {
        const msg = 'Please enter your password to sign in.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
    }

    setState((prev) => {
      if (usernameOrEmail && usernameOrEmail.trim()) {
        const q = usernameOrEmail.trim().toLowerCase();
        const found = prev.members.find((m) => m.username.toLowerCase() === q);
        if (found) {
          return {
            ...prev,
            currentUser: {
              id: found.id,
              username: found.username,
              displayName: found.displayName,
              email: `${found.username.toLowerCase()}@guildbase.world`,
              country: found.country,
              flag: found.flag,
              avatarId: found.avatarId,
              interests: found.interests,
              skills: found.skills,
              languages: found.languages,
              bio: found.bio,
              xp: found.xp,
              level: found.level,
              joinedDate: found.joinedDate,
              availableForTeam: found.availableForTeam,
              isPublic: found.isPublic,
              openTableOptedIn: found.openTableOptedIn,
              role: 'member',
            },
          };
        }
      }
      return { ...prev, currentUser: DEFAULT_DEMO_USER };
    });
    return { ok: true };
  };

  const logout = async () => {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    setAuthUserId(null);
    setState((prev) => ({
      ...prev,
      currentUser: null,
      joinedQuestIds: [],
      completedQuestIds: [],
      savedQuestIds: [],
      questLifecycle: {},
      questSubmissions: {},
      joinedProjectIds: [],
      registeredEventIds: [],
      eventRsvpStatuses: {},
    }));
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    const sb = getSupabaseClient();
    if (sb && authUserId) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.displayName !== undefined) dbPatch.display_name = patch.displayName;
      if (patch.country !== undefined) dbPatch.country = patch.country;
      if (patch.flag !== undefined) dbPatch.flag = patch.flag;
      if (patch.bio !== undefined) dbPatch.bio = patch.bio;
      if (patch.skills !== undefined) dbPatch.skills = patch.skills;
      if (patch.interests !== undefined) dbPatch.interests = patch.interests;
      if (patch.languages !== undefined) dbPatch.languages = patch.languages;
      if (patch.availableForTeam !== undefined) dbPatch.available_for_team = patch.availableForTeam;
      if (patch.isPublic !== undefined) dbPatch.is_public = patch.isPublic;
      if (patch.openTableOptedIn !== undefined) dbPatch.open_table_opted_in = patch.openTableOptedIn;

      if (Object.keys(dbPatch).length > 0) {
        const { error } = await sb.from('profiles').update(dbPatch).eq('id', authUserId);
        if (error) setLastError(error.message);
      }
    }

    setState((prev) => {
      if (!prev.currentUser) return prev;
      const updated = { ...prev.currentUser, ...patch };
      return {
        ...prev,
        currentUser: updated,
        members: prev.members.map((m) =>
          m.username === prev.currentUser?.username
            ? {
                ...m,
                displayName: updated.displayName,
                country: updated.country,
                flag: updated.flag,
                bio: updated.bio,
                skills: updated.skills,
                interests: updated.interests,
                languages: updated.languages,
                availableForTeam: updated.availableForTeam,
                isPublic: updated.isPublic,
                openTableOptedIn: updated.openTableOptedIn,
              }
            : m,
        ),
      };
    });
  };

  const joinQuest = async (questId: string): Promise<{ ok: boolean; reason?: string }> => {
    const targetQuest = state.quests.find((q) => q.id === questId);
    if (!targetQuest) return { ok: false, reason: 'Quest not found.' };
    if (state.joinedQuestIds.includes(questId)) return { ok: true };
    if (targetQuest.deadlineIso && new Date(targetQuest.deadlineIso).getTime() < Date.now()) {
      return { ok: false, reason: 'This quest deadline has passed.' };
    }
    if (targetQuest.maxSlots && targetQuest.joinedCount >= targetQuest.maxSlots) {
      return { ok: false, reason: 'All quest slots are currently filled.' };
    }

    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(targetQuest.dbId)) {
      const { error } = await sb.rpc('claim_quest_slot', { p_quest_id: targetQuest.dbId });
      if (error) {
        setLastError(error.message);
        return { ok: false, reason: error.message };
      }
    } else if (sb && !authUserId && supabaseConnected) {
      return { ok: false, reason: 'Please sign in on Join the Guild to claim a quest slot.' };
    }

    setState((prev) => {
      if (prev.joinedQuestIds.includes(questId)) return prev;
      const quest = prev.quests.find((q) => q.id === questId);
      if (!quest) return prev;
      if (quest.maxSlots && quest.joinedCount >= quest.maxSlots) return prev;
      const actor = prev.currentUser?.username ?? 'Guest Explorer';
      return {
        ...prev,
        joinedQuestIds: [...prev.joinedQuestIds, questId],
        questLifecycle: { ...prev.questLifecycle, [questId]: 'Joined' },
        quests: prev.quests.map((q) =>
          q.id === questId ? { ...q, joinedCount: q.joinedCount + 1 } : q,
        ),
        activities: pushActivity(prev.activities, actor, 'accepted quest', `"${quest.title}"`, 'blue'),
      };
    });
    return { ok: true };
  };

  const markQuestInProgress = async (questId: string) => {
    const targetQuest = state.quests.find((q) => q.id === questId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(targetQuest?.dbId)) {
      const { error } = await sb
        .from('quest_members')
        .update({ lifecycle_status: 'In Progress' })
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId);
      if (error) setLastError(error.message);
    }

    setState((prev) => ({
      ...prev,
      questLifecycle: { ...prev.questLifecycle, [questId]: 'In Progress' },
    }));
  };

  const toggleSaveQuest = async (questId: string) => {
    const isCurrentlySaved = state.savedQuestIds.includes(questId);
    const targetQuest = state.quests.find((q) => q.id === questId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(targetQuest?.dbId)) {
      await sb
        .from('quest_members')
        .update({ saved: !isCurrentlySaved })
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId);
    }

    setState((prev) => ({
      ...prev,
      savedQuestIds: prev.savedQuestIds.includes(questId)
        ? prev.savedQuestIds.filter((id) => id !== questId)
        : [...prev.savedQuestIds, questId],
    }));
  };

  const submitQuest = async (
    questId: string,
    notes: string,
    link?: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const targetQuest = state.quests.find((q) => q.id === questId);
    if (!targetQuest) return { ok: false, error: 'Quest not found.' };
    if (notes.trim().length < 5) {
      const msg = 'Please write at least 5 characters describing your quest submission.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const sb = getSupabaseClient();
    let dbSubId: string | undefined;

    if (sb && authUserId && isUuid(targetQuest.dbId)) {
      const { data: existingSub } = await sb
        .from('submissions')
        .select('id')
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId)
        .maybeSingle();

      if (existingSub?.id) {
        const { data: upd, error: updErr } = await sb
          .from('submissions')
          .update({ notes: notes.trim(), evidence_url: link || null, status: 'Pending' })
          .eq('id', existingSub.id)
          .select('id')
          .single();
        if (updErr) {
          setLastError(updErr.message);
          return { ok: false, error: updErr.message };
        }
        dbSubId = upd.id;
      } else {
        const { data: ins, error: insErr } = await sb
          .from('submissions')
          .insert({
            quest_id: targetQuest.dbId,
            member_id: authUserId,
            notes: notes.trim(),
            evidence_url: link || null,
          })
          .select('id')
          .single();
        if (insErr) {
          setLastError(insErr.message);
          return { ok: false, error: insErr.message };
        }
        dbSubId = ins.id;
      }

      await sb
        .from('quest_members')
        .update({ lifecycle_status: 'Submitted' })
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId);
    }

    setState((prev) => {
      const quest = prev.quests.find((q) => q.id === questId);
      if (!quest || prev.completedQuestIds.includes(questId)) return prev;
      const actor = prev.currentUser?.username ?? 'Explorer';
      const joinedQuestIds = prev.joinedQuestIds.includes(questId)
        ? prev.joinedQuestIds
        : [...prev.joinedQuestIds, questId];

      const submission: QuestSubmission = {
        id: dbSubId || `sub-${Date.now()}`,
        dbId: dbSubId,
        questId,
        memberId: authUserId || undefined,
        memberUsername: actor,
        submittedAt: 'Just now',
        notes: notes.trim(),
        link,
        status: 'Pending',
      };

      return {
        ...prev,
        joinedQuestIds,
        questLifecycle: { ...prev.questLifecycle, [questId]: 'Submitted' },
        questSubmissions: {
          ...prev.questSubmissions,
          [questId]: submission,
        },
        pendingReviewQueue: [
          submission,
          ...prev.pendingReviewQueue.filter((s) => !(s.questId === questId && s.memberUsername === actor)),
        ],
        activities: pushActivity(
          prev.activities,
          actor,
          'submitted evidence for',
          `"${quest.title}"`,
          'yellow',
        ),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: 'Submission Sent for Review',
            detail: `Your evidence for "${quest.title}" is now in the Peer Review Queue.`,
            timeAgo: 'Just now',
            read: false,
            type: 'quest',
          },
          ...prev.notifications,
        ],
      };
    });

    return { ok: true };
  };

  // Trusted Review Approval -> Enforces no self-review & executes server RPC when connected
  const reviewSubmission = async (
    submissionId: string,
    decision: 'Approved' | 'Changes Requested',
    feedback?: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const sub = state.pendingReviewQueue.find((s) => s.id === submissionId);
    if (!sub) return { ok: false, error: 'Submission not found.' };

    if (state.currentUser && sub.memberUsername === state.currentUser.username) {
      const msg = 'You cannot approve or review your own quest submission.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(sub.dbId || sub.id)) {
      const { error } = await sb.rpc('review_quest_submission', {
        p_submission_id: sub.dbId || sub.id,
        p_decision: decision,
        p_feedback: feedback?.trim() || '',
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    }

    setState((prev) => {
      const targetSub = prev.pendingReviewQueue.find((s) => s.id === submissionId);
      if (!targetSub) return prev;
      const quest = prev.quests.find((q) => q.id === targetSub.questId);
      if (!quest) return prev;

      const reviewer = prev.currentUser?.username ?? 'GuildReviewer';
      const nextQueue = prev.pendingReviewQueue.filter((s) => s.id !== submissionId);

      if (decision === 'Approved') {
        return {
          ...prev,
          pendingReviewQueue: nextQueue,
          members: prev.members.map((m) =>
            m.username === targetSub.memberUsername
              ? {
                  ...m,
                  xp: m.xp + quest.xp,
                  questsCompleted: m.questsCompleted + 1,
                  rank: getRankForXp(m.xp + quest.xp).name,
                  level: getLevelForXp(m.xp + quest.xp),
                }
              : m,
          ),
          activities: pushActivity(
            prev.activities,
            targetSub.memberUsername,
            'completed',
            `"${quest.title}" (+${quest.xp} XP)`,
            'green',
          ),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: `Reviewed ${targetSub.memberUsername}'s Quest`,
              detail: `Approved "${quest.title}" (+${quest.xp} XP credited to ${targetSub.memberUsername}).`,
              timeAgo: 'Just now',
              read: false,
              type: 'quest',
            },
            ...prev.notifications,
          ],
          monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 80),
        };
      }

      return {
        ...prev,
        pendingReviewQueue: nextQueue,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: 'Feedback Sent',
            detail: `${reviewer} requested updates on "${quest.title}" for ${targetSub.memberUsername}.`,
            timeAgo: 'Just now',
            read: false,
            type: 'quest',
          },
          ...prev.notifications,
        ],
      };
    });

    return { ok: true };
  };

  const proposeQuest = async (payload: NewQuestPayload) => {
    const actor = state.currentUser?.username ?? 'Community Member';
    const iconMap: Record<QuestCategory, Quest['iconType']> = {
      Creative: 'palette',
      Technical: 'code',
      Social: 'handshake',
      Knowledge: 'book',
      Community: 'globe',
    };
    const slug = `quest-${Date.now()}`;
    const sb = getSupabaseClient();
    let dbId: string | undefined;

    if (sb && authUserId) {
      const { data, error } = await sb
        .from('quests')
        .insert({
          slug,
          title: payload.title.trim(),
          description: payload.description.trim(),
          full_brief: payload.description.trim(),
          category: payload.category,
          xp: payload.xp,
          max_slots: payload.maxSlots ?? null,
          duration_label: payload.durationLabel,
          icon_type: iconMap[payload.category],
          deliverables: ['Share your creation or reflection with the guild', 'Tag collaborators if teamed up'],
          proposed_by: authUserId,
        })
        .select('id')
        .single();
      if (error) {
        setLastError(error.message);
      } else if (data?.id) {
        dbId = data.id;
        await sb.rpc('claim_quest_slot', { p_quest_id: dbId });
      }
    }

    const newQuest: Quest = {
      id: slug,
      dbId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      fullBrief: payload.description.trim(),
      category: payload.category,
      xp: payload.xp,
      joinedCount: 1,
      maxSlots: payload.maxSlots,
      durationLabel: payload.durationLabel,
      iconType: iconMap[payload.category],
      deliverables: ['Share your creation or reflection with the guild', 'Tag collaborators if teamed up'],
      proposedBy: actor,
    };

    setState((prev) => ({
      ...prev,
      quests: [newQuest, ...prev.quests],
      joinedQuestIds: [...prev.joinedQuestIds, newQuest.id],
      questLifecycle: { ...prev.questLifecycle, [newQuest.id]: 'Joined' },
      activities: pushActivity(prev.activities, actor, 'proposed a new quest', `"${newQuest.title}"`, 'orange'),
    }));
  };

  const joinProject = async (projectId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(project?.dbId)) {
      // RLS requires Pending unless project owner; apply safely
      const isOwner = project.ownerId === authUserId;
      const { error } = await sb.from('project_members').insert({
        project_id: project.dbId,
        member_id: authUserId,
        role: state.currentUser?.skills[0] || 'Collaborator',
        application_status: isOwner ? 'Accepted' : 'Pending',
        pitch: 'Quick join request from Projects board.',
      });
      if (error) {
        setLastError(error.message);
        return;
      }
      if (!isOwner) {
        setState((prev) => ({
          ...prev,
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: 'Join Request Sent',
              detail: `Your request to join "${project.title}" is pending team owner approval.`,
              timeAgo: 'Just now',
              read: false,
              type: 'project',
            },
            ...prev.notifications,
          ],
        }));
        return;
      }
    }

    setState((prev) => {
      if (prev.joinedProjectIds.includes(projectId)) return prev;
      const actor = prev.currentUser;
      const pTarget = prev.projects.find((p) => p.id === projectId);
      if (!pTarget) return prev;
      return {
        ...prev,
        joinedProjectIds: [...prev.joinedProjectIds, projectId],
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                memberCount: p.memberCount + 1,
                teamMembers: actor
                  ? [
                      ...p.teamMembers,
                      {
                        name: actor.username,
                        role: actor.skills[0] || 'Collaborator',
                        country: actor.country,
                        flag: actor.flag,
                        avatarId: actor.avatarId,
                      },
                    ]
                  : p.teamMembers,
              }
            : p,
        ),
        activities: pushActivity(prev.activities, actor?.username ?? 'Explorer', 'joined project', pTarget.title, 'orange'),
        monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 40),
      };
    });
  };

  const applyToProject = async (projectId: string, role: string, pitch: string) => {
    const actor = state.currentUser;
    if (!pitch.trim()) return;
    const project = state.projects.find((p) => p.id === projectId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(project?.dbId)) {
      const { error } = await sb.from('project_members').insert({
        project_id: project.dbId,
        member_id: authUserId,
        role: role || 'Collaborator',
        application_status: 'Pending',
        pitch: pitch.trim(),
      });
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              applications: [
                ...p.applications,
                {
                  id: `${project?.dbId || projectId}:${authUserId || Date.now()}`,
                  memberId: authUserId || undefined,
                  applicant: actor?.username ?? 'GuestExplorer',
                  flag: actor?.flag ?? '🌍',
                  avatarId: actor?.avatarId ?? 'pranav',
                  role: role || 'Collaborator',
                  pitch: pitch.trim(),
                  status: 'Pending',
                },
              ],
            }
          : p,
      ),
    }));
  };

  const decideProjectApplication = async (
    projectId: string,
    appId: string,
    status: 'Accepted' | 'Declined',
  ) => {
    const project = state.projects.find((p) => p.id === projectId);
    const app = project?.applications.find((a) => a.id === appId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(project?.dbId) && isUuid(app?.memberId)) {
      const { error } = await sb
        .from('project_members')
        .update({ application_status: status })
        .eq('project_id', project.dbId)
        .eq('member_id', app.memberId);
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const targetApp = p.applications.find((a) => a.id === appId);
        const updatedApps = p.applications.map((a) => (a.id === appId ? { ...a, status } : a));
        if (status === 'Accepted' && targetApp) {
          return {
            ...p,
            memberCount: p.memberCount + 1,
            applications: updatedApps,
            teamMembers: [
              ...p.teamMembers,
              {
                name: targetApp.applicant,
                role: targetApp.role,
                country: 'Global',
                flag: targetApp.flag,
                avatarId: targetApp.avatarId,
              },
            ],
          };
        }
        return { ...p, applications: updatedApps };
      }),
    }));
  };

  const createProject = async (payload: NewProjectPayload) => {
    const actor = state.currentUser;
    const domainImages: Record<GuildProject['domain'], string> = {
      Web: './images/project-meadow.jpg',
      Mobile: './images/project-optix.jpg',
      Game: './images/project-interconnect.jpg',
      AI: './images/project-creature.jpg',
      Design: './images/project-meadow.jpg',
      Community: './images/project-interconnect.jpg',
    };
    const slug = `proj-${Date.now()}`;
    const sb = getSupabaseClient();
    let dbId: string | undefined;

    if (sb && authUserId) {
      const { data, error } = await sb
        .from('projects')
        .insert({
          slug,
          title: payload.title.trim(),
          tagline: payload.tagline.trim(),
          description: payload.description.trim(),
          domain: payload.domain,
          status: 'Open',
          image_url: domainImages[payload.domain],
          github_url: payload.githubUrl?.trim() || null,
          cross_border: payload.crossBorder,
          looking_for: payload.lookingFor,
          tags: [payload.domain, 'New Idea'],
          owner_id: authUserId,
        })
        .select('id')
        .single();
      if (error) {
        setLastError(error.message);
      } else if (data?.id) {
        dbId = data.id;
        await sb.from('project_members').insert({
          project_id: dbId,
          member_id: authUserId,
          role: 'Project Founder',
          application_status: 'Accepted',
        });
        await sb.from('project_tasks').insert({
          project_id: dbId,
          title: 'Kickoff project brief & recruit first collaborators',
          status: 'doing',
          assignee_name: actor?.username ?? 'Founder',
        });
      }
    }

    const newProj: GuildProject = {
      id: slug,
      dbId,
      ownerId: authUserId || undefined,
      title: payload.title.trim(),
      tagline: payload.tagline.trim(),
      description: payload.description.trim(),
      domain: payload.domain,
      status: 'Open',
      image: domainImages[payload.domain],
      githubUrl: payload.githubUrl?.trim() || undefined,
      memberCount: 1,
      crossBorder: payload.crossBorder,
      lookingFor: payload.lookingFor,
      tags: [payload.domain, 'New Idea'],
      teamMembers: [
        {
          name: actor?.username ?? 'Explorer',
          role: 'Project Founder',
          country: actor?.country ?? 'Global',
          flag: actor?.flag ?? '🌍',
          avatarId: actor?.avatarId ?? 'pranav',
        },
      ],
      tasks: [
        {
          id: `task-${Date.now()}`,
          title: 'Kickoff project brief & recruit first collaborators',
          status: 'doing',
          assignee: actor?.username ?? 'Explorer',
        },
      ],
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: 'M1: Prototype & Team Onboarding',
          dueDate: 'Next Week',
          done: false,
        },
      ],
      applications: [],
      updates: [],
      comments: [],
    };

    setState((prev) => ({
      ...prev,
      projects: [newProj, ...prev.projects],
      joinedProjectIds: [...prev.joinedProjectIds, newProj.id],
      activities: pushActivity(prev.activities, actor?.username ?? 'Explorer', 'launched project', newProj.title, 'orange'),
    }));
  };

  const toggleProjectTask = async (projectId: string, taskId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    const task = project?.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const nextStatus = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo';

    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(task.dbId || task.id)) {
      const { error } = await sb
        .from('project_tasks')
        .update({ status: nextStatus })
        .eq('id', task.dbId || task.id);
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
            }
          : p,
      ),
    }));
  };

  const addProjectTask = async (projectId: string, title: string) => {
    if (!title.trim()) return;
    const actor = state.currentUser?.username ?? 'Open';
    const project = state.projects.find((p) => p.id === projectId);
    const sb = getSupabaseClient();
    let dbTaskId: string | undefined;

    if (sb && authUserId && isUuid(project?.dbId)) {
      const { data, error } = await sb
        .from('project_tasks')
        .insert({
          project_id: project.dbId,
          title: title.trim(),
          status: 'todo',
          assignee_name: actor,
        })
        .select('id')
        .single();
      if (error) {
        setLastError(error.message);
        return;
      }
      dbTaskId = data.id;
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: [
                ...p.tasks,
                { id: dbTaskId || `task-${Date.now()}`, dbId: dbTaskId, title: title.trim(), status: 'todo', assignee: actor },
              ],
            }
          : p,
      ),
    }));
  };

  const toggleProjectMilestone = (projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? { ...m, done: !m.done } : m,
              ),
            }
          : p,
      ),
    }));
  };

  const addProjectUpdate = (projectId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser?.username ?? 'Builder';
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              updates: [
                { id: `upd-${Date.now()}`, author: actor, text: text.trim(), createdAt: 'Just now' },
                ...p.updates,
              ],
            }
          : p,
      ),
    }));
  };

  const addProjectComment = (projectId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser;
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `pc-${Date.now()}`,
                  author: actor?.username ?? 'Guest Explorer',
                  avatarId: actor?.avatarId ?? 'pranav',
                  countryFlag: actor?.flag ?? '🌍',
                  text: text.trim(),
                  createdAt: 'Just now',
                },
              ],
            }
          : p,
      ),
    }));
  };

  const updateProjectStatus = async (projectId: string, status: ProjectStatus) => {
    const project = state.projects.find((p) => p.id === projectId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(project?.dbId)) {
      const { error } = await sb.from('projects').update({ status }).eq('id', project.dbId);
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    }));
  };

  const toggleEventRegistration = async (eventId: string): Promise<EventRsvpStatus | 'Cancelled'> => {
    const existing = state.registeredEventIds.includes(eventId);
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) return 'Cancelled';

    let resultStatus: EventRsvpStatus | 'Cancelled' = existing
      ? 'Cancelled'
      : evt.attendeeCount >= evt.capacity
        ? 'Waitlisted'
        : 'Confirmed';

    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(evt.dbId)) {
      const { data, error } = await sb.rpc('rsvp_event', { p_event_id: evt.dbId });
      if (error) {
        setLastError(error.message);
        return existing ? (state.eventRsvpStatuses[eventId] || 'Confirmed') : 'Cancelled';
      }
      if (data && typeof data === 'object' && 'status' in data) {
        resultStatus = (data as { status: EventRsvpStatus | 'Cancelled' }).status;
      }
    }

    setState((prev) => {
      const wasRegistered = prev.registeredEventIds.includes(eventId);
      const actor = prev.currentUser?.username ?? 'Explorer';
      const prevStatus = prev.eventRsvpStatuses[eventId];

      const nextStatuses = { ...prev.eventRsvpStatuses };
      if (resultStatus === 'Cancelled') {
        delete nextStatuses[eventId];
      } else {
        nextStatuses[eventId] = resultStatus;
      }

      return {
        ...prev,
        registeredEventIds:
          resultStatus === 'Cancelled'
            ? prev.registeredEventIds.filter((id) => id !== eventId)
            : wasRegistered
              ? prev.registeredEventIds
              : [...prev.registeredEventIds, eventId],
        eventRsvpStatuses: nextStatuses,
        events: prev.events.map((e) => {
          if (e.id !== eventId) return e;
          if (resultStatus === 'Cancelled') {
            return prevStatus === 'Waitlisted'
              ? { ...e, waitlistCount: Math.max(0, e.waitlistCount - 1) }
              : { ...e, attendeeCount: Math.max(0, e.attendeeCount - 1) };
          }
          return resultStatus === 'Waitlisted'
            ? { ...e, waitlistCount: e.waitlistCount + 1 }
            : { ...e, attendeeCount: e.attendeeCount + 1 };
        }),
        activities:
          resultStatus !== 'Cancelled'
            ? pushActivity(
                prev.activities,
                actor,
                resultStatus === 'Waitlisted' ? 'joined waitlist for' : 'registered for',
                evt.title,
                'yellow',
              )
            : prev.activities,
      };
    });

    return resultStatus;
  };

  const toggleEventReminder = async (eventId: string) => {
    const enabledNext = !state.eventReminders.includes(eventId);
    const evt = state.events.find((e) => e.id === eventId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(evt?.dbId)) {
      await sb
        .from('event_rsvps')
        .update({ reminder_enabled: enabledNext })
        .eq('event_id', evt.dbId)
        .eq('member_id', authUserId);
    }

    setState((prev) => ({
      ...prev,
      eventReminders: enabledNext
        ? [...prev.eventReminders, eventId]
        : prev.eventReminders.filter((id) => id !== eventId),
    }));
  };

  const createPost = async (tab: GuildPost['tab'], content: string, tag?: string) => {
    if (!content.trim()) return;
    const actor = state.currentUser;
    const sb = getSupabaseClient();
    let dbPostId: string | undefined;

    if (sb && authUserId) {
      const { data, error } = await sb
        .from('posts')
        .insert({
          author_id: authUserId,
          tab,
          content: content.trim(),
          tag: tag || tab.slice(0, -1),
        })
        .select('id')
        .single();
      if (error) {
        setLastError(error.message);
        return;
      }
      dbPostId = data.id;
    }

    const newPost: GuildPost = {
      id: dbPostId || `post-${Date.now()}`,
      dbId: dbPostId,
      tab,
      author: actor?.username ?? 'GuestExplorer',
      country: actor?.country ?? 'Global',
      flag: actor?.flag ?? '🌍',
      avatarId: actor?.avatarId ?? 'pranav',
      timeAgo: 'Just now',
      content: content.trim(),
      likes: 0,
      likedByMe: false,
      reactions: {},
      myReactions: [],
      tag: tag || tab.slice(0, -1),
      replies: [],
    };
    setState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
      activities: pushActivity(
        prev.activities,
        actor?.username ?? 'GuestExplorer',
        'posted in',
        `Guild Hall (${tab})`,
        'blue',
      ),
    }));
  };

  const toggleLikePost = (postId: string) => {
    void toggleReaction(postId, '❤️');
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.likedByMe;
        return { ...p, likedByMe: liked, likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1) };
      }),
    }));
  };

  const toggleReaction = async (postId: string, emoji: string) => {
    const post = state.posts.find((p) => p.id === postId);
    const has = post?.myReactions.includes(emoji) ?? false;
    const sb = getSupabaseClient();

    if (sb && authUserId && isUuid(post?.dbId || post?.id)) {
      const pid = post?.dbId || post?.id;
      if (has) {
        await sb
          .from('post_reactions')
          .delete()
          .eq('post_id', pid)
          .eq('profile_id', authUserId)
          .eq('emoji', emoji);
      } else {
        await sb.from('post_reactions').insert({
          post_id: pid,
          profile_id: authUserId,
          emoji,
        });
      }
    }

    if (emoji === '❤️') return;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const already = p.myReactions.includes(emoji);
        const currentCount = p.reactions[emoji] ?? 0;
        const nextReactions = {
          ...p.reactions,
          [emoji]: already ? Math.max(0, currentCount - 1) : currentCount + 1,
        };
        return {
          ...p,
          reactions: nextReactions,
          myReactions: already ? p.myReactions.filter((r) => r !== emoji) : [...p.myReactions, emoji],
        };
      }),
    }));
  };

  const addPostReply = async (postId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser;
    const post = state.posts.find((p) => p.id === postId);
    const sb = getSupabaseClient();
    let replyId: string | undefined;

    if (sb && authUserId && isUuid(post?.dbId || post?.id)) {
      const { data, error } = await sb
        .from('comments')
        .insert({
          post_id: post?.dbId || post?.id,
          author_id: authUserId,
          content: text.trim(),
        })
        .select('id')
        .single();
      if (error) {
        setLastError(error.message);
        return;
      }
      replyId = data.id;
    }

    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: replyId || `rep-${Date.now()}`,
                  author: actor?.username ?? 'GuestExplorer',
                  flag: actor?.flag ?? '🌍',
                  avatarId: actor?.avatarId ?? 'pranav',
                  text: text.trim(),
                  timeAgo: 'Just now',
                },
              ],
            }
          : p,
      ),
    }));
  };

  const votePoll = async (optionId: string) => {
    const optObj = state.pollOptions.find((o) => o.id === optionId);
    const sb = getSupabaseClient();
    if (sb && authUserId && isUuid(optObj?.pollDbId) && isUuid(optObj?.dbId)) {
      const { error } = await sb.from('poll_votes').upsert({
        poll_id: optObj.pollDbId,
        option_id: optObj.dbId,
        profile_id: authUserId,
      });
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => {
      if (prev.votedPollOptionId === optionId) return prev;
      const previousVote = prev.votedPollOptionId;
      const actor = prev.currentUser?.username ?? 'Explorer';
      return {
        ...prev,
        votedPollOptionId: optionId,
        pollOptions: prev.pollOptions.map((opt) => {
          if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
          if (opt.id === previousVote) return { ...opt, votes: Math.max(0, opt.votes - 1) };
          return opt;
        }),
        activities: previousVote
          ? prev.activities
          : pushActivity(prev.activities, actor, 'voted in', 'Guild Poll', 'yellow'),
      };
    });
  };

  const submitReport = async (
    targetType: ModerationReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) => {
    if (reason.trim().length < 5) {
      setLastError('Report reason must be at least 5 characters.');
      return;
    }

    const sb = getSupabaseClient();
    if (sb && authUserId) {
      const { error } = await sb.from('reports').insert({
        reporter_id: authUserId,
        target_type: targetType,
        target_id: targetId,
        reason: reason.trim(),
      });
      if (error) {
        setLastError(error.message);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      reports: [
        {
          id: `rep-${Date.now()}`,
          targetType,
          targetId,
          targetLabel,
          reason: reason.trim(),
          createdAt: 'Just now',
        },
        ...prev.reports,
      ],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'Moderation Report Received',
          detail: `Thank you for keeping Guild Base welcoming. Our moderators will review "${targetLabel}".`,
          timeAgo: 'Just now',
          read: false,
          type: 'welcome',
        },
        ...prev.notifications,
      ],
    }));
  };

  const markAllNotificationsRead = async () => {
    const sb = getSupabaseClient();
    if (sb && authUserId) {
      await sb.from('notifications').update({ read: true }).eq('member_id', authUserId);
    }

    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(buildInitialState());
  };

  return (
    <GuildContext.Provider
      value={{
        ...state,
        supabaseConnected,
        supabaseUrl,
        authUserId,
        authLoading,
        lastError,
        clearError,
        connectSupabase,
        disconnectSupabase,
        joinGuild,
        loginDemoUser,
        logout,
        updateProfile,
        joinQuest,
        markQuestInProgress,
        toggleSaveQuest,
        submitQuest,
        reviewSubmission,
        proposeQuest,
        joinProject,
        applyToProject,
        decideProjectApplication,
        createProject,
        toggleProjectTask,
        addProjectTask,
        toggleProjectMilestone,
        addProjectUpdate,
        addProjectComment,
        updateProjectStatus,
        toggleEventRegistration,
        toggleEventReminder,
        createPost,
        toggleLikePost,
        toggleReaction,
        addPostReply,
        votePoll,
        submitReport,
        markAllNotificationsRead,
        resetDemoState,
      }}
    >
      {children}
    </GuildContext.Provider>
  );
};

export function useGuild(): GuildContextValue {
  const ctx = useContext(GuildContext);
  if (!ctx) throw new Error('useGuild must be used within GuildProvider');
  return ctx;
}
