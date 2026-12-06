import { COUNTRIES_LIST } from '../data/members';
import { GuildEvent, GuildMember, OpenTableMatch, UserProfile } from '../types/guild';

export interface CollaboratorMatch {
  member: GuildMember;
  score: number;
  reasons: string[];
}

/**
 * Cross-Border Collaboration Engine:
 * Recommends potential teammates from different countries based on shared interests,
 * complementary skills, shared languages, and team availability.
 */
export function computeCollaboratorMatches(
  currentUser: Pick<UserProfile, 'username' | 'country' | 'skills' | 'interests' | 'languages'> | null,
  members: GuildMember[],
  limit = 4,
): CollaboratorMatch[] {
  const myUsername = currentUser?.username?.toLowerCase();
  const myCountry = currentUser?.country ?? '';
  const mySkills = new Set((currentUser?.skills ?? []).map((s) => s.toLowerCase()));
  const myInterests = new Set((currentUser?.interests ?? []).map((i) => i.toLowerCase()));
  const myLangs = new Set((currentUser?.languages ?? ['English']).map((l) => l.toLowerCase()));

  return members
    .filter((m) => m.isPublic && m.username.toLowerCase() !== myUsername)
    .map((member) => {
      let score = 0;
      const reasons: string[] = [];

      if (myCountry && member.country !== myCountry) {
        score += 30;
        reasons.push(`Cross-border match (${member.flag} ${member.country})`);
      }

      if (member.availableForTeam) {
        score += 20;
        reasons.push('Available for teams');
      }

      const sharedInterests = member.interests.filter((i) => myInterests.has(i.toLowerCase()));
      if (sharedInterests.length > 0) {
        score += sharedInterests.length * 18;
        reasons.push(`Shared interest: ${sharedInterests.slice(0, 2).join(', ')}`);
      }

      const complementarySkills = member.skills.filter((s) => !mySkills.has(s.toLowerCase()));
      if (complementarySkills.length > 0) {
        score += complementarySkills.length * 14;
        reasons.push(`Brings ${complementarySkills.slice(0, 2).join(' + ')}`);
      }

      const sharedLangs = member.languages.filter((l) => myLangs.has(l.toLowerCase()));
      if (sharedLangs.length > 0) {
        score += 10;
        reasons.push(`Speaks ${sharedLangs[0]}`);
      }

      return { member, score, reasons };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Generates an RFC 5545 .ics calendar file string with UTC timestamps for an event.
 */
export function generateEventIcs(event: GuildEvent): string {
  const start = new Date(event.isoStart);
  const end = new Date(start.getTime() + event.durationMinutes * 60 * 1000);

  const fmtUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');

  const escapeText = (s: string) =>
    s
      .replace(/\r\n?/g, '\n')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Guild Base//Global Community Events//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}@guildbase.world`,
    `DTSTAMP:${fmtUtc(new Date())}`,
    `DTSTART:${fmtUtc(start)}`,
    `DTEND:${fmtUtc(end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(`${event.description} (Hosted by ${event.host} · Original TZ: ${event.ianaTimezone})`)}`,
    `LOCATION:${escapeText(event.format)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Builds a Google Calendar deep-link URL for one-click event scheduling.
 */
export function generateGoogleCalendarUrl(event: GuildEvent): string {
  const start = new Date(event.isoStart);
  const end = new Date(start.getTime() + event.durationMinutes * 60 * 1000);
  const fmtUtc = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}Z$/, 'Z');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${fmtUtc(start)}/${fmtUtc(end)}`,
    details: `${event.description} — Hosted by ${event.host} (${event.ianaTimezone})`,
    location: event.format,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function computeProfileCompletion(user: UserProfile | null): {
  percent: number;
  missing: string[];
} {
  if (!user) return { percent: 0, missing: ['Create your Guild account'] };
  const checks: { ok: boolean; label: string }[] = [
    { ok: Boolean(user.username.trim()), label: 'Choose username' },
    { ok: Boolean(user.country && user.country !== 'Global'), label: 'Set country' },
    { ok: user.bio.trim().length >= 15, label: 'Write a short bio' },
    { ok: user.skills.length >= 2, label: 'Add 2+ skills' },
    { ok: user.interests.length >= 2, label: 'Pick 2+ interests' },
    { ok: user.languages.length >= 1, label: 'Add spoken language' },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return {
    percent: Math.round((passed / checks.length) * 100),
    missing: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function pickOpenTableMatch(
  currentUser: UserProfile | null,
  members: GuildMember[],
): OpenTableMatch | null {
  if (!currentUser || !currentUser.openTableOptedIn) return null;
  const candidates = members.filter(
    (m) =>
      m.isPublic &&
      m.username !== currentUser.username &&
      m.country !== currentUser.country,
  );
  const partner = candidates[0] || members.find((m) => m.username !== currentUser.username);
  if (!partner) return null;

  const myInts = new Set(currentUser.interests.map((i) => i.toLowerCase()));
  const shared = partner.interests.filter((i) => myInts.has(i.toLowerCase()));

  return {
    partnerUsername: partner.username,
    partnerCountry: partner.country,
    partnerFlag: partner.flag,
    partnerAvatarId: partner.avatarId,
    sharedInterests: shared.length > 0 ? shared : partner.interests.slice(0, 2),
    prompt: `Swap a 15-minute voice/text story about what people build in ${partner.country} vs. ${currentUser.country}!`,
    weekLabel: 'This Week · Open Table Round #48',
  };
}

function getUtcOffsetHours(ianaTimezone: string): number {
  try {
    const now = new Date();
    const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
    const tzDate = new Date(now.toLocaleString('en-US', { timeZone: ianaTimezone }));
    return (tzDate.getTime() - utcDate.getTime()) / 3600000;
  } catch {
    return 0;
  }
}

export interface TimezoneOverlapResult {
  myTz: string;
  partnerTz: string;
  overlapHoursUtc: number[];
  summary: string;
}

/**
 * Finds overlapping daytime/evening hours (08:00–22:00 local) between two countries.
 */
export function computeTimezoneOverlap(myCountry: string, partnerCountry: string): TimezoneOverlapResult {
  const myMeta = COUNTRIES_LIST.find((c) => c.name === myCountry);
  const partnerMeta = COUNTRIES_LIST.find((c) => c.name === partnerCountry);
  const myTz = myMeta?.ianaTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const partnerTz = partnerMeta?.ianaTimezone || 'UTC';

  const offsetA = getUtcOffsetHours(myTz);
  const offsetB = getUtcOffsetHours(partnerTz);

  const overlapHoursUtc: number[] = [];
  for (let utc = 0; utc < 24; utc++) {
    const localA = ((utc + offsetA) % 24 + 24) % 24;
    const localB = ((utc + offsetB) % 24 + 24) % 24;
    if (localA >= 8 && localA <= 22 && localB >= 8 && localB <= 22) {
      overlapHoursUtc.push(utc);
    }
  }

  if (overlapHoursUtc.length === 0) {
    return {
      myTz,
      partnerTz,
      overlapHoursUtc,
      summary: 'Opposite timezones — great for async handoffs!',
    };
  }

  const first = String(overlapHoursUtc[0]).padStart(2, '0');
  const last = String((overlapHoursUtc[overlapHoursUtc.length - 1] + 1) % 24).padStart(2, '0');
  return {
    myTz,
    partnerTz,
    overlapHoursUtc,
    summary: `Best live window: ${first}:00–${last}:00 UTC (${overlapHoursUtc.length}h overlap)`,
  };
}
