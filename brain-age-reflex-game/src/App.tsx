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
import {
  deductOneLifeOnFail,
  formatCountdown,
  getMsUntilNextLife,
  grantOneLifeFromAd,
  loadLivesState,
  MAX_LIVES,
  saveLivesState,
  showRewardedAdForLife,
  syncLivesWithTime,
  type LivesState,
} from './utils/lives';
import { loadSavedLocale, saveLocale } from './utils/localeStorage';
import { calculateSessionResult } from './utils/scoring';
import {
  getDailyChallengeLevels,
  loadDailyChallengeRecord,
  recordDailyLevelResult,
  type DailyChallengeRecord,
} from './utils/dailyChallenge';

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
  lostLife?: boolean;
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
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [reportOpen, setReportOpen] = useState<boolean>(false);

  // Състояние за животите
  const [livesState, setLivesState] = useState<LivesState>(() =>
    loadLivesState()
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [noLivesModalOpen, setNoLivesModalOpen] = useState<boolean>(false);
  const [watchingAd, setWatchingAd] = useState<boolean>(false);
  const [pendingActionAfterLife, setPendingActionAfterLife] = useState<
    (() => void) | null
  >(null);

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

  const [dailyRecord, setDailyRecord] = useState<DailyChallengeRecord>(() =>
    loadDailyChallengeRecord()
  );
  const [isDailySession, setIsDailySession] = useState(false);

  const t = useMemo(() => getTranslations(locale), [locale]);
  const rt = useMemo(() => getIssueReportTranslations(locale), [locale]);
  const helpContext = useMemo(
    () => mapViewToHelpContext(view, activeLevel),
    [view, activeLevel]
  );


  useEffect(() => {
    saveLivesState(livesState);
  }, [livesState]);

  const syncLivesNow = useCallback(() => {
    const current = Date.now();
    setNowTick(current);
    setLivesState((prev) => syncLivesWithTime(prev, current));
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncLivesNow();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [syncLivesNow]);

  useEffect(() => {
    if (livesState.lives >= MAX_LIVES) return;

    const timerId = window.setInterval(() => {
      const current = Date.now();
      setNowTick(current);
      setLivesState((prev) => syncLivesWithTime(prev, current));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [livesState.lives]);

  const msUntilNextLife = useMemo(
    () => getMsUntilNextLife(livesState, nowTick),
    [livesState, nowTick]
  );

  const openNoLivesModal = useCallback((afterRestore?: () => void) => {
    const current = Date.now();
    setNowTick(current);
    setLivesState((prev) => syncLivesWithTime(prev, current));
    setPendingActionAfterLife(() => afterRestore ?? null);
    setNoLivesModalOpen(true);
  }, []);

  const handleWatchRewardedAd = useCallback(async () => {
    if (watchingAd) return;
    setWatchingAd(true);
    try {
      const rewarded = await showRewardedAdForLife();
      if (rewarded) {
        const current = Date.now();
        setNowTick(current);
        setLivesState((prev) => grantOneLifeFromAd(prev, current));
        setNoLivesModalOpen(false);
        const actionToRun = pendingActionAfterLife;
        setPendingActionAfterLife(null);
        if (actionToRun) {
          actionToRun();
        }
      }
    } finally {
      setWatchingAd(false);
    }
  }, [watchingAd, pendingActionAfterLife]);

  const goToWelcome = useCallback(() => {
    setReportOpen(false);
    setSettingsOpen(false);
    setHelpOpen(false);
    setNoLivesModalOpen(false);
    setIsDailySession(false);
    setSelectedLevelsGame(null);
    setActiveLevel(null);
    setLevelSummary(null);
    setMetrics({});
    setView('welcome');
  }, []);

  const handleBackNavigation = useCallback(
    (canGoBack = true) => {
      if (noLivesModalOpen) {
        if (!watchingAd) {
          setNoLivesModalOpen(false);
          setPendingActionAfterLife(null);
        }
        return;
      }

      if (reportOpen) {
        setReportOpen(false);
        return;
      }

      if (settingsOpen) {
        setSettingsOpen(false);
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
        if (isDailySession) {
          setIsDailySession(false);
          setActiveLevel(null);
          setView('welcome');
          return;
        }
        setView('levels-hub');
        return;
      }

      if (view === 'levels-hub' && selectedLevelsGame) {
        setSelectedLevelsGame(null);
        return;
      }

      setIsDailySession(false);
      setMetrics({});
      setView('welcome');
    },
    [
      view,
      helpOpen,
      settingsOpen,
      reportOpen,
      noLivesModalOpen,
      watchingAd,
      selectedLevelsGame,
      isDailySession,
    ]
  );

  const backHandlerRef = useRef<(canGoBack?: boolean) => void>(() => {});

  useEffect(() => {
    backHandlerRef.current = handleBackNavigation;
    if (!Capacitor.isNativePlatform()) return;

    let cancelled = false;
    let listenerHandle: { remove: () => Promise<void> } | undefined;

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

  // --- Stream: Brain Age Test (без животи) ---
  const startNewSession = () => {
    setHelpOpen(false);
    setSettingsOpen(false);
    setReportOpen(false);
    setNoLivesModalOpen(false);
    setIsDailySession(false);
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
    setSettingsOpen(false);
    setReportOpen(false);
    setNoLivesModalOpen(false);
    setIsDailySession(false);
    setSelectedLevelsGame(gameId);
    setView('levels-hub');
  };

  const startLevel = useCallback(
    (level: GameLevelConfig, dailyMode = false) => {
      const current = Date.now();
      const synced = syncLivesWithTime(livesState, current);
      setNowTick(current);
      setLivesState(synced);

      if (synced.lives <= 0) {
        openNoLivesModal(() => {
          setHelpOpen(false);
          setSettingsOpen(false);
          setReportOpen(false);
          setIsDailySession(dailyMode);
          setSelectedLevelsGame(level.gameId);
          setActiveLevel(level);
          setLevelSummary(null);
          setLevelAttemptId((prev) => prev + 1);
          setView('level-play');
        });
        return;
      }

      setHelpOpen(false);
      setSettingsOpen(false);
      setReportOpen(false);
      setIsDailySession(dailyMode);
      setSelectedLevelsGame(level.gameId);
      setActiveLevel(level);
      setLevelSummary(null);
      setLevelAttemptId((prev) => prev + 1);
      setView('level-play');
    },
    [livesState, openNoLivesModal]
  );

  const handleLevelComplete = (gameMetrics: AnyMiniGameMetrics) => {
    if (!activeLevel) return;

    const earnedStars = evaluateStarsForLevel(activeLevel, gameMetrics);
    const { updatedProgress, bestStars } = recordLevelResult(
      levelsProgress,
      activeLevel.id,
      earnedStars
    );

    setLevelsProgress(updatedProgress);

    // Живот се вади само при неуспешен опит (0 звезди) в нивата или дневното предизвикателство
    const failedAttempt = earnedStars === 0;
    if (failedAttempt) {
      const current = Date.now();
      setNowTick(current);
      setLivesState((prev) => deductOneLifeOnFail(prev, current));
    }

    if (isDailySession) {
      setDailyRecord((prev) =>
        recordDailyLevelResult(prev, activeLevel.id, earnedStars)
      );
    }

    setLevelSummary({
      level: activeLevel,
      earnedStars,
      bestStars,
      metrics: gameMetrics,
      lostLife: failedAttempt,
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

  // --- Stream: Daily Challenge ---
  const dailyLevels = useMemo(
    () => getDailyChallengeLevels(dailyRecord.dateKey),
    [dailyRecord.dateKey]
  );

  const dailyProgressSummary = useMemo(() => {
    const maxStars = dailyLevels.length * 3;
    const earnedStars = dailyLevels.reduce(
      (sum, lvl) => sum + (dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0),
      0
    );
    const completedCount = dailyLevels.filter(
      (lvl) => (dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0) >= 1
    ).length;
    const nextUnfinishedLevel =
      dailyLevels.find(
        (lvl) => (dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0) < 1
      ) ??
      dailyLevels[0] ??
      null;

    return {
      earnedStars,
      maxStars,
      completedCount,
      totalCount: dailyLevels.length,
      nextUnfinishedLevel,
    };
  }, [dailyLevels, dailyRecord.earnedStarsByLevelId]);

  const handleStartDailyChallenge = () => {
    const target = dailyProgressSummary.nextUnfinishedLevel;
    if (!target) return;
    startLevel(target, true);
  };

  const nextDailyLevelAfterCurrent: GameLevelConfig | null = useMemo(() => {
    if (!isDailySession || !activeLevel) return null;
    const currentIdx = dailyLevels.findIndex((lvl) => lvl.id === activeLevel.id);
    if (currentIdx === -1) return null;

    const afterCurrent = dailyLevels
      .slice(currentIdx + 1)
      .find((lvl) => (dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0) < 1);
    if (afterCurrent) return afterCurrent;

    return (
      dailyLevels.find(
        (lvl) =>
          lvl.id !== activeLevel.id &&
          (dailyRecord.earnedStarsByLevelId[lvl.id] ?? 0) < 1
      ) ?? null
    );
  }, [isDailySession, activeLevel, dailyLevels, dailyRecord.earnedStarsByLevelId]);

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

  const renderHelpButton = () => (
    <button
      type="button"
      onClick={() => setHelpOpen(true)}
      aria-label={t.helpButtonLabel}
      title={t.helpButtonLabel}
      style={{
        width: '28px',
        height: '28px',
        borderRadius: '9px',
        border: '1px solid rgba(56, 189, 248, 0.32)',
        backgroundColor: '#172033',
        color: '#38bdf8',
        fontSize: '0.86rem',
        fontWeight: 800,
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      ?
    </button>
  );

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

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                flexShrink: 0,
              }}
            >
              {/* Индикатор за животи + таймер при непълен запас */}
              <button
                type="button"
                onClick={() => openNoLivesModal()}
                title={
                  livesState.lives < MAX_LIVES
                    ? `${t.nextLifeInLabel} ${formatCountdown(msUntilNextLife)}`
                    : formatText(t.livesLabel, {
                        lives: livesState.lives,
                        max: MAX_LIVES,
                      })
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  height: '26px',
                  padding: '0 7px',
                  borderRadius: '999px',
                  border:
                    livesState.lives <= 0
                      ? '1px solid rgba(248, 113, 113, 0.5)'
                      : '1px solid rgba(244, 63, 94, 0.35)',
                  backgroundColor:
                    livesState.lives <= 0
                      ? 'rgba(248, 113, 113, 0.16)'
                      : 'rgba(244, 63, 94, 0.12)',
                  color: livesState.lives <= 0 ? '#f87171' : '#fda4af',
                  fontSize: '0.73rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <span>{livesState.lives > 0 ? '❤️' : '💔'}</span>
                <span>{livesState.lives}</span>
                {livesState.lives < MAX_LIVES && (
                  <span style={{ fontSize: '0.66rem', opacity: 0.9 }}>
                    {formatCountdown(msUntilNextLife)}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleStartDailyChallenge}
                title={t.dailyStreakTitle}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  height: '26px',
                  padding: '0 7px',
                  borderRadius: '999px',
                  border: dailyRecord.completedToday
                    ? '1px solid rgba(251, 146, 60, 0.45)'
                    : '1px solid rgba(148, 163, 184, 0.22)',
                  backgroundColor: dailyRecord.completedToday
                    ? 'rgba(251, 146, 60, 0.14)'
                    : 'rgba(148, 163, 184, 0.08)',
                  color: dailyRecord.completedToday ? '#fb923c' : '#cbd5e1',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>🔥</span>
                <span>{dailyRecord.currentStreak}</span>
              </button>

              <button
                type="button"
                onClick={() => openLevelsHub(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  height: '26px',
                  padding: '0 7px',
                  borderRadius: '999px',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  backgroundColor: 'rgba(251, 191, 36, 0.12)',
                  color: '#fbbf24',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>★</span>
                <span>
                  {totalStarsSummary.earnedStars}/{totalStarsSummary.maxStars}
                </span>
              </button>

              {/* Бутон Настройки (език + сигнал за грешка вътре в модала) */}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Настройки"
                title="Настройки"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '9px',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  backgroundColor: '#172033',
                  color: '#e2e8f0',
                  fontSize: '0.88rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ⚙️
              </button>

              {view !== 'welcome' && (
                <button
                  type="button"
                  onClick={() => goToWelcome()}
                  title={t.homeButton}
                  aria-label={t.homeButton}
                  style={{
                    width: '28px',
                    height: '28px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#172033',
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    color: '#cbd5e1',
                    borderRadius: '9px',
                    cursor: 'pointer',
                  }}
                >
                  <svg
                    width="15"
                    height="15"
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
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <div
                style={{
                  flex: 1,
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
              {renderHelpButton()}
            </div>
          )}

          {view === 'level-play' && activeLevel && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.82rem',
                color: '#38bdf8',
                fontWeight: 700,
              }}
            >
              <span>
                {isDailySession ? '⚡ ' : ''}
                {gameTitleById[activeLevel.gameId]}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>
                  {formatText(t.levelLabel, { level: activeLevel.levelNumber })}
                </span>
                {renderHelpButton()}
              </div>
            </div>
          )}
        </header>

        {view === 'welcome' && (
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
            }}
          >
            {/* Middle block (vertically centered): introduction + buttons + history */}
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
                      onClick={handleClearHistory}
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

            {/* At the very bottom: just the daily challenge */}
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
                  onClick={handleStartDailyChallenge}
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
        )}

        {view === 'levels-hub' && (
          <LevelsScreen
            locale={locale}
            progress={levelsProgress}
            initialGameId={selectedLevelsGame}
            onSelectGame={setSelectedLevelsGame}
            onSelectLevel={(lvl) => startLevel(lvl, false)}
            onBackHome={goToWelcome}
          />
        )}

        {view === 'level-play' && activeLevel && (
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              flex: 1,
            }}
          >
            {activeLevelStarsInfo && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '6px',
                  fontSize: '0.72rem',
                  color: '#94a3b8',
                  padding: '6px 10px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(15, 23, 42, 0.55)',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                }}
              >
                <span>★ {activeLevelStarsInfo.oneStar}</span>
                <span>★★ {activeLevelStarsInfo.twoStars}</span>
                <span>★★★ {activeLevelStarsInfo.threeStars}</span>
              </div>
            )}

            {activeLevel.gameId === 'reaction' && (
              <ReactionGame
                key={`lvl-reaction-${activeLevel.id}-${levelAttemptId}`}
                locale={locale}
                onComplete={handleLevelComplete}
              />
            )}
            {activeLevel.gameId === 'memory' && (
              <MemoryGame
                key={`lvl-memory-${activeLevel.id}-${levelAttemptId}`}
                locale={locale}
                onComplete={handleLevelComplete}
              />
            )}
            {activeLevel.gameId === 'number-hunt' && (
              <NumberHuntGame
                key={`lvl-number-hunt-${activeLevel.id}-${levelAttemptId}`}
                locale={locale}
                onComplete={handleLevelComplete}
              />
            )}
            {activeLevel.gameId === 'stroop' && (
              <StroopGame
                key={`lvl-stroop-${activeLevel.id}-${levelAttemptId}`}
                locale={locale}
                onComplete={handleLevelComplete}
              />
            )}
            {activeLevel.gameId === 'math-blitz' && (
              <MathBlitzGame
                key={`lvl-math-blitz-${activeLevel.id}-${levelAttemptId}`}
                locale={locale}
                onComplete={handleLevelComplete}
              />
            )}
          </section>
        )}

        {view === 'level-result' && levelSummary && (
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
                {gameTitleById[levelSummary.level.gameId]} •{' '}
                {formatText(t.levelLabel, {
                  level: levelSummary.level.levelNumber,
                })}
              </div>

              <div
                style={{
                  fontSize: '1.8rem',
                  letterSpacing: '4px',
                  color: '#fbbf24',
                }}
              >
                {'★'.repeat(levelSummary.earnedStars)}
                {'☆'.repeat(3 - levelSummary.earnedStars)}
              </div>

              <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                {formatText(t.levelBestStars ?? 'Рекорд за нивото: {best}/3 ★', {
                  best: levelSummary.bestStars,
                })}
              </div>

              {levelSummary.lostLife && (
                <div
                  style={{
                    marginTop: '6px',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: '#f87171',
                  }}
                >
                  {formatText(t.lostLifeNotice, {
                    lives: livesState.lives,
                    max: MAX_LIVES,
                  })}
                </div>
              )}
            </div>

            {isDailySession && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '12px',
                  backgroundColor: dailyRecord.completedToday
                    ? 'rgba(52, 211, 153, 0.12)'
                    : 'rgba(251, 146, 60, 0.1)',
                  border: dailyRecord.completedToday
                    ? '1px solid rgba(52, 211, 153, 0.35)'
                    : '1px solid rgba(251, 146, 60, 0.3)',
                  fontSize: '0.82rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>
                  {dailyRecord.completedToday
                    ? t.dailyCompletedBanner
                    : formatText(t.dailyProgressLabel, {
                        completed: dailyProgressSummary.completedCount,
                        total: dailyProgressSummary.totalCount,
                      })}
                </span>
                <strong style={{ color: '#fb923c' }}>
                  🔥 {dailyRecord.currentStreak}
                </strong>
              </div>
            )}

            {resultMetricsList.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${resultMetricsList.length}, minmax(0, 1fr))`,
                  gap: '8px',
                }}
              >
                {resultMetricsList.map((m) => (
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

            {completedLevelStarsInfo && (
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#94a3b8',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <span>★ {completedLevelStarsInfo.oneStar}</span>
                <span>★★ {completedLevelStarsInfo.twoStars}</span>
                <span>★★★ {completedLevelStarsInfo.threeStars}</span>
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
              {isDailySession && nextDailyLevelAfterCurrent && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => startLevel(nextDailyLevelAfterCurrent, true)}
                >
                  {formatText(t.dailyNextLevelCta, {
                    game: gameTitleById[nextDailyLevelAfterCurrent.gameId],
                  })}
                </button>
              )}

              {!isDailySession && nextLevelInGame && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => startLevel(nextLevelInGame, false)}
                >
                  {formatText(t.nextLevelCta ?? 'Следващо ниво ({level})', {
                    level: nextLevelInGame.levelNumber,
                  })}
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  startLevel(levelSummary.level, isDailySession)
                }
                style={{
                  background: 'rgba(30, 41, 59, 0.85)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#e2e8f0',
                  borderRadius: '12px',
                  padding: '11px 14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t.playAgain ?? 'Играй отново'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (isDailySession) {
                    goToWelcome();
                  } else {
                    openLevelsHub(levelSummary.level.gameId);
                  }
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  color: '#94a3b8',
                  borderRadius: '12px',
                  padding: '10px 14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isDailySession
                  ? t.homeButton
                  : (t.backToLevels ?? 'Към нивата')}
              </button>
            </div>
          </section>
        )}

        {view === 'reaction' && (
          <ReactionGame
            key={`reaction-${sessionId}`}
            locale={locale}
            onComplete={handleReactionComplete}
          />
        )}

        {view === 'memory' && (
          <MemoryGame
            key={`memory-${sessionId}`}
            locale={locale}
            onComplete={handleMemoryComplete}
          />
        )}

        {view === 'number-hunt' && (
          <NumberHuntGame
            key={`number-hunt-${sessionId}`}
            locale={locale}
            onComplete={handleNumberHuntComplete}
          />
        )}

        {view === 'stroop' && (
          <StroopGame
            key={`stroop-${sessionId}`}
            locale={locale}
            onComplete={handleStroopComplete}
          />
        )}

        {view === 'math-blitz' && (
          <MathBlitzGame
            key={`math-blitz-${sessionId}`}
            locale={locale}
            onComplete={handleMathBlitzComplete}
          />
        )}

        {view === 'result' && completedSession && scores && (
          <ResultCard
            locale={locale}
            scores={scores}
            metrics={completedSession}
            history={history}
            onPlayAgain={startNewSession}
          />
        )}

        {/* Отделен модал Настройки (език + сигнал за грешка) */}
        {settingsOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(2, 6, 23, 0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 45,
            }}
          >
            <div
              className="card"
              style={{
                width: '100%',
                maxWidth: '350px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>⚙️ Настройки</h2>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label={t.closeModalButton}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '1.1rem',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label
                  htmlFor="settings-language-select"
                  style={{ fontSize: '0.82rem', color: '#94a3b8', fontWeight: 700 }}
                >
                  Език / Language
                </label>
                <select
                  id="settings-language-select"
                  value={locale}
                  onChange={(e) => handleLocaleChange(e.target.value as AppLocale)}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '11px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    backgroundColor: '#172033',
                    color: '#f8fafc',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                  }}
                >
                  {SUPPORTED_LOCALES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setReportOpen(true);
                }}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '11px',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  backgroundColor: 'rgba(251, 191, 36, 0.12)',
                  color: '#fbbf24',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <span>!</span>
                <span>{rt.reportIssueButton}</span>
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  color: '#94a3b8',
                  borderRadius: '12px',
                  padding: '9px 12px',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                {t.closeModalButton}
              </button>
            </div>
          </div>
        )}

        {noLivesModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(2, 6, 23, 0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 50,
            }}
          >
            <div
              className="card"
              style={{
                width: '100%',
                maxWidth: '350px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '1.6rem' }}>
                {livesState.lives > 0 ? '❤️' : '💔'}
              </div>

              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                {livesState.lives > 0
                  ? formatText(t.livesLabel, {
                      lives: livesState.lives,
                      max: MAX_LIVES,
                    })
                  : t.noLivesTitle}
              </h2>

              {livesState.lives < MAX_LIVES ? (
                <>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#94a3b8' }}>
                    {t.nextLifeInLabel}
                  </p>
                  <div
                    style={{
                      fontSize: '1.45rem',
                      fontWeight: 800,
                      color: '#38bdf8',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatCountdown(msUntilNextLife)}
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={watchingAd}
                    onClick={handleWatchRewardedAd}
                  >
                    {watchingAd ? t.loadingAdLabel : t.watchAdForLifeCta}
                  </button>
                </>
              ) : (
                <p style={{ margin: 0, fontSize: '0.84rem', color: '#94a3b8' }}>
                  {t.livesFullLabel}
                </p>
              )}

              <button
                type="button"
                disabled={watchingAd}
                onClick={() => {
                  setNoLivesModalOpen(false);
                  setPendingActionAfterLife(null);
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(148, 163, 184, 0.22)',
                  color: '#94a3b8',
                  borderRadius: '12px',
                  padding: '9px 12px',
                  cursor: watchingAd ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                }}
              >
                {t.closeModalButton}
              </button>
            </div>
          </div>
        )}

        <HelpModal
          open={helpOpen}
          locale={locale}
          context={helpContext}
          onClose={() => setHelpOpen(false)}
        />

        <ReportIssueModal
          open={reportOpen}
          locale={locale}
          view={view}
          selectedGame={selectedLevelsGame}
          activeLevel={activeLevel}
          supportEmail={SUPPORT_EMAIL}
          onClose={() => setReportOpen(false)}
        />
      </main>
    </div>
  );
}

export default App;