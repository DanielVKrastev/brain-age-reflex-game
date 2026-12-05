import type { getTranslations } from '../i18n/translations';
import type { AnyMiniGameMetrics, GameLevelConfig } from '../types/levels';

export interface LevelResultMetricItem {
  label: string;
  value: string;
  accent: string;
}

export function getNumericField(obj: unknown, keys: string[]): number | null {
  if (!obj || typeof obj !== 'object') return null;
  const record = obj as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

export function formatMsAsSeconds(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '0.00 s';
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatRatioAsPercent(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return '0%';
  const normalized = ratio > 1 ? ratio : ratio * 100;
  return `${Math.round(normalized)}%`;
}

type Translations = ReturnType<typeof getTranslations>;

export function buildLevelResultMetrics(
  level: GameLevelConfig,
  gameMetrics: AnyMiniGameMetrics,
  t: Translations
): LevelResultMetricItem[] {
  if (level.gameId === 'reaction') {
    const items: LevelResultMetricItem[] = [];
    const medianMs = getNumericField(gameMetrics, ['medianMs']);
    const falseStarts = getNumericField(gameMetrics, ['falseStarts']);
    if (medianMs !== null) {
      items.push({
        label: t.levelMedianReaction,
        value: formatMsAsSeconds(medianMs),
        accent: '#34d399',
      });
    }
    if (falseStarts !== null) {
      items.push({
        label: t.levelError,
        value: `${Math.round(falseStarts)}`,
        accent: '#fbbf24',
      });
    }
    return items;
  }

  if (level.gameId === 'memory') {
    const accuracy = getNumericField(gameMetrics, ['accuracy']);
    if (accuracy === null) return [];
    return [
      {
        label: t.levelAccuracy,
        value: formatRatioAsPercent(accuracy),
        accent: '#38bdf8',
      },
    ];
  }

  if (level.gameId === 'number-hunt') {
    const totalSeconds = getNumericField(gameMetrics, ['totalSeconds']);
    if (totalSeconds === null) return [];
    return [
      {
        label: t.levelAvgTime,
        value: `${totalSeconds.toFixed(2)} s`,
        accent: '#34d399',
      },
    ];
  }

  if (level.gameId === 'stroop') {
    const items: LevelResultMetricItem[] = [];
    const accuracy = getNumericField(gameMetrics, ['accuracy']);
    const avgAnswerMs = getNumericField(gameMetrics, ['avgAnswerMs']);
    if (accuracy !== null) {
      items.push({
        label: t.levelAccuracy,
        value: formatRatioAsPercent(accuracy),
        accent: '#38bdf8',
      });
    }
    if (avgAnswerMs !== null) {
      items.push({
        label: t.levelAvgTime,
        value: formatMsAsSeconds(avgAnswerMs),
        accent: '#34d399',
      });
    }
    return items;
  }

  const items: LevelResultMetricItem[] = [];
  const accuracy = getNumericField(gameMetrics, ['accuracy']);
  const avgAnswerMs = getNumericField(gameMetrics, ['avgAnswerMs']);
  if (accuracy !== null) {
    items.push({
      label: t.levelAccuracy,
      value: formatRatioAsPercent(accuracy),
      accent: '#38bdf8',
    });
  }
  if (avgAnswerMs !== null) {
    items.push({
      label: t.levelAvgTime,
      value: formatMsAsSeconds(avgAnswerMs),
      accent: '#34d399',
    });
  }
  return items;
}