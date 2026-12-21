import { LeaderboardEntry, LevelConfig, RankInfo } from '../types/game';

export const TOTAL_LEVELS = 14;
export const QUESTIONS_PER_LEVEL = 14;
export const MAX_HEARTS = 5;
export const HEART_REFILL_MS = 3 * 60 * 1000; // 3 minutes per heart
export const CORRECT_POINTS = 1;
export const WRONG_PENALTY = -2;
export const PERFECT_BONUS = 10;

export const LEVELS: LevelConfig[] = [
  // Levels 1-3: 12/2/0, 12s, very different wrong choices
  {
    level: 1,
    tierMix: { easy: 12, medium: 2, hard: 0 },
    timeLimitSec: 12,
    strategy: 'very_different',
    labelAr: 'تمهيدي',
    strategyLabelAr: 'خيارات متباعدة',
  },
  {
    level: 2,
    tierMix: { easy: 12, medium: 2, hard: 0 },
    timeLimitSec: 12,
    strategy: 'very_different',
    labelAr: 'تمهيدي',
    strategyLabelAr: 'خيارات متباعدة',
  },
  {
    level: 3,
    tierMix: { easy: 12, medium: 2, hard: 0 },
    timeLimitSec: 12,
    strategy: 'very_different',
    labelAr: 'تمهيدي',
    strategyLabelAr: 'خيارات متباعدة',
  },
  // Levels 4-7: 5/7/2, 10s, same region
  {
    level: 4,
    tierMix: { easy: 5, medium: 7, hard: 2 },
    timeLimitSec: 10,
    strategy: 'same_region',
    labelAr: 'متوسط',
    strategyLabelAr: 'نفس المنطقة',
  },
  {
    level: 5,
    tierMix: { easy: 5, medium: 7, hard: 2 },
    timeLimitSec: 10,
    strategy: 'same_region',
    labelAr: 'متوسط',
    strategyLabelAr: 'نفس المنطقة',
  },
  {
    level: 6,
    tierMix: { easy: 5, medium: 7, hard: 2 },
    timeLimitSec: 10,
    strategy: 'same_region',
    labelAr: 'متوسط',
    strategyLabelAr: 'نفس المنطقة',
  },
  {
    level: 7,
    tierMix: { easy: 5, medium: 7, hard: 2 },
    timeLimitSec: 10,
    strategy: 'same_region',
    labelAr: 'متوسط',
    strategyLabelAr: 'نفس المنطقة',
  },
  // Levels 8-11: 2/6/6, 9s, similar flags or nearby countries
  {
    level: 8,
    tierMix: { easy: 2, medium: 6, hard: 6 },
    timeLimitSec: 9,
    strategy: 'similar_or_nearby',
    labelAr: 'متقدم',
    strategyLabelAr: 'متشابهة أو مجاورة',
  },
  {
    level: 9,
    tierMix: { easy: 2, medium: 6, hard: 6 },
    timeLimitSec: 9,
    strategy: 'similar_or_nearby',
    labelAr: 'متقدم',
    strategyLabelAr: 'متشابهة أو مجاورة',
  },
  {
    level: 10,
    tierMix: { easy: 2, medium: 6, hard: 6 },
    timeLimitSec: 9,
    strategy: 'similar_or_nearby',
    labelAr: 'متقدم',
    strategyLabelAr: 'متشابهة أو مجاورة',
  },
  {
    level: 11,
    tierMix: { easy: 2, medium: 6, hard: 6 },
    timeLimitSec: 9,
    strategy: 'similar_or_nearby',
    labelAr: 'متقدم',
    strategyLabelAr: 'متشابهة أو مجاورة',
  },
  // Levels 12-14: 0/4/10, 7s, closest possible choices
  {
    level: 12,
    tierMix: { easy: 0, medium: 4, hard: 10 },
    timeLimitSec: 7,
    strategy: 'closest',
    labelAr: 'خبير',
    strategyLabelAr: 'أقرب تطابق ممكن',
  },
  {
    level: 13,
    tierMix: { easy: 0, medium: 4, hard: 10 },
    timeLimitSec: 7,
    strategy: 'closest',
    labelAr: 'خبير',
    strategyLabelAr: 'أقرب تطابق ممكن',
  },
  {
    level: 14,
    tierMix: { easy: 0, medium: 4, hard: 10 },
    timeLimitSec: 7,
    strategy: 'closest',
    labelAr: 'خبير',
    strategyLabelAr: 'أقرب تطابق ممكن',
  },
];

export const RANK_TIERS: Array<{ title: string; minPoints: number }> = [
  { title: 'جغرافي العالم', minPoints: 500 },
  { title: 'جغرافي متمكن', minPoints: 380 },
  { title: 'خبير أطلس', minPoints: 280 },
  { title: 'رحّالة محترف', minPoints: 190 },
  { title: 'مستكشف دولي', minPoints: 120 },
  { title: 'دليل خرائط', minPoints: 65 },
  { title: 'هاوي جغرافيا', minPoints: 25 },
  { title: 'مبتدئ رحلات', minPoints: -9999 },
];

export function getRankForPoints(points: number): RankInfo {
  const index = RANK_TIERS.findIndex((tier) => points >= tier.minPoints);
  const currentIdx = index === -1 ? RANK_TIERS.length - 1 : index;
  const current = RANK_TIERS[currentIdx];
  const next = currentIdx > 0 ? RANK_TIERS[currentIdx - 1] : null;
  return {
    title: current.title,
    minPoints: Math.max(0, current.minPoints),
    nextTitle: next ? next.title : null,
    nextMinPoints: next ? next.minPoints : null,
  };
}

export const SEEDED_LEADERBOARD: Array<{ id: string; name: string; points: number }> = [
  { id: 'c1', name: 'عمر الشافعي', points: 612 },
  { id: 'c2', name: 'سارة المنصور', points: 548 },
  { id: 'c3', name: 'كريم العتيبي', points: 465 },
  { id: 'c4', name: 'ليلى حسن', points: 412 },
  { id: 'c5', name: 'طارق بن زياد', points: 346 },
  { id: 'c6', name: 'نور الهدى', points: 294 },
  { id: 'c7', name: 'يوسف القاضي', points: 238 },
  { id: 'c8', name: 'رنا الدوسري', points: 175 },
  { id: 'c9', name: 'أحمد النجار', points: 112 },
  { id: 'c10', name: 'منى سالم', points: 58 },
];

export function buildLeaderboard(playerName: string, playerPoints: number): {
  topTen: LeaderboardEntry[];
  playerRank: number;
} {
  const allEntries: LeaderboardEntry[] = [
    ...SEEDED_LEADERBOARD.map((e) => ({
      ...e,
      title: getRankForPoints(e.points).title,
      isPlayer: false,
    })),
    {
      id: 'player',
      name: playerName.trim() || 'لاعب جديد',
      points: playerPoints,
      title: getRankForPoints(playerPoints).title,
      isPlayer: true,
    },
  ];

  allEntries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.isPlayer ? -1 : b.isPlayer ? 1 : 0;
  });

  const playerRank = allEntries.findIndex((e) => e.isPlayer) + 1;
  return {
    topTen: allEntries.slice(0, 10),
    playerRank,
  };
}
