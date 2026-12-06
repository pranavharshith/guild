import { describe, expect, it } from 'vitest';
import {
  getAssignableRoles,
  getGuildPermissions,
  normalizeGuildRole,
} from './permissions';

describe('Guild Role & Rank Permissions', () => {
  it('normalizes legacy council role to guildmaster cleanly', () => {
    expect(normalizeGuildRole('council')).toBe('guildmaster');
    expect(normalizeGuildRole('submaster')).toBe('submaster');
    expect(normalizeGuildRole('unknown')).toBe('member');
  });

  it('grants full announcements, events, pinning, moderation, and role governance to Guildmaster', () => {
    const perms = getGuildPermissions({ role: 'guildmaster', xp: 100 });
    expect(perms.canPostAnnouncements).toBe(true);
    expect(perms.canPinPosts).toBe(true);
    expect(perms.canModeratePosts).toBe(true);
    expect(perms.canCreateEvents).toBe(true);
    expect(perms.canManageRoles).toBe(true);
    expect(perms.canTransferGuildmaster).toBe(true);
    expect(perms.canReviewQuests).toBe(true);
  });

  it('allows Submaster to govern up to Moderator while blocking Guildmaster transfer', () => {
    const sub = getGuildPermissions({ role: 'submaster', xp: 200 });
    expect(sub.canCreateEvents).toBe(true);
    expect(sub.canManageRoles).toBe(true);
    expect(sub.canTransferGuildmaster).toBe(false);
    expect(getAssignableRoles('submaster', 'member')).toEqual(['moderator', 'reviewer', 'member']);
    expect(getAssignableRoles('submaster', 'guildmaster')).toEqual([]);
  });

  it('separates XP/Rank from Reviewer permission until an officer appoints the Reviewer role', () => {
    const newcomer = getGuildPermissions({ role: 'member', xp: 100 });
    expect(newcomer.canPostAnnouncements).toBe(false);
    expect(newcomer.canCreateEvents).toBe(false);
    expect(newcomer.canReviewQuests).toBe(false);
    expect(newcomer.eligibleForReviewerRole).toBe(false);
    expect(newcomer.canPostForumThreads).toBe(true);

    const contributor = getGuildPermissions({ role: 'member', xp: 1050 });
    expect(contributor.rank).toBe('Contributor');
    expect(contributor.eligibleForReviewerRole).toBe(true);
    expect(contributor.canReviewQuests).toBe(false);
    expect(contributor.canPostAnnouncements).toBe(false);

    const appointedReviewer = getGuildPermissions({ role: 'reviewer', xp: 400 });
    expect(appointedReviewer.canReviewQuests).toBe(true);
    expect(appointedReviewer.canPostAnnouncements).toBe(false);
  });

  it('requires dedicated handover rather than dropdown assignment for Guildmastership', () => {
    expect(getAssignableRoles('guildmaster', 'member')).toEqual([
      'submaster',
      'moderator',
      'reviewer',
      'member',
    ]);
  });
});
