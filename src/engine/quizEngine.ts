import {
  COUNTRIES,
  COUNTRIES_BY_TIER,
  COUNTRY_BY_CODE,
} from '../data/countries';
import { LEVELS } from '../data/levels';
import {
  Country,
  DifficultyTier,
  DistractorStrategy,
  GameMode,
  LevelConfig,
  ModeProgress,
  QuizQuestion,
} from '../types/game';

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Haversine distance in kilometers between two lat/lon pairs. */
function distanceKm(a: Country, b: Country): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Picks `count` countries from a given tier:
 * 1) Prioritize missed countries (so missed ones come back later).
 * 2) Then prioritize unseen countries.
 * 3) Finally fill from remaining seen countries (shuffled every time).
 */
function pickFromTier(
  tier: DifficultyTier,
  count: number,
  seenSet: Set<string>,
  missedSet: Set<string>,
  usedCodes: Set<string>
): Array<{ country: Country; isReview: boolean }> {
  if (count <= 0) return [];
  const pool = COUNTRIES_BY_TIER[tier].filter((c) => !usedCodes.has(c.code));

  const missed = shuffle(pool.filter((c) => missedSet.has(c.code)));
  const unseen = shuffle(
    pool.filter((c) => !missedSet.has(c.code) && !seenSet.has(c.code))
  );
  const seen = shuffle(
    pool.filter((c) => !missedSet.has(c.code) && seenSet.has(c.code))
  );

  const selected: Array<{ country: Country; isReview: boolean }> = [];

  // Re-introduce missed countries (up to ~35% of this tier's slot so unseen still lead!)
  const reviewBudget =
    unseen.length >= count ? Math.min(missed.length, Math.max(1, Math.floor(count * 0.3))) : missed.length;
  for (const c of missed.slice(0, reviewBudget)) {
    if (selected.length >= count) break;
    selected.push({ country: c, isReview: true });
    usedCodes.add(c.code);
  }

  for (const c of unseen) {
    if (selected.length >= count) break;
    selected.push({ country: c, isReview: false });
    usedCodes.add(c.code);
  }

  // If still short, pull remaining missed before already-mastered seen countries
  for (const c of missed.slice(reviewBudget)) {
    if (selected.length >= count) break;
    selected.push({ country: c, isReview: true });
    usedCodes.add(c.code);
  }

  for (const c of seen) {
    if (selected.length >= count) break;
    selected.push({ country: c, isReview: false });
    usedCodes.add(c.code);
  }

  return selected;
}

function getDistractors(
  target: Country,
  mode: GameMode,
  strategy: DistractorStrategy
): Country[] {
  const chosen: Country[] = [];
  const pickedCodes = new Set<string>([target.code]);

  const addCandidates = (candidates: Country[]) => {
    for (const c of candidates) {
      if (chosen.length >= 3) return;
      if (!pickedCodes.has(c.code)) {
        chosen.push(c);
        pickedCodes.add(c.code);
      }
    }
  };

  if (strategy === 'very_different') {
    // Different region, different flagGroup, far away
    const distant = COUNTRIES.filter(
      (c) =>
        !pickedCodes.has(c.code) &&
        c.region !== target.region &&
        c.flagGroup !== target.flagGroup &&
        !(target.similarFlags || []).includes(c.code) &&
        !(target.neighbors || []).includes(c.code)
    );
    const preferredDistant = distant.filter((c) => distanceKm(target, c) > 4000);
    // Avoid picking multiple distractors from the same region for maximum contrast
    const usedRegions = new Set<string>([target.region]);
    for (const c of shuffle(preferredDistant.length >= 3 ? preferredDistant : distant)) {
      if (chosen.length >= 3) break;
      if (!usedRegions.has(c.region)) {
        chosen.push(c);
        pickedCodes.add(c.code);
        usedRegions.add(c.region);
      }
    }
    addCandidates(shuffle(distant));
    addCandidates(shuffle(COUNTRIES.filter((c) => c.region !== target.region)));
    addCandidates(shuffle(COUNTRIES));
    return chosen;
  }

  if (strategy === 'same_region') {
    const sameRegion = shuffle(
      COUNTRIES.filter((c) => c.region === target.region && !pickedCodes.has(c.code))
    );
    addCandidates(sameRegion);
    const nearest = COUNTRIES.filter((c) => !pickedCodes.has(c.code)).sort(
      (a, b) => distanceKm(target, a) - distanceKm(target, b)
    );
    addCandidates(nearest);
    return chosen;
  }

  if (mode === 'flags') {
    const lookalikes = (target.similarFlags || [])
      .map((code) => COUNTRY_BY_CODE[code])
      .filter((c): c is Country => Boolean(c));
    const sameFlagGroup = COUNTRIES.filter(
      (c) => c.flagGroup === target.flagGroup && !pickedCodes.has(c.code)
    );
    const sameSubregion = COUNTRIES.filter(
      (c) => c.subregion === target.subregion && !pickedCodes.has(c.code)
    );
    const sameRegion = COUNTRIES.filter(
      (c) => c.region === target.region && !pickedCodes.has(c.code)
    );

    if (strategy === 'closest') {
      // Exact lookalikes in order, then same flag group, then same subregion
      addCandidates(lookalikes);
      addCandidates(shuffle(sameFlagGroup));
      addCandidates(shuffle(sameSubregion));
      addCandidates(shuffle(sameRegion));
    } else {
      // similar_or_nearby: shuffle lookalikes + same flag group
      addCandidates(shuffle(lookalikes));
      addCandidates(shuffle(sameFlagGroup));
      addCandidates(shuffle(sameSubregion));
      addCandidates(shuffle(sameRegion));
    }
  } else {
    // Maps mode: neighbors & geographically closest countries
    const neighborObjs = (target.neighbors || [])
      .map((code) => COUNTRY_BY_CODE[code])
      .filter((c): c is Country => Boolean(c));
    const nearest = COUNTRIES.filter((c) => !pickedCodes.has(c.code)).sort(
      (a, b) => distanceKm(target, a) - distanceKm(target, b)
    );

    if (strategy === 'closest') {
      // Closest actual border neighbors first, ordered by distance
      const sortedNeighbors = [...neighborObjs].sort(
        (a, b) => distanceKm(target, a) - distanceKm(target, b)
      );
      addCandidates(sortedNeighbors);
      addCandidates(nearest);
    } else {
      // similar_or_nearby: shuffled neighbors + nearby region
      addCandidates(shuffle(neighborObjs));
      addCandidates(nearest.slice(0, 8));
      addCandidates(nearest);
    }
  }

  addCandidates(shuffle(COUNTRIES));
  return chosen;
}

export function getLevelConfig(level: number): LevelConfig {
  return LEVELS[Math.min(LEVELS.length - 1, Math.max(0, level - 1))];
}

export function generateLevelQuestions(
  mode: GameMode,
  level: number,
  progress: ModeProgress
): QuizQuestion[] {
  const config = getLevelConfig(level);
  const seenSet = new Set(progress.seenCodes);
  const missedSet = new Set(progress.missedCodes);
  const usedCodes = new Set<string>();

  const pickedEasy = pickFromTier('easy', config.tierMix.easy, seenSet, missedSet, usedCodes);
  const pickedMedium = pickFromTier('medium', config.tierMix.medium, seenSet, missedSet, usedCodes);
  const pickedHard = pickFromTier('hard', config.tierMix.hard, seenSet, missedSet, usedCodes);

  const combined = shuffle([...pickedEasy, ...pickedMedium, ...pickedHard]);

  return combined.map((item, idx) => {
    const distractors = getDistractors(item.country, mode, config.strategy);
    const choices = shuffle([item.country, ...distractors]);
    return {
      target: item.country,
      choices,
      correctCode: item.country.code,
      questionIndex: idx,
      isReview: item.isReview,
    };
  });
}
