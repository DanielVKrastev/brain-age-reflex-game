import { GAME_LEVELS } from '../data/levelsConfig';
import type { GameLevelConfig } from '../types/levels';

export type GameId = GameLevelConfig['gameId'];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const prev = new Date(y, m - 1, d - 1);
  return getLocalDateKey(prev);
}

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const ALL_GAME_IDS: GameId[] = [
  'reaction',
  'memory',
  'number-hunt',
  'stroop',
  'math-blitz',
];

export function getDailyChallengeLevels(dateKey: string): GameLevelConfig[] {
  const seed = hashString(dateKey);

  // choosing 3 different games for the day
  const shuffledGames = [...ALL_GAME_IDS].sort((a, b) => {
    const ha = hashString(`${dateKey}-${a}`);
    const hb = hashString(`${dateKey}-${b}`);
    return ha - hb;
  });
  const selectedGames = shuffledGames.slice(0, 3);

 // For each selected game, take 1 level (e.g., 1 easy, 1 medium, 1 more difficult).
  const levelRanges: [number, number][] = [
    [1, 4],
    [4, 8],
    [7, 11],
  ];

  return selectedGames
    .map((gameId, idx) => {
      const [minLvl, maxLvl] = levelRanges[idx];
      const candidates = GAME_LEVELS.filter(
        (lvl) =>
          lvl.gameId === gameId &&
          lvl.levelNumber >= minLvl &&
          lvl.levelNumber <= maxLvl
      );
      if (candidates.length === 0) return null;
      const pickIndex = (seed + idx * 31) % candidates.length;
      return candidates[pickIndex];
    })
    .filter((lvl): lvl is GameLevelConfig => lvl !== null);
}

const DAILY_STORAGE_KEY = 'brain_age_daily_challenge_v1';

export interface DailyChallengeRecord {
  dateKey: string;
  levelIds: string[];
  earnedStarsByLevelId: Record<string, 0 | 1 | 2 | 3>;
  completedToday: boolean;
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
}

export function createInitialDailyRecord(
  dateKey = getLocalDateKey(),
  previousStreak = 0,
  bestStreak = 0,
  lastCompletedDate: string | null = null
): DailyChallengeRecord {
  const levels = getDailyChallengeLevels(dateKey);
  const earnedStarsByLevelId: Record<string, 0 | 1 | 2 | 3> = {};
  for (const lvl of levels) {
    earnedStarsByLevelId[lvl.id] = 0;
  }

  // If the player missed yesterday (and has not completed today), we reset the current streak.
  const streakStillActive =
    lastCompletedDate === dateKey ||
    lastCompletedDate === getPreviousDateKey(dateKey);

  return {
    dateKey,
    levelIds: levels.map((lvl) => lvl.id),
    earnedStarsByLevelId,
    completedToday: false,
    currentStreak: streakStillActive ? previousStreak : 0,
    bestStreak,
    lastCompletedDate,
  };
}

export function loadDailyChallengeRecord(
  now = new Date()
): DailyChallengeRecord {
  const todayKey = getLocalDateKey(now);

  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) {
      return createInitialDailyRecord(todayKey);
    }

    const parsed = JSON.parse(raw) as Partial<DailyChallengeRecord>;
    const prevStreak = parsed.currentStreak ?? 0;
    const prevBest = parsed.bestStreak ?? 0;
    const lastDate = parsed.lastCompletedDate ?? null;

    if (parsed.dateKey !== todayKey) {
      return createInitialDailyRecord(todayKey, prevStreak, prevBest, lastDate);
    }

    const fresh = createInitialDailyRecord(
      todayKey,
      prevStreak,
      prevBest,
      lastDate
    );

    const mergedStars: Record<string, 0 | 1 | 2 | 3> = {
      ...fresh.earnedStarsByLevelId,
    };
    for (const id of fresh.levelIds) {
      const savedStar = parsed.earnedStarsByLevelId?.[id];
      if (savedStar === 1 || savedStar === 2 || savedStar === 3) {
        mergedStars[id] = savedStar;
      }
    }

    const completedToday = fresh.levelIds.every(
      (id) => (mergedStars[id] ?? 0) >= 1
    );

    return {
      ...fresh,
      earnedStarsByLevelId: mergedStars,
      completedToday,
    };
  } catch {
    return createInitialDailyRecord(todayKey);
  }
}

export function saveDailyChallengeRecord(record: DailyChallengeRecord): void {
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore error for inaccessible storage
  }
}

export function recordDailyLevelResult(
  current: DailyChallengeRecord,
  levelId: string,
  starsEarned: 0 | 1 | 2 | 3,
  now = new Date()
): DailyChallengeRecord {
  const todayKey = getLocalDateKey(now);
  const base =
    current.dateKey === todayKey
      ? current
      : createInitialDailyRecord(
          todayKey,
          current.currentStreak,
          current.bestStreak,
          current.lastCompletedDate
        );

  if (!base.levelIds.includes(levelId)) {
    return base;
  }

  const prevBestForLevel = base.earnedStarsByLevelId[levelId] ?? 0;
  const nextBestForLevel = Math.max(prevBestForLevel, starsEarned) as
    | 0
    | 1
    | 2
    | 3;

  const nextStarsMap: Record<string, 0 | 1 | 2 | 3> = {
    ...base.earnedStarsByLevelId,
    [levelId]: nextBestForLevel,
  };

  const allPassedNow = base.levelIds.every(
    (id) => (nextStarsMap[id] ?? 0) >= 1
  );

  let nextStreak = base.currentStreak;
  let nextLastCompleted = base.lastCompletedDate;

  if (allPassedNow && !base.completedToday) {
    if (base.lastCompletedDate === todayKey) {
      nextStreak = Math.max(1, base.currentStreak);
    } else if (base.lastCompletedDate === getPreviousDateKey(todayKey)) {
      nextStreak = base.currentStreak + 1;
    } else {
      nextStreak = 1;
    }
    nextLastCompleted = todayKey;
  }

  const nextBestStreak = Math.max(base.bestStreak, nextStreak);

  const updated: DailyChallengeRecord = {
    ...base,
    earnedStarsByLevelId: nextStarsMap,
    completedToday: allPassedNow,
    currentStreak: nextStreak,
    bestStreak: nextBestStreak,
    lastCompletedDate: nextLastCompleted,
  };

  saveDailyChallengeRecord(updated);
  return updated;
}