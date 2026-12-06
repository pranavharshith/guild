export type QuestCategory = 'Creative' | 'Technical' | 'Social' | 'Knowledge' | 'Community';

export type QuestLifecycleStatus =
  | 'Open'
  | 'Joined'
  | 'In Progress'
  | 'Submitted'
  | 'Reviewed'
  | 'Completed';

export interface Quest {
  id: string;
  dbId?: string;
  title: string;
  shortTitle?: string;
  description: string;
  fullBrief: string;
  category: QuestCategory;
  xp: number;
  joinedCount: number;
  maxSlots?: number;
  deadlineIso?: string;
  durationLabel: string;
  featuredColor?: 'blue' | 'mint' | 'orange';
  iconType: 'palette' | 'code' | 'handshake' | 'book' | 'globe' | 'gamepad';
  deliverables: string[];
  proposedBy?: string;
}

export interface QuestSubmission {
  id: string;
  dbId?: string;
  questId: string;
  memberUsername: string;
  memberId?: string;
  submittedAt: string;
  notes: string;
  link?: string;
  status: 'Pending' | 'Approved' | 'Changes Requested';
  reviewFeedback?: string;
  reviewedBy?: string;
}

export type ProjectStatus = 'Open' | 'In Progress' | 'Completed';

export interface ProjectTask {
  id: string;
  dbId?: string;
  title: string;
  status: 'todo' | 'doing' | 'done';
  assignee: string;
}

export interface ProjectMilestone {
  id: string;
  dbId?: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface ProjectApplication {
  id: string;
  memberId?: string;
  applicant: string;
  flag: string;
  avatarId: string;
  role: string;
  pitch: string;
  status: 'Pending' | 'Accepted' | 'Declined';
}

export interface ProjectUpdate {
  id: string;
  dbId?: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface ProjectComment {
  id: string;
  dbId?: string;
  authorId?: string;
  author: string;
  avatarId: string;
  countryFlag: string;
  text: string;
  createdAt: string;
}

export interface GuildProject {
  id: string;
  dbId?: string;
  ownerId?: string;
  title: string;
  tagline: string;
  description: string;
  domain: 'Web' | 'Mobile' | 'Game' | 'AI' | 'Design' | 'Community';
  status: ProjectStatus;
  image: string;
  githubUrl?: string;
  demoUrl?: string;
  memberCount: number;
  teamMembers: { name: string; role: string; country: string; flag: string; avatarId: string }[];
  lookingFor: string[];
  tags: string[];
  tasks: ProjectTask[];
  milestones: ProjectMilestone[];
  applications: ProjectApplication[];
  updates: ProjectUpdate[];
  comments: ProjectComment[];
  crossBorder?: boolean;
}

export interface GuildEvent {
  id: string;
  dbId?: string;
  title: string;
  description: string;
  isoStart: string;
  ianaTimezone: string;
  durationMinutes: number;
  isAllDay?: boolean;
  format: 'Online' | 'Global Stream' | 'Regional + Online';
  category: 'Game Night' | 'Hackathon' | 'Showcase' | 'Workshop' | 'Community';
  host: string;
  hostCountry: string;
  attendeeCount: number;
  capacity: number;
  waitlistCount: number;
  ctaLabel: 'Join' | 'Register';
  isPast?: boolean;
}

export type EventRsvpStatus = 'Confirmed' | 'Waitlisted';

export interface GuildMember {
  id: string;
  username: string;
  displayName: string;
  country: string;
  flag: string;
  skills: string[];
  interests: string[];
  languages: string[];
  xp: number;
  questsCompleted: number;
  eventsAttended: number;
  projectsJoined: number;
  rank: RankName;
  level: number;
  avatarId: string;
  bio: string;
  availableForTeam: boolean;
  isPublic: boolean;
  openTableOptedIn: boolean;
  joinedDate: string;
  badges: string[];
  role?: GuildRole;
}

export type GuildRole = 'guildmaster' | 'submaster' | 'moderator' | 'reviewer' | 'member';

export type RankName =
  | 'Newcomer'
  | 'Explorer'
  | 'Contributor'
  | 'Specialist'
  | 'Vanguard'
  | 'Guild Legend';

export interface RankTier {
  name: RankName;
  requirement: string;
  minXp: number;
  color: string;
  bgTint: string;
  perks: string[];
}

export interface AchievementBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'Contribution' | 'Collaboration' | 'Community' | 'Milestone';
  xpBonus: number;
}

export type GuildHallTab = 'Announcements' | 'Discussions' | 'Introductions' | 'Activity' | 'Polls';

export interface GuildReply {
  id: string;
  authorId?: string;
  author: string;
  authorRole?: GuildRole;
  flag: string;
  avatarId: string;
  text: string;
  mentions?: string[];
  timeAgo: string;
}

export interface GuildPost {
  id: string;
  dbId?: string;
  authorId?: string;
  tab: Exclude<GuildHallTab, 'Polls' | 'Activity'>;
  title?: string;
  author: string;
  authorRole?: GuildRole;
  country: string;
  flag: string;
  avatarId: string;
  timeAgo: string;
  content: string;
  mentions?: string[];
  likes: number;
  likedByMe?: boolean;
  pinned?: boolean;
  reactions: Record<string, number>;
  myReactions: string[];
  replies: GuildReply[];
  tag?: string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  target?: string;
  timeAgo: string;
  dotColor: 'green' | 'blue' | 'orange' | 'yellow';
}

export interface PollOption {
  id: string;
  dbId?: string;
  pollDbId?: string;
  label: string;
  votes: number;
}

export interface GuildNotification {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
  type: 'quest' | 'rank' | 'project' | 'event' | 'welcome';
}

export interface XpTransaction {
  id: string;
  amount: number;
  sourceType: 'quest' | 'achievement' | 'welcome' | 'event' | 'project';
  description: string;
  createdAt: string;
}

export interface ModerationReport {
  id: string;
  dbId?: string;
  targetType: 'post' | 'comment' | 'project' | 'member';
  targetId: string;
  targetLabel: string;
  reason: string;
  status?: 'Open' | 'Reviewed' | 'Resolved';
  moderatorNote?: string;
  createdAt: string;
}

export interface CollaborationInvite {
  id: string;
  senderId: string;
  senderUsername: string;
  senderFlag: string;
  senderAvatarId: string;
  receiverId: string;
  receiverUsername: string;
  projectId?: string;
  projectTitle?: string;
  message: string;
  status: 'Pending' | 'Accepted' | 'Declined';
  createdAt: string;
}

export interface LiveToast {
  id: string;
  title: string;
  detail: string;
  tone: 'info' | 'success' | 'xp';
}

export interface OpenTableMatch {
  partnerUsername: string;
  partnerCountry: string;
  partnerFlag: string;
  partnerAvatarId: string;
  sharedInterests: string[];
  prompt: string;
  weekLabel: string;
}

export interface GovernanceTransferRequest {
  id: string;
  fromProfileId: string;
  fromUsername: string;
  toProfileId: string;
  toUsername: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Cancelled' | 'Expired';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId?: string | null;
  actorUsername: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  country: string;
  flag: string;
  avatarId: string;
  interests: string[];
  skills: string[];
  languages: string[];
  bio: string;
  xp: number;
  level: number;
  joinedDate: string;
  availableForTeam: boolean;
  isPublic: boolean;
  openTableOptedIn: boolean;
  role?: GuildRole;
}
