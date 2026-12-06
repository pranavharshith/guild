import { describe, expect, it } from 'vitest';
import {
  CANONICAL_GUILD_URL,
  getGuildAuthRedirectUrl,
  isValidSupabaseUrl,
  parseGithubRepo,
  sanitizeExternalUrl,
  sanitizePlainText,
} from './security';

describe('Security URL & Input Sanitizers', () => {
  it('permits valid https/http URLs and blocks javascript/data URIs', () => {
    expect(sanitizeExternalUrl('https://github.com/pranavharshith/guild')).toBe(
      'https://github.com/pranavharshith/guild',
    );
    expect(sanitizeExternalUrl('http://localhost:5173/demo')).toBe('http://localhost:5173/demo');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeExternalUrl('not-a-url')).toBeNull();
  });

  it('parses valid GitHub repository URLs strictly', () => {
    expect(parseGithubRepo('https://github.com/pranavharshith/guild.git')).toEqual({
      owner: 'pranavharshith',
      repo: 'guild',
      htmlUrl: 'https://github.com/pranavharshith/guild',
    });
    expect(parseGithubRepo('https://evil.example.com/pranavharshith/guild')).toBeNull();
    expect(parseGithubRepo('https://github.com/only-owner')).toBeNull();
  });

  it('strips control characters and enforces max length', () => {
    expect(sanitizePlainText('  Hello\u0000\u0007 World!  ', 10)).toBe('Hello Worl');
  });

  it('validates Supabase URLs require HTTPS except localhost', () => {
    expect(isValidSupabaseUrl('https://hjlqpkpehoxfjhfujjvz.supabase.co')).toBe(true);
    expect(isValidSupabaseUrl('http://localhost:54321')).toBe(true);
    expect(isValidSupabaseUrl('http://evil.example.com')).toBe(false);
    expect(isValidSupabaseUrl('javascript:alert(1)')).toBe(false);
  });

  it('builds canonical Guild Base auth redirect URLs and blocks external hosts', () => {
    expect(getGuildAuthRedirectUrl('https://pranavharshith.github.io/guild/#/join')).toBe(
      CANONICAL_GUILD_URL,
    );
    expect(getGuildAuthRedirectUrl('https://pranavharshith.github.io/guild')).toBe(
      CANONICAL_GUILD_URL,
    );
    expect(getGuildAuthRedirectUrl('https://pranavharshith.github.io/guild/index.html#/join')).toBe(
      CANONICAL_GUILD_URL,
    );
    expect(getGuildAuthRedirectUrl('https://pranavharshith.github.io/unrelated-app/')).toBe(
      CANONICAL_GUILD_URL,
    );
    expect(getGuildAuthRedirectUrl('https://evil.example.com/#/join')).toBe(CANONICAL_GUILD_URL);
    expect(getGuildAuthRedirectUrl('http://localhost:5173/#/join')).toBe('http://localhost:5173/');
    expect(getGuildAuthRedirectUrl('http://127.0.0.1:4173/#/join')).toBe('http://127.0.0.1:4173/');
  });
});
