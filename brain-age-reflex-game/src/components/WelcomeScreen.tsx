import { useMemo } from 'react';
import { formatText, getTranslations, type AppLocale } from '../i18n/translations';
import type { SessionHistoryEntry } from '../types/game';
import type { GameLevelConfig, MiniGameId } from '../types/levels';
import type { DailyChallengeRecord } from '../utils/dailyChallenge';
import { formatHistoryDate } from '../utils/historyStorage';

interface DailyProgressSummary {
  earnedStars: number;
  maxStars: number;
  completedCount: number;
  totalCount: number;
}

interface WelcomeScreenProps {
  locale: AppLocale;
  history: SessionHistoryEntry[];
  bestBrainAge: number | null;
  dailyLevels: GameLevelConfig[];
  dailyRecord: DailyChallengeRecord;
  dailyProgressSummary: DailyProgressSummary;
  gameTitleById: Record<MiniGameId, string>;
  onStartSession: () => void;
  onOpenLevelsHub: () => void;
  onClearHistory: () => void;
  onStartDailyChallenge: () => void;
}

export function WelcomeScreen({
  locale,
  history,
  bestBrainAge,
  dailyLevels,
  dailyRecord,
  dailyProgressSummary,
  gameTitleById,
  onStartSession,
  onOpenLevelsHub,
  onClearHistory,
  onStartDailyChallenge,
}: WelcomeScreenProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          margin: 'auto 0',
        }}
      >
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '13px 15px',
          }}
        >
          <span
            style={{ color: '#38bdf8', fontWeight: 700, fontSize: '0.78rem' }}
          >
            {t.badgeFiveGames}
          </span>
          <h1 style={{ margin: 0, fontSize: '1.55rem', lineHeight: 1.15 }}>
            {t.heroHeading}
          </h1>
          <p
            style={{
              margin: 0,
              color: '#94a3b8',
              lineHeight: 1.45,
              fontSize: '0.88rem',
            }}
          >
            {t.heroDescription}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '6px',
          }}
        >
          <button
            type="button"
            className="btn-primary"
            onClick={onStartSession}
          >
            {t.startTest}
          </button>

          <button
            type="button"
            onClick={onOpenLevelsHub}
            style={{
              background: 'rgba(30, 41, 59, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#e2e8f0',
              borderRadius: '14px',
              padding: '11px 14px',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t.levelsModeButton}
          </button>
        </div>

        {history.length > 0 && bestBrainAge !== null && (
          <div
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              padding: '10px 12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                {t.bestRecord}:{' '}
                <strong style={{ color: '#34d399' }}>
                  {bestBrainAge} {t.yearsShort}
                </strong>
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {t.clearHistory}
              </button>
            </div>

            {history.slice(0, 3).map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                  paddingTop: '5px',
                  borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                }}
              >
                <span style={{ color: '#cbd5e1' }}>
                  {formatHistoryDate(item.playedAt, locale)}
                </span>
                <span>
                  <strong style={{ color: '#38bdf8' }}>
                    {item.brainAge} {t.yearsShort}
                  </strong>{' '}
                  <span style={{ color: '#94a3b8' }}>
                    ({item.overallScore}/100)
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {dailyLevels.length > 0 && (
        <div
          className="card"
          style={{
            marginTop: 'auto',
            padding: '12px 14px',
            border: dailyRecord.completedToday
              ? '1px solid rgba(52, 211, 153, 0.35)'
              : '1px solid rgba(251, 146, 60, 0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span
                style={{
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  color: '#f8fafc',
                }}
              >
                {t.dailyChallengeTitle}
              </span>
              <span
                title={t.dailyStreakTitle}
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  padding: '2px 7px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(251, 146, 60, 0.15)',
                  color: '#fb923c',
                }}
              >
                🔥 {dailyRecord.currentStreak}
              </span>
            </div>

            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                color: '#fbbf24',
              }}
            >
              ★ {dailyProgressSummary.earnedStars}/
              {dailyProgressSummary.maxStars}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${dailyLevels.length}, minmax(0, 1fr))`,
              gap: '6px',
            }}
          >
            {dailyLevels.map((lvl, idx) => {
              const stars = dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0;
              const passed = stars >= 1;
              return (
                <div
                  key={lvl.id}
                  style={{
                    padding: '7px 8px',
                    borderRadius: '10px',
                    backgroundColor: passed
                      ? 'rgba(52, 211, 153, 0.1)'
                      : 'rgba(15, 23, 42, 0.65)',
                    border: passed
                      ? '1px solid rgba(52, 211, 153, 0.3)'
                      : '1px solid rgba(148, 163, 184, 0.16)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: '#cbd5e1',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {idx + 1}. {gameTitleById[lvl.gameId]}
                  </span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      color: passed ? '#34d399' : '#94a3b8',
                    }}
                  >
                    {passed
                      ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`
                      : formatText(t.dailyLevelShort, {
                          level: lvl.levelNumber,
                        })}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onStartDailyChallenge}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '11px',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 800,
              fontSize: '0.84rem',
              backgroundColor: dailyRecord.completedToday
                ? '#10b981'
                : '#f97316',
              color: '#081018',
            }}
          >
            {dailyRecord.completedToday
              ? t.dailyCompletedCta
              : dailyProgressSummary.completedCount > 0
                ? formatText(t.dailyContinueCta, {
                    completed: dailyProgressSummary.completedCount,
                    total: dailyProgressSummary.totalCount,
                  })
                : t.dailyStartCta}
          </button>
        </div>
      )}
    </section>
  );
}