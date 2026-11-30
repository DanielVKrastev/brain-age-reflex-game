import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { MathBlitzGame } from './components/games/MathBlitzGame';
import { MemoryGame } from './components/games/MemoryGame';
import { NumberHuntGame } from './components/games/NumberHuntGame';
import { ReactionGame } from './components/games/ReactionGame';
import { StroopGame } from './components/games/StroopGame';
import { HelpModal, type HelpContextKey } from './components/HelpModal';
import { LevelsScreen } from './components/LevelsScreen';
import { ReportIssueModal } from './components/ReportIssueModal';
import { ResultCard } from './components/ResultCard';
import {
  evaluateStarsForLevel,
  GAME_LEVELS,
  getLevelsForGame,
  getStarTargetsForLevel,
} from './data/levelsConfig';
import {
  formatText,
  getIssueReportTranslations,
  getTranslations,
  SUPPORTED_LOCALES,
  type AppLocale,
} from './i18n/translations';
import type {
  GameStage,
  MathBlitzMetrics,
  MemoryMetrics,
  NumberHuntMetrics,
  ReactionMetrics,
  SessionHistoryEntry,
  SessionMetrics,
  StroopMetrics,
} from './types/game';
import type {
  AnyMiniGameMetrics,
  GameLevelConfig,
  LevelsProgressMap,
  MiniGameId,
  StarRating,
} from './types/levels';
import {
  appendSessionHistory,
  clearSessionHistory,
  formatHistoryDate,
  loadSessionHistory,
} from './utils/historyStorage';
import {
  loadLevelsProgress,
  recordLevelResult,
} from './utils/levelsStorage';
import { loadSavedLocale, saveLocale } from './utils/localeStorage';
import { calculateSessionResult } from './utils/scoring';

const SUPPORT_EMAIL =
  (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim() ||
  'support@krastevdev.com';

interface PartialSessionMetrics {
  reaction?: ReactionMetrics;
  memory?: MemoryMetrics;
  numberHunt?: NumberHuntMetrics;
  stroop?: StroopMetrics;
  mathBlitz?: MathBlitzMetrics;
}

type AppView =
  | GameStage
  | 'levels-hub'
  | 'level-play'
  | 'level-result';

interface CompletedLevelSummary {
  level: GameLevelConfig;
  earnedStars: StarRating;
  bestStars: StarRating;
  metrics: AnyMiniGameMetrics;
}

interface LevelResultMetricItem {
  label: string;
  value: string;
  accent: string;
}

const GAME_STAGES: GameStage[] = [
  'reaction',
  'memory',
  'number-hunt',
  'stroop',
  'math-blitz',
];

function mapViewToHelpContext(
  view: AppView,
  activeLevel: GameLevelConfig | null
): HelpContextKey {
  if (view === 'level-play' && activeLevel) {
    return activeLevel.gameId;
  }

  switch (view) {
    case 'reaction':
      return 'reaction';
    case 'memory':
      return 'memory';
    case 'number-hunt':
      return 'number-hunt';
    case 'stroop':
      return 'stroop';
    case 'math-blitz':
      return 'math-blitz';
    default:
      return 'home';
  }
}

function getNumericField(obj: unknown, keys: string[]): number | null {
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

function formatMsAsSeconds(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '0.00 s';
  return `${(ms / 1000).toFixed(2)} s`;
}

function formatRatioAsPercent(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return '0%';
  const normalized = ratio > 1 ? ratio : ratio * 100;
  return `${Math.round(normalized)}%`;
}

type Translations = ReturnType<typeof getTranslations>;

function buildLevelResultMetrics(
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

  // math-blitz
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

export function App() {
  const [view, setView] = useState<AppView>('welcome');
  const [sessionId, setSessionId] = useState<number>(0);
  const [metrics, setMetrics] = useState<PartialSessionMetrics>({});
  const [history, setHistory] = useState<SessionHistoryEntry[]>(() =>
    loadSessionHistory()
  );
  const [locale, setLocale] = useState<AppLocale>(() => loadSavedLocale());
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [reportOpen, setReportOpen] = useState<boolean>(false);

  // Състояние за режима с нива по игри
  const [levelsProgress, setLevelsProgress] = useState<LevelsProgressMap>(() =>
    loadLevelsProgress()
  );
  const [selectedLevelsGame, setSelectedLevelsGame] =
    useState<MiniGameId | null>(null);
  const [activeLevel, setActiveLevel] = useState<GameLevelConfig | null>(null);
  const [levelAttemptId, setLevelAttemptId] = useState<number>(0);
  const [levelSummary, setLevelSummary] =
    useState<CompletedLevelSummary | null>(null);

  const t = useMemo(() => getTranslations(locale), [locale]);
  const rt = useMemo(() => getIssueReportTranslations(locale), [locale]);
  const helpContext = useMemo(
    () => mapViewToHelpContext(view, activeLevel),
    [view, activeLevel]
  );

  // For Home button
  const goToWelcome = useCallback(() => {
    setReportOpen(false);
    setHelpOpen(false);
    setSelectedLevelsGame(null);
    setActiveLevel(null);
    setLevelSummary(null);
    setMetrics({});
    setView('welcome');
  }, []);

  // Handle step-by-step back navigation across game views
  const handleBackNavigation = useCallback(
    (canGoBack = true) => {
      if (reportOpen) {
        setReportOpen(false);
        return;
      }

      if (helpOpen) {
        setHelpOpen(false);
        return;
      }

      if (view === 'welcome') {
        if (!canGoBack && Capacitor.isNativePlatform()) {
          void CapacitorApp.exitApp();
        }
        return;
      }

      if (view === 'level-play' || view === 'level-result') {
        setLevelSummary(null);
        setView('levels-hub');
        return;
      }

      if (view === 'levels-hub' && selectedLevelsGame) {
        setSelectedLevelsGame(null);
        return;
      }

      // For GAME_STAGES and the other screens -> go directly to welcome
      setMetrics({});
      setView('welcome');
    },
    [view, helpOpen, reportOpen, selectedLevelsGame]
  );

  const backHandlerRef = useRef<(canGoBack?: boolean) => void>(() => { });

  useEffect(() => {
    backHandlerRef.current = handleBackNavigation;
    if (!Capacitor.isNativePlatform()) return;

    let cancelled = false;
    let listenerHandle: { remove: () => Promise<void> } | undefined;

    // Register hardware back listener once and invoke the latest handler
    const registerBackListener = async () => {
      const handle = await CapacitorApp.addListener(
        'backButton',
        ({ canGoBack }) => {
          backHandlerRef.current(canGoBack);
        }
      );

      if (cancelled) {
        await handle.remove();
        return;
      }

      listenerHandle = handle;
    };

    void registerBackListener();

    return () => {
      cancelled = true;
      if (listenerHandle) {
        void listenerHandle.remove();
      }
    };
  }, [handleBackNavigation]);

  const handleLocaleChange = (nextLocale: AppLocale) => {
    setLocale(nextLocale);
    saveLocale(nextLocale);
  };

  // --- Stream: Brain Age Test ---
  const startNewSession = () => {
    setHelpOpen(false);
    setReportOpen(false);
    setActiveLevel(null);
    setLevelSummary(null);
    setMetrics({});
    setSessionId((prev) => prev + 1);
    setView('reaction');
  };

  const handleReactionComplete = (reaction: ReactionMetrics) => {
    setMetrics((prev) => ({ ...prev, reaction }));
    setView('memory');
  };

  const handleMemoryComplete = (memory: MemoryMetrics) => {
    setMetrics((prev) => ({ ...prev, memory }));
    setView('number-hunt');
  };

  const handleNumberHuntComplete = (numberHunt: NumberHuntMetrics) => {
    setMetrics((prev) => ({ ...prev, numberHunt }));
    setView('stroop');
  };

  const handleStroopComplete = (stroop: StroopMetrics) => {
    setMetrics((prev) => ({ ...prev, stroop }));
    setView('math-blitz');
  };

  const handleMathBlitzComplete = (mathBlitz: MathBlitzMetrics) => {
    const nextMetrics: PartialSessionMetrics = { ...metrics, mathBlitz };
    setMetrics(nextMetrics);

    if (
      nextMetrics.reaction &&
      nextMetrics.memory &&
      nextMetrics.numberHunt &&
      nextMetrics.stroop
    ) {
      const fullSession: SessionMetrics = {
        reaction: nextMetrics.reaction,
        memory: nextMetrics.memory,
        numberHunt: nextMetrics.numberHunt,
        stroop: nextMetrics.stroop,
        mathBlitz,
      };
      const calculated = calculateSessionResult(fullSession);
      const updatedHistory = appendSessionHistory(calculated);
      setHistory(updatedHistory);
    }

    setView('result');
  };

  // --- Stream: Levels in games ---
  const openLevelsHub = (gameId: MiniGameId | null = null) => {
    setHelpOpen(false);
    setReportOpen(false);
    setSelectedLevelsGame(gameId);
    setView('levels-hub');
  };

  const startLevel = (level: GameLevelConfig) => {
    setHelpOpen(false);
    setReportOpen(false);
    setSelectedLevelsGame(level.gameId);
    setActiveLevel(level);
    setLevelSummary(null);
    setLevelAttemptId((prev) => prev + 1);
    setView('level-play');
  };

  const handleLevelComplete = (gameMetrics: AnyMiniGameMetrics) => {
    if (!activeLevel) return;

    const earnedStars = evaluateStarsForLevel(activeLevel, gameMetrics);
    const { updatedProgress, bestStars } = recordLevelResult(
      levelsProgress,
      activeLevel.id,
      earnedStars
    );

    setLevelsProgress(updatedProgress);
    setLevelSummary({
      level: activeLevel,
      earnedStars,
      bestStars,
      metrics: gameMetrics,
    });
    setView('level-result');
  };

  const nextLevelInGame: GameLevelConfig | null = useMemo(() => {
    if (!levelSummary) return null;
    const levels = getLevelsForGame(levelSummary.level.gameId);
    return (
      levels.find(
        (item) => item.levelNumber === levelSummary.level.levelNumber + 1
      ) ?? null
    );
  }, [levelSummary]);

  const handleClearHistory = () => {
    clearSessionHistory();
    setHistory([]);
  };

  const completedSession: SessionMetrics | null = useMemo(() => {
    if (
      !metrics.reaction ||
      !metrics.memory ||
      !metrics.numberHunt ||
      !metrics.stroop ||
      !metrics.mathBlitz
    ) {
      return null;
    }

    return {
      reaction: metrics.reaction,
      memory: metrics.memory,
      numberHunt: metrics.numberHunt,
      stroop: metrics.stroop,
      mathBlitz: metrics.mathBlitz,
    };
  }, [metrics]);

  const scores = useMemo(() => {
    if (!completedSession) return null;
    return calculateSessionResult(completedSession);
  }, [completedSession]);

  const bestBrainAge = useMemo(() => {
    if (history.length === 0) return null;
    return Math.min(...history.map((item) => item.brainAge));
  }, [history]);

  const currentGameIndex = GAME_STAGES.indexOf(view as GameStage);
  const showProgressBar = currentGameIndex !== -1;

  const gameTitleById: Record<MiniGameId, string> = {
    reaction: t.reactionTitle,
    memory: t.memoryTitle,
    'number-hunt': t.numberHuntTitle,
    stroop: t.stroopTitle,
    'math-blitz': t.mathBlitzTitle,
  };

  const activeLevelStarsInfo = useMemo(
    () => (activeLevel ? getStarTargetsForLevel(activeLevel) : null),
    [activeLevel]
  );

  const completedLevelStarsInfo = useMemo(
    () => (levelSummary ? getStarTargetsForLevel(levelSummary.level) : null),
    [levelSummary]
  );

  const resultMetricsList = useMemo(
    () =>
      levelSummary
        ? buildLevelResultMetrics(levelSummary.level, levelSummary.metrics, t)
        : [],
    [levelSummary, t]
  );

  const totalStarsSummary = useMemo(() => {
    const maxStars = GAME_LEVELS.length * 3;
    const earnedStars = GAME_LEVELS.reduce((sum, level) => {
      const entry = levelsProgress[level.id];
      const best = typeof entry === 'number' ? entry : entry?.stars ?? 0;
      return sum + best;
    }, 0);

    return { earnedStars, maxStars };
  }, [levelsProgress]);

  return (
    <div className="app-shell">
      <main className="phone-frame">
        <header
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            marginBottom: '14px',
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
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    fontSize: 'clamp(0.92rem, 3.8vw, 1.05rem)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.appTitle}
                </span>


              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => openLevelsHub(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '4px 7px',
                  borderRadius: '999px',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  backgroundColor: 'rgba(251, 191, 36, 0.12)',
                  color: '#fbbf24',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <span>★</span>
                <span>
                  {totalStarsSummary.earnedStars}/{totalStarsSummary.maxStars}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                aria-label={rt.reportIssueButton}
                title={rt.reportIssueButton}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  backgroundColor: '#172033',
                  color: '#fbbf24',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                !
              </button>

              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                aria-label={t.helpButtonLabel}
                title={t.helpButtonLabel}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  backgroundColor: '#172033',
                  color: '#38bdf8',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ?
              </button>

              {view === 'welcome' ? (
                <div
                  style={{
                    position: 'relative',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '32px',
                    padding: '0 8px',
                    borderRadius: '10px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    backgroundColor: '#172033',
                    color: '#e2e8f0',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    gap: '3px',
                    flexShrink: 0,
                  }}
                >
                  <span>{locale.toUpperCase()}</span>
                  <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>▾</span>

                  <select
                    aria-label="Language"
                    value={locale}
                    onChange={(e) => handleLocaleChange(e.target.value as AppLocale)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                    }}
                  >
                    {SUPPORTED_LOCALES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => goToWelcome()}
                  title={t.homeButton}
                  aria-label={t.homeButton}
                  style={{
                    width: '32px',
                    height: '32px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#172033',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#cbd5e1',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {showProgressBar && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '6px',
              }}
            >
              {[0, 1, 2, 3, 4].map((stepIndex) => (
                <div
                  key={stepIndex}
                  style={{
                    height: '5px',
                    borderRadius: '999px',
                    backgroundColor:
                      stepIndex <= currentGameIndex
                        ? '#38bdf8'
                        : 'rgba(148, 163, 184, 0.18)',
                    transition: 'background-color 0.2s ease',
                  }}
                />
              ))}
            </div>
          )}

          {view === 'level-play' && activeLevel && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.82rem',
                color: '#38bdf8',
                fontWeight: 700,
              }}
            >
              <span>{gameTitleById[activeLevel.gameId]}</span>
              <span>
                {formatText(t.levelLabel, { level: activeLevel.levelNumber })}
              </span>
            </div>
          )}
        </header>

        {view === 'welcome' && (
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              flex: 1,
              justifyContent: 'center',
            }}
          >
            <div
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <span
                style={{ color: '#38bdf8', fontWeight: 700, fontSize: '0.85rem' }}
              >
                {t.badgeFiveGames}
              </span>
              <h1 style={{ margin: 0, fontSize: '1.75rem', lineHeight: 1.15 }}>
                {t.heroHeading}
              </h1>
              <p
                style={{
                  margin: 0,
                  color: '#94a3b8',
                  lineHeight: 1.5,
                  fontSize: '0.94rem',
                }}
              >
                {t.heroDescription}
              </p>
            </div>

            {history.length > 0 && bestBrainAge !== null && (
              <div
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  padding: '12px 14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                    {t.bestRecord}:{' '}
                    <strong style={{ color: '#34d399' }}>
                      {bestBrainAge} {t.yearsShort}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {t.clearHistory}
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  {history.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.84rem',
                        paddingTop: '6px',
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
              </div>
            )}

            <button
              type="button"
              className="btn-primary"
              onClick={startNewSession}
            >
              {t.startTest}
            </button>

            <button
              type="button"
              onClick={() => openLevelsHub(null)}
              style={{
                background: 'rgba(30, 41, 59, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#e2e8f0',
                borderRadius: '14px',
                padding: '13px 16px',
                fontSize: '0.96rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t.levelsModeButton}
            </button>
          </section>
        )}

        {/* --- Mode: Brain Age Test --- */}
        {view === 'reaction' && (
          <ReactionGame
            key={`reaction-${sessionId}`}
            onComplete={handleReactionComplete}
            locale={locale}
          />
        )}

        {view === 'memory' && (
          <MemoryGame
            key={`memory-${sessionId}`}
            onComplete={handleMemoryComplete}
            locale={locale}
          />
        )}

        {view === 'number-hunt' && (
          <NumberHuntGame
            key={`number-hunt-${sessionId}`}
            onComplete={handleNumberHuntComplete}
            locale={locale}
          />
        )}

        {view === 'stroop' && (
          <StroopGame
            key={`stroop-${sessionId}`}
            onComplete={handleStroopComplete}
            locale={locale}
          />
        )}

        {view === 'math-blitz' && (
          <MathBlitzGame
            key={`math-blitz-${sessionId}`}
            onComplete={handleMathBlitzComplete}
            locale={locale}
          />
        )}

        {view === 'result' && scores && completedSession && (
          <ResultCard
            locale={locale}
            scores={scores}
            metrics={completedSession}
            history={history}
            onPlayAgain={startNewSession}
          />
        )}

        {/* --- Mode: Levels games --- */}
        {view === 'levels-hub' && (
          <LevelsScreen
            locale={locale}
            progress={levelsProgress}
            initialGameId={selectedLevelsGame}
            onSelectGame={setSelectedLevelsGame}
            onSelectLevel={startLevel}
            onBackHome={() => {
              setSelectedLevelsGame(null);
              setMetrics({});
              setView('welcome');
            }}
          />
        )}

        {view === 'level-play' && activeLevel && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              flex: 1,
            }}
          >
            {activeLevelStarsInfo && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '8px 10px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                  fontSize: '0.76rem',
                }}
              >
                <span>
                  <strong style={{ color: '#fbbf24' }}>★</strong>{' '}
                  {activeLevelStarsInfo.oneStar}
                </span>
                <span>
                  <strong style={{ color: '#fbbf24' }}>★★</strong>{' '}
                  {activeLevelStarsInfo.twoStars}
                </span>
                <span>
                  <strong style={{ color: '#fbbf24' }}>★★★</strong>{' '}
                  {activeLevelStarsInfo.threeStars}
                </span>
              </div>
            )}

            {activeLevel.gameId === 'reaction' && (
              <ReactionGame
                key={`lvl-${activeLevel.id}-${levelAttemptId}`}
                onComplete={handleLevelComplete}
                locale={locale}
                totalRounds={activeLevel.params.rounds}
              />
            )}

            {activeLevel.gameId === 'memory' && (
              <MemoryGame
                key={`lvl-${activeLevel.id}-${levelAttemptId}`}
                onComplete={handleLevelComplete}
                locale={locale}
                totalRounds={activeLevel.params.rounds}
                previewMs={activeLevel.params.previewMs}
              />
            )}

            {activeLevel.gameId === 'number-hunt' && (
              <NumberHuntGame
                key={`lvl-${activeLevel.id}-${levelAttemptId}`}
                onComplete={handleLevelComplete}
                locale={locale}
                gridSize={activeLevel.params.gridSize}
              />
            )}

            {activeLevel.gameId === 'stroop' && (
              <StroopGame
                key={`lvl-${activeLevel.id}-${levelAttemptId}`}
                onComplete={handleLevelComplete}
                locale={locale}
                totalRounds={activeLevel.params.rounds}
                conflictRatio={activeLevel.params.conflictRatio}
              />
            )}

            {activeLevel.gameId === 'math-blitz' && (
              <MathBlitzGame
                key={`lvl-${activeLevel.id}-${levelAttemptId}`}
                onComplete={handleLevelComplete}
                locale={locale}
                totalRounds={activeLevel.params.rounds}
              />
            )}
          </div>
        )}

        {view === 'level-result' && levelSummary && (
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              flex: 1,
              justifyContent: 'center',
            }}
          >
            {completedLevelStarsInfo && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '8px 10px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                  fontSize: '0.76rem',
                }}
              >
                <span>
                  <strong style={{ color: '#fbbf24' }}>★</strong>{' '}
                  {completedLevelStarsInfo.oneStar}
                </span>
                <span>
                  <strong style={{ color: '#fbbf24' }}>★★</strong>{' '}
                  {completedLevelStarsInfo.twoStars}
                </span>
                <span>
                  <strong style={{ color: '#fbbf24' }}>★★★</strong>{' '}
                  {completedLevelStarsInfo.threeStars}
                </span>
              </div>
            )}

            <div
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '12px',
                padding: '22px 18px',
              }}
            >
              <span
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: '#38bdf8',
                }}
              >
                {gameTitleById[levelSummary.level.gameId]} •{' '}
                {formatText(t.levelLabel, {
                  level: levelSummary.level.levelNumber,
                })}
              </span>

              <h2 style={{ margin: 0, fontSize: '1.45rem' }}>
                {levelSummary.earnedStars >= 1
                  ? t.levelCompletedTitle
                  : t.levelFailedTitle}
              </h2>

              <div
                style={{
                  fontSize: '2.2rem',
                  letterSpacing: '0.14em',
                  color: '#fbbf24',
                  fontWeight: 800,
                }}
              >
                {'★'.repeat(levelSummary.earnedStars)}
                {'☆'.repeat(3 - levelSummary.earnedStars)}
              </div>

              {resultMetricsList.length > 0 && (
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-around',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(15, 23, 42, 0.55)',
                    fontSize: '0.9rem',
                  }}
                >
                  {resultMetricsList.map((metricItem) => (
                    <span key={metricItem.label}>
                      {metricItem.label}:{' '}
                      <strong style={{ color: metricItem.accent }}>
                        {metricItem.value}
                      </strong>
                    </span>
                  ))}
                </div>
              )}

              {levelSummary.earnedStars === 0 && (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.86rem',
                    color: '#94a3b8',
                    lineHeight: 1.4,
                  }}
                >
                  {t.levelEarnStarHint}
                </p>
              )}
            </div>

            {levelSummary.bestStars >= 1 && nextLevelInGame && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => startLevel(nextLevelInGame)}
              >
                {t.levelNextButton}
              </button>
            )}

            <button
              type="button"
              className={
                levelSummary.bestStars >= 1 && nextLevelInGame
                  ? undefined
                  : 'btn-primary'
              }
              onClick={() => startLevel(levelSummary.level)}
              style={
                levelSummary.bestStars >= 1 && nextLevelInGame
                  ? {
                    background: 'rgba(30, 41, 59, 0.85)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#e2e8f0',
                    borderRadius: '14px',
                    padding: '13px 16px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }
                  : undefined
              }
            >
              {t.levelRetryButton}
            </button>

            <button
              type="button"
              onClick={() => openLevelsHub(levelSummary.level.gameId)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: '#cbd5e1',
                borderRadius: '14px',
                padding: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {t.levelBackToListButton}
            </button>
          </section>
        )}

        <ReportIssueModal
          open={reportOpen}
          locale={locale}
          view={view}
          selectedGame={selectedLevelsGame}
          activeLevel={activeLevel}
          supportEmail={SUPPORT_EMAIL}
          onClose={() => setReportOpen(false)}
        />

        <HelpModal
          open={helpOpen}
          locale={locale}
          context={helpContext}
          onClose={() => setHelpOpen(false)}
        />
      </main>
    </div>
  );
}

export default App;