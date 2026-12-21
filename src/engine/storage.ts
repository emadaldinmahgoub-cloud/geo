import {
  HEART_REFILL_MS,
  MAX_HEARTS,
  TOTAL_LEVELS,
} from '../data/levels';
import { GameMode, ModeProgress, PlayerState } from '../types/game';

const STORAGE_KEY = 'alam_meen_da_state_v1';

function createEmptyModeProgress(): ModeProgress {
  return {
    unlockedLevel: 1,
    bestScores: {},
    seenCodes: [],
    missedCodes: [],
    perfectLevels: [],
  };
}

export function createDefaultState(): PlayerState {
  return {
    playerName: 'مستكشف جديد',
    hearts: MAX_HEARTS,
    lastHeartUpdateAt: Date.now(),
    muted: false,
    modes: {
      flags: createEmptyModeProgress(),
      maps: createEmptyModeProgress(),
    },
  };
}

/** Applies elapsed 3-minute heart refills based on current wall clock time. */
export function applyHeartRefill(state: PlayerState, now = Date.now()): PlayerState {
  if (state.hearts >= MAX_HEARTS) {
    return {
      ...state,
      hearts: MAX_HEARTS,
      lastHeartUpdateAt: now,
    };
  }

  const elapsed = Math.max(0, now - state.lastHeartUpdateAt);
  const gained = Math.floor(elapsed / HEART_REFILL_MS);

  if (gained <= 0) {
    return state;
  }

  const nextHearts = Math.min(MAX_HEARTS, state.hearts + gained);
  const nextTimestamp =
    nextHearts >= MAX_HEARTS
      ? now
      : state.lastHeartUpdateAt + gained * HEART_REFILL_MS;

  return {
    ...state,
    hearts: nextHearts,
    lastHeartUpdateAt: nextTimestamp,
  };
}

export function getMsUntilNextHeart(state: PlayerState, now = Date.now()): number {
  if (state.hearts >= MAX_HEARTS) return 0;
  const elapsed = Math.max(0, now - state.lastHeartUpdateAt);
  const remainder = elapsed % HEART_REFILL_MS;
  return Math.max(0, HEART_REFILL_MS - remainder);
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadPlayerState(): PlayerState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const defaults = createDefaultState();

    const sanitizeMode = (m?: Partial<ModeProgress>): ModeProgress => ({
      unlockedLevel: Math.min(
        TOTAL_LEVELS,
        Math.max(1, typeof m?.unlockedLevel === 'number' ? m.unlockedLevel : 1)
      ),
      bestScores:
        m?.bestScores && typeof m.bestScores === 'object' ? { ...m.bestScores } : {},
      seenCodes: Array.isArray(m?.seenCodes) ? Array.from(new Set(m.seenCodes)) : [],
      missedCodes: Array.isArray(m?.missedCodes)
        ? Array.from(new Set(m.missedCodes))
        : [],
      perfectLevels: Array.isArray(m?.perfectLevels)
        ? Array.from(new Set(m.perfectLevels))
        : [],
    });

    const merged: PlayerState = {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.trim().slice(0, 24)
          : defaults.playerName,
      hearts:
        typeof parsed.hearts === 'number'
          ? Math.min(MAX_HEARTS, Math.max(0, Math.floor(parsed.hearts)))
          : MAX_HEARTS,
      lastHeartUpdateAt:
        typeof parsed.lastHeartUpdateAt === 'number'
          ? parsed.lastHeartUpdateAt
          : Date.now(),
      muted: Boolean(parsed.muted),
      modes: {
        flags: sanitizeMode(parsed.modes?.flags),
        maps: sanitizeMode(parsed.modes?.maps),
      },
    };

    return applyHeartRefill(merged);
  } catch {
    return createDefaultState();
  }
}

export function savePlayerState(state: PlayerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function getModeTotalScore(progress: ModeProgress): number {
  return Object.values(progress.bestScores).reduce((sum, score) => sum + score, 0);
}

export function getTotalPlayerScore(state: PlayerState): number {
  return (
    getModeTotalScore(state.modes.flags) + getModeTotalScore(state.modes.maps)
  );
}

export function recordHeartLoss(state: PlayerState, now = Date.now()): PlayerState {
  const refreshed = applyHeartRefill(state, now);
  if (refreshed.hearts <= 0) return refreshed;
  const nextHearts = Math.max(0, refreshed.hearts - 1);
  // Start refill timer from now only if player just dropped from full hearts
  const lastHeartUpdateAt =
    refreshed.hearts === MAX_HEARTS ? now : refreshed.lastHeartUpdateAt;
  return {
    ...refreshed,
    hearts: nextHearts,
    lastHeartUpdateAt,
  };
}

export function getCompletedLevelCount(progress: ModeProgress): number {
  return Object.keys(progress.bestScores).length;
}

export function getNextPlayableLevel(progress: ModeProgress): number {
  return Math.min(TOTAL_LEVELS, Math.max(1, progress.unlockedLevel));
}

export function updateModeAfterAnswer(
  state: PlayerState,
  mode: GameMode,
  countryCode: string,
  wasCorrect: boolean
): PlayerState {
  const modeProg = state.modes[mode];
  const seenSet = new Set(modeProg.seenCodes);
  seenSet.add(countryCode);

  const missedSet = new Set(modeProg.missedCodes);
  if (wasCorrect) {
    missedSet.delete(countryCode);
  } else {
    missedSet.add(countryCode);
  }

  return {
    ...state,
    modes: {
      ...state.modes,
      [mode]: {
        ...modeProg,
        seenCodes: Array.from(seenSet),
        missedCodes: Array.from(missedSet),
      },
    },
  };
}
