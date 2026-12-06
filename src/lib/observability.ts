/**
 * Structured client-side observability, correlation tracking, and idempotency helpers.
 * Automatically redacts sensitive tokens, emails, or credential patterns before recording.
 */

export interface OperationalLogEntry {
  id: string;
  correlationId: string;
  operation: string;
  phase: 'pending' | 'confirmed' | 'failed';
  detail: string;
  timestamp: string;
}

const LOG_BUFFER_LIMIT = 40;
const telemetryBuffer: OperationalLogEntry[] = [];

const SENSITIVE_PATTERN = /(eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_-]*|Bearer\s+\S+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|password\s*[:=]\s*\S+)/gi;

/**
 * Redacts credentials, JWTs, bearer tokens, and email addresses from telemetry details.
 */
export function redactSensitiveText(input: string): string {
  return String(input || '')
    .replace(SENSITIVE_PATTERN, '[REDACTED]')
    .slice(0, 240);
}

/**
 * Generates a compact request correlation ID for tracing multi-step RPC/UI operations.
 */
export function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Creates a deterministic-length idempotency key for safe mutation retries (>= 16 chars).
 */
export function createIdempotencyKey(operation: string, targetId = 'global'): string {
  const safeOp = operation.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  const safeTarget = String(targetId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'global';
  const nonce =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${safeOp}:${safeTarget}:${nonce}`.slice(0, 120);
}

export function recordOperationLog(
  correlationId: string,
  operation: string,
  phase: OperationalLogEntry['phase'],
  detail: string,
): OperationalLogEntry {
  const entry: OperationalLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    correlationId,
    operation,
    phase,
    detail: redactSensitiveText(detail),
    timestamp: new Date().toISOString(),
  };
  telemetryBuffer.unshift(entry);
  if (telemetryBuffer.length > LOG_BUFFER_LIMIT) {
    telemetryBuffer.length = LOG_BUFFER_LIMIT;
  }
  return entry;
}

export function getRecentOperationLogs(): OperationalLogEntry[] {
  return [...telemetryBuffer];
}
