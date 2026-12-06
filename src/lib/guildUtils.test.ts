import { describe, expect, it } from 'vitest';
import {
  computeCollaboratorMatches,
  computeProfileCompletion,
  computeTimezoneOverlap,
  generateEventIcs,
  generateGoogleCalendarUrl,
  pickOpenTableMatch,
} from './guildUtils';
import { getLevelForXp, getNextRankForXp, getRankForXp } from '../data/ranks';
import { extractMentions } from '../components/ui/MentionTools';
import { GuildEvent, GuildMember, UserProfile } from '../types/guild';

const SAMPLE_EVENT: GuildEvent = {
  id: 'evt-sample',
  title: 'Global Game Night',
  description: 'Community event in UTC.',
  isoStart: '2026-12-06T12:30:00Z',
  ianaTimezone: 'America/Toronto',
  durationMinutes: 120,
  format: 'Online',
  category: 'Game Night',
  host: 'Guild Council',
  hostCountry: 'Canada',
  attendeeCount: 0,
  capacity: 250,
  waitlistCount: 0,
  ctaLabel: 'Join',
};

const SAMPLE_MEMBERS: GuildMember[] = [
  {
    id: 'm-1',
    username: 'TestExplorerCA',
    displayName: 'Test Explorer CA',
    country: 'Canada',
    flag: '🇨🇦',
    skills: ['UI/UX', 'Figma', 'React'],
    interests: ['Creative Design', '3D Worlds'],
    languages: ['English', 'French'],
    xp: 1200,
    questsCompleted: 6,
    eventsAttended: 3,
    projectsJoined: 2,
    rank: 'Contributor',
    level: 3,
    avatarId: 'pranav',
    bio: 'Testing cross-border design matching.',
    availableForTeam: true,
    isPublic: true,
    openTableOptedIn: true,
    joinedDate: '2026-01-10',
    badges: [],
  },
  {
    id: 'm-2',
    username: 'TestBuilderJP',
    displayName: 'Test Builder JP',
    country: 'Japan',
    flag: '🇯🇵',
    skills: ['Python', 'Rust', 'Three.js'],
    interests: ['3D Worlds', 'Open Source'],
    languages: ['English', 'Japanese'],
    xp: 900,
    questsCompleted: 4,
    eventsAttended: 2,
    projectsJoined: 1,
    rank: 'Explorer',
    level: 2,
    avatarId: 'zenith',
    bio: 'Building interactive web graphics.',
    availableForTeam: true,
    isPublic: true,
    openTableOptedIn: true,
    joinedDate: '2026-02-01',
    badges: [],
  },
  {
    id: 'm-3',
    username: 'TestDesignerUK',
    displayName: 'Test Designer UK',
    country: 'United Kingdom',
    flag: '🇬🇧',
    skills: ['Design Systems', 'Illustration'],
    interests: ['Web Dev', 'Creative Design'],
    languages: ['English'],
    xp: 650,
    questsCompleted: 3,
    eventsAttended: 1,
    projectsJoined: 1,
    rank: 'Explorer',
    level: 2,
    avatarId: 'devarjun',
    bio: 'Illustration and playful UI.',
    availableForTeam: true,
    isPublic: true,
    openTableOptedIn: false,
    joinedDate: '2026-03-15',
    badges: [],
  },
  {
    id: 'm-4',
    username: 'TestCoderDE',
    displayName: 'Test Coder DE',
    country: 'Germany',
    flag: '🇩🇪',
    skills: ['Go', 'Cloud', 'TypeScript'],
    interests: ['Open Source', 'Climate Tech'],
    languages: ['English', 'German'],
    xp: 480,
    questsCompleted: 2,
    eventsAttended: 1,
    projectsJoined: 1,
    rank: 'Explorer',
    level: 2,
    avatarId: 'rizwen',
    bio: 'Systems and backend tooling.',
    availableForTeam: true,
    isPublic: true,
    openTableOptedIn: true,
    joinedDate: '2026-04-02',
    badges: [],
  },
];

const sampleUser: UserProfile = {
  id: 'u-1',
  username: 'PranavHarshith',
  displayName: 'Pranav Harshith',
  email: 'pranav@guildbase.world',
  country: 'India',
  flag: '🇮🇳',
  avatarId: 'pranav',
  interests: ['Web Dev', 'Creative Design', '3D Worlds'],
  skills: ['React', 'TypeScript'],
  languages: ['English', 'Hindi'],
  bio: 'Building cross-border creative tools.',
  xp: 2400,
  level: 5,
  joinedDate: '2025-09-14',
  availableForTeam: true,
  isPublic: true,
  openTableOptedIn: true,
};

describe('Cross-Border Collaboration Engine', () => {
  it('prioritizes international available teammates with complementary skills', () => {
    const matches = computeCollaboratorMatches(sampleUser, SAMPLE_MEMBERS, 3);
    expect(matches).toHaveLength(3);
    expect(matches[0].member.country).not.toBe('India');
    expect(matches[0].score).toBeGreaterThan(matches[2].score - 1);
  });

  it('excludes private profiles and the current user', () => {
    const withPrivate = [
      ...SAMPLE_MEMBERS,
      {
        ...SAMPLE_MEMBERS[0],
        id: 'mem-priv',
        username: 'HiddenMember',
        isPublic: false,
      },
    ];
    const matches = computeCollaboratorMatches(sampleUser, withPrivate, 20);
    expect(matches.some((m) => m.member.username === 'HiddenMember')).toBe(false);
    expect(matches.some((m) => m.member.username === sampleUser.username)).toBe(false);
  });
});

describe('Events .ics UTC Calendar Export', () => {
  it('generates valid RFC 5545 calendar content in UTC', () => {
    const evt = SAMPLE_EVENT;
    const ics = generateEventIcs(evt);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain(`SUMMARY:${evt.title}`);
    expect(ics).toContain('DTSTART:20261206T123000Z');
    expect(ics).toContain(`Original TZ: ${evt.ianaTimezone}`);
    expect(ics).toContain('END:VCALENDAR');
  });
});

describe('Profile Completion & Open Table', () => {
  it('calculates 100% for a complete profile and flags missing fields otherwise', () => {
    expect(computeProfileCompletion(sampleUser).percent).toBe(100);
    const incomplete = { ...sampleUser, bio: '', skills: [] };
    const result = computeProfileCompletion(incomplete);
    expect(result.percent).toBeLessThan(100);
    expect(result.missing).toContain('Write a short bio');
  });

  it('pairs opted-in member with an international partner', () => {
    const match = pickOpenTableMatch(sampleUser, SAMPLE_MEMBERS);
    expect(match).not.toBeNull();
    expect(match?.partnerCountry).not.toBe(sampleUser.country);
  });
});

describe('Contribution-Based Ranks & Levels', () => {
  it('maps XP thresholds accurately across all 6 tiers', () => {
    expect(getRankForXp(0).name).toBe('Newcomer');
    expect(getRankForXp(250).name).toBe('Explorer');
    expect(getRankForXp(1000).name).toBe('Contributor');
    expect(getRankForXp(2500).name).toBe('Specialist');
    expect(getRankForXp(5000).name).toBe('Vanguard');
    expect(getRankForXp(10000).name).toBe('Guild Legend');
    expect(getNextRankForXp(2400)?.name).toBe('Specialist');
    expect(getNextRankForXp(12000)).toBeNull();
    expect(getLevelForXp(2400)).toBe(5);
  });
});

describe('Google Calendar Deep Link & Timezone Overlap', () => {
  it('generates valid Google Calendar URL for an event', () => {
    const url = generateGoogleCalendarUrl(SAMPLE_EVENT);
    expect(url).toContain('https://calendar.google.com/calendar/render?');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('Global+Game+Night');
  });

  it('computes overlapping live collaboration hours across timezones', () => {
    const overlap = computeTimezoneOverlap('India', 'United Kingdom');
    expect(overlap.myTz).toBe('Asia/Kolkata');
    expect(overlap.partnerTz).toBe('Europe/London');
    expect(overlap.overlapHoursUtc.length).toBeGreaterThan(0);
    expect(overlap.summary).toContain('UTC');
  });
});

describe('Member @Mention Parsing', () => {
  it('extracts unique @username handles from text and ignores email addresses', () => {
    expect(
      extractMentions('Hey @Pranav and @Nova_Dev, meet @Pranav and @User-2!'),
    ).toEqual(['Pranav', 'Nova_Dev', 'User-2']);
    expect(extractMentions('Email test@example.com should not trigger a mention')).toEqual([]);
    expect(extractMentions('')).toEqual([]);
  });
});

describe('RFC 5545 .ics Calendar Export Verification', () => {
  it('generates valid CRLF .ics with UTC DTSTART, DTEND, UID, timezone metadata, and escaped text', () => {
    const complexEvent: GuildEvent = {
      ...SAMPLE_EVENT,
      id: 'evt-intl-99',
      title: 'Build, Play; Design\\Ship',
      description: 'Line 1,\r\nLine 2; path\\demo',
      isoStart: '2026-12-10T18:00:00Z',
      durationMinutes: 90,
      ianaTimezone: 'Asia/Tokyo',
      format: 'Regional + Online',
    };

    const ics = generateEventIcs(complexEvent);
    const lines = ics.split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines[1]).toBe('VERSION:2.0');
    expect(lines).toContain('BEGIN:VEVENT');
    expect(lines).toContain('UID:evt-intl-99@guildbase.world');
    expect(lines).toContain('DTSTART:20261210T180000Z');
    expect(lines).toContain('DTEND:20261210T193000Z');
    expect(lines).toContain('SUMMARY:Build\\, Play\\; Design\\\\Ship');
    expect(ics).toContain('Line 1\\,\\nLine 2\\; path\\\\demo');
    expect(ics).toContain('Original TZ: Asia/Tokyo');
    expect(ics).toContain('LOCATION:Regional + Online');
    expect(lines[lines.length - 1]).toBe('END:VCALENDAR');
  });
});
