import { describe, expect, it } from 'vitest';
import {
  computeCollaboratorMatches,
  computeProfileCompletion,
  generateEventIcs,
  pickOpenTableMatch,
} from './guildUtils';
import { getLevelForXp, getNextRankForXp, getRankForXp } from '../data/ranks';
import { INITIAL_MEMBERS } from '../data/members';
import { INITIAL_EVENTS } from '../data/events';
import { UserProfile } from '../types/guild';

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
    const matches = computeCollaboratorMatches(sampleUser, INITIAL_MEMBERS, 3);
    expect(matches).toHaveLength(3);
    expect(matches[0].member.country).not.toBe('India');
    expect(matches[0].score).toBeGreaterThan(matches[2].score - 1);
  });

  it('excludes private profiles and the current user', () => {
    const withPrivate = [
      ...INITIAL_MEMBERS,
      {
        ...INITIAL_MEMBERS[0],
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
    const evt = INITIAL_EVENTS[0];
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
    const match = pickOpenTableMatch(sampleUser, INITIAL_MEMBERS);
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
