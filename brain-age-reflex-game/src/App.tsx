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
import { APP_VERSION_NAME } from './config/appRelease';
import { WhatsNewModal } from './components/WhatsNewModal';
import { ensureAdMobConsent } from './utils/adConsent';
import {
  checkPlayStoreUpdate,
  triggerPlayStoreUpdate,
  type PlayUpdateStatus,
} from './utils/appUpdateCheck';
import {
  evaluateStarsForLevel,
  GAME_LEVELS,
  getLevelsForGame,
  getStarTargetsForLevel,
} from './data/levelsConfig';
import {
  getTranslations,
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
  loadSessionHistory,
} from './utils/historyStorage';
import {
  loadLevelsProgress,
  recordLevelResult,
} from './utils/levelsStorage';
import {
  deductOneLifeOnFail,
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
import {
  recordLevelCompletedForInterstitial,
  showInterstitialAdEveryTwoLevels,
} from './utils/interstitialAd';
import { LevelResultScreen } from './components/LevelResultScreen';
import { AppHeader } from './components/AppHeader';
import { SettingsModal } from './components/SettingsModal';
import { NoLivesModal } from './components/NoLivesModal';
import { WelcomeScreen } from './components/WelcomeScreen';

const SUPPORT_EMAIL =
  (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim() ||
  'support@krastevdev.com';

const LAST_SEEN_VERSION_KEY = 'last_seen_app_version';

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

  const [livesState, setLivesState] = useState<LivesState>(() =>
    loadLivesState()
  );
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [noLivesModalOpen, setNoLivesModalOpen] = useState<boolean>(false);
  const [watchingAd, setWatchingAd] = useState<boolean>(false);
  const [pendingActionAfterLife, setPendingActionAfterLife] = useState<
    (() => void) | null
  >(null);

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
  const helpContext = useMemo(
    () => mapViewToHelpContext(view, activeLevel),
    [view, activeLevel]
  );

  const [whatsNewOpen, setWhatsNewOpen] = useState<boolean>(() => {
    try {
      const lastSeen = window.localStorage.getItem(LAST_SEEN_VERSION_KEY);
      return lastSeen !== APP_VERSION_NAME;
    } catch {
      return false;
    }
  });
  const [updateStatus, setUpdateStatus] = useState<PlayUpdateStatus>({
    updateAvailable: false,
  });
  const [isBackAdLoading, setIsBackAdLoading] = useState(false);
  const backAdInFlightRef = useRef(false);

  useEffect(() => {
    let active = true;

    void checkPlayStoreUpdate().then((status) => {
      if (!active) return;
      setUpdateStatus(status);
      if (status.updateAvailable) {
        setWhatsNewOpen(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void ensureAdMobConsent();
  }, []);

  const handleCloseWhatsNew = useCallback(() => {
    setWhatsNewOpen(false);
    try {
      window.localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION_NAME);
    } catch {
      // Игнорираме ограничения на storage
    }
  }, []);

  const handleTriggerPlayStoreUpdate = useCallback(() => {
    void triggerPlayStoreUpdate();
  }, []);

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

  const handleLevelResultGoHome = useCallback(async () => {
    await showInterstitialAdEveryTwoLevels();
    goToWelcome();
  }, [goToWelcome]);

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

        if (!backAdInFlightRef.current) {
          backAdInFlightRef.current = true;
          setIsBackAdLoading(true);
          void showInterstitialAdEveryTwoLevels()
            .catch(() => {
              // Продължаваме навигацията дори при грешка с рекламата
            })
            .finally(() => {
              setIsBackAdLoading(false);
              backAdInFlightRef.current = false;
              setView('levels-hub');
            });
        }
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

  const backHandlerRef = useRef<(canGoBack?: boolean) => void>(() => { });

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
    } else {
      recordLevelCompletedForInterstitial();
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

  const handleLevelResultStart = useCallback(
    async (lvl: GameLevelConfig, dailyMode: boolean) => {
      const isReplaySameLevel =
        Boolean(levelSummary) && lvl.id === levelSummary?.level.id;

      if (!dailyMode && !isReplaySameLevel) {
        await showInterstitialAdEveryTwoLevels();
      }
      startLevel(lvl, dailyMode);
    },
    [levelSummary, startLevel]
  );

  const handleLevelResultBackToLevels = useCallback(
    async (gameId: MiniGameId) => {
      await showInterstitialAdEveryTwoLevels();
      openLevelsHub(gameId);
    },
    []
  );

  const nextLevelInGame: GameLevelConfig | null = useMemo(() => {
    if (!levelSummary) return null;
    const levels = getLevelsForGame(levelSummary.level.gameId);
    return (
      levels.find(
        (item) => item.levelNumber === levelSummary.level.levelNumber + 1
      ) ?? null
    );
  }, [levelSummary]);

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
        <AppHeader
          locale={locale}
          appTitle={t.appTitle}
          currentStreak={dailyRecord.currentStreak}
          completedToday={dailyRecord.completedToday}
          lives={livesState.lives}
          msUntilNextLife={msUntilNextLife}
          earnedStars={totalStarsSummary.earnedStars}
          maxStars={totalStarsSummary.maxStars}
          showHomeButton={view !== 'welcome'}
          showProgressBar={showProgressBar}
          currentGameIndex={currentGameIndex}
          isLevelPlay={view === 'level-play'}
          activeLevel={activeLevel}
          isDailySession={isDailySession}
          gameTitleById={gameTitleById}
          onStartDailyChallenge={handleStartDailyChallenge}
          onOpenLivesModal={() => openNoLivesModal()}
          onOpenLevelsHub={() => openLevelsHub(null)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          onGoHome={goToWelcome}
        />

        {view === 'welcome' && (
          <WelcomeScreen
            locale={locale}
            history={history}
            bestBrainAge={bestBrainAge}
            dailyLevels={dailyLevels}
            dailyRecord={dailyRecord}
            dailyProgressSummary={dailyProgressSummary}
            gameTitleById={gameTitleById}
            onStartSession={startNewSession}
            onOpenLevelsHub={() => openLevelsHub(null)}
            onClearHistory={handleClearHistory}
            onStartDailyChallenge={handleStartDailyChallenge}
          />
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
          <LevelResultScreen
            locale={locale}
            summary={levelSummary}
            currentLives={livesState.lives}
            gameTitleById={gameTitleById}
            isDailySession={isDailySession}
            dailyInfo={{
              completedToday: dailyRecord.completedToday,
              currentStreak: dailyRecord.currentStreak,
              completedCount: dailyProgressSummary.completedCount,
              totalCount: dailyProgressSummary.totalCount,
              nextLevel: nextDailyLevelAfterCurrent,
            }}
            nextLevelInGame={nextLevelInGame}
            onStartLevel={handleLevelResultStart}
            onBackToLevels={handleLevelResultBackToLevels}
            onGoHome={handleLevelResultGoHome}
          />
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

        <SettingsModal
          open={settingsOpen}
          locale={locale}
          onLocaleChange={handleLocaleChange}
          onOpenReportIssue={() => setReportOpen(true)}
          onOpenWhatsNew={() => setWhatsNewOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />

        <NoLivesModal
          open={noLivesModalOpen}
          locale={locale}
          lives={livesState.lives}
          msUntilNextLife={msUntilNextLife}
          watchingAd={watchingAd}
          onWatchAd={handleWatchRewardedAd}
          onClose={() => {
            setNoLivesModalOpen(false);
            setPendingActionAfterLife(null);
          }}
        />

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

        <WhatsNewModal
          open={whatsNewOpen}
          locale={locale}
          updateAvailable={updateStatus.updateAvailable}
          latestVersionName={updateStatus.latestVersionName}
          onUpdateNow={handleTriggerPlayStoreUpdate}
          onClose={handleCloseWhatsNew}
        />

        {isBackAdLoading && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 70,
              backgroundColor: 'rgba(2, 6, 23, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              className="card"
              style={{
                padding: '14px 20px',
                fontSize: '0.92rem',
                fontWeight: 700,
                color: '#f8fafc',
              }}
            >
              {t.loadingAdLabel ?? 'Зареждане...'}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;