export type GameMode = 'flags' | 'maps';

export type DifficultyTier = 'easy' | 'medium' | 'hard';

export type Region =
  | 'MENA'
  | 'EUROPE'
  | 'ASIA'
  | 'AFRICA'
  | 'AMERICAS'
  | 'OCEANIA';

export interface Country {
  /** ISO 3166-1 alpha-2 lowercase code (matches flag-icons) */
  code: string;
  /** ISO 3166-1 numeric 3-digit string (matches world-atlas IDs) */
  isoNumeric: string;
  /** Natural Arabic country name */
  nameAr: string;
  /** Broad geographic region */
  region: Region;
  /** Finer geographic subregion */
  subregion: string;
  /** Difficulty tier: easy (50), medium (70), hard (75) */
  tier: DifficultyTier;
  /** Approximate centroid latitude */
  lat: number;
  /** Approximate centroid longitude */
  lon: number;
  /** Visual flag family for similar-flag distractors */
  flagGroup: string;
  /** Closely resembling flag ISO alpha-2 codes */
  similarFlags?: string[];
  /** Direct border or very close neighbor ISO alpha-2 codes */
  neighbors?: string[];
  /** Optional map angular padding override (degrees) for tiny or huge nations */
  mapSpan?: number;
}

export type DistractorStrategy =
  | 'very_different'
  | 'same_region'
  | 'similar_or_nearby'
  | 'closest';

export interface LevelConfig {
  level: number;
  tierMix: {
    easy: number;
    medium: number;
    hard: number;
  };
  timeLimitSec: number;
  strategy: DistractorStrategy;
  labelAr: string;
  strategyLabelAr: string;
}

export interface QuizQuestion {
  target: Country;
  choices: Country[];
  correctCode: string;
  questionIndex: number;
  isReview: boolean;
}

export interface ModeProgress {
  /** Highest unlocked level number (1..14) */
  unlockedLevel: number;
  /** Best score recorded per completed level (level -> best score) */
  bestScores: Record<number, number>;
  /** Set/array of ISO alpha-2 codes seen in this mode */
  seenCodes: string[];
  /** Queue of missed ISO alpha-2 codes prioritized to return later */
  missedCodes: string[];
  /** Level numbers finished with a perfect 14/14 score */
  perfectLevels: number[];
}

export interface PlayerState {
  playerName: string;
  hearts: number;
  /** Epoch ms when the last refill countdown began (only meaningful if hearts < 5) */
  lastHeartUpdateAt: number;
  muted: boolean;
  modes: Record<GameMode, ModeProgress>;
}

export interface RankInfo {
  title: string;
  minPoints: number;
  nextTitle: string | null;
  nextMinPoints: number | null;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  points: number;
  title: string;
  isPlayer: boolean;
}

export type AnswerOutcome = 'correct' | 'wrong' | 'timeout';

export interface QuestionResult {
  question: QuizQuestion;
  selectedCode: string | null;
  outcome: AnswerOutcome;
  delta: number;
}

export interface LevelSummary {
  mode: GameMode;
  level: number;
  correctCount: number;
  wrongCount: number;
  timeoutCount: number;
  baseScore: number;
  perfectBonus: number;
  finalScore: number;
  previousBest: number | null;
  isNewBest: boolean;
  unlockedNext: boolean;
  completedAll: boolean;
  outOfHearts: boolean;
  results: QuestionResult[];
}
