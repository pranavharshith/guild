import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityItem,
  AuditLogEntry,
  CollaborationInvite,
  EventRsvpStatus,
  GovernanceTransferRequest,
  GuildEvent,
  GuildMember,
  GuildNotification,
  GuildPost,
  GuildProject,
  GuildRole,
  LiveToast,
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
import { getSupabaseClient, getSupabaseConfig, saveSupabaseConfig } from '../lib/supabase';
import { getGuildAuthRedirectUrl, sanitizeExternalUrl, sanitizePlainText } from '../lib/security';
import { getGuildPermissions, normalizeGuildRole } from '../lib/permissions';
import { createCorrelationId, createIdempotencyKey, recordOperationLog } from '../lib/observability';
import { extractMentions } from '../components/ui/MentionTools';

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
  collaborationInvites: CollaborationInvite[];
  auditLogs: AuditLogEntry[];
  governanceTransfers: GovernanceTransferRequest[];
  blockedMemberIds: string[];
  userAchievements: string[];
  monthlyMissionProgress: number;
  totalCompletedQuestsCount: number;
}

const STORAGE_KEY = 'guild_base_state_v3';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val?: string | null): val is string {
  return Boolean(val && UUID_RE.test(val));
}

function buildInitialState(): GuildState {
  try {
    localStorage.removeItem('guild_base_state_v1');
    localStorage.removeItem('guild_base_state_v2');
  } catch {
    // Ignore storage cleanup errors
  }
  return {
    currentUser: null,
    quests: INITIAL_QUESTS,
    questLifecycle: {},
    joinedQuestIds: [],
    completedQuestIds: [],
    savedQuestIds: [],
    questSubmissions: {},
    pendingReviewQueue: [],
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
    notifications: [],
    xpTransactions: [],
    reports: [],
    collaborationInvites: [],
    auditLogs: [],
    governanceTransfers: [],
    blockedMemberIds: [],
    userAchievements: [],
    monthlyMissionProgress: 0,
    totalCompletedQuestsCount: 0,
  };
}

interface JoinPayload {
  username: string;
  email: string;
  password: string;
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
  existingAccount?: boolean;
  error?: string;
}

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface ResetResult {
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

export interface NewEventPayload {
  title: string;
  description: string;
  startsAtIso: string;
  ianaTimezone: string;
  durationMinutes: number;
  format: GuildEvent['format'];
  category: GuildEvent['category'];
  capacity: number;
}

export interface OnlineExplorer {
  username: string;
  flag: string;
  avatarId: string;
}

interface GuildContextValue extends GuildState {
  supabaseConnected: boolean;
  supabaseUrl: string | null;
  authUserId: string | null;
  authLoading: boolean;
  isHydrating: boolean;
  initialHydrated: boolean;
  isOnline: boolean;
  onlineCount: number;
  onlineMembers: OnlineExplorer[];
  enabledOAuthProviders: { github: boolean; google: boolean };
  liveToasts: LiveToast[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, detail: string, tone?: LiveToast['tone']) => void;
  passwordRecoveryMode: boolean;
  clearPasswordRecovery: () => void;
  justConfirmedSignup: boolean;
  clearConfirmedSignup: () => void;
  lastError: string | null;
  clearError: () => void;
  connectSupabase: (url: string, anonKey: string) => Promise<boolean>;
  disconnectSupabase: () => void;
  joinGuild: (payload: JoinPayload) => Promise<JoinResult>;
  resendConfirmationEmail: (email: string, captchaToken?: string) => Promise<ResetResult>;
  loginDemoUser: (email: string, password: string, captchaToken?: string) => Promise<LoginResult>;
  signInWithOAuth: (provider: 'github' | 'google') => Promise<LoginResult>;
  requestPasswordReset: (email: string, captchaToken?: string) => Promise<ResetResult>;
  completePasswordReset: (newPassword: string) => Promise<ResetResult>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;
  joinQuest: (questId: string) => Promise<{ ok: boolean; reason?: string }>;
  markQuestInProgress: (questId: string) => Promise<void>;
  toggleSaveQuest: (questId: string) => Promise<void>;
  submitQuest: (questId: string, notes: string, link?: string) => Promise<{ ok: boolean; error?: string }>;
  reviewSubmission: (
    submissionId: string,
    decision: 'Approved' | 'Changes Requested',
    feedback?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  proposeQuest: (payload: NewQuestPayload) => Promise<{ ok: boolean; error?: string }>;
  joinProject: (projectId: string) => Promise<void>;
  applyToProject: (projectId: string, role: string, pitch: string) => Promise<void>;
  withdrawProjectApplication: (projectId: string) => Promise<void>;
  decideProjectApplication: (projectId: string, appId: string, status: 'Accepted' | 'Declined') => Promise<void>;
  createProject: (payload: NewProjectPayload) => Promise<{ ok: boolean; error?: string }>;
  toggleProjectTask: (projectId: string, taskId: string) => Promise<void>;
  addProjectTask: (projectId: string, title: string) => Promise<void>;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => Promise<void>;
  addProjectMilestone: (projectId: string, title: string, dueDate: string) => Promise<void>;
  addProjectUpdate: (projectId: string, text: string) => Promise<void>;
  addProjectComment: (projectId: string, text: string) => Promise<void>;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => Promise<void>;
  toggleEventRegistration: (eventId: string) => Promise<EventRsvpStatus | 'Cancelled'>;
  toggleEventReminder: (eventId: string) => Promise<void>;
  createGuildEvent: (payload: NewEventPayload) => Promise<{ ok: boolean; error?: string }>;
  createPost: (
    tab: GuildPost['tab'],
    content: string,
    tag?: string,
    title?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  deletePost: (postId: string) => Promise<void>;
  togglePinPost: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleLikePost: (postId: string) => void;
  toggleReaction: (postId: string, emoji: string) => Promise<void>;
  addPostReply: (postId: string, text: string) => Promise<void>;
  deleteComment: (commentId: string) => Promise<void>;
  votePoll: (optionId: string) => Promise<void>;
  setMemberRole: (memberId: string, role: GuildRole) => Promise<{ ok: boolean; error?: string }>;
  submitReport: (
    targetType: ModerationReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) => Promise<void>;
  resolveReport: (
    reportId: string,
    status: 'Reviewed' | 'Resolved',
    note?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  moderatorRemovePost: (postId: string) => Promise<{ ok: boolean; error?: string }>;
  sendCollaborationInvite: (
    receiverId: string,
    message: string,
    projectId?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  respondCollaborationInvite: (inviteId: string, status: 'Accepted' | 'Declined') => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  requestGuildmasterTransfer: (
    targetProfileId: string,
    reason?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  confirmGuildmasterTransfer: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  blockMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  unblockMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  deactivateAccount: () => Promise<{ ok: boolean; error?: string }>;
  resetDemoState: () => void;
}

const GuildContext = createContext<GuildContextValue | null>(null);

export const GuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GuildState>(() => buildInitialState());
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(() => {
    getSupabaseClient();
    return Boolean(getSupabaseConfig());
  });
  const [supabaseUrl, setSupabaseUrl] = useState<string | null>(() => getSupabaseConfig()?.url ?? null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const authUserIdRef = useRef<string | null>(null);
  const authUserEmailRef = useRef<string | undefined>(undefined);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getSupabaseConfig()));
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [onlineMembers, setOnlineMembers] = useState<OnlineExplorer[]>([]);
  const [enabledOAuthProviders, setEnabledOAuthProviders] = useState<{ github: boolean; google: boolean }>({
    github: false,
    google: false,
  });
  const [liveToasts, setLiveToasts] = useState<LiveToast[]>([]);

  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    (window.location.hash.includes('type=recovery') ||
      window.location.search.includes('type=recovery')),
  );
  const [justConfirmedSignup, setJustConfirmedSignup] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    !window.location.search.includes('type=recovery') &&
    (window.location.hash.includes('type=signup') ||
      window.location.hash.includes('type=email') ||
      (window.location.hash.includes('access_token=') && !window.location.hash.includes('type=recovery')) ||
      window.location.search.includes('code=')),
  );
  const [lastError, setLastError] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(false);
  const [initialHydrated, setInitialHydrated] = useState<boolean>(() => !Boolean(getSupabaseConfig()));

  const runTrackedAction = useCallback(async <T,>(_label: string, fn: () => Promise<T>): Promise<T> => {
    return fn();
  }, []);

  const hydrateTimerRef = useRef<number | null>(null);
  const hydrateInFlightRef = useRef<Promise<void> | null>(null);
  const pendingHydrateRef = useRef<{ userId: string | null; userEmail?: string } | null>(null);
  const reactionBusyRef = useRef<Set<string>>(new Set());

  const setActiveUserId = useCallback((uid: string | null, email?: string) => {
    authUserIdRef.current = uid;
    authUserEmailRef.current = uid ? email ?? authUserEmailRef.current : undefined;
    setAuthUserId(uid);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setLiveToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, detail: string, tone: LiveToast['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setLiveToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setLiveToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    [],
  );

  const clearPasswordRecovery = () => setPasswordRecoveryMode(false);
  const clearConfirmedSignup = useCallback(() => setJustConfirmedSignup(false), []);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      pushToast('Back Online', 'Connection restored — syncing Guild Base.', 'success');
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [pushToast]);

  const hydrateFromSupabase = useCallback(async (userId: string | null, userEmail?: string) => {
    const sb = getSupabaseClient();
    if (!sb) {
      setInitialHydrated(true);
      setIsHydrating(false);
      return;
    }

    const runHydrate = async () => {
      const [
        questsRes,
        questMembersAllRes,
        eventsRes,
        eventCountsRes,
        projectsRes,
        projectMembersAllRes,
        tasksRes,
        milestonesRes,
        projUpdatesRes,
        projCommentsRes,
        pollsRes,
        pollOptsRes,
        pollCountsRes,
        profilesRes,
        membershipsRes,
        postsRes,
        commentsRes,
        reactionsRes,
        allBadgesRes,
      ] = await Promise.all([
        sb
          .from('quests')
          .select('id,slug,title,short_title,description,full_brief,category,xp,max_slots,deadline_at,duration_label,icon_type,deliverables')
          .order('created_at', { ascending: true })
          .limit(50),
        sb.from('quest_members').select('quest_id,member_id,lifecycle_status').limit(1000),
        sb
          .from('events')
          .select('id,slug,title,description,starts_at_utc,iana_timezone,duration_minutes,is_all_day,format,category,host_name,host_country,capacity')
          .order('starts_at_utc', { ascending: true })
          .limit(50),
        sb.rpc('get_event_rsvp_counts'),
        sb
          .from('projects')
          .select('id,slug,owner_id,title,tagline,description,domain,status,image_url,github_url,demo_url,cross_border,looking_for,tags')
          .order('created_at', { ascending: false })
          .limit(50),
        sb.from('project_members').select('project_id,member_id,role,application_status,pitch').limit(1000),
        sb.from('project_tasks').select('id,project_id,title,status,assignee_name').limit(300),
        sb.from('project_milestones').select('id,project_id,title,due_date,done').order('created_at', { ascending: true }).limit(200),
        sb.from('project_updates').select('id,project_id,author_id,body,created_at').order('created_at', { ascending: false }).limit(200),
        sb.from('project_comments').select('id,project_id,author_id,body,created_at').order('created_at', { ascending: true }).limit(300),
        sb.from('polls').select('id,question').eq('is_active', true).limit(1),
        sb.from('poll_options').select('id,poll_id,label').limit(20),
        sb.rpc('get_poll_vote_counts'),
        sb
          .from('profiles')
          .select('id,username,display_name,country,flag,avatar_id,bio,skills,interests,languages,available_for_team,is_public,xp,level,rank,open_table_opted_in,created_at')
          .eq('is_public', true)
          .limit(200),
        sb.from('memberships').select('profile_id,role').limit(500),
        sb
          .from('posts')
          .select('id,author_id,tab,title,content,mentions,tag,pinned,created_at')
          .order('pinned', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(50),
        sb.from('comments').select('id,post_id,author_id,content,mentions,created_at').order('created_at', { ascending: true }).limit(200),
        sb.from('post_reactions').select('post_id,profile_id,emoji').limit(500),
        sb.from('user_achievements').select('member_id,achievement_id').limit(1000),
      ]);

      const roleByProfileId = new Map<string, GuildRole>();
      for (const m of membershipsRes.data ?? []) {
        roleByProfileId.set(String(m.profile_id), normalizeGuildRole(String(m.role ?? 'member')));
      }

      let myProfileData: Record<string, unknown> | null = null;
      let myRole: UserProfile['role'] = 'member';
      let myQuestMembers: { quest_id: string; lifecycle_status: QuestLifecycleStatus; saved: boolean }[] = [];
      let mySubmissions: {
        id: string;
        quest_id: string;
        member_id: string;
        notes: string;
        evidence_url: string | null;
        status: QuestSubmission['status'];
        submitted_at: string;
      }[] = [];
      let myRsvps: { event_id: string; rsvp_status: string; reminder_enabled: boolean }[] = [];
      let myXpTx: { id: string; amount: number; source_type: XpTransaction['sourceType']; description: string; created_at: string }[] = [];
      let myNotifs: { id: string; title: string; detail: string; kind: GuildNotification['type']; read: boolean; created_at: string }[] = [];
      let myPollVotes: { poll_id: string; option_id: string }[] = [];
      let myInvites: { id: string; sender_id: string; receiver_id: string; project_id: string | null; message: string; status: CollaborationInvite['status']; created_at: string }[] = [];
      let myReports: { id: string; target_type: ModerationReport['targetType']; target_id: string; reason: string; status: ModerationReport['status']; moderator_note: string | null; created_at: string }[] = [];
      let myAuditLogs: { id: string; actor_id: string | null; action: string; target_type: string; target_id: string | null; created_at: string }[] = [];
      let myTransfers: { id: string; from_profile_id: string; to_profile_id: string; reason: string; status: GovernanceTransferRequest['status']; created_at: string }[] = [];
      let myBlockedIds: string[] = [];

      if (userId) {
        const [
          profRes,
          memRes,
          qmRes,
          subRes,
          rsvpRes,
          xpRes,
          notifRes,
          myPollRes,
          inviteRes,
          repRes,
          auditRes,
          transferRes,
          blockRes,
        ] = await Promise.all([
          sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
          sb.from('memberships').select('role').eq('profile_id', userId).maybeSingle(),
          sb.from('quest_members').select('quest_id,lifecycle_status,saved').eq('member_id', userId),
          sb.from('submissions').select('id,quest_id,member_id,notes,evidence_url,status,submitted_at').limit(50),
          sb.from('event_rsvps').select('event_id,rsvp_status,reminder_enabled').eq('member_id', userId),
          sb
            .from('xp_transactions')
            .select('id,amount,source_type,description,created_at')
            .eq('member_id', userId)
            .order('created_at', { ascending: false })
            .limit(50),
          sb
            .from('notifications')
            .select('id,title,detail,kind,read,created_at')
            .eq('member_id', userId)
            .order('created_at', { ascending: false })
            .limit(30),
          sb.from('poll_votes').select('poll_id,option_id').eq('profile_id', userId),
          sb
            .from('collaboration_invites')
            .select('id,sender_id,receiver_id,project_id,message,status,created_at')
            .order('created_at', { ascending: false })
            .limit(40),
          sb
            .from('reports')
            .select('id,target_type,target_id,reason,status,moderator_note,created_at')
            .order('created_at', { ascending: false })
            .limit(50),
          sb
            .from('audit_logs')
            .select('id,actor_id,action,target_type,target_id,created_at')
            .order('created_at', { ascending: false })
            .limit(30),
          sb
            .from('governance_transfer_requests')
            .select('id,from_profile_id,to_profile_id,reason,status,created_at')
            .order('created_at', { ascending: false })
            .limit(15),
          sb.from('user_blocks').select('blocked_id').eq('blocker_id', userId),
        ]);

        myProfileData = (profRes.data as Record<string, unknown> | null) ?? null;
        if (!myProfileData) {
          const { data: ensured } = await sb.rpc('ensure_guild_profile');
          if (ensured) {
            const [retryProf, retryMem] = await Promise.all([
              sb.from('profiles').select('*').eq('id', userId).maybeSingle(),
              sb.from('memberships').select('role').eq('profile_id', userId).maybeSingle(),
            ]);
            myProfileData = (retryProf.data as Record<string, unknown> | null) ?? null;
            myRole = normalizeGuildRole((retryMem.data?.role as string | undefined) ?? 'member');
          }
        } else {
          myRole = normalizeGuildRole((memRes.data?.role as string | undefined) ?? 'member');
        }
        myQuestMembers = (qmRes.data as typeof myQuestMembers) ?? [];
        mySubmissions = (subRes.data as typeof mySubmissions) ?? [];
        myRsvps = (rsvpRes.data as typeof myRsvps) ?? [];
        myXpTx = (xpRes.data as typeof myXpTx) ?? [];
        myNotifs = (notifRes.data as typeof myNotifs) ?? [];
        myPollVotes = (myPollRes.data as typeof myPollVotes) ?? [];
        myInvites = (inviteRes.data as typeof myInvites) ?? [];
        myReports = (repRes.data as typeof myReports) ?? [];
        myAuditLogs = (auditRes.data as typeof myAuditLogs) ?? [];
        myTransfers = (transferRes.data as typeof myTransfers) ?? [];
        myBlockedIds = (blockRes.data ?? []).map((b: { blocked_id: string }) => b.blocked_id);
      }

      setState((prev) => {
        const dbProfilesById = new Map<string, Record<string, unknown>>();
        for (const p of profilesRes.data ?? []) {
          dbProfilesById.set(p.id, p);
        }
        if (userId && myProfileData) {
          dbProfilesById.set(userId, myProfileData);
        }

        // Quests + real joined counts (always reflects live DB rows)
        const questBySlug = new Map<string, Quest>();
        const questSlugByUuid = new Map<string, string>();
        const allQuestRows = questMembersAllRes.data ?? [];
        const totalCompleted = allQuestRows.filter((qm) => qm.lifecycle_status === 'Completed').length;

        for (const r of questsRes.data ?? []) {
          questSlugByUuid.set(r.id, r.slug);
          const realJoined = allQuestRows.filter((qm) => qm.quest_id === r.id).length;
          questBySlug.set(r.slug, {
            id: r.slug,
            dbId: r.id,
            title: r.title,
            shortTitle: r.short_title ?? undefined,
            description: r.description,
            fullBrief: r.full_brief,
            category: r.category,
            xp: r.xp,
            joinedCount: realJoined,
            maxSlots: r.max_slots ?? undefined,
            deadlineIso: r.deadline_at ?? undefined,
            durationLabel: r.duration_label,
            iconType: r.icon_type,
            deliverables: r.deliverables ?? [],
          });
        }
        const nextQuests = Array.from(questBySlug.values());

        // Events + real confirmed/waitlist counts from RPC
        const eventBySlug = new Map<string, GuildEvent>();
        const eventSlugByUuid = new Map<string, string>();
        const eventCountsMap = new Map<string, { confirmed: number; waitlisted: number }>();
        for (const row of (eventCountsRes.data as { event_id: string; confirmed_count: number; waitlist_count: number }[] | null) ?? []) {
          eventCountsMap.set(row.event_id, {
            confirmed: Number(row.confirmed_count ?? 0),
            waitlisted: Number(row.waitlist_count ?? 0),
          });
        }

        for (const r of eventsRes.data ?? []) {
          eventSlugByUuid.set(r.id, r.slug);
          const counts = eventCountsMap.get(r.id) ?? { confirmed: 0, waitlisted: 0 };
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
            attendeeCount: counts.confirmed,
            capacity: r.capacity,
            waitlistCount: counts.waitlisted,
            ctaLabel: 'Register',
            isPast: new Date(r.starts_at_utc).getTime() < Date.now(),
          });
        }
        const nextEvents = Array.from(eventBySlug.values());

        // Projects + real members + tasks + milestones + updates + comments
        const projBySlug = new Map<string, GuildProject>();
        const projSlugByUuid = new Map<string, string>();
        const projTitleByUuid = new Map<string, string>();
        const allProjMembers = projectMembersAllRes.data ?? [];

        for (const r of projectsRes.data ?? []) {
          projSlugByUuid.set(r.id, r.slug);
          projTitleByUuid.set(r.id, r.title);
          const dbTasks = (tasksRes.data ?? [])
            .filter((t) => t.project_id === r.id)
            .map((t) => ({
              id: t.id,
              dbId: t.id,
              title: t.title,
              status: t.status as 'todo' | 'doing' | 'done',
              assignee: t.assignee_name,
            }));

          const dbMilestones = (milestonesRes.data ?? [])
            .filter((m) => m.project_id === r.id)
            .map((m) => ({
              id: m.id,
              dbId: m.id,
              title: m.title,
              dueDate: m.due_date,
              done: Boolean(m.done),
            }));

          const dbUpdates = (projUpdatesRes.data ?? [])
            .filter((u) => u.project_id === r.id)
            .map((u) => {
              const prof = dbProfilesById.get(u.author_id);
              return {
                id: u.id,
                dbId: u.id,
                author: String(prof?.username ?? 'Builder'),
                text: u.body,
                createdAt: new Date(u.created_at).toLocaleDateString(),
              };
            });

          const dbComments = (projCommentsRes.data ?? [])
            .filter((c) => c.project_id === r.id)
            .map((c) => {
              const prof = dbProfilesById.get(c.author_id);
              return {
                id: c.id,
                dbId: c.id,
                authorId: c.author_id,
                author: String(prof?.username ?? 'Explorer'),
                avatarId: String(prof?.avatar_id ?? 'pranav'),
                countryFlag: String(prof?.flag ?? '🌍'),
                text: c.body,
                createdAt: new Date(c.created_at).toLocaleDateString(),
              };
            });

          const dbMembers = allProjMembers.filter((m) => m.project_id === r.id);
          const acceptedTeam = dbMembers
            .filter((m) => m.application_status === 'Accepted')
            .map((m) => {
              const prof = dbProfilesById.get(m.member_id);
              return {
                name: String(prof?.username ?? 'Guild Member'),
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
                pitch: m.pitch || 'Interested in collaborating!',
                status: 'Pending' as const,
              };
            });

          projBySlug.set(r.slug, {
            id: r.slug,
            dbId: r.id,
            ownerId: r.owner_id ?? undefined,
            title: r.title,
            tagline: r.tagline,
            description: r.description,
            domain: r.domain,
            status: r.status,
            image: r.image_url || './images/projects-banner.jpg',
            githubUrl: sanitizeExternalUrl(r.github_url) ?? undefined,
            demoUrl: sanitizeExternalUrl(r.demo_url) ?? undefined,
            memberCount: acceptedTeam.length,
            teamMembers: acceptedTeam,
            lookingFor: r.looking_for ?? [],
            tags: r.tags ?? [],
            tasks: dbTasks,
            milestones: dbMilestones,
            applications: pendingApps,
            updates: dbUpdates,
            comments: dbComments,
            crossBorder: r.cross_border,
          });
        }
        const nextProjects = Array.from(projBySlug.values());

        // Real public members + real unlocked badges
        const badgesByMember = new Map<string, string[]>();
        for (const b of allBadgesRes.data ?? []) {
          const cur = badgesByMember.get(b.member_id) ?? [];
          cur.push(b.achievement_id);
          badgesByMember.set(b.member_id, cur);
        }

        const nextMembers: GuildMember[] = (profilesRes.data ?? []).map((p) => {
          const uid = String(p.id);
          const completedForMember = allQuestRows.filter(
            (qm) => qm.member_id === uid && qm.lifecycle_status === 'Completed',
          ).length;
          const projectsForMember = allProjMembers.filter(
            (pm) => pm.member_id === uid && pm.application_status === 'Accepted',
          ).length;
          const memberBadges = badgesByMember.get(uid);

          return {
            id: uid,
            username: String(p.username),
            displayName: String(p.display_name || p.username),
            country: String(p.country || 'Global'),
            flag: String(p.flag || '🌍'),
            skills: (p.skills as string[]) ?? [],
            interests: (p.interests as string[]) ?? [],
            languages: (p.languages as string[]) ?? ['English'],
            xp: Number(p.xp ?? 100),
            questsCompleted: completedForMember,
            eventsAttended: 0,
            projectsJoined: projectsForMember,
            rank: (p.rank as RankName) || 'Newcomer',
            level: Number(p.level ?? 1),
            avatarId: String(p.avatar_id || 'pranav'),
            bio: String(p.bio || ''),
            availableForTeam: Boolean(p.available_for_team),
            isPublic: Boolean(p.is_public),
            openTableOptedIn: Boolean(p.open_table_opted_in),
            joinedDate: String(p.created_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
            badges: memberBadges && memberBadges.length > 0 ? memberBadges : ['first-spark'],
            role: roleByProfileId.get(uid) ?? 'member',
          };
        });

        // Real Guild Hall posts (pinned first, with role badges, titles, and @mentions)
        const nextPosts: GuildPost[] = (postsRes.data ?? []).map((p) => {
          const prof = dbProfilesById.get(p.author_id);
          const postComments = (commentsRes.data ?? [])
            .filter((c) => c.post_id === p.id)
            .map((c) => {
              const cp = dbProfilesById.get(c.author_id);
              return {
                id: c.id,
                authorId: c.author_id,
                author: String(cp?.username ?? 'Explorer'),
                authorRole: roleByProfileId.get(String(c.author_id)) ?? 'member',
                flag: String(cp?.flag ?? '🌍'),
                avatarId: String(cp?.avatar_id ?? 'pranav'),
                text: c.content,
                mentions: (c as { mentions?: string[] }).mentions ?? extractMentions(c.content),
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
          const rawTitle = (p as { title?: string | null }).title;
          return {
            id: p.id,
            dbId: p.id,
            authorId: p.author_id,
            tab: p.tab as GuildPost['tab'],
            title: rawTitle ? String(rawTitle) : undefined,
            author: String(prof?.username ?? 'Explorer'),
            authorRole: roleByProfileId.get(String(p.author_id)) ?? 'member',
            country: String(prof?.country ?? 'Global'),
            flag: String(prof?.flag ?? '🌍'),
            avatarId: String(prof?.avatar_id ?? 'pranav'),
            timeAgo: new Date(p.created_at).toLocaleDateString(),
            content: p.content,
            mentions: (p as { mentions?: string[] }).mentions ?? extractMentions(p.content),
            likes: postReacts.filter((r) => r.emoji === '❤️').length,
            likedByMe: myReactions.includes('❤️'),
            pinned: Boolean(p.pinned),
            reactions,
            myReactions,
            replies: postComments,
            tag: p.tag ?? undefined,
          };
        });

        // Real Activities derived from real posts & newly joined members
        const realActivities: ActivityItem[] = [
          ...nextPosts.slice(0, 4).map((p) => ({
            id: `act-post-${p.id}`,
            actor: p.author,
            action: 'posted in',
            target: `Guild Hall (${p.tab})`,
            timeAgo: p.timeAgo,
            dotColor: 'blue' as const,
          })),
          ...nextMembers.slice(0, 4).map((m) => ({
            id: `act-mem-${m.id}`,
            actor: m.username,
            action: 'joined the guild',
            timeAgo: m.joinedDate,
            dotColor: 'green' as const,
          })),
        ].slice(0, 8);

        // Active Poll from DB using safe aggregate RPC `get_poll_vote_counts`
        let nextPollOptions: PollOption[] = [];
        let nextVotedOptionId: string | null = null;
        const activePoll = pollsRes.data?.[0];
        if (activePoll && pollOptsRes.data && pollOptsRes.data.length > 0) {
          const opts = pollOptsRes.data.filter((o) => o.poll_id === activePoll.id);
          const countByOption = new Map<string, number>();
          for (const row of (pollCountsRes.data as { poll_id: string; option_id: string; vote_count: number }[] | null) ?? []) {
            countByOption.set(row.option_id, Number(row.vote_count ?? 0));
          }
          if (opts.length > 0) {
            nextPollOptions = opts.map((o) => ({
              id: o.id,
              dbId: o.id,
              pollDbId: activePoll.id,
              label: o.label,
              votes: countByOption.get(o.id) ?? 0,
            }));
            if (userId) {
              const myVote = myPollVotes.find((v) => v.poll_id === activePoll.id);
              nextVotedOptionId = myVote?.option_id ?? null;
            }
          }
        }

        // Authenticated user hydration (null when signed out)
        let nextUser: UserProfile | null = null;
        let nextLifecycle: Record<string, QuestLifecycleStatus> = {};
        let nextJoinedQuests: string[] = [];
        let nextCompletedQuests: string[] = [];
        let nextSavedQuests: string[] = [];
        let nextSubmissions: Record<string, QuestSubmission> = {};
        let nextPendingQueue: QuestSubmission[] = [];
        let nextJoinedProjects: string[] = [];
        let nextRegEvents: string[] = [];
        let nextEventStatuses: Record<string, EventRsvpStatus> = {};
        let nextReminders: string[] = [];
        let nextXpTx: XpTransaction[] = [];
        let nextNotifs: GuildNotification[] = [];
        let nextInvites: CollaborationInvite[] = [];
        let nextReports: ModerationReport[] = [];
        let nextAuditLogs: AuditLogEntry[] = [];
        let nextTransfers: GovernanceTransferRequest[] = [];
        let nextUserBadges: string[] = [];

        if (userId && myProfileData) {
          const resolvedEmail = userEmail ?? authUserEmailRef.current ?? '';
          nextUser = {
            id: userId,
            username: String(myProfileData.username),
            displayName: String(myProfileData.display_name || myProfileData.username),
            email: resolvedEmail,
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

          nextUserBadges = badgesByMember.get(userId) ?? ['first-spark'];

          for (const qm of myQuestMembers) {
            const slug = questSlugByUuid.get(qm.quest_id) || qm.quest_id;
            nextLifecycle[slug] = qm.lifecycle_status;
            nextJoinedQuests.push(slug);
            if (qm.lifecycle_status === 'Completed') nextCompletedQuests.push(slug);
            if (qm.saved) nextSavedQuests.push(slug);
          }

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
              link: sanitizeExternalUrl(s.evidence_url) ?? undefined,
              status: s.status,
            };
            if (s.member_id === userId) {
              nextSubmissions[slug] = subObj;
            }
            if (s.status === 'Pending') {
              nextPendingQueue.push(subObj);
            }
          }

          nextJoinedProjects = allProjMembers
            .filter((pm) => pm.member_id === userId && pm.application_status === 'Accepted')
            .map((pm) => projSlugByUuid.get(pm.project_id) || pm.project_id);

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

          nextInvites = myInvites.map((inv) => {
            const sp = dbProfilesById.get(inv.sender_id);
            const rp = dbProfilesById.get(inv.receiver_id);
            return {
              id: inv.id,
              senderId: inv.sender_id,
              senderUsername: String(sp?.username ?? 'Explorer'),
              senderFlag: String(sp?.flag ?? '🌍'),
              senderAvatarId: String(sp?.avatar_id ?? 'pranav'),
              receiverId: inv.receiver_id,
              receiverUsername: String(rp?.username ?? 'Explorer'),
              projectId: inv.project_id ? projSlugByUuid.get(inv.project_id) || inv.project_id : undefined,
              projectTitle: inv.project_id ? projTitleByUuid.get(inv.project_id) : undefined,
              message: inv.message,
              status: inv.status,
              createdAt: new Date(inv.created_at).toLocaleDateString(),
            };
          });

          nextReports = myReports.map((rep) => ({
            id: rep.id,
            dbId: rep.id,
            targetType: rep.target_type,
            targetId: rep.target_id,
            targetLabel: `${rep.target_type} #${rep.target_id.slice(0, 6)}`,
            reason: rep.reason,
            status: rep.status,
            moderatorNote: rep.moderator_note ?? undefined,
            createdAt: new Date(rep.created_at).toLocaleDateString(),
          }));

          nextAuditLogs = myAuditLogs.map((a) => {
            const actor = a.actor_id ? dbProfilesById.get(a.actor_id) : undefined;
            return {
              id: a.id,
              actorId: a.actor_id,
              actorUsername: String(actor?.username ?? (a.actor_id ? 'Officer' : 'System Admin')),
              action: a.action,
              targetType: a.target_type,
              targetId: a.target_id,
              createdAt: new Date(a.created_at).toLocaleString(),
            };
          });

          nextTransfers = myTransfers.map((tr) => ({
            id: tr.id,
            fromProfileId: tr.from_profile_id,
            fromUsername: String(dbProfilesById.get(tr.from_profile_id)?.username ?? 'Guildmaster'),
            toProfileId: tr.to_profile_id,
            toUsername: String(dbProfilesById.get(tr.to_profile_id)?.username ?? 'Member'),
            reason: tr.reason,
            status: tr.status,
            createdAt: new Date(tr.created_at).toLocaleString(),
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
          members: nextMembers,
          posts: nextPosts,
          activities: realActivities,
          pollOptions: nextPollOptions,
          votedPollOptionId: nextVotedOptionId,
          xpTransactions: nextXpTx,
          notifications: nextNotifs,
          collaborationInvites: nextInvites,
          reports: nextReports,
          auditLogs: nextAuditLogs,
          governanceTransfers: nextTransfers,
          blockedMemberIds: myBlockedIds,
          userAchievements: nextUserBadges,
          totalCompletedQuestsCount: totalCompleted,
          monthlyMissionProgress: totalCompleted + nextProjects.length,
        };
      });
    };

    if (hydrateInFlightRef.current) {
      pendingHydrateRef.current = { userId, userEmail };
      await hydrateInFlightRef.current;
      return;
    }

    const executeLoop = async (initialUid: string | null, initialEmail?: string) => {
      let hasNext = true;
      userId = initialUid;
      userEmail = initialEmail;
      while (hasNext) {
        pendingHydrateRef.current = null;
        await runHydrate();
        const queued = pendingHydrateRef.current as { userId: string | null; userEmail?: string } | null;
        if (queued) {
          userId = queued.userId;
          userEmail = queued.userEmail;
          hasNext = true;
        } else {
          hasNext = false;
        }
      }
    };

    setIsHydrating(true);
    const p = executeLoop(userId, userEmail).finally(() => {
      hydrateInFlightRef.current = null;
      setIsHydrating(false);
      setInitialHydrated(true);
    });
    hydrateInFlightRef.current = p;
    await p;
  }, []);

  const scheduleRealtimeHydrate = useCallback(() => {
    if (hydrateTimerRef.current) {
      window.clearTimeout(hydrateTimerRef.current);
    }
    hydrateTimerRef.current = window.setTimeout(() => {
      hydrateTimerRef.current = null;
      void hydrateFromSupabase(authUserIdRef.current, authUserEmailRef.current);
    }, 350);
  }, [hydrateFromSupabase]);

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) {
      setAuthLoading(false);
      return;
    }

    try {
      const searchErr = new URLSearchParams(window.location.search).get('error_description');
      const hashQuery = window.location.hash.includes('error_description=')
        ? new URLSearchParams(window.location.hash.replace(/^#/, '')).get('error_description')
        : null;
      const urlErr = searchErr || hashQuery;
      if (urlErr) {
        setLastError(decodeURIComponent(urlErr.replace(/\+/g, ' ')));
      }
    } catch {
      // Ignore URL parse issues
    }

    let mounted = true;
    let initialDone = false;

    const cfg = getSupabaseConfig();
    const settingsAbort = new AbortController();
    if (cfg) {
      void fetch(`${cfg.url}/auth/v1/settings`, {
        headers: { apikey: cfg.anonKey },
        signal: settingsAbort.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((settings: { external?: { github?: boolean; google?: boolean } } | null) => {
          if (!mounted || !settings?.external) return;
          setEnabledOAuthProviders({
            github: Boolean(settings.external.github),
            google: Boolean(settings.external.google),
          });
        })
        .catch(() => {
          // Ignore settings lookup issues
        });
    }

    void sb.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const uid = data.session?.user?.id ?? null;
      const email = data.session?.user?.email ?? undefined;
      setActiveUserId(uid, email);
      await hydrateFromSupabase(uid, email);
      if (typeof window !== 'undefined') {
        const hasSearchCode = window.location.search.includes('code=') || window.location.search.includes('error_description=');
        const hasTokenHash = window.location.hash.includes('access_token=') || window.location.hash.includes('error_description=');
        if (hasSearchCode || hasTokenHash) {
          try {
            const isRecoveryOrErr =
              window.location.hash.includes('type=recovery') ||
              window.location.search.includes('type=recovery') ||
              window.location.hash.includes('error_description=') ||
              window.location.search.includes('error_description=');
            const fallbackHash = isRecoveryOrErr ? '#/join' : uid ? '#/my-base' : '#/join';
            const cleanUrl = `${window.location.pathname}${fallbackHash}`;
            window.history.replaceState(null, '', cleanUrl);
          } catch {
            // Ignore history errors
          }
        }
      }
      initialDone = true;
      if (mounted) setAuthLoading(false);
    });

    const { data: authSub } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      }
      if (!initialDone && event === 'INITIAL_SESSION') return;
      const uid = session?.user?.id ?? null;
      const email = session?.user?.email ?? undefined;
      setActiveUserId(uid, email);
      void hydrateFromSupabase(uid, email);
    });

    // Public/shared real-time tables
    const publicChannel = sb
      .channel('guild-base-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_reactions' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_tasks' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_milestones' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_updates' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_comments' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'project_members' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quest_members' }, scheduleRealtimeHydrate)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_rsvps' }, scheduleRealtimeHydrate)
      .subscribe();

    return () => {
      mounted = false;
      settingsAbort.abort();
      if (hydrateTimerRef.current) window.clearTimeout(hydrateTimerRef.current);
      authSub.subscription.unsubscribe();
      sb.removeChannel(publicChannel);
    };
  }, [supabaseConnected, hydrateFromSupabase, scheduleRealtimeHydrate, setActiveUserId]);

  // User-scoped Realtime (notifications, XP awards, invites) + Global Presence
  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const presenceKey = authUserId || `guest-${Math.random().toString(36).slice(2, 8)}`;
    const presenceChannel = sb.channel('guild-base-presence', {
      config: { presence: { key: presenceKey } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const presenceState = presenceChannel.presenceState<OnlineExplorer & { isGuest?: boolean }>();
        const entries = Object.values(presenceState).flat();
        setOnlineCount(Math.max(1, entries.length));
        const named = entries.filter((e) => !e.isGuest && e.username);
        const dedup = new Map<string, OnlineExplorer>();
        for (const n of named) dedup.set(n.username, n);
        setOnlineMembers(Array.from(dedup.values()));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          if (state.currentUser) {
            await presenceChannel.track({
              username: state.currentUser.username,
              flag: state.currentUser.flag,
              avatarId: state.currentUser.avatarId,
              isGuest: false,
            });
          } else {
            await presenceChannel.track({
              username: 'Guest',
              flag: '🌍',
              avatarId: 'pranav',
              isGuest: true,
            });
          }
        }
      });

    let userChannel: ReturnType<typeof sb.channel> | null = null;
    if (authUserId) {
      userChannel = sb
        .channel(`guild-user-${authUserId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `member_id=eq.${authUserId}`,
          },
          (payload) => {
            const row = payload.new as { title?: string; detail?: string };
            pushToast(row.title || 'New Notification', row.detail || '', 'info');
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && row.title) {
              try {
                new Notification(row.title, { body: row.detail || '' });
              } catch {
                // Ignore browser notification restrictions
              }
            }
            scheduleRealtimeHydrate();
          },
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'xp_transactions',
            filter: `member_id=eq.${authUserId}`,
          },
          (payload) => {
            const row = payload.new as { amount?: number; description?: string };
            if (row.amount) {
              pushToast(`+${row.amount} XP Credited!`, row.description || 'Verified ledger update', 'xp');
            }
            scheduleRealtimeHydrate();
          },
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'collaboration_invites',
            filter: `receiver_id=eq.${authUserId}`,
          },
          scheduleRealtimeHydrate,
        )
        .subscribe();
    }

    return () => {
      sb.removeChannel(presenceChannel);
      if (userChannel) sb.removeChannel(userChannel);
    };
  }, [supabaseConnected, authUserId, state.currentUser?.username, state.currentUser?.flag, state.currentUser?.avatarId, pushToast, scheduleRealtimeHydrate]);

  const clearError = () => setLastError(null);

  const connectSupabase = async (url: string, anonKey: string): Promise<boolean> =>
    runTrackedAction('Connecting to Supabase...', async () => {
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
        await hydrateFromSupabase(authUserIdRef.current, authUserEmailRef.current);
        return true;
      } catch (err) {
        setLastError(String(err));
        return false;
      }
    });

  const disconnectSupabase = () => {
    saveSupabaseConfig(null);
    setSupabaseConnected(false);
    setSupabaseUrl(null);
    setAuthUserId(null);
  };

  const joinGuild = async (payload: JoinPayload): Promise<JoinResult> =>
    runTrackedAction('Creating your Guild Passport...', async () => {
      const cleanUsername = sanitizePlainText(payload.username, 32);
      if (cleanUsername.length < 2) {
        const msg = 'Username must be at least 2 characters.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const sb = getSupabaseClient();
      if (!sb) {
        const msg = 'Supabase connection is required for account registration.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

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

      const authRedirectUrl = getGuildAuthRedirectUrl();
      const { data, error } = await sb.auth.signUp({
        email: payload.email.trim(),
        password: pw,
        options: {
          emailRedirectTo: authRedirectUrl,
          captchaToken: payload.captchaToken,
          data: {
            username: cleanUsername,
            country: payload.country,
            flag: payload.flag,
            avatar_id: payload.avatarId || 'pranav',
            skills: payload.skills.slice(0, 10),
            interests: payload.interests.slice(0, 10),
            languages: (payload.languages ?? ['English']).slice(0, 8),
            is_public: payload.isPublic ?? true,
          },
        },
      });

      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }

      if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
        const msg =
          'An account with this email already exists. Please Sign In or use Forgot Password to set a new password.';
        setLastError(msg);
        return { ok: false, existingAccount: true, error: msg };
      }

      if (!data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }

      if (data.user) {
        setActiveUserId(data.user.id, data.user.email ?? undefined);
        await sb.rpc('ensure_guild_profile', {
          p_username: cleanUsername,
          p_country: payload.country,
          p_flag: payload.flag,
          p_avatar: payload.avatarId || 'pranav',
        });
        await sb
          .from('profiles')
          .update({
            skills: payload.skills.slice(0, 10),
            interests: payload.interests.slice(0, 10),
            languages: (payload.languages ?? ['English']).slice(0, 8),
            is_public: payload.isPublic ?? true,
          })
          .eq('id', data.user.id);

        await hydrateFromSupabase(data.user.id, data.user.email ?? undefined);
        setLastError(null);
        return { ok: true };
      }

      return { ok: false, error: 'Registration did not return a user record.' };
    });

  const resendConfirmationEmail = async (
    email: string,
    captchaToken?: string,
  ): Promise<ResetResult> =>
    runTrackedAction('Resending verification email...', async () => {
      const sb = getSupabaseClient();
      if (!sb) {
        return { ok: false, error: 'Supabase connection is required.' };
      }
      const cleanEmail = email.trim();
      if (!cleanEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      const { error } = await sb.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: getGuildAuthRedirectUrl(),
          captchaToken,
        },
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      setLastError(null);
      return { ok: true };
    });

  const loginDemoUser = async (
    email: string,
    password: string,
    captchaToken?: string,
  ): Promise<LoginResult> =>
    runTrackedAction('Signing in to Guild Base...', async () => {
      const sb = getSupabaseClient();
      if (!sb) {
        const msg = 'Supabase connection is required to sign in.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      if (!email.trim() || !password) {
        const msg = 'Please enter your email address and password.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const { data, error } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
        options: { captchaToken },
      });
      if (error) {
        const friendly =
          error.message === 'Invalid login credentials'
            ? 'Invalid email or password. Double-check your password or click "Forgot password?" to reset it.'
            : error.message;
        setLastError(friendly);
        return { ok: false, error: friendly };
      }
      if (data.user) {
        setActiveUserId(data.user.id, data.user.email ?? undefined);
        await hydrateFromSupabase(data.user.id, data.user.email ?? undefined);
        setLastError(null);
        return { ok: true };
      }
      return { ok: false, error: 'Sign-in failed.' };
    });

  const signInWithOAuth = async (provider: 'github' | 'google'): Promise<LoginResult> =>
    runTrackedAction(`Connecting ${provider} sign-in...`, async () => {
      const sb = getSupabaseClient();
      if (!sb) {
        const msg = 'Supabase connection is required for OAuth sign-in.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      const { error } = await sb.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: getGuildAuthRedirectUrl(),
        },
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      return { ok: true };
    });

  const requestPasswordReset = async (
    email: string,
    captchaToken?: string,
  ): Promise<ResetResult> =>
    runTrackedAction('Sending password reset link...', async () => {
      const sb = getSupabaseClient();
      if (!sb) {
        const msg = 'Supabase connection is required to reset your password.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      if (!email.trim().includes('@')) {
        const msg = 'Please enter a valid email address.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: getGuildAuthRedirectUrl(),
        captchaToken,
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      setLastError(null);
      return { ok: true };
    });

  const completePasswordReset = async (newPassword: string): Promise<ResetResult> =>
    runTrackedAction('Saving your new password...', async () => {
      const sb = getSupabaseClient();
      if (!sb) {
        return { ok: false, error: 'Supabase connection is required.' };
      }
      const strongPw =
        newPassword.length >= 12 &&
        /[a-z]/.test(newPassword) &&
        /[A-Z]/.test(newPassword) &&
        /[0-9]/.test(newPassword) &&
        /[^A-Za-z0-9]/.test(newPassword);
      if (!strongPw) {
        const msg =
          'Password must be at least 12 characters and include uppercase, lowercase, a number, and a special character.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      const { data, error } = await sb.auth.updateUser({ password: newPassword });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      setPasswordRecoveryMode(false);
      const uid = data.user?.id ?? authUserIdRef.current;
      if (uid) {
        setActiveUserId(uid, data.user?.email ?? undefined);
        await sb.rpc('ensure_guild_profile');
        await hydrateFromSupabase(uid, data.user?.email ?? undefined);
      }
      setLastError(null);
      return { ok: true };
    });

  const logout = async () =>
    runTrackedAction('Signing out...', async () => {
      const sb = getSupabaseClient();
      if (sb) await sb.auth.signOut();
      setPasswordRecoveryMode(false);
      setActiveUserId(null);
      await hydrateFromSupabase(null);
    });

  const updateProfile = async (
    patch: Partial<UserProfile>,
  ): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Saving profile changes...', async () => {
      const sb = getSupabaseClient();
      if (!sb || !authUserId) {
        const msg = 'Please sign in to update your profile.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const dbPatch: Record<string, unknown> = {};
      if (patch.displayName !== undefined) dbPatch.display_name = sanitizePlainText(patch.displayName, 60);
      if (patch.country !== undefined) dbPatch.country = sanitizePlainText(patch.country, 60);
      if (patch.flag !== undefined) dbPatch.flag = patch.flag;
      if (patch.avatarId !== undefined) dbPatch.avatar_id = sanitizePlainText(patch.avatarId, 32);
      if (patch.bio !== undefined) dbPatch.bio = sanitizePlainText(patch.bio, 600);
      if (patch.skills !== undefined) dbPatch.skills = patch.skills.slice(0, 12);
      if (patch.interests !== undefined) dbPatch.interests = patch.interests.slice(0, 12);
      if (patch.languages !== undefined) dbPatch.languages = patch.languages.slice(0, 8);
      if (patch.availableForTeam !== undefined) dbPatch.available_for_team = patch.availableForTeam;
      if (patch.isPublic !== undefined) dbPatch.is_public = patch.isPublic;
      if (patch.openTableOptedIn !== undefined) dbPatch.open_table_opted_in = patch.openTableOptedIn;

      if (Object.keys(dbPatch).length > 0) {
        const { error } = await sb.from('profiles').update(dbPatch).eq('id', authUserId);
        if (error) {
          setLastError(error.message);
          return { ok: false, error: error.message };
        }
        await hydrateFromSupabase(authUserId, state.currentUser?.email);
      }
      return { ok: true };
    });

  const joinQuest = async (questId: string): Promise<{ ok: boolean; reason?: string }> =>
    runTrackedAction('Joining Quest...', async () => {
      const targetQuest = state.quests.find((q) => q.id === questId);
      if (!targetQuest) return { ok: false, reason: 'Quest not found.' };
      if (!authUserId || !isUuid(targetQuest.dbId)) {
        const msg = 'Please sign in on Join the Guild to join quests.';
        setLastError(msg);
        return { ok: false, reason: msg };
      }
      if (state.joinedQuestIds.includes(questId)) return { ok: true };

      const sb = getSupabaseClient();
      if (!sb) return { ok: false, reason: 'Database unavailable.' };

      const corrId = createCorrelationId();
      const idempKey = createIdempotencyKey('claim_quest_slot', targetQuest.dbId);
      recordOperationLog(corrId, 'claim_quest_slot', 'pending', targetQuest.title);
      const { error } = await sb.rpc('claim_quest_slot', {
        p_quest_id: targetQuest.dbId,
        p_idempotency_key: idempKey,
      });
      if (error) {
        recordOperationLog(corrId, 'claim_quest_slot', 'failed', error.message);
        setLastError(error.message);
        return { ok: false, reason: error.message };
      }
      recordOperationLog(corrId, 'claim_quest_slot', 'confirmed', targetQuest.title);

      pushToast('Quest Joined!', `Slot claimed for "${targetQuest.title}".`, 'success');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const markQuestInProgress = async (questId: string) =>
    runTrackedAction('Updating Quest progress...', async () => {
      const targetQuest = state.quests.find((q) => q.id === questId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(targetQuest?.dbId)) return;

      const { error } = await sb
        .from('quest_members')
        .update({ lifecycle_status: 'In Progress' })
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId);
      if (error) {
        setLastError(error.message);
        return;
      }

      setState((prev) => ({
        ...prev,
        questLifecycle: { ...prev.questLifecycle, [questId]: 'In Progress' },
      }));
    });

  const toggleSaveQuest = async (questId: string) =>
    runTrackedAction('Updating saved quests...', async () => {
      if (!authUserId) {
        setLastError('Please sign in to save quests to your My Base hub.');
        return;
      }
      const isCurrentlySaved = state.savedQuestIds.includes(questId);
      const targetQuest = state.quests.find((q) => q.id === questId);
      const sb = getSupabaseClient();
      if (sb && isUuid(targetQuest?.dbId)) {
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
    });

  const submitQuest = async (
    questId: string,
    notes: string,
    link?: string,
  ): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Submitting Quest evidence...', async () => {
      const targetQuest = state.quests.find((q) => q.id === questId);
      if (!targetQuest) return { ok: false, error: 'Quest not found.' };
      if (!authUserId || !isUuid(targetQuest.dbId)) {
        const msg = 'Please sign in to submit quest evidence.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      const cleanNotes = sanitizePlainText(notes, 3000);
      if (cleanNotes.length < 5) {
        const msg = 'Please write at least 5 characters describing your quest submission.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      const safeLink = link?.trim() ? sanitizeExternalUrl(link) : null;
      if (link?.trim() && !safeLink) {
        const msg = 'Evidence link must start with https:// or http://.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const sb = getSupabaseClient();
      if (!sb) return { ok: false, error: 'Database unavailable.' };

      const { data: existingSub } = await sb
        .from('submissions')
        .select('id')
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId)
        .maybeSingle();

      if (existingSub?.id) {
        const { error: updErr } = await sb
          .from('submissions')
          .update({ notes: cleanNotes, evidence_url: safeLink, status: 'Pending' })
          .eq('id', existingSub.id);
        if (updErr) {
          setLastError(updErr.message);
          return { ok: false, error: updErr.message };
        }
      } else {
        const { error: insErr } = await sb.from('submissions').insert({
          quest_id: targetQuest.dbId,
          member_id: authUserId,
          notes: cleanNotes,
          evidence_url: safeLink,
        });
        if (insErr) {
          setLastError(insErr.message);
          return { ok: false, error: insErr.message };
        }
      }

      await sb
        .from('quest_members')
        .update({ lifecycle_status: 'Submitted' })
        .eq('quest_id', targetQuest.dbId)
        .eq('member_id', authUserId);

      pushToast('Evidence Submitted', `"${targetQuest.title}" is now in the Review Queue.`, 'success');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const reviewSubmission = async (
    submissionId: string,
    decision: 'Approved' | 'Changes Requested',
    feedback?: string,
  ): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Recording Quest review...', async () => {
      const sub = state.pendingReviewQueue.find((s) => s.id === submissionId);
      if (!sub) return { ok: false, error: 'Submission not found.' };

      if (state.currentUser && sub.memberUsername === state.currentUser.username) {
        const msg = 'You cannot approve or review your own quest submission.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(sub.dbId || sub.id)) {
        const msg = 'Reviewer authentication is required.';
        setLastError(msg);
        return { ok: false, error: msg };
      }

      const corrId = createCorrelationId();
      const idempKey = createIdempotencyKey('review_quest_submission', sub.dbId || sub.id);
      recordOperationLog(corrId, 'review_quest_submission', 'pending', decision);
      const { error } = await sb.rpc('review_quest_submission', {
        p_submission_id: sub.dbId || sub.id,
        p_decision: decision,
        p_feedback: sanitizePlainText(feedback || '', 1000),
        p_idempotency_key: idempKey,
      });
      if (error) {
        recordOperationLog(corrId, 'review_quest_submission', 'failed', error.message);
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      recordOperationLog(corrId, 'review_quest_submission', 'confirmed', decision);
      pushToast('Review Recorded', `Marked submission as ${decision}.`, 'success');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const proposeQuest = async (payload: NewQuestPayload): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId) {
      const msg = 'Please sign in to propose a community quest.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const cleanTitle = sanitizePlainText(payload.title, 140);
    const cleanDesc = sanitizePlainText(payload.description, 500);
    if (cleanTitle.length < 2 || cleanTitle.length > 140) {
      const msg = 'Quest title must be between 2 and 140 characters.';
      setLastError(msg);
      return { ok: false, error: msg };
    }
    if (cleanDesc.length < 2 || cleanDesc.length > 500) {
      const msg = 'Quest description must be between 2 and 500 characters.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const iconMap: Record<QuestCategory, Quest['iconType']> = {
      Creative: 'palette',
      Technical: 'code',
      Social: 'handshake',
      Knowledge: 'book',
      Community: 'globe',
    };
    const slug = `quest-${Date.now()}`;
    const safeXp = Math.max(50, Math.min(5000, Math.round(Number(payload.xp) || 250)));
    const safeDuration = sanitizePlainText(payload.durationLabel, 40) || 'Flexible';
    const { data, error } = await sb
      .from('quests')
      .insert({
        slug,
        title: cleanTitle,
        description: cleanDesc,
        full_brief: cleanDesc,
        category: payload.category,
        xp: safeXp,
        max_slots: payload.maxSlots ?? null,
        duration_label: safeDuration,
        icon_type: iconMap[payload.category],
        deliverables: ['Share your creation or reflection with the guild', 'Tag collaborators if teamed up'],
        proposed_by: authUserId,
      })
      .select('id')
      .single();

    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }

    if (data?.id) {
      await sb.rpc('claim_quest_slot', { p_quest_id: data.id });
    }
    pushToast('Quest Proposed!', `"${cleanTitle}" is live on the Quest Board.`, 'success');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const joinProject = async (projectId: string) =>
    runTrackedAction('Joining project team...', async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Please sign in to join or apply to projects.');
        return;
      }

      const isOwner = project.ownerId === authUserId;
      const { error } = await sb.from('project_members').upsert(
        {
          project_id: project.dbId,
          member_id: authUserId,
          role: state.currentUser?.skills[0] || 'Collaborator',
          application_status: isOwner ? 'Accepted' : 'Pending',
          pitch: 'Quick join request from Projects board.',
        },
        { onConflict: 'project_id,member_id', ignoreDuplicates: true },
      );
      if (error) {
        setLastError(error.message);
        return;
      }

      pushToast(isOwner ? 'Joined Team' : 'Application Sent', `Request submitted for ${project.title}.`, 'info');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const applyToProject = async (projectId: string, role: string, pitch: string) =>
    runTrackedAction('Submitting collaborator application...', async () => {
      const cleanPitch = sanitizePlainText(pitch, 500);
      if (!cleanPitch) return;
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Please sign in to apply to a project team.');
        return;
      }

      const { error } = await sb.from('project_members').upsert(
        {
          project_id: project.dbId,
          member_id: authUserId,
          role: sanitizePlainText(role || 'Collaborator', 60),
          application_status: 'Pending',
          pitch: cleanPitch,
        },
        { onConflict: 'project_id,member_id', ignoreDuplicates: true },
      );
      if (error) {
        setLastError(error.message);
        return;
      }

      pushToast('Application Submitted', `Sent your pitch to ${project.title}.`, 'success');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const withdrawProjectApplication = async (projectId: string) =>
    runTrackedAction('Withdrawing application...', async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) return;
      const { error } = await sb
        .from('project_members')
        .delete()
        .eq('project_id', project.dbId)
        .eq('member_id', authUserId)
        .eq('application_status', 'Pending');
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const decideProjectApplication = async (
    projectId: string,
    appId: string,
    status: 'Accepted' | 'Declined',
  ) =>
    runTrackedAction(`Marking application ${status.toLowerCase()}...`, async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const app = project?.applications.find((a) => a.id === appId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId) || !isUuid(app?.memberId)) {
        setLastError('Only the authenticated project owner can review applications.');
        return;
      }

      const { error } = await sb
        .from('project_members')
        .update({ application_status: status })
        .eq('project_id', project.dbId)
        .eq('member_id', app.memberId);
      if (error) {
        setLastError(error.message);
        return;
      }

      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const createProject = async (payload: NewProjectPayload): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId) {
      const msg = 'Please sign in to launch a new guild project.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const cleanTitle = sanitizePlainText(payload.title, 140);
    const cleanTagline = sanitizePlainText(payload.tagline, 240);
    const cleanDesc = sanitizePlainText(payload.description || payload.tagline, 3000);
    if (cleanTitle.length < 2 || cleanTitle.length > 140) {
      const msg = 'Project name must be between 2 and 140 characters.';
      setLastError(msg);
      return { ok: false, error: msg };
    }
    if (cleanTagline.length < 2 || cleanTagline.length > 240) {
      const msg = 'Tagline must be between 2 and 240 characters.';
      setLastError(msg);
      return { ok: false, error: msg };
    }
    if (cleanDesc.length < 2 || cleanDesc.length > 3000) {
      const msg = 'Project description must be between 2 and 3000 characters.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const safeGithub = payload.githubUrl?.trim() ? sanitizeExternalUrl(payload.githubUrl) : null;
    if (payload.githubUrl?.trim() && !safeGithub) {
      const msg = 'GitHub URL must start with https:// or http://.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const slug = `proj-${Date.now()}`;

    const { data, error } = await sb
      .from('projects')
      .insert({
        slug,
        title: cleanTitle,
        tagline: cleanTagline,
        description: cleanDesc,
        domain: payload.domain,
        status: 'Open',
        image_url: './images/projects-banner.jpg',
        github_url: safeGithub,
        cross_border: payload.crossBorder,
        looking_for: payload.lookingFor.slice(0, 8),
        tags: [payload.domain, 'New Idea'],
        owner_id: authUserId,
      })
      .select('id')
      .single();

    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }

    if (data?.id) {
      await sb.from('project_members').insert({
        project_id: data.id,
        member_id: authUserId,
        role: 'Project Founder',
        application_status: 'Accepted',
      });
      await sb.from('project_tasks').insert({
        project_id: data.id,
        title: 'Kickoff project brief & recruit first collaborators',
        status: 'doing',
        assignee_name: state.currentUser?.username ?? 'Founder',
      });
      await sb.from('project_milestones').insert({
        project_id: data.id,
        title: 'Ship v0.1 playable prototype',
        due_date: 'Next 14 days',
        done: false,
        created_by: authUserId,
      });
    }

    pushToast('Project Launched!', `"${cleanTitle}" is ready for collaborators.`, 'success');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const toggleProjectTask = async (projectId: string, taskId: string) =>
    runTrackedAction('Updating task status...', async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const task = project?.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(task.dbId || task.id)) {
        setLastError('Only accepted team members can update project tasks.');
        return;
      }

      const nextStatus = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo';
      const { error } = await sb
        .from('project_tasks')
        .update({ status: nextStatus })
        .eq('id', task.dbId || task.id);
      if (error) {
        setLastError(error.message);
        return;
      }

      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const addProjectTask = async (projectId: string, title: string) =>
    runTrackedAction('Adding project task...', async () => {
      const cleanTitle = sanitizePlainText(title, 200);
      if (cleanTitle.length < 2) {
        setLastError('Task title must be at least 2 characters.');
        return;
      }
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Only accepted team members can add project tasks.');
        return;
      }

      const { error } = await sb.from('project_tasks').insert({
        project_id: project.dbId,
        title: cleanTitle,
        status: 'todo',
        assignee_name: state.currentUser?.username ?? 'Open',
      });
      if (error) {
        setLastError(error.message);
        return;
      }

      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const toggleProjectMilestone = async (projectId: string, milestoneId: string) =>
    runTrackedAction('Updating milestone...', async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const ms = project?.milestones.find((m) => m.id === milestoneId);
      const sb = getSupabaseClient();
      if (!ms || !sb || !authUserId || !isUuid(ms.dbId || ms.id)) {
        setLastError('Only accepted team members can update project milestones.');
        return;
      }

      const { error } = await sb
        .from('project_milestones')
        .update({ done: !ms.done })
        .eq('id', ms.dbId || ms.id);
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const addProjectMilestone = async (projectId: string, title: string, dueDate: string) =>
    runTrackedAction('Adding project milestone...', async () => {
      const cleanTitle = sanitizePlainText(title, 160);
      if (cleanTitle.length < 2) {
        setLastError('Milestone title must be at least 2 characters.');
        return;
      }
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Only accepted team members can add project milestones.');
        return;
      }

      const { error } = await sb.from('project_milestones').insert({
        project_id: project.dbId,
        title: cleanTitle,
        due_date: sanitizePlainText(dueDate || 'TBD', 40),
        done: false,
        created_by: authUserId,
      });
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const addProjectUpdate = async (projectId: string, text: string) =>
    runTrackedAction('Posting project update...', async () => {
      const cleanText = sanitizePlainText(text, 1000);
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (cleanText.length < 2) {
        setLastError('Project update must be at least 2 characters.');
        return;
      }
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Only accepted team members can post project updates.');
        return;
      }

      const { error } = await sb.from('project_updates').insert({
        project_id: project.dbId,
        author_id: authUserId,
        body: cleanText,
      });
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const addProjectComment = async (projectId: string, text: string) =>
    runTrackedAction('Posting team comment...', async () => {
      const cleanText = sanitizePlainText(text, 1000);
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!cleanText || !sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Please sign in to join project discussions.');
        return;
      }

      const { error } = await sb.from('project_comments').insert({
        project_id: project.dbId,
        author_id: authUserId,
        body: cleanText,
      });
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const updateProjectStatus = async (projectId: string, status: ProjectStatus) =>
    runTrackedAction('Updating project status...', async () => {
      const project = state.projects.find((p) => p.id === projectId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(project?.dbId)) {
        setLastError('Only the project owner can update project status.');
        return;
      }
      const { error } = await sb.from('projects').update({ status }).eq('id', project.dbId);
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const toggleEventRegistration = async (eventId: string): Promise<EventRsvpStatus | 'Cancelled'> =>
    runTrackedAction('Updating Event RSVP...', async () => {
      const evt = state.events.find((e) => e.id === eventId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(evt?.dbId)) {
        setLastError('Please sign in on Join the Guild to RSVP to events.');
        return 'Cancelled';
      }

      const corrId = createCorrelationId();
      const idempKey = createIdempotencyKey('rsvp_event', evt.dbId);
      recordOperationLog(corrId, 'rsvp_event', 'pending', evt.title);
      const { data, error } = await sb.rpc('rsvp_event', {
        p_event_id: evt.dbId,
        p_idempotency_key: idempKey,
      });
      if (error) {
        recordOperationLog(corrId, 'rsvp_event', 'failed', error.message);
        setLastError(error.message);
        return 'Cancelled';
      }
      recordOperationLog(corrId, 'rsvp_event', 'confirmed', evt.title);

      const resultStatus =
        data && typeof data === 'object' && 'status' in data
          ? (data as { status: EventRsvpStatus | 'Cancelled' }).status
          : 'Confirmed';

      pushToast(
        resultStatus === 'Cancelled' ? 'RSVP Cancelled' : `RSVP ${resultStatus}`,
        evt.title,
        resultStatus === 'Cancelled' ? 'info' : 'success',
      );
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return resultStatus;
    });

  const toggleEventReminder = async (eventId: string) =>
    runTrackedAction('Updating Event reminder...', async () => {
      const evt = state.events.find((e) => e.id === eventId);
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(evt?.dbId)) {
        setLastError('Please sign in and RSVP to toggle reminders.');
        return;
      }
      const enabledNext = !state.eventReminders.includes(eventId);
      if (enabledNext && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore permission denial
        }
      }
      const { error } = await sb
        .from('event_rsvps')
        .update({ reminder_enabled: enabledNext })
        .eq('event_id', evt.dbId)
        .eq('member_id', authUserId);
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const createGuildEvent = async (
    payload: NewEventPayload,
  ): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    const perms = getGuildPermissions(state.currentUser);
    if (!sb || !authUserId || !perms.canCreateEvents) {
      const msg = 'Only the Guildmaster or Submaster can schedule official Guild Events.';
      setLastError(msg);
      return { ok: false, error: msg };
    }
    const cleanTitle = sanitizePlainText(payload.title, 120);
    const cleanDesc = sanitizePlainText(payload.description, 800);
    if (cleanTitle.length < 3 || cleanDesc.length < 5) {
      return { ok: false, error: 'Please provide an event title and short description.' };
    }
    const slug = `evt-${Date.now()}`;
    const { data, error } = await sb
      .from('events')
      .insert({
        slug,
        title: cleanTitle,
        description: cleanDesc,
        starts_at_utc: payload.startsAtIso,
        iana_timezone: sanitizePlainText(payload.ianaTimezone, 64) || 'UTC',
        duration_minutes: Math.max(15, Math.min(1440, Math.round(payload.durationMinutes))),
        is_all_day: false,
        format: payload.format,
        category: payload.category,
        host_name: state.currentUser?.username || 'Guild Leadership',
        host_country: state.currentUser?.country || 'Global',
        capacity: Math.max(2, Math.min(5000, Math.round(payload.capacity))),
      })
      .select('id,slug,title,description,starts_at_utc,iana_timezone,duration_minutes,is_all_day,format,category,host_name,host_country,capacity')
      .single();

    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }

    if (data) {
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    }

    pushToast('Event Scheduled!', `"${cleanTitle}" is live on the Events calendar.`, 'success');
    return { ok: true };
  };

  const createPost = async (
    tab: GuildPost['tab'],
    content: string,
    tag?: string,
    title?: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const cleanContent = sanitizePlainText(content, 2000);
    const cleanTitle = title ? sanitizePlainText(title, 140) : undefined;
    if (!cleanContent) {
      return { ok: false, error: 'Please write some content before publishing.' };
    }
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !state.currentUser) {
      const msg = 'Please sign in on Join the Guild before posting in the Guild Hall.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const perms = getGuildPermissions(state.currentUser);
    if (tab === 'Announcements' && !perms.canPostAnnouncements) {
      const msg = 'Only the Guildmaster, Submaster, or Moderators can post Official Announcements.';
      setLastError(msg);
      return { ok: false, error: msg };
    }

    const mentions = extractMentions(cleanContent);
    const resolvedTag = tag || tab.slice(0, -1);
    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'create_post', 'pending', tab);

    const { data: inserted, error } = await sb
      .from('posts')
      .insert({
        author_id: authUserId,
        tab,
        title: cleanTitle || null,
        content: cleanContent,
        mentions,
        tag: resolvedTag,
      })
      .select('id')
      .single();

    if (error || !inserted?.id) {
      const msg = error?.message || 'Could not publish post.';
      recordOperationLog(corrId, 'create_post', 'failed', msg);
      setLastError(msg);
      return { ok: false, error: msg };
    }

    recordOperationLog(corrId, 'create_post', 'confirmed', inserted.id);
    if (mentions.length > 0) {
      void sb.rpc('notify_post_mentions', {
        p_target_usernames: mentions,
        p_context: cleanTitle || cleanContent,
        p_tab: tab,
      });
    }

    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const deletePost = async (postId: string) => {
    const post = state.posts.find((p) => p.id === postId);
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(post?.dbId || post?.id)) return;

    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'delete_post', 'pending', postId);
    const { error } = await sb
      .from('posts')
      .delete()
      .eq('id', post?.dbId || post?.id)
      .eq('author_id', authUserId);
    if (error) {
      recordOperationLog(corrId, 'delete_post', 'failed', error.message);
      setLastError(error.message);
      return;
    }
    recordOperationLog(corrId, 'delete_post', 'confirmed', postId);
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
  };

  const togglePinPost = async (postId: string): Promise<{ ok: boolean; error?: string }> => {
    const post = state.posts.find((p) => p.id === postId);
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(post?.dbId || post?.id)) {
      return { ok: false, error: 'Officer authentication required.' };
    }
    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'toggle_pin_post', 'pending', postId);
    const { error } = await sb.rpc('toggle_pin_post', { p_post_id: post?.dbId || post?.id });
    if (error) {
      recordOperationLog(corrId, 'toggle_pin_post', 'failed', error.message);
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    recordOperationLog(corrId, 'toggle_pin_post', 'confirmed', postId);
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const toggleLikePost = (postId: string) => {
    void toggleReaction(postId, '❤️');
  };

  const toggleReaction = async (postId: string, emoji: string) => {
    const post = state.posts.find((p) => p.id === postId);
    const sb = getSupabaseClient();
    const pid = post?.dbId || post?.id;
    if (!sb || !authUserId || !isUuid(pid)) {
      setLastError('Please sign in to react to Guild Hall posts.');
      return;
    }

    const busyKey = `${pid}:${emoji}`;
    if (reactionBusyRef.current.has(busyKey)) {
      return;
    }
    reactionBusyRef.current.add(busyKey);

    try {
      const { error } = await sb.rpc('toggle_post_reaction', {
        p_post_id: pid,
        p_emoji: emoji,
      });
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    } finally {
      reactionBusyRef.current.delete(busyKey);
    }
  };

  const addPostReply = async (postId: string, text: string) => {
    const cleanText = sanitizePlainText(text, 1000);
    if (!cleanText) return;
    const post = state.posts.find((p) => p.id === postId);
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !state.currentUser || !isUuid(post?.dbId || post?.id)) {
      setLastError('Please sign in to reply in the Guild Hall.');
      return;
    }

    const mentions = extractMentions(cleanText);
    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'add_post_reply', 'pending', postId);

    const { error } = await sb.from('comments').insert({
      post_id: post?.dbId || post?.id,
      author_id: authUserId,
      content: cleanText,
      mentions,
    });
    if (error) {
      recordOperationLog(corrId, 'add_post_reply', 'failed', error.message);
      setLastError(error.message);
      return;
    }

    recordOperationLog(corrId, 'add_post_reply', 'confirmed', postId);
    if (mentions.length > 0) {
      void sb.rpc('notify_post_mentions', {
        p_target_usernames: mentions,
        p_context: cleanText,
        p_tab: post?.tab || 'Discussions',
      });
    }

    await hydrateFromSupabase(authUserId, state.currentUser?.email);
  };

  const deleteComment = async (commentId: string) => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(commentId)) return;
    const { error } = await sb.from('comments').delete().eq('id', commentId).eq('author_id', authUserId);
    if (error) {
      setLastError(error.message);
      return;
    }
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
  };

  const votePoll = async (optionId: string) => {
    const optObj = state.pollOptions.find((o) => o.id === optionId);
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(optObj?.pollDbId) || !isUuid(optObj?.dbId)) {
      setLastError('Please sign in to vote in the Guild Poll.');
      return;
    }

    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'vote_poll', 'pending', optObj.label);
    const { error } = await sb.from('poll_votes').upsert({
      poll_id: optObj.pollDbId,
      option_id: optObj.dbId,
      profile_id: authUserId,
    });
    if (error) {
      recordOperationLog(corrId, 'vote_poll', 'failed', error.message);
      setLastError(error.message);
      return;
    }

    recordOperationLog(corrId, 'vote_poll', 'confirmed', optObj.label);
    pushToast('Vote Recorded', `Voted for "${optObj.label}".`, 'success');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
  };

  const setMemberRole = async (
    memberId: string,
    role: GuildRole,
  ): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(memberId)) {
      return { ok: false, error: 'Officer authentication required.' };
    }
    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'set_guild_member_role', 'pending', role);
    const { error } = await sb.rpc('set_guild_member_role', {
      p_target_profile_id: memberId,
      p_new_role: role,
    });
    if (error) {
      recordOperationLog(corrId, 'set_guild_member_role', 'failed', error.message);
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    recordOperationLog(corrId, 'set_guild_member_role', 'confirmed', role);
    pushToast('Guild Role Updated', `Updated member role to ${role}.`, 'success');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const requestGuildmasterTransfer = async (
    targetProfileId: string,
    reason = '',
  ): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(targetProfileId)) {
      return { ok: false, error: 'Guildmaster authentication required.' };
    }
    const corrId = createCorrelationId();
    recordOperationLog(corrId, 'request_guildmaster_transfer', 'pending', targetProfileId);
    const { error } = await sb.rpc('request_guildmaster_transfer', {
      p_target_profile_id: targetProfileId,
      p_reason: sanitizePlainText(reason, 240),
    });
    if (error) {
      recordOperationLog(corrId, 'request_guildmaster_transfer', 'failed', error.message);
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    recordOperationLog(corrId, 'request_guildmaster_transfer', 'confirmed', targetProfileId);
    pushToast(
      'Handover Proposed',
      'Pending successor acceptance or Submaster co-signature.',
      'info',
    );
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const confirmGuildmasterTransfer = async (
    requestId: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(requestId)) {
      return { ok: false, error: 'Officer authentication required.' };
    }
    const { error } = await sb.rpc('confirm_guildmaster_transfer', {
      p_request_id: requestId,
    });
    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    pushToast('Guildmaster Transfer Confirmed', 'Stewardship updated cleanly.', 'success');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const blockMember = async (memberId: string): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(memberId) || memberId === authUserId) {
      return { ok: false, error: 'Valid target member required.' };
    }
    const { error } = await sb.from('user_blocks').upsert({
      blocker_id: authUserId,
      blocked_id: memberId,
    });
    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    pushToast('Member Blocked', 'Future collaboration invites from this member are blocked.', 'info');
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const unblockMember = async (memberId: string): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId || !isUuid(memberId)) {
      return { ok: false, error: 'Valid target member required.' };
    }
    const { error } = await sb
      .from('user_blocks')
      .delete()
      .eq('blocker_id', authUserId)
      .eq('blocked_id', memberId);
    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    await hydrateFromSupabase(authUserId, state.currentUser?.email);
    return { ok: true };
  };

  const deactivateAccount = async (): Promise<{ ok: boolean; error?: string }> => {
    const sb = getSupabaseClient();
    if (!sb || !authUserId) {
      return { ok: false, error: 'Authentication required.' };
    }
    const { error } = await sb.rpc('delete_my_guild_account');
    if (error) {
      setLastError(error.message);
      return { ok: false, error: error.message };
    }
    await sb.auth.signOut();
    setActiveUserId(null);
    await hydrateFromSupabase(null);
    return { ok: true };
  };

  const submitReport = async (
    targetType: ModerationReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ) =>
    runTrackedAction('Submitting moderation report...', async () => {
      const cleanReason = sanitizePlainText(reason, 500);
      if (cleanReason.length < 5) {
        setLastError('Report reason must be at least 5 characters.');
        return;
      }

      const sb = getSupabaseClient();
      if (!sb || !authUserId) {
        setLastError('Please sign in to submit a moderation report.');
        return;
      }

      const { error } = await sb.from('reports').insert({
        reporter_id: authUserId,
        target_type: targetType,
        target_id: targetId,
        reason: cleanReason,
      });
      if (error) {
        setLastError(error.message);
        return;
      }

      pushToast('Report Submitted', `Flagged ${targetLabel} for moderator review.`, 'info');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

  const resolveReport = async (
    reportId: string,
    status: 'Reviewed' | 'Resolved',
    note?: string,
  ): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Updating moderation report...', async () => {
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(reportId)) {
        return { ok: false, error: 'Moderator authentication required.' };
      }
      const { error } = await sb.rpc('resolve_moderation_report', {
        p_report_id: reportId,
        p_status: status,
        p_note: sanitizePlainText(note || '', 500),
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const moderatorRemovePost = async (postId: string): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Removing flagged post...', async () => {
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(postId)) {
        return { ok: false, error: 'Moderator authentication required.' };
      }
      const { error } = await sb.rpc('moderator_remove_post', { p_post_id: postId });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const sendCollaborationInvite = async (
    receiverId: string,
    message: string,
    projectId?: string,
  ): Promise<{ ok: boolean; error?: string }> =>
    runTrackedAction('Sending collaboration invite...', async () => {
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(receiverId)) {
        const msg = 'Please sign in to send collaboration invites.';
        setLastError(msg);
        return { ok: false, error: msg };
      }
      if (receiverId === authUserId) {
        return { ok: false, error: 'You cannot invite yourself.' };
      }
      const project = projectId ? state.projects.find((p) => p.id === projectId) : undefined;
      const cleanMsg = sanitizePlainText(
        message.trim().length >= 2
          ? message
          : 'Would love to collaborate on a Guild project or quest!',
        500,
      );

      const { error } = await sb.from('collaboration_invites').insert({
        sender_id: authUserId,
        receiver_id: receiverId,
        project_id: project && isUuid(project.dbId) ? project.dbId : null,
        message: cleanMsg,
        status: 'Pending',
      });
      if (error) {
        setLastError(error.message);
        return { ok: false, error: error.message };
      }

      pushToast('Invite Sent!', 'Your collaboration invite has been delivered.', 'success');
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
      return { ok: true };
    });

  const respondCollaborationInvite = async (
    inviteId: string,
    status: 'Accepted' | 'Declined',
  ) =>
    runTrackedAction(`Marking invite ${status.toLowerCase()}...`, async () => {
      const sb = getSupabaseClient();
      if (!sb || !authUserId || !isUuid(inviteId)) return;
      const { error } = await sb
        .from('collaboration_invites')
        .update({ status })
        .eq('id', inviteId)
        .eq('receiver_id', authUserId);
      if (error) {
        setLastError(error.message);
        return;
      }
      await hydrateFromSupabase(authUserId, state.currentUser?.email);
    });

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
    void hydrateFromSupabase(authUserId, state.currentUser?.email);
  };

  return (
    <GuildContext.Provider
      value={{
        ...state,
        supabaseConnected,
        supabaseUrl,
        authUserId,
        authLoading,
        isHydrating,
        initialHydrated,
        isOnline,
        onlineCount,
        onlineMembers,
        enabledOAuthProviders,
        liveToasts,
        dismissToast,
        pushToast,
        passwordRecoveryMode,
        clearPasswordRecovery,
        justConfirmedSignup,
        clearConfirmedSignup,
        lastError,
        clearError,
        connectSupabase,
        disconnectSupabase,
        joinGuild,
        resendConfirmationEmail,
        loginDemoUser,
        signInWithOAuth,
        requestPasswordReset,
        completePasswordReset,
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
        withdrawProjectApplication,
        decideProjectApplication,
        createProject,
        toggleProjectTask,
        addProjectTask,
        toggleProjectMilestone,
        addProjectMilestone,
        addProjectUpdate,
        addProjectComment,
        updateProjectStatus,
        toggleEventRegistration,
        toggleEventReminder,
        createGuildEvent,
        createPost,
        deletePost,
        togglePinPost,
        toggleLikePost,
        toggleReaction,
        addPostReply,
        deleteComment,
        votePoll,
        setMemberRole,
        submitReport,
        resolveReport,
        moderatorRemovePost,
        sendCollaborationInvite,
        respondCollaborationInvite,
        markAllNotificationsRead,
        requestGuildmasterTransfer,
        confirmGuildmasterTransfer,
        blockMember,
        unblockMember,
        deactivateAccount,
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
