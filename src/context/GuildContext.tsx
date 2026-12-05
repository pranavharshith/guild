import React, { createContext, useContext, useEffect, useState } from 'react';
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
  {
    id: 'notif-3',
    title: '100 XP away from Specialist!',
    detail: 'Complete one more quest to unlock Specialist perks and mentor status.',
    timeAgo: '1d ago',
    read: true,
    type: 'rank',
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
  {
    id: 'xp-4',
    amount: 1250,
    sourceType: 'achievement',
    description: 'Unlocked Borderless Ally & Open Builder badges',
    createdAt: '1w ago',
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
    // Ignore corrupt localStorage
  }
  return {
    currentUser: DEFAULT_DEMO_USER,
    quests: INITIAL_QUESTS,
    questLifecycle: {
      'quest-design-48h': 'In Progress',
      'quest-web-tool': 'Completed',
    },
    joinedQuestIds: ['quest-design-48h'],
    completedQuestIds: ['quest-web-tool'],
    savedQuestIds: ['quest-cross-border'],
    questSubmissions: {
      'quest-web-tool': {
        id: 'sub-my-1',
        questId: 'quest-web-tool',
        memberUsername: 'PranavHarshith',
        submittedAt: '2h ago',
        notes: 'Built a lightweight timezone overlap helper for global guild squads.',
        link: 'https://github.com/pranavharshith/guild',
        status: 'Approved',
        reviewedBy: 'ElenaV',
        reviewFeedback: 'Clean utility and great documentation!',
      },
    },
    pendingReviewQueue: INITIAL_PENDING_QUEUE,
    projects: INITIAL_PROJECTS,
    joinedProjectIds: ['proj-meadow'],
    events: INITIAL_EVENTS,
    registeredEventIds: ['evt-game-night'],
    eventRsvpStatuses: { 'evt-game-night': 'Confirmed' },
    eventReminders: ['evt-game-night'],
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
  country: string;
  flag: string;
  avatarId: string;
  interests: string[];
  skills: string[];
  languages?: string[];
  isPublic?: boolean;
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
  lastError: string | null;
  clearError: () => void;
  connectSupabase: (url: string, anonKey: string) => Promise<boolean>;
  disconnectSupabase: () => void;
  joinGuild: (payload: JoinPayload) => Promise<void>;
  loginDemoUser: (usernameOrEmail?: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  joinQuest: (questId: string) => { ok: boolean; reason?: string };
  markQuestInProgress: (questId: string) => void;
  toggleSaveQuest: (questId: string) => void;
  submitQuest: (questId: string, notes: string, link?: string) => void;
  reviewSubmission: (submissionId: string, decision: 'Approved' | 'Changes Requested', feedback?: string) => void;
  proposeQuest: (payload: NewQuestPayload) => void;
  joinProject: (projectId: string) => void;
  applyToProject: (projectId: string, role: string, pitch: string) => void;
  decideProjectApplication: (projectId: string, appId: string, status: 'Accepted' | 'Declined') => void;
  createProject: (payload: NewProjectPayload) => void;
  toggleProjectTask: (projectId: string, taskId: string) => void;
  addProjectTask: (projectId: string, title: string) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  addProjectUpdate: (projectId: string, text: string) => void;
  addProjectComment: (projectId: string, text: string) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  toggleEventRegistration: (eventId: string) => EventRsvpStatus | 'Cancelled';
  toggleEventReminder: (eventId: string) => void;
  createPost: (tab: GuildPost['tab'], content: string, tag?: string) => void;
  toggleLikePost: (postId: string) => void;
  toggleReaction: (postId: string, emoji: string) => void;
  addPostReply: (postId: string, text: string) => void;
  votePoll: (optionId: string) => void;
  submitReport: (targetType: ModerationReport['targetType'], targetId: string, targetLabel: string, reason: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoState: () => void;
}

const GuildContext = createContext<GuildContextValue | null>(null);

export const GuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GuildState>(() => buildInitialState());
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(() => Boolean(getSupabaseConfig()));
  const [supabaseUrl, setSupabaseUrl] = useState<string | null>(() => getSupabaseConfig()?.url ?? null);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Hydrate live public catalog from Supabase & subscribe to Realtime when connected
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;

    void (async () => {
      const [questsRes, eventsRes, projectsRes] = await Promise.all([
        sb.from('quests').select('slug,title,short_title,description,full_brief,category,xp,max_slots,deadline_at,duration_label,icon_type,deliverables').limit(30),
        sb.from('events').select('slug,title,description,starts_at_utc,iana_timezone,duration_minutes,is_all_day,format,category,host_name,host_country,capacity').limit(30),
        sb.from('projects').select('slug,title,tagline,description,domain,status,image_url,github_url,demo_url,cross_border,looking_for,tags').limit(30),
      ]);

      setState((prev) => {
        let nextQuests = prev.quests;
        if (questsRes.data && questsRes.data.length > 0) {
          const byId = new Map(prev.quests.map((q) => [q.id, q]));
          for (const r of questsRes.data) {
            const existing = byId.get(r.slug);
            byId.set(r.slug, {
              id: r.slug,
              title: r.title,
              shortTitle: r.short_title ?? existing?.shortTitle,
              description: r.description,
              fullBrief: r.full_brief,
              category: r.category,
              xp: r.xp,
              joinedCount: existing?.joinedCount ?? 0,
              maxSlots: r.max_slots ?? undefined,
              deadlineIso: r.deadline_at ?? undefined,
              durationLabel: r.duration_label,
              featuredColor: existing?.featuredColor,
              iconType: r.icon_type,
              deliverables: r.deliverables ?? [],
            });
          }
          nextQuests = Array.from(byId.values());
        }

        let nextEvents = prev.events;
        if (eventsRes.data && eventsRes.data.length > 0) {
          const byId = new Map(prev.events.map((e) => [e.id, e]));
          for (const r of eventsRes.data) {
            const existing = byId.get(r.slug);
            byId.set(r.slug, {
              id: r.slug,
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
              attendeeCount: existing?.attendeeCount ?? 0,
              capacity: r.capacity,
              waitlistCount: existing?.waitlistCount ?? 0,
              ctaLabel: existing?.ctaLabel ?? 'Register',
              isPast: existing?.isPast,
            });
          }
          nextEvents = Array.from(byId.values());
        }

        let nextProjects = prev.projects;
        if (projectsRes.data && projectsRes.data.length > 0) {
          const byId = new Map(prev.projects.map((p) => [p.id, p]));
          for (const r of projectsRes.data) {
            const existing = byId.get(r.slug);
            byId.set(r.slug, {
              id: r.slug,
              title: r.title,
              tagline: r.tagline,
              description: r.description,
              domain: r.domain,
              status: r.status,
              image: r.image_url,
              githubUrl: r.github_url ?? existing?.githubUrl,
              demoUrl: r.demo_url ?? existing?.demoUrl,
              memberCount: existing?.memberCount ?? 1,
              teamMembers: existing?.teamMembers ?? [],
              lookingFor: r.looking_for ?? [],
              tags: r.tags ?? [],
              tasks: existing?.tasks ?? [],
              milestones: existing?.milestones ?? [],
              applications: existing?.applications ?? [],
              updates: existing?.updates ?? [],
              comments: existing?.comments ?? [],
              crossBorder: r.cross_border,
            });
          }
          nextProjects = Array.from(byId.values());
        }

        return { ...prev, quests: nextQuests, events: nextEvents, projects: nextProjects };
      });
    })();

    const channel = sb
      .channel('guild-base-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (payload) => {
        const row = payload.new as { id?: string; content?: string; tab?: GuildPost['tab'] };
        if (!row?.id || !row.content) return;
        setState((prev) => {
          if (prev.posts.some((p) => p.id === row.id)) return prev;
          return {
            ...prev,
            activities: [
              {
                id: `rt-${row.id}`,
                actor: 'Guild Member',
                action: 'posted in',
                target: row.tab || 'Guild Hall',
                timeAgo: 'Live',
                dotColor: 'blue' as const,
              },
              ...prev.activities,
            ].slice(0, 12),
          };
        });
      })
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }, [supabaseConnected]);

  const clearError = () => setLastError(null);

  const connectSupabase = async (url: string, anonKey: string): Promise<boolean> => {
    try {
      saveSupabaseConfig({ url, anonKey });
      const client = getSupabaseClient();
      if (!client) {
        setSupabaseConnected(false);
        return false;
      }
      // Verify public connectivity by querying achievements (or health check)
      const { error } = await client.from('achievements').select('id').limit(1);
      if (error && error.code !== 'PGRST116') {
        setLastError(`Connected URL, but schema check returned: ${error.message}. Run supabase/migrations/*.sql in SQL Editor.`);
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

  const joinGuild = async (payload: JoinPayload) => {
    const cleanUsername = payload.username.trim() || 'Explorer';
    const sb = getSupabaseClient();
    let userId = `user-${Date.now()}`;

    if (sb && payload.password) {
      const { data, error } = await sb.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
        options: { data: { username: cleanUsername } },
      });
      if (error) {
        setLastError(error.message);
      } else if (data.user) {
        userId = data.user.id;
        await sb.from('profiles').upsert({
          id: userId,
          username: cleanUsername,
          display_name: cleanUsername,
          country: payload.country,
          flag: payload.flag,
          avatar_id: payload.avatarId || 'pranav',
          skills: payload.skills,
          interests: payload.interests,
          languages: payload.languages ?? ['English'],
          is_public: payload.isPublic ?? true,
        });
      }
    }

    const newUser: UserProfile = {
      id: userId,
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
      monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 25),
    }));
  };

  const loginDemoUser = async (usernameOrEmail?: string, password?: string) => {
    const sb = getSupabaseClient();
    if (sb && usernameOrEmail?.includes('@') && password) {
      const { error } = await sb.auth.signInWithPassword({
        email: usernameOrEmail.trim(),
        password,
      });
      if (error) setLastError(error.message);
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
            },
          };
        }
      }
      return { ...prev, currentUser: DEFAULT_DEMO_USER };
    });
  };

  const logout = async () => {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    setState((prev) => ({ ...prev, currentUser: null }));
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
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

  const joinQuest = (questId: string): { ok: boolean; reason?: string } => {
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
    if (sb) {
      void sb.rpc('claim_quest_slot', { p_quest_id: questId });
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

  const markQuestInProgress = (questId: string) => {
    setState((prev) => ({
      ...prev,
      questLifecycle: { ...prev.questLifecycle, [questId]: 'In Progress' },
    }));
  };

  const toggleSaveQuest = (questId: string) => {
    setState((prev) => ({
      ...prev,
      savedQuestIds: prev.savedQuestIds.includes(questId)
        ? prev.savedQuestIds.filter((id) => id !== questId)
        : [...prev.savedQuestIds, questId],
    }));
  };

  const submitQuest = (questId: string, notes: string, link?: string) => {
    setState((prev) => {
      const quest = prev.quests.find((q) => q.id === questId);
      if (!quest || prev.completedQuestIds.includes(questId)) return prev;
      const actor = prev.currentUser?.username ?? 'PranavHarshith';
      const joinedQuestIds = prev.joinedQuestIds.includes(questId)
        ? prev.joinedQuestIds
        : [...prev.joinedQuestIds, questId];

      const submission: QuestSubmission = {
        id: `sub-${Date.now()}`,
        questId,
        memberUsername: actor,
        submittedAt: 'Just now',
        notes,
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
  };

  // Trusted Review Approval -> Awards XP ledger entry & transitions Submitted -> Reviewed -> Completed
  const reviewSubmission = (
    submissionId: string,
    decision: 'Approved' | 'Changes Requested',
    feedback?: string,
  ) => {
    setState((prev) => {
      const sub = prev.pendingReviewQueue.find((s) => s.id === submissionId);
      if (!sub) return prev;
      const quest = prev.quests.find((q) => q.id === sub.questId);
      if (!quest) return prev;

      const reviewer = prev.currentUser?.username ?? 'GuildReviewer';
      const isMine = sub.memberUsername === prev.currentUser?.username;
      const updatedSub: QuestSubmission = {
        ...sub,
        status: decision,
        reviewedBy: reviewer,
        reviewFeedback: feedback?.trim() || (decision === 'Approved' ? 'Verified & approved!' : 'Please add a short link or note.'),
      };

      const nextQueue = prev.pendingReviewQueue.filter((s) => s.id !== submissionId);

      if (decision === 'Approved') {
        const nextXp = isMine && prev.currentUser ? prev.currentUser.xp + quest.xp : prev.currentUser?.xp ?? 0;
        const nextLevel = getLevelForXp(nextXp);
        const nextRank = getRankForXp(nextXp).name;

        return {
          ...prev,
          pendingReviewQueue: nextQueue,
          completedQuestIds:
            isMine && !prev.completedQuestIds.includes(quest.id)
              ? [...prev.completedQuestIds, quest.id]
              : prev.completedQuestIds,
          questLifecycle: isMine
            ? { ...prev.questLifecycle, [quest.id]: 'Completed' }
            : prev.questLifecycle,
          questSubmissions: isMine
            ? { ...prev.questSubmissions, [quest.id]: updatedSub }
            : prev.questSubmissions,
          currentUser:
            isMine && prev.currentUser
              ? { ...prev.currentUser, xp: nextXp, level: nextLevel }
              : prev.currentUser,
          members: prev.members.map((m) =>
            m.username === sub.memberUsername
              ? {
                  ...m,
                  xp: m.xp + quest.xp,
                  questsCompleted: m.questsCompleted + 1,
                  rank: getRankForXp(m.xp + quest.xp).name,
                  level: getLevelForXp(m.xp + quest.xp),
                }
              : m,
          ),
          xpTransactions: isMine
            ? [
                {
                  id: `xp-${Date.now()}`,
                  amount: quest.xp,
                  sourceType: 'quest',
                  description: `Approved quest: ${quest.title}`,
                  createdAt: 'Just now',
                },
                ...prev.xpTransactions,
              ]
            : prev.xpTransactions,
          activities: pushActivity(
            prev.activities,
            sub.memberUsername,
            'completed',
            `"${quest.title}" (+${quest.xp} XP)`,
            'green',
          ),
          notifications: [
            {
              id: `notif-${Date.now()}`,
              title: isMine ? `Quest Approved! +${quest.xp} XP` : `Reviewed ${sub.memberUsername}'s Quest`,
              detail: isMine
                ? `"${quest.title}" verified by ${reviewer}. Current rank: ${nextRank}.`
                : `Approved "${quest.title}" (+${quest.xp} XP credited to ${sub.memberUsername}).`,
              timeAgo: 'Just now',
              read: false,
              type: 'quest',
            },
            ...prev.notifications,
          ],
          monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 80),
        };
      }

      // Changes requested
      return {
        ...prev,
        pendingReviewQueue: nextQueue,
        questLifecycle: isMine
          ? { ...prev.questLifecycle, [quest.id]: 'Reviewed' }
          : prev.questLifecycle,
        questSubmissions: isMine
          ? { ...prev.questSubmissions, [quest.id]: updatedSub }
          : prev.questSubmissions,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: 'Reviewer Feedback Received',
            detail: `${reviewer} requested updates on "${quest.title}": ${updatedSub.reviewFeedback}`,
            timeAgo: 'Just now',
            read: false,
            type: 'quest',
          },
          ...prev.notifications,
        ],
      };
    });
  };

  const proposeQuest = (payload: NewQuestPayload) => {
    const actor = state.currentUser?.username ?? 'Community Member';
    const iconMap: Record<QuestCategory, Quest['iconType']> = {
      Creative: 'palette',
      Technical: 'code',
      Social: 'handshake',
      Knowledge: 'book',
      Community: 'globe',
    };
    const newQuest: Quest = {
      id: `quest-${Date.now()}`,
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

  const joinProject = (projectId: string) => {
    setState((prev) => {
      if (prev.joinedProjectIds.includes(projectId)) return prev;
      const actor = prev.currentUser;
      const project = prev.projects.find((p) => p.id === projectId);
      if (!project) return prev;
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
        activities: pushActivity(prev.activities, actor?.username ?? 'Explorer', 'joined project', project.title, 'orange'),
        monthlyMissionProgress: Math.min(10000, prev.monthlyMissionProgress + 40),
      };
    });
  };

  const applyToProject = (projectId: string, role: string, pitch: string) => {
    const actor = state.currentUser;
    if (!pitch.trim()) return;
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              applications: [
                ...p.applications,
                {
                  id: `app-${Date.now()}`,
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

  const decideProjectApplication = (
    projectId: string,
    appId: string,
    status: 'Accepted' | 'Declined',
  ) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const app = p.applications.find((a) => a.id === appId);
        const updatedApps = p.applications.map((a) => (a.id === appId ? { ...a, status } : a));
        if (status === 'Accepted' && app) {
          return {
            ...p,
            memberCount: p.memberCount + 1,
            applications: updatedApps,
            teamMembers: [
              ...p.teamMembers,
              {
                name: app.applicant,
                role: app.role,
                country: 'Global',
                flag: app.flag,
                avatarId: app.avatarId,
              },
            ],
          };
        }
        return { ...p, applications: updatedApps };
      }),
    }));
  };

  const createProject = (payload: NewProjectPayload) => {
    const actor = state.currentUser;
    const domainImages: Record<GuildProject['domain'], string> = {
      Web: './images/project-meadow.jpg',
      Mobile: './images/project-optix.jpg',
      Game: './images/project-interconnect.jpg',
      AI: './images/project-creature.jpg',
      Design: './images/project-meadow.jpg',
      Community: './images/project-interconnect.jpg',
    };

    const newProj: GuildProject = {
      id: `proj-${Date.now()}`,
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
          name: actor?.username ?? 'PranavHarshith',
          role: 'Project Founder',
          country: actor?.country ?? 'India',
          flag: actor?.flag ?? '🇮🇳',
          avatarId: actor?.avatarId ?? 'pranav',
        },
      ],
      tasks: [
        {
          id: `task-${Date.now()}`,
          title: 'Kickoff project brief & recruit first collaborators',
          status: 'doing',
          assignee: actor?.username ?? 'PranavHarshith',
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

  const toggleProjectTask = (projectId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: p.tasks.map((t) => {
                if (t.id !== taskId) return t;
                const nextStatus = t.status === 'todo' ? 'doing' : t.status === 'doing' ? 'done' : 'todo';
                return { ...t, status: nextStatus };
              }),
            }
          : p,
      ),
    }));
  };

  const addProjectTask = (projectId: string, title: string) => {
    if (!title.trim()) return;
    const actor = state.currentUser?.username ?? 'Open';
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              tasks: [
                ...p.tasks,
                { id: `task-${Date.now()}`, title: title.trim(), status: 'todo', assignee: actor },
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

  const updateProjectStatus = (projectId: string, status: ProjectStatus) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    }));
  };

  const toggleEventRegistration = (eventId: string): EventRsvpStatus | 'Cancelled' => {
    const existing = state.registeredEventIds.includes(eventId);
    const evt = state.events.find((e) => e.id === eventId);
    if (!evt) return 'Cancelled';

    const resultStatus: EventRsvpStatus | 'Cancelled' = existing
      ? 'Cancelled'
      : evt.attendeeCount >= evt.capacity
        ? 'Waitlisted'
        : 'Confirmed';

    setState((prev) => {
      const wasRegistered = prev.registeredEventIds.includes(eventId);
      const actor = prev.currentUser?.username ?? 'Explorer';
      const prevStatus = prev.eventRsvpStatuses[eventId];

      const nextStatuses = { ...prev.eventRsvpStatuses };
      if (wasRegistered) {
        delete nextStatuses[eventId];
      } else {
        nextStatuses[eventId] = resultStatus as EventRsvpStatus;
      }

      return {
        ...prev,
        registeredEventIds: wasRegistered
          ? prev.registeredEventIds.filter((id) => id !== eventId)
          : [...prev.registeredEventIds, eventId],
        eventRsvpStatuses: nextStatuses,
        events: prev.events.map((e) => {
          if (e.id !== eventId) return e;
          if (wasRegistered) {
            return prevStatus === 'Waitlisted'
              ? { ...e, waitlistCount: Math.max(0, e.waitlistCount - 1) }
              : { ...e, attendeeCount: Math.max(0, e.attendeeCount - 1) };
          }
          return resultStatus === 'Waitlisted'
            ? { ...e, waitlistCount: e.waitlistCount + 1 }
            : { ...e, attendeeCount: e.attendeeCount + 1 };
        }),
        activities: !wasRegistered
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

  const toggleEventReminder = (eventId: string) => {
    setState((prev) => ({
      ...prev,
      eventReminders: prev.eventReminders.includes(eventId)
        ? prev.eventReminders.filter((id) => id !== eventId)
        : [...prev.eventReminders, eventId],
    }));
  };

  const createPost = (tab: GuildPost['tab'], content: string, tag?: string) => {
    if (!content.trim()) return;
    const actor = state.currentUser;
    const newPost: GuildPost = {
      id: `post-${Date.now()}`,
      tab,
      author: actor?.username ?? 'GuestExplorer',
      country: actor?.country ?? 'Global',
      flag: actor?.flag ?? '🌍',
      avatarId: actor?.avatarId ?? 'pranav',
      timeAgo: 'Just now',
      content: content.trim(),
      likes: 1,
      likedByMe: true,
      reactions: { '🎉': 1 },
      myReactions: ['🎉'],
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
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.likedByMe;
        return { ...p, likedByMe: liked, likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1) };
      }),
    }));
  };

  const toggleReaction = (postId: string, emoji: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const has = p.myReactions.includes(emoji);
        const currentCount = p.reactions[emoji] ?? 0;
        const nextReactions = {
          ...p.reactions,
          [emoji]: has ? Math.max(0, currentCount - 1) : currentCount + 1,
        };
        return {
          ...p,
          reactions: nextReactions,
          myReactions: has ? p.myReactions.filter((r) => r !== emoji) : [...p.myReactions, emoji],
        };
      }),
    }));
  };

  const addPostReply = (postId: string, text: string) => {
    if (!text.trim()) return;
    const actor = state.currentUser;
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: `rep-${Date.now()}`,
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

  const votePoll = (optionId: string) => {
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

  const submitReport = (
    targetType: ModerationReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) => {
    if (!reason.trim()) return;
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

  const markAllNotificationsRead = () => {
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
