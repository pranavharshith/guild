import { describe, expect, it } from 'vitest';
import {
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
});
