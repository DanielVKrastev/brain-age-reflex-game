import { useMemo, useState } from 'react';
import { getStarTargetsForLevel } from '../data/levelsConfig';
import { formatText, getTranslations, type AppLocale } from '../i18n/translations';
import type { AnyMiniGameMetrics, GameLevelConfig, MiniGameId, StarRating } from '../types/levels';
import { MAX_LIVES } from '../utils/lives';
import { buildLevelResultMetrics } from '../utils/levelResultMetrics';

export interface LevelResultSummary {
  level: GameLevelConfig;
  earnedStars: StarRating;
  bestStars: StarRating;
  metrics: AnyMiniGameMetrics;
  lostLife?: boolean;
}

interface DailyResultInfo {
  completedToday: boolean;
  currentStreak: number;
  completedCount: number;
  totalCount: number;
  nextLevel: GameLevelConfig | null;
}

interface LevelResultScreenProps {
  locale: AppLocale;
  summary: LevelResultSummary;
  currentLives: number;
  gameTitleById: Record<MiniGameId, string>;
  isDailySession: boolean;
  dailyInfo?: DailyResultInfo;
  nextLevelInGame: GameLevelConfig | null;
  onStartLevel: (level: GameLevelConfig, dailyMode: boolean) => void | Promise<void>;
  onBackToLevels: (gameId: MiniGameId) => void | Promise<void>;
  onGoHome: () => void;
}

export function LevelResultScreen({
  locale,
  summary,
  currentLives,
  gameTitleById,
  isDailySession,
  dailyInfo,
  nextLevelInGame,
  onStartLevel,
  onBackToLevels,
  onGoHome,
}: LevelResultScreenProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);
  const [showingTransitionAd, setShowingTransitionAd] = useState(false);

  const starsInfo = useMemo(
    () => getStarTargetsForLevel(summary.level),
    [summary.level]
  );

  const metricsList = useMemo(
    () => buildLevelResultMetrics(summary.level, summary.metrics, t),
    [summary.level, summary.metrics, t]
  );

  const canAdvanceInNormalLevels =
    !isDailySession && nextLevelInGame !== null && summary.earnedStars >= 1;

  const runWithTransitionGuard = async (action: () => void | Promise<void>) => {
    if (showingTransitionAd) return;
    setShowingTransitionAd(true);
    try {
      await action();
    } finally {
      setShowingTransitionAd(false);
    }
  };

  return (
    <section
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        flex: 1,
        justifyContent: 'center',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            fontSize: '0.82rem',
            fontWeight: 700,
            color: '#38bdf8',
            marginBottom: '4px',
          }}
        >
          {gameTitleById[summary.level.gameId]} •{' '}
          {formatText(t.levelLabel, {
            level: summary.level.levelNumber,
          })}
        </div>

        <div
          style={{
            fontSize: '1.8rem',
            letterSpacing: '4px',
            color: '#fbbf24',
          }}
        >
          {'★'.repeat(summary.earnedStars)}
          {'☆'.repeat(3 - summary.earnedStars)}
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          {formatText(t.levelBestStars ?? 'Рекорд за нивото: {best}/3 ★', {
            best: summary.bestStars,
          })}
        </div>

        {summary.lostLife && (
          <div
            style={{
              marginTop: '6px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#f87171',
            }}
          >
            {formatText(t.lostLifeNotice, {
              lives: currentLives,
              max: MAX_LIVES,
            })}
          </div>
        )}
      </div>

      {isDailySession && dailyInfo && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: dailyInfo.completedToday
              ? 'rgba(52, 211, 153, 0.12)'
              : 'rgba(251, 146, 60, 0.1)',
            border: dailyInfo.completedToday
              ? '1px solid rgba(52, 211, 153, 0.35)'
              : '1px solid rgba(251, 146, 60, 0.3)',
            fontSize: '0.82rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>
            {dailyInfo.completedToday
              ? t.dailyCompletedBanner
              : formatText(t.dailyProgressLabel, {
                  completed: dailyInfo.completedCount,
                  total: dailyInfo.totalCount,
                })}
          </span>
          <strong style={{ color: '#fb923c' }}>
            🔥 {dailyInfo.currentStreak}
          </strong>
        </div>
      )}

      {metricsList.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${metricsList.length}, minmax(0, 1fr))`,
            gap: '8px',
          }}
        >
          {metricsList.map((m) => (
            <div
              key={m.label}
              style={{
                padding: '10px',
                borderRadius: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                {m.label}
              </div>
              <div
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: m.accent,
                }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {starsInfo && (
        <div
          style={{
            fontSize: '0.75rem',
            color: '#94a3b8',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <span>★ {starsInfo.oneStar}</span>
          <span>★★ {starsInfo.twoStars}</span>
          <span>★★★ {starsInfo.threeStars}</span>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginTop: '4px',
        }}
      >
        {isDailySession && dailyInfo?.nextLevel && (
          <button
            type="button"
            className="btn-primary"
            disabled={showingTransitionAd}
            onClick={() =>
              void runWithTransitionGuard(() =>
                onStartLevel(dailyInfo.nextLevel!, true)
              )
            }
          >
            {formatText(t.dailyNextLevelCta, {
              game: gameTitleById[dailyInfo.nextLevel.gameId],
            })}
          </button>
        )}

        {canAdvanceInNormalLevels && nextLevelInGame && (
          <button
            type="button"
            className="btn-primary"
            disabled={showingTransitionAd}
            onClick={() =>
              void runWithTransitionGuard(() =>
                onStartLevel(nextLevelInGame, false)
              )
            }
          >
            {showingTransitionAd
              ? t.loadingAdLabel
              : formatText(t.nextLevelCta ?? 'Следващо ниво ({level})', {
                  level: nextLevelInGame.levelNumber,
                })}
          </button>
        )}

        <button
          type="button"
          disabled={showingTransitionAd}
          onClick={() =>
            void runWithTransitionGuard(() =>
              onStartLevel(summary.level, isDailySession)
            )
          }
          style={{
            background: 'rgba(30, 41, 59, 0.85)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            color: '#e2e8f0',
            borderRadius: '12px',
            padding: '11px 14px',
            fontWeight: 700,
            cursor: showingTransitionAd ? 'not-allowed' : 'pointer',
          }}
        >
          {t.playAgain ?? 'Играй отново'}
        </button>

        <button
          type="button"
          disabled={showingTransitionAd}
          onClick={() => {
            if (isDailySession) {
              onGoHome();
            } else {
              void runWithTransitionGuard(() =>
                onBackToLevels(summary.level.gameId)
              );
            }
          }}
          style={{
            background: 'transparent',
            border: '1px solid rgba(148, 163, 184, 0.18)',
            color: '#94a3b8',
            borderRadius: '12px',
            padding: '10px 14px',
            fontWeight: 600,
            cursor: showingTransitionAd ? 'not-allowed' : 'pointer',
          }}
        >
          {isDailySession
            ? t.homeButton
            : showingTransitionAd
              ? t.loadingAdLabel
              : (t.backToLevels ?? 'Към нивата')}
        </button>

        {!isDailySession && (
          <button
            type="button"
            disabled={showingTransitionAd}
            onClick={onGoHome}
            style={{
              background: 'transparent',
              border: '1px solid rgba(148, 163, 184, 0.14)',
              color: '#64748b',
              borderRadius: '12px',
              padding: '9px 14px',
              fontSize: '0.86rem',
              fontWeight: 600,
              cursor: showingTransitionAd ? 'not-allowed' : 'pointer',
            }}
          >
            {t.homeButton}
          </button>
        )}
      </div>
    </section>
  );
}