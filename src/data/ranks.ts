import { AchievementBadge, RankName, RankTier } from '../types/guild';

export const RANK_TIERS: RankTier[] = [
  {
    name: 'Newcomer',
    requirement: 'Join and say hello!',
    minXp: 0,
    color: '#3B82F6',
    bgTint: '#EFF6FF',
    perks: ['Access to Guild Hall & Quest Board', 'Create your global profile', 'Join open community events'],
  },
  {
    name: 'Explorer',
    requirement: 'Complete 5 quests.',
    minXp: 250,
    color: '#38BDF8',
    bgTint: '#F0F9FF',
    perks: ['Propose new community quests', 'Join cross-border project teams', 'Explorer crest on profile'],
  },
  {
    name: 'Contributor',
    requirement: 'Reach 1,000 XP.',
    minXp: 1000,
    color: '#F59E0B',
    bgTint: '#FFFBEB',
    perks: ['Launch new guild projects', 'Vote weight on guild archive highlights', 'Contributor gold badge'],
  },
  {
    name: 'Specialist',
    requirement: 'Complete 10 quests.',
    minXp: 2500,
    color: '#10B981',
    bgTint: '#ECFDF5',
    perks: ['Host skill workshops & events', 'Mentor newcomer cohorts', 'Featured in Member Directory'],
  },
  {
    name: 'Vanguard',
    requirement: 'Lead a project or event.',
    minXp: 5000,
    color: '#F97316',
    bgTint: '#FFF7ED',
    perks: ['Co-design monthly guild-wide missions', 'Curate Hall of Fame nominations', 'Vanguard emblem'],
  },
  {
    name: 'Guild Legend',
    requirement: 'Leave a lasting legacy.',
    minXp: 10000,
    color: '#7C3AED',
    bgTint: '#F5F3FF',
    perks: ['Permanent entry in Guild Archive', 'Council advisory voice', 'Legendary summit crest'],
  },
];

export function getRankForXp(xp: number): RankTier {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  return current;
}

export function getNextRankForXp(xp: number): RankTier | null {
  for (const tier of RANK_TIERS) {
    if (xp < tier.minXp) {
      return tier;
    }
  }
  return null;
}

export function getLevelForXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 600) + 1);
}

export const RANK_ORDER: RankName[] = RANK_TIERS.map((r) => r.name);

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-spark',
    name: 'First Spark',
    description: 'Joined Guild Base and introduced yourself in the Guild Hall.',
    icon: '🌟',
    category: 'Community',
    xpBonus: 50,
  },
  {
    id: '48h-sprinter',
    name: '48h Sprinter',
    description: 'Completed a timed creative or technical sprint quest.',
    icon: '⚡',
    category: 'Contribution',
    xpBonus: 150,
  },
  {
    id: 'borderless-ally',
    name: 'Borderless Ally',
    description: 'Collaborated on a project with members from 3+ countries.',
    icon: '🌍',
    category: 'Collaboration',
    xpBonus: 250,
  },
  {
    id: 'warm-welcomer',
    name: 'Warm Welcomer',
    description: 'Welcomed 5 new guild members and helped them find their footing.',
    icon: '🤝',
    category: 'Community',
    xpBonus: 200,
  },
  {
    id: 'open-builder',
    name: 'Open Builder',
    description: 'Shipped a working tool or deliverable to the Guild Archive.',
    icon: '🛠️',
    category: 'Milestone',
    xpBonus: 300,
  },
  {
    id: 'knowledge-keeper',
    name: 'Knowledge Keeper',
    description: 'Taught a workshop, guide, or teardown session for the guild.',
    icon: '📚',
    category: 'Contribution',
    xpBonus: 220,
  },
];

export const HALL_OF_FAME = [
  {
    id: 'hof-1',
    member: 'LunaRaven',
    country: 'Canada',
    flag: '🇨🇦',
    avatarId: 'lunaraven',
    title: 'Designed the Borderless Welcome Kit',
    impact: 'Helped 420+ newcomers orient across 38 countries in their first week.',
    tag: 'Community Impact',
  },
  {
    id: 'hof-2',
    member: 'Zenith',
    country: 'India',
    flag: '🇮🇳',
    avatarId: 'zenith',
    title: 'Built OptiX Offline File Relay',
    impact: 'Enabled low-bandwidth peer sharing for rural study groups and hackathons.',
    tag: 'Technical Craft',
  },
  {
    id: 'hof-3',
    member: 'SakuraDev',
    country: 'Japan',
    flag: '🇯🇵',
    avatarId: 'sakuradev',
    title: 'Hosted 12 Global Creative Jams',
    impact: 'Brought artists and engineers together across 14 timezones every month.',
    tag: 'Cross-Border Spirit',
  },
];
