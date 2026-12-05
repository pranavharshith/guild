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
    requirement: 'Reach 250 XP.',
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
    requirement: 'Reach 2,500 XP.',
    minXp: 2500,
    color: '#10B981',
    bgTint: '#ECFDF5',
    perks: ['Host skill workshops & events', 'Mentor newcomer cohorts', 'Featured in Member Directory'],
  },
  {
    name: 'Vanguard',
    requirement: 'Reach 5,000 XP.',
    minXp: 5000,
    color: '#F97316',
    bgTint: '#FFF7ED',
    perks: ['Co-design monthly guild-wide missions', 'Curate Hall of Fame nominations', 'Vanguard emblem'],
  },
  {
    name: 'Guild Legend',
    requirement: 'Reach 10,000 XP.',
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
    description: 'Joined Guild Base and unlocked your Explorer passport.',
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
