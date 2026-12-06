import { GuildRole, RankName, UserProfile } from '../types/guild';
import { getRankForXp } from '../data/ranks';

export interface RoleMeta {
  role: GuildRole;
  label: string;
  tier: number;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  description: string;
  powers: string[];
}

export const GUILD_ROLE_META: Record<GuildRole, RoleMeta> = {
  guildmaster: {
    role: 'guildmaster',
    label: 'Guildmaster',
    tier: 5,
    badgeBg: 'bg-[#FFD43B]',
    badgeText: 'text-[#162447]',
    badgeBorder: 'border-[#162447]',
    description: 'Founding Guild leader with full governance, announcements, event scheduling, and role authority.',
    powers: [
      'Publish & pin Official Announcements',
      'Promote / appoint Submasters, Moderators & Reviewers',
      'Schedule Official Guild Events',
      'Review Quest submissions & moderate threads',
    ],
  },
  submaster: {
    role: 'submaster',
    label: 'Submaster',
    tier: 4,
    badgeBg: 'bg-[#FF7A1A]',
    badgeText: 'text-white',
    badgeBorder: 'border-[#162447]',
    description: 'Executive deputy managing day-to-day operations, events, official posts, and officer appointments.',
    powers: [
      'Publish & pin Official Announcements',
      'Appoint Moderators & Reviewers',
      'Schedule Official Guild Events',
      'Review Quest submissions & resolve reports',
    ],
  },
  moderator: {
    role: 'moderator',
    label: 'Moderator',
    tier: 3,
    badgeBg: 'bg-[#7C3AED]',
    badgeText: 'text-white',
    badgeBorder: 'border-[#162447]',
    description: 'Trusted community steward keeping Discussions, Introductions, and Quest reviews safe and constructive.',
    powers: [
      'Publish & pin Announcements or key threads',
      'Remove flagged posts & resolve reports',
      'Approve & review Quest submissions',
    ],
  },
  reviewer: {
    role: 'reviewer',
    label: 'Reviewer',
    tier: 2,
    badgeBg: 'bg-[#10B981]',
    badgeText: 'text-white',
    badgeBorder: 'border-[#162447]',
    description: 'Peer verifier safeguarding quest standards and crediting verified XP rewards.',
    powers: [
      'Review & approve Quest submissions',
      'Leave structured revision feedback',
      'Propose & mentor community quests',
    ],
  },
  member: {
    role: 'member',
    label: 'Member',
    tier: 1,
    badgeBg: 'bg-[#EFF6FF]',
    badgeText: 'text-[#185ADB]',
    badgeBorder: 'border-[#BFDBFE]',
    description: 'Active Guild builder collaborating across discussions, quests, projects, and events.',
    powers: [
      'Start Discussions & Introductions with @mentions',
      'Join Quests, apply to Projects & vote in Polls',
      'Earn Contributor rank (1,000+ XP) to apply for Reviewer appointment',
    ],
  },
};

export const ROLE_ORDER: GuildRole[] = ['guildmaster', 'submaster', 'moderator', 'reviewer', 'member'];

export function normalizeGuildRole(role?: string | null): GuildRole {
  if (!role) return 'member';
  const lower = role.toLowerCase();
  if (lower === 'council' || lower === 'guildmaster') return 'guildmaster';
  if (lower === 'submaster') return 'submaster';
  if (lower === 'moderator') return 'moderator';
  if (lower === 'reviewer') return 'reviewer';
  return 'member';
}

export interface GuildPermissions {
  role: GuildRole;
  rank: RankName;
  eligibleForReviewerRole: boolean;
  canPostAnnouncements: boolean;
  canPinPosts: boolean;
  canModeratePosts: boolean;
  canReviewQuests: boolean;
  canCreateEvents: boolean;
  canManageRoles: boolean;
  canTransferGuildmaster: boolean;
  canPostForumThreads: boolean;
}

export function getGuildPermissions(user: Pick<UserProfile, 'role' | 'xp'> | null | undefined): GuildPermissions {
  if (!user) {
    return {
      role: 'member',
      rank: 'Newcomer',
      eligibleForReviewerRole: false,
      canPostAnnouncements: false,
      canPinPosts: false,
      canModeratePosts: false,
      canReviewQuests: false,
      canCreateEvents: false,
      canManageRoles: false,
      canTransferGuildmaster: false,
      canPostForumThreads: false,
    };
  }

  const role = normalizeGuildRole(user.role);
  const rank = getRankForXp(user.xp).name;
  const isOfficer = role === 'guildmaster' || role === 'submaster' || role === 'moderator';
  const isLeadership = role === 'guildmaster' || role === 'submaster';
  const eligibleForReviewerRole = user.xp >= 1000 && role === 'member';

  return {
    role,
    rank,
    eligibleForReviewerRole,
    canPostAnnouncements: isOfficer,
    canPinPosts: isOfficer,
    canModeratePosts: isOfficer,
    // Security policy: XP measures contribution; Reviewer authority requires appointed role.
    canReviewQuests: isOfficer || role === 'reviewer',
    canCreateEvents: isLeadership,
    canManageRoles: isLeadership,
    canTransferGuildmaster: role === 'guildmaster',
    canPostForumThreads: true,
  };
}

export function getAssignableRoles(actorRole: GuildRole, targetCurrentRole: GuildRole): GuildRole[] {
  if (actorRole === 'guildmaster') {
    // Guildmastership transfers require the dedicated two-step confirmed handover flow.
    return ['submaster', 'moderator', 'reviewer', 'member'];
  }
  if (actorRole === 'submaster') {
    if (targetCurrentRole === 'guildmaster' || targetCurrentRole === 'submaster') {
      return [];
    }
    return ['moderator', 'reviewer', 'member'];
  }
  return [];
}
