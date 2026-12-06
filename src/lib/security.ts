/**
 * Security & input sanitization helpers for Guild Base.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export const CANONICAL_GUILD_URL = 'https://pranavharshith.github.io/guild/';

/**
 * Returns the canonical Guild Base redirect URL for Supabase auth emails & OAuth callbacks,
 * stripping query/hash fragments, removing `/index.html`, and locking to approved Guild Base hosts.
 */
export function getGuildAuthRedirectUrl(currentHref?: string): string {
  const raw =
    currentHref ??
    (typeof window !== 'undefined' ? window.location.href : CANONICAL_GUILD_URL);
  try {
    const parsed = new URL(raw);
    const isAllowedHost =
      parsed.hostname === 'pranavharshith.github.io' ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1';
    if (!isAllowedHost) {
      return CANONICAL_GUILD_URL;
    }
    let path = parsed.pathname.replace(/\/index\.html$/i, '/');
    if (parsed.hostname === 'pranavharshith.github.io' && !path.startsWith('/guild')) {
      return CANONICAL_GUILD_URL;
    }
    if (!path.endsWith('/')) {
      path = `${path}/`;
    }
    return `${parsed.origin}${path}`;
  } catch {
    return CANONICAL_GUILD_URL;
  }
}

/**
 * Validates that a user-supplied URL uses strictly http: or https: (blocks javascript:, data:, vbscript:, etc.).
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Parses a GitHub repository URL into `{ owner, repo }` if valid.
 */
export function parseGithubRepo(raw?: string | null): { owner: string; repo: string; htmlUrl: string } | null {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    if (u.hostname !== 'github.com' && u.hostname !== 'www.github.com') return null;
    const parts = u.pathname.replace(/^\/+|\/+$/g, '').split('/');
    if (parts.length < 2) return null;
    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, '');
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) {
      return null;
    }
    return { owner, repo, htmlUrl: `https://github.com/${owner}/${repo}` };
  } catch {
    return null;
  }
}

/**
 * Strips unsafe control characters and clamps string length.
 */
export function sanitizePlainText(input: string, maxLength = 1000): string {
  return input.replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLength);
}

/**
 * Validates that a Supabase project URL uses HTTPS (or localhost for local dev).
 */
export function isValidSupabaseUrl(raw: string): boolean {
  const safe = sanitizeExternalUrl(raw);
  if (!safe) return false;
  try {
    const u = new URL(safe);
    if (u.protocol === 'https:') return true;
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}
