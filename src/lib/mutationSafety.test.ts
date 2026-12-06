import { describe, expect, it } from 'vitest';
import { getGuildPermissions } from './permissions';
import {
  createCorrelationId,
  createIdempotencyKey,
  getRecentOperationLogs,
  recordOperationLog,
} from './observability';

describe('Guild Base Mutation Safety & Authorization Matrix', () => {
  it('denies guest and ordinary member privileges cleanly', () => {
    const guest = getGuildPermissions(null);
    expect(guest.canPostAnnouncements).toBe(false);
    expect(guest.canCreateEvents).toBe(false);
    expect(guest.canReviewQuests).toBe(false);
    expect(guest.canManageRoles).toBe(false);

    const highXpMember = getGuildPermissions({ role: 'member', xp: 10000 });
    expect(highXpMember.rank).toBe('Guild Legend');
    expect(highXpMember.eligibleForReviewerRole).toBe(true);
    expect(highXpMember.canReviewQuests).toBe(false);
    expect(highXpMember.canManageRoles).toBe(false);
  });

  it('tracks pending -> failed mutation states with sanitized telemetry and retry keys', async () => {
    const corr = createCorrelationId();
    const idempKey = createIdempotencyKey('claim_quest_slot', 'q-final-slot');
    let draftNotes = 'My important unsaved quest evidence draft';

    const simulatedFailingMutation = async (retryKey: string) => {
      recordOperationLog(corr, 'submit_quest', 'pending', `key=${retryKey}`);
      // Simulate server rejecting request while preserving user draft
      throw new Error('Network error for user@example.com');
    };

    let caughtError = '';
    try {
      await simulatedFailingMutation(idempKey);
    } catch (err) {
      caughtError = err instanceof Error ? err.message : String(err);
      recordOperationLog(corr, 'submit_quest', 'failed', caughtError);
    }

    expect(caughtError).toContain('Network error');
    expect(draftNotes).toBe('My important unsaved quest evidence draft');
    const latestLog = getRecentOperationLogs()[0];
    expect(latestLog.phase).toBe('failed');
    expect(latestLog.detail).not.toContain('user@example.com');
    expect(latestLog.detail).toContain('[REDACTED]');
  });
});
