import type {
  AnyMiniGameMetrics,
  GameLevelConfig,
  MiniGameId,
  StarRating,
} from '../types/levels';

export interface LevelStarTargets {
  oneStar: string;
  twoStars: string;
  threeStars: string;
}

interface StarTargetSpec {
  oneStar: string;
  twoStars: string;
  threeStars: string;
}

export const MINI_GAME_ORDER: MiniGameId[] = [
  'reaction',
  'memory',
  'number-hunt',
  'stroop',
  'math-blitz',
];

export const GAME_LEVELS: GameLevelConfig[] = [
  // --- 1. REACTION SPEED (Levels 1 - 12: medianMs + falseStarts) ---
  {
    id: 'reaction-1',
    gameId: 'reaction',
    levelNumber: 1,
    params: { rounds: 4 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 380 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 450 && metrics.falseStarts <= 1) return 2;
      if (metrics.medianMs <= 550) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-2',
    gameId: 'reaction',
    levelNumber: 2,
    params: { rounds: 5 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 370 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 435 && metrics.falseStarts <= 1) return 2;
      if (metrics.medianMs <= 530) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-3',
    gameId: 'reaction',
    levelNumber: 3,
    params: { rounds: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 360 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 420 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 510) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-4',
    gameId: 'reaction',
    levelNumber: 4,
    params: { rounds: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 350 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 410 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 495) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-5',
    gameId: 'reaction',
    levelNumber: 5,
    params: { rounds: 7 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 340 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 400 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 480) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-6',
    gameId: 'reaction',
    levelNumber: 6,
    params: { rounds: 7 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 330 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 388 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 465) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-7',
    gameId: 'reaction',
    levelNumber: 7,
    params: { rounds: 8 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 322 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 378 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 450) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-8',
    gameId: 'reaction',
    levelNumber: 8,
    params: { rounds: 8 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 314 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 368 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 438) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-9',
    gameId: 'reaction',
    levelNumber: 9,
    params: { rounds: 9 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 306 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 358 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 425) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-10',
    gameId: 'reaction',
    levelNumber: 10,
    params: { rounds: 9 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 298 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 348 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 412) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-11',
    gameId: 'reaction',
    levelNumber: 11,
    params: { rounds: 10 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 291 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 338 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 400) return 1;
      return 0;
    },
  },
  {
    id: 'reaction-12',
    gameId: 'reaction',
    levelNumber: 12,
    params: { rounds: 10 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.medianMs <= 285 && metrics.falseStarts === 0) return 3;
      if (metrics.medianMs <= 330 && metrics.falseStarts === 0) return 2;
      if (metrics.medianMs <= 390) return 1;
      return 0;
    },
  },

  // --- 2. VISUAL MEMORY (Levels 1 - 12: accuracy + rounds/previewMs) ---
  {
    id: 'memory-1',
    gameId: 'memory',
    levelNumber: 1,
    params: { rounds: 3, previewMs: 1700 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95) return 3;
      if (metrics.accuracy >= 0.75) return 2;
      if (metrics.accuracy >= 0.5) return 1;
      return 0;
    },
  },
  {
    id: 'memory-2',
    gameId: 'memory',
    levelNumber: 2,
    params: { rounds: 4, previewMs: 1400 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9) return 3;
      if (metrics.accuracy >= 0.75) return 2;
      if (metrics.accuracy >= 0.55) return 1;
      return 0;
    },
  },
  {
    id: 'memory-3',
    gameId: 'memory',
    levelNumber: 3,
    params: { rounds: 5, previewMs: 1100 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9) return 3;
      if (metrics.accuracy >= 0.7) return 2;
      if (metrics.accuracy >= 0.5) return 1;
      return 0;
    },
  },
  {
    id: 'memory-4',
    gameId: 'memory',
    levelNumber: 4,
    params: { rounds: 6, previewMs: 900 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.88) return 3;
      if (metrics.accuracy >= 0.65) return 2;
      if (metrics.accuracy >= 0.5) return 1;
      return 0;
    },
  },
  {
    id: 'memory-5',
    gameId: 'memory',
    levelNumber: 5,
    params: { rounds: 6, previewMs: 800 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9) return 3;
      if (metrics.accuracy >= 0.7) return 2;
      if (metrics.accuracy >= 0.55) return 1;
      return 0;
    },
  },
  {
    id: 'memory-6',
    gameId: 'memory',
    levelNumber: 6,
    params: { rounds: 7, previewMs: 720 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9) return 3;
      if (metrics.accuracy >= 0.72) return 2;
      if (metrics.accuracy >= 0.55) return 1;
      return 0;
    },
  },
  {
    id: 'memory-7',
    gameId: 'memory',
    levelNumber: 7,
    params: { rounds: 7, previewMs: 650 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92) return 3;
      if (metrics.accuracy >= 0.75) return 2;
      if (metrics.accuracy >= 0.58) return 1;
      return 0;
    },
  },
  {
    id: 'memory-8',
    gameId: 'memory',
    levelNumber: 8,
    params: { rounds: 8, previewMs: 580 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92) return 3;
      if (metrics.accuracy >= 0.75) return 2;
      if (metrics.accuracy >= 0.6) return 1;
      return 0;
    },
  },
  {
    id: 'memory-9',
    gameId: 'memory',
    levelNumber: 9,
    params: { rounds: 8, previewMs: 520 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.94) return 3;
      if (metrics.accuracy >= 0.78) return 2;
      if (metrics.accuracy >= 0.62) return 1;
      return 0;
    },
  },
  {
    id: 'memory-10',
    gameId: 'memory',
    levelNumber: 10,
    params: { rounds: 9, previewMs: 470 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.94) return 3;
      if (metrics.accuracy >= 0.8) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'memory-11',
    gameId: 'memory',
    levelNumber: 11,
    params: { rounds: 9, previewMs: 420 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95) return 3;
      if (metrics.accuracy >= 0.82) return 2;
      if (metrics.accuracy >= 0.68) return 1;
      return 0;
    },
  },
  {
    id: 'memory-12',
    gameId: 'memory',
    levelNumber: 12,
    params: { rounds: 10, previewMs: 380 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.96) return 3;
      if (metrics.accuracy >= 0.85) return 2;
      if (metrics.accuracy >= 0.7) return 1;
      return 0;
    },
  },

  // --- 3. NUMBER SEARCH (Levels 1 - 12: totalSeconds + gridSize) ---
  {
    id: 'number-hunt-1',
    gameId: 'number-hunt',
    levelNumber: 1,
    params: { gridSize: 3 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 8) return 3;
      if (metrics.totalSeconds <= 12) return 2;
      if (metrics.totalSeconds <= 18) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-2',
    gameId: 'number-hunt',
    levelNumber: 2,
    params: { gridSize: 4 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 16) return 3;
      if (metrics.totalSeconds <= 23) return 2;
      if (metrics.totalSeconds <= 32) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-3',
    gameId: 'number-hunt',
    levelNumber: 3,
    params: { gridSize: 5 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 28) return 3;
      if (metrics.totalSeconds <= 38) return 2;
      if (metrics.totalSeconds <= 50) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-4',
    gameId: 'number-hunt',
    levelNumber: 4,
    params: { gridSize: 5 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 25) return 3;
      if (metrics.totalSeconds <= 34) return 2;
      if (metrics.totalSeconds <= 45) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-5',
    gameId: 'number-hunt',
    levelNumber: 5,
    params: { gridSize: 5 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 22) return 3;
      if (metrics.totalSeconds <= 30) return 2;
      if (metrics.totalSeconds <= 40) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-6',
    gameId: 'number-hunt',
    levelNumber: 6,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 36) return 3;
      if (metrics.totalSeconds <= 48) return 2;
      if (metrics.totalSeconds <= 62) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-7',
    gameId: 'number-hunt',
    levelNumber: 7,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 32) return 3;
      if (metrics.totalSeconds <= 43) return 2;
      if (metrics.totalSeconds <= 56) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-8',
    gameId: 'number-hunt',
    levelNumber: 8,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 29) return 3;
      if (metrics.totalSeconds <= 39) return 2;
      if (metrics.totalSeconds <= 50) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-9',
    gameId: 'number-hunt',
    levelNumber: 9,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 26) return 3;
      if (metrics.totalSeconds <= 35) return 2;
      if (metrics.totalSeconds <= 45) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-10',
    gameId: 'number-hunt',
    levelNumber: 10,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 23) return 3;
      if (metrics.totalSeconds <= 31) return 2;
      if (metrics.totalSeconds <= 41) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-11',
    gameId: 'number-hunt',
    levelNumber: 11,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 21) return 3;
      if (metrics.totalSeconds <= 28) return 2;
      if (metrics.totalSeconds <= 37) return 1;
      return 0;
    },
  },
  {
    id: 'number-hunt-12',
    gameId: 'number-hunt',
    levelNumber: 12,
    params: { gridSize: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.totalSeconds <= 19) return 3;
      if (metrics.totalSeconds <= 25) return 2;
      if (metrics.totalSeconds <= 34) return 1;
      return 0;
    },
  },

  // --- 4. STROOP EFFECT (Levels 1 - 12: accuracy + avgAnswerMs) ---
  {
    id: 'stroop-1',
    gameId: 'stroop',
    levelNumber: 1,
    params: { rounds: 8, conflictRatio: 0.7 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 950) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 1300) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-2',
    gameId: 'stroop',
    levelNumber: 2,
    params: { rounds: 10, conflictRatio: 0.8 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 850) return 3;
      if (metrics.accuracy >= 0.78 && metrics.avgAnswerMs <= 1150) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-3',
    gameId: 'stroop',
    levelNumber: 3,
    params: { rounds: 12, conflictRatio: 0.9 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 750) return 3;
      if (metrics.accuracy >= 0.75 && metrics.avgAnswerMs <= 1050) return 2;
      if (metrics.accuracy >= 0.6) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-4',
    gameId: 'stroop',
    levelNumber: 4,
    params: { rounds: 12, conflictRatio: 0.9 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 700) return 3;
      if (metrics.accuracy >= 0.78 && metrics.avgAnswerMs <= 980) return 2;
      if (metrics.accuracy >= 0.62) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-5',
    gameId: 'stroop',
    levelNumber: 5,
    params: { rounds: 14, conflictRatio: 0.92 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92 && metrics.avgAnswerMs <= 660) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 920) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-6',
    gameId: 'stroop',
    levelNumber: 6,
    params: { rounds: 14, conflictRatio: 0.95 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92 && metrics.avgAnswerMs <= 620) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 870) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-7',
    gameId: 'stroop',
    levelNumber: 7,
    params: { rounds: 16, conflictRatio: 0.95 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.93 && metrics.avgAnswerMs <= 590) return 3;
      if (metrics.accuracy >= 0.82 && metrics.avgAnswerMs <= 820) return 2;
      if (metrics.accuracy >= 0.68) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-8',
    gameId: 'stroop',
    levelNumber: 8,
    params: { rounds: 16, conflictRatio: 1 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.93 && metrics.avgAnswerMs <= 560) return 3;
      if (metrics.accuracy >= 0.82 && metrics.avgAnswerMs <= 780) return 2;
      if (metrics.accuracy >= 0.68) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-9',
    gameId: 'stroop',
    levelNumber: 9,
    params: { rounds: 18, conflictRatio: 1 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.94 && metrics.avgAnswerMs <= 530) return 3;
      if (metrics.accuracy >= 0.84 && metrics.avgAnswerMs <= 740) return 2;
      if (metrics.accuracy >= 0.7) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-10',
    gameId: 'stroop',
    levelNumber: 10,
    params: { rounds: 18, conflictRatio: 1 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 500) return 3;
      if (metrics.accuracy >= 0.85 && metrics.avgAnswerMs <= 700) return 2;
      if (metrics.accuracy >= 0.7) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-11',
    gameId: 'stroop',
    levelNumber: 11,
    params: { rounds: 20, conflictRatio: 1 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 475) return 3;
      if (metrics.accuracy >= 0.86 && metrics.avgAnswerMs <= 660) return 2;
      if (metrics.accuracy >= 0.72) return 1;
      return 0;
    },
  },
  {
    id: 'stroop-12',
    gameId: 'stroop',
    levelNumber: 12,
    params: { rounds: 20, conflictRatio: 1 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.96 && metrics.avgAnswerMs <= 450) return 3;
      if (metrics.accuracy >= 0.88 && metrics.avgAnswerMs <= 620) return 2;
      if (metrics.accuracy >= 0.75) return 1;
      return 0;
    },
  },

  // --- 5. FAST MATH (Levels 1 - 12: accuracy + avgAnswerMs) ---
  {
    id: 'math-blitz-1',
    gameId: 'math-blitz',
    levelNumber: 1,
    params: { rounds: 6 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 1900) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 2600) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-2',
    gameId: 'math-blitz',
    levelNumber: 2,
    params: { rounds: 8 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 1650) return 3;
      if (metrics.accuracy >= 0.78 && metrics.avgAnswerMs <= 2300) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-3',
    gameId: 'math-blitz',
    levelNumber: 3,
    params: { rounds: 10 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 1450) return 3;
      if (metrics.accuracy >= 0.75 && metrics.avgAnswerMs <= 2000) return 2;
      if (metrics.accuracy >= 0.6) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-4',
    gameId: 'math-blitz',
    levelNumber: 4,
    params: { rounds: 10 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.9 && metrics.avgAnswerMs <= 1350) return 3;
      if (metrics.accuracy >= 0.78 && metrics.avgAnswerMs <= 1850) return 2;
      if (metrics.accuracy >= 0.62) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-5',
    gameId: 'math-blitz',
    levelNumber: 5,
    params: { rounds: 12 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92 && metrics.avgAnswerMs <= 1250) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 1720) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-6',
    gameId: 'math-blitz',
    levelNumber: 6,
    params: { rounds: 12 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.92 && metrics.avgAnswerMs <= 1160) return 3;
      if (metrics.accuracy >= 0.8 && metrics.avgAnswerMs <= 1600) return 2;
      if (metrics.accuracy >= 0.65) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-7',
    gameId: 'math-blitz',
    levelNumber: 7,
    params: { rounds: 14 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.93 && metrics.avgAnswerMs <= 1080) return 3;
      if (metrics.accuracy >= 0.82 && metrics.avgAnswerMs <= 1480) return 2;
      if (metrics.accuracy >= 0.68) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-8',
    gameId: 'math-blitz',
    levelNumber: 8,
    params: { rounds: 14 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.93 && metrics.avgAnswerMs <= 1000) return 3;
      if (metrics.accuracy >= 0.82 && metrics.avgAnswerMs <= 1380) return 2;
      if (metrics.accuracy >= 0.68) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-9',
    gameId: 'math-blitz',
    levelNumber: 9,
    params: { rounds: 16 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.94 && metrics.avgAnswerMs <= 930) return 3;
      if (metrics.accuracy >= 0.84 && metrics.avgAnswerMs <= 1280) return 2;
      if (metrics.accuracy >= 0.7) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-10',
    gameId: 'math-blitz',
    levelNumber: 10,
    params: { rounds: 16 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 860) return 3;
      if (metrics.accuracy >= 0.85 && metrics.avgAnswerMs <= 1190) return 2;
      if (metrics.accuracy >= 0.7) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-11',
    gameId: 'math-blitz',
    levelNumber: 11,
    params: { rounds: 18 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.95 && metrics.avgAnswerMs <= 800) return 3;
      if (metrics.accuracy >= 0.86 && metrics.avgAnswerMs <= 1110) return 2;
      if (metrics.accuracy >= 0.72) return 1;
      return 0;
    },
  },
  {
    id: 'math-blitz-12',
    gameId: 'math-blitz',
    levelNumber: 12,
    params: { rounds: 18 },
    evaluateStars: (metrics): StarRating => {
      if (metrics.accuracy >= 0.96 && metrics.avgAnswerMs <= 740) return 3;
      if (metrics.accuracy >= 0.88 && metrics.avgAnswerMs <= 1030) return 2;
      if (metrics.accuracy >= 0.75) return 1;
      return 0;
    },
  },
];

const STAR_TARGETS_BY_ID: Record<string, StarTargetSpec> = {
  // --- 1. REACTION SPEED ---
  'reaction-1': { oneStar: '≤ 0.55 s', twoStars: '≤ 0.45 s, ≤ 1 ✗', threeStars: '≤ 0.38 s, 0 ✗' },
  'reaction-2': { oneStar: '≤ 0.53 s', twoStars: '≤ 0.44 s, ≤ 1 ✗', threeStars: '≤ 0.37 s, 0 ✗' },
  'reaction-3': { oneStar: '≤ 0.51 s', twoStars: '≤ 0.42 s, 0 ✗', threeStars: '≤ 0.36 s, 0 ✗' },
  'reaction-4': { oneStar: '≤ 0.50 s', twoStars: '≤ 0.41 s, 0 ✗', threeStars: '≤ 0.35 s, 0 ✗' },
  'reaction-5': { oneStar: '≤ 0.48 s', twoStars: '≤ 0.40 s, 0 ✗', threeStars: '≤ 0.34 s, 0 ✗' },
  'reaction-6': { oneStar: '≤ 0.47 s', twoStars: '≤ 0.39 s, 0 ✗', threeStars: '≤ 0.33 s, 0 ✗' },
  'reaction-7': { oneStar: '≤ 0.45 s', twoStars: '≤ 0.38 s, 0 ✗', threeStars: '≤ 0.32 s, 0 ✗' },
  'reaction-8': { oneStar: '≤ 0.44 s', twoStars: '≤ 0.37 s, 0 ✗', threeStars: '≤ 0.31 s, 0 ✗' },
  'reaction-9': { oneStar: '≤ 0.43 s', twoStars: '≤ 0.36 s, 0 ✗', threeStars: '≤ 0.31 s, 0 ✗' },
  'reaction-10': { oneStar: '≤ 0.41 s', twoStars: '≤ 0.35 s, 0 ✗', threeStars: '≤ 0.30 s, 0 ✗' },
  'reaction-11': { oneStar: '≤ 0.40 s', twoStars: '≤ 0.34 s, 0 ✗', threeStars: '≤ 0.29 s, 0 ✗' },
  'reaction-12': { oneStar: '≤ 0.39 s', twoStars: '≤ 0.33 s, 0 ✗', threeStars: '≤ 0.29 s, 0 ✗' },

  // --- 2. VISUAL MEMORY ---
  'memory-1': { oneStar: '≥ 50%', twoStars: '≥ 75%', threeStars: '≥ 95%' },
  'memory-2': { oneStar: '≥ 55%', twoStars: '≥ 75%', threeStars: '≥ 90%' },
  'memory-3': { oneStar: '≥ 50%', twoStars: '≥ 70%', threeStars: '≥ 90%' },
  'memory-4': { oneStar: '≥ 50%', twoStars: '≥ 65%', threeStars: '≥ 88%' },
  'memory-5': { oneStar: '≥ 55%', twoStars: '≥ 70%', threeStars: '≥ 90%' },
  'memory-6': { oneStar: '≥ 55%', twoStars: '≥ 72%', threeStars: '≥ 90%' },
  'memory-7': { oneStar: '≥ 58%', twoStars: '≥ 75%', threeStars: '≥ 92%' },
  'memory-8': { oneStar: '≥ 60%', twoStars: '≥ 75%', threeStars: '≥ 92%' },
  'memory-9': { oneStar: '≥ 62%', twoStars: '≥ 78%', threeStars: '≥ 94%' },
  'memory-10': { oneStar: '≥ 65%', twoStars: '≥ 80%', threeStars: '≥ 94%' },
  'memory-11': { oneStar: '≥ 68%', twoStars: '≥ 82%', threeStars: '≥ 95%' },
  'memory-12': { oneStar: '≥ 70%', twoStars: '≥ 85%', threeStars: '≥ 96%' },

  // --- 3. NUMBER SEARCH ---
  'number-hunt-1': { oneStar: '≤ 18.00 s', twoStars: '≤ 12.00 s', threeStars: '≤ 8.00 s' },
  'number-hunt-2': { oneStar: '≤ 32.00 s', twoStars: '≤ 23.00 s', threeStars: '≤ 16.00 s' },
  'number-hunt-3': { oneStar: '≤ 50.00 s', twoStars: '≤ 38.00 s', threeStars: '≤ 28.00 s' },
  'number-hunt-4': { oneStar: '≤ 45.00 s', twoStars: '≤ 34.00 s', threeStars: '≤ 25.00 s' },
  'number-hunt-5': { oneStar: '≤ 40.00 s', twoStars: '≤ 30.00 s', threeStars: '≤ 22.00 s' },
  'number-hunt-6': { oneStar: '≤ 62.00 s', twoStars: '≤ 48.00 s', threeStars: '≤ 36.00 s' },
  'number-hunt-7': { oneStar: '≤ 56.00 s', twoStars: '≤ 43.00 s', threeStars: '≤ 32.00 s' },
  'number-hunt-8': { oneStar: '≤ 50.00 s', twoStars: '≤ 39.00 s', threeStars: '≤ 29.00 s' },
  'number-hunt-9': { oneStar: '≤ 45.00 s', twoStars: '≤ 35.00 s', threeStars: '≤ 26.00 s' },
  'number-hunt-10': { oneStar: '≤ 41.00 s', twoStars: '≤ 31.00 s', threeStars: '≤ 23.00 s' },
  'number-hunt-11': { oneStar: '≤ 37.00 s', twoStars: '≤ 28.00 s', threeStars: '≤ 21.00 s' },
  'number-hunt-12': { oneStar: '≤ 34.00 s', twoStars: '≤ 25.00 s', threeStars: '≤ 19.00 s' },

  // --- 4. STROOP EFFECT ---
  'stroop-1': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 1.30 s', threeStars: '≥ 95%, ≤ 0.95 s' },
  'stroop-2': { oneStar: '≥ 65%', twoStars: '≥ 78%, ≤ 1.15 s', threeStars: '≥ 90%, ≤ 0.85 s' },
  'stroop-3': { oneStar: '≥ 60%', twoStars: '≥ 75%, ≤ 1.05 s', threeStars: '≥ 90%, ≤ 0.75 s' },
  'stroop-4': { oneStar: '≥ 62%', twoStars: '≥ 78%, ≤ 0.98 s', threeStars: '≥ 90%, ≤ 0.70 s' },
  'stroop-5': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 0.92 s', threeStars: '≥ 92%, ≤ 0.66 s' },
  'stroop-6': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 0.87 s', threeStars: '≥ 92%, ≤ 0.62 s' },
  'stroop-7': { oneStar: '≥ 68%', twoStars: '≥ 82%, ≤ 0.82 s', threeStars: '≥ 93%, ≤ 0.59 s' },
  'stroop-8': { oneStar: '≥ 68%', twoStars: '≥ 82%, ≤ 0.78 s', threeStars: '≥ 93%, ≤ 0.56 s' },
  'stroop-9': { oneStar: '≥ 70%', twoStars: '≥ 84%, ≤ 0.74 s', threeStars: '≥ 94%, ≤ 0.53 s' },
  'stroop-10': { oneStar: '≥ 70%', twoStars: '≥ 85%, ≤ 0.70 s', threeStars: '≥ 95%, ≤ 0.50 s' },
  'stroop-11': { oneStar: '≥ 72%', twoStars: '≥ 86%, ≤ 0.66 s', threeStars: '≥ 95%, ≤ 0.48 s' },
  'stroop-12': { oneStar: '≥ 75%', twoStars: '≥ 88%, ≤ 0.62 s', threeStars: '≥ 96%, ≤ 0.45 s' },

  // --- 5. FAST MATH ---
  'math-blitz-1': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 2.60 s', threeStars: '≥ 95%, ≤ 1.90 s' },
  'math-blitz-2': { oneStar: '≥ 65%', twoStars: '≥ 78%, ≤ 2.30 s', threeStars: '≥ 90%, ≤ 1.65 s' },
  'math-blitz-3': { oneStar: '≥ 60%', twoStars: '≥ 75%, ≤ 2.00 s', threeStars: '≥ 90%, ≤ 1.45 s' },
  'math-blitz-4': { oneStar: '≥ 62%', twoStars: '≥ 78%, ≤ 1.85 s', threeStars: '≥ 90%, ≤ 1.35 s' },
  'math-blitz-5': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 1.72 s', threeStars: '≥ 92%, ≤ 1.25 s' },
  'math-blitz-6': { oneStar: '≥ 65%', twoStars: '≥ 80%, ≤ 1.60 s', threeStars: '≥ 92%, ≤ 1.16 s' },
  'math-blitz-7': { oneStar: '≥ 68%', twoStars: '≥ 82%, ≤ 1.48 s', threeStars: '≥ 93%, ≤ 1.08 s' },
  'math-blitz-8': { oneStar: '≥ 68%', twoStars: '≥ 82%, ≤ 1.38 s', threeStars: '≥ 93%, ≤ 1.00 s' },
  'math-blitz-9': { oneStar: '≥ 70%', twoStars: '≥ 84%, ≤ 1.28 s', threeStars: '≥ 94%, ≤ 0.93 s' },
  'math-blitz-10': { oneStar: '≥ 70%', twoStars: '≥ 85%, ≤ 1.19 s', threeStars: '≥ 95%, ≤ 0.86 s' },
  'math-blitz-11': { oneStar: '≥ 72%', twoStars: '≥ 86%, ≤ 1.11 s', threeStars: '≥ 95%, ≤ 0.80 s' },
  'math-blitz-12': { oneStar: '≥ 75%', twoStars: '≥ 88%, ≤ 1.03 s', threeStars: '≥ 96%, ≤ 0.74 s' },
};

export function getStarTargetsForLevel(level: GameLevelConfig): LevelStarTargets {
  return (
    STAR_TARGETS_BY_ID[level.id] ?? {
      oneStar: '≥ 50%',
      twoStars: '≥ 75%',
      threeStars: '≥ 90%',
    }
  );
}

export function getLevelsForGame(gameId: MiniGameId): GameLevelConfig[] {
  return GAME_LEVELS.filter((level) => level.gameId === gameId).sort(
    (a, b) => a.levelNumber - b.levelNumber
  );
}

export function getLevelById(levelId: string): GameLevelConfig | undefined {
  return GAME_LEVELS.find((level) => level.id === levelId);
}

export function evaluateStarsForLevel(
  level: GameLevelConfig,
  metrics: AnyMiniGameMetrics
): StarRating {
  return (level.evaluateStars as (m: AnyMiniGameMetrics) => StarRating)(metrics);
}