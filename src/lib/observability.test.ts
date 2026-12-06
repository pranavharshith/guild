import { describe, expect, it } from 'vitest';
import {
  createCorrelationId,
  createIdempotencyKey,
  getRecentOperationLogs,
  recordOperationLog,
  redactSensitiveText,
} from './observability';

describe('Structured Observability & Redaction', () => {
  it('redacts emails, JWTs, bearer headers, and password strings from telemetry', () => {
    const raw =
      'Failed login for user@example.com with Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc.def password=secret123';
    const clean = redactSensitiveText(raw);
    expect(clean).not.toContain('user@example.com');
    expect(clean).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
    expect(clean).not.toContain('secret123');
    expect(clean).toContain('[REDACTED]');
  });

  it('generates correlation IDs, idempotency keys, and bounded operational logs', () => {
    const corr = createCorrelationId();
    const key = createIdempotencyKey('claim_quest_slot', 'quest-123');
    expect(corr.length).toBeGreaterThanOrEqual(8);
    expect(key).toContain('claim_quest_slot:quest-123:');
    expect(key.length).toBeGreaterThanOrEqual(16);

    recordOperationLog(corr, 'test_op', 'failed', 'Error contact@domain.com rejected');
    const latest = getRecentOperationLogs()[0];
    expect(latest.correlationId).toBe(corr);
    expect(latest.phase).toBe('failed');
    expect(latest.detail).not.toContain('contact@domain.com');
  });
});
