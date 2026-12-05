export type QuestCategory = 'Creative' | 'Technical' | 'Social' | 'Knowledge' | 'Community';

export interface Quest {
  id: string;
  title: string;
  shortTitle?: string;
  description: string;
  fullBrief: string;
  category: QuestCategory;
  xp: number;
  joinedCount: number;
  durationLabel: string;
  featuredColor?: 'blue' | 'mint' | 'orange';
  iconType: 'palette' | 'code' | 'handshake' | 'book' | 'globe' | 'gamepad';
  deliverables: string[];
  proposedBy?: string;
}

export interface QuestSubmission {
  questId: string;
  submittedAt: string;
  notes: string;
  link?: string;
}

export type ProjectStatus = 'Open' | 'In Progress' | 'Completed';

export interface ProjectTask {
  id: string;
  title: string;
  status: 'todo' | 'doing' | 'done';
  assignee: string;
}

export interface ProjectComment {
  id: string;
  author: string;
  avatarId: string;
  countryFlag: string;
  text: string;
  createdAt: string;
}

export interface GuildProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  domain: 'Web' | 'Mobile' | 'Game' | 'AI' | 'Design' | 'Community';
  status: ProjectStatus;
  image: string;
  memberCount: number;
  teamMembers: { name: string; role: string; country: string; flag: string; avatarId: string }[];
  lookingFor: string[];
  tags: string[];
  tasks: ProjectTask[];
  comments: ProjectComment[];
  crossBorder?: boolean;
}

export interface GuildEvent {
  id: string;
  title: string;
  description: string;
  isoStart: string;
  durationMinutes: number;
  isAllDay?: boolean;
  format: 'Online' | 'Global Stream' | 'Regional + Online';
  category: 'Game Night' | 'Hackathon' | 'Showcase' | 'Workshop' | 'Community';
  host: string;
  hostCountry: string;
  attendeeCount: number;
  ctaLabel: 'Join' | 'Register';
  isPast?: boolean;
}

export interface GuildMember {
  id: string;
  username: string;
  displayName: string;
  country: string;
  flag: string;
  skills: string[];
  interests: string[];
  xp: number;
  questsCompleted: number;
  eventsAttended: number;
  projectsJoined: number;
  rank: RankName;
  level: number;
  avatarId: string;
  bio: string;
  availableForTeam: boolean;
  joinedDate: string;
  badges: string[];
}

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
  author: string;
  flag: string;
  avatarId: string;
  text: string;
  timeAgo: string;
}

export interface GuildPost {
  id: string;
  tab: Exclude<GuildHallTab, 'Polls' | 'Activity'>;
  author: string;
  country: string;
  flag: string;
  avatarId: string;
  timeAgo: string;
  content: string;
  likes: number;
  likedByMe?: boolean;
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
  bio: string;
  xp: number;
  level: number;
  joinedDate: string;
  availableForTeam: boolean;
}
