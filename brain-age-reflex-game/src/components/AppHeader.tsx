import { useMemo } from 'react';
import { formatText, getTranslations, type AppLocale } from '../i18n/translations';
import type { GameLevelConfig, MiniGameId } from '../types/levels';
import { formatCountdown, MAX_LIVES } from '../utils/lives';

interface AppHeaderProps {
  locale: AppLocale;
  appTitle: string;
  currentStreak: number;
  completedToday: boolean;
  lives: number;
  msUntilNextLife: number;
  earnedStars: number;
  maxStars: number;
  showHomeButton: boolean;
  showProgressBar: boolean;
  currentGameIndex: number;
  isLevelPlay: boolean;
  activeLevel: GameLevelConfig | null;
  isDailySession: boolean;
  gameTitleById: Record<MiniGameId, string>;
  onStartDailyChallenge: () => void;
  onOpenLivesModal: () => void;
  onOpenLevelsHub: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onGoHome: () => void;
}

export function AppHeader({
  locale,
  appTitle,
  currentStreak,
  completedToday,
  lives,
  msUntilNextLife,
  earnedStars,
  maxStars,
  showHomeButton,
  showProgressBar,
  currentGameIndex,
  isLevelPlay,
  activeLevel,
  isDailySession,
  gameTitleById,
  onStartDailyChallenge,
  onOpenLivesModal,
  onOpenLevelsHub,
  onOpenSettings,
  onOpenHelp,
  onGoHome,
}: AppHeaderProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);

  const renderHelpButton = () => (
    <button
      type="button"
      onClick={onOpenHelp}
      aria-label={t.helpButtonLabel}
      title={t.helpButtonLabel}
      style={{
        width: '30px',
        height: '30px',
        borderRadius: '9px',
        border: '1px solid rgba(56, 189, 248, 0.32)',
        backgroundColor: '#172033',
        color: '#38bdf8',
        fontSize: '0.9rem',
        fontWeight: 800,
        cursor: 'pointer',
        flexShrink: 0,
        padding: 0,
      }}
    >
      ?
    </button>
  );

  const renderHomeButton = () =>
    showHomeButton ? (
      <button
        type="button"
        onClick={onGoHome}
        title={t.homeButton}
        aria-label={t.homeButton}
        style={{
          width: '30px',
          height: '30px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#172033',
          border: '1px solid rgba(148, 163, 184, 0.22)',
          color: '#cbd5e1',
          borderRadius: '9px',
          cursor: 'pointer',
          padding: 0,
          flexShrink: 0,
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
    ) : null;

  return (
    <header
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        marginBottom: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '7px',
          minWidth: 0,
        }}
      >
        <span
          title={appTitle}
          style={{
            fontWeight: 800,
            letterSpacing: '-0.02em',
            fontSize: 'clamp(0.9rem, 3.6vw, 1.06rem)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
            flex: '1 1 auto',
          }}
        >
          {appTitle}
        </span>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={onStartDailyChallenge}
            title={t.dailyStreakTitle}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              height: '28px',
              padding: '0 8px',
              borderRadius: '999px',
              border: completedToday
                ? '1px solid rgba(251, 146, 60, 0.45)'
                : '1px solid rgba(148, 163, 184, 0.22)',
              backgroundColor: completedToday
                ? 'rgba(251, 146, 60, 0.14)'
                : 'rgba(148, 163, 184, 0.08)',
              color: completedToday ? '#fb923c' : '#cbd5e1',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span>🔥</span>
            <span>{currentStreak}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLivesModal}
            title={
              lives < MAX_LIVES
                ? `${t.nextLifeInLabel} ${formatCountdown(msUntilNextLife)}`
                : formatText(t.livesLabel, {
                    lives,
                    max: MAX_LIVES,
                  })
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              height: '28px',
              padding: '0 8px',
              borderRadius: '999px',
              border:
                lives <= 0
                  ? '1px solid rgba(248, 113, 113, 0.5)'
                  : '1px solid rgba(244, 63, 94, 0.35)',
              backgroundColor:
                lives <= 0
                  ? 'rgba(248, 113, 113, 0.16)'
                  : 'rgba(244, 63, 94, 0.12)',
              color: lives <= 0 ? '#f87171' : '#fda4af',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span>{lives > 0 ? '❤️' : '💔'}</span>
            <span>{lives}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevelsHub}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              height: '28px',
              padding: '0 8px',
              borderRadius: '999px',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              backgroundColor: 'rgba(251, 191, 36, 0.12)',
              color: '#fbbf24',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span>★</span>
            <span>
              {earnedStars}/{maxStars}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settingsTitle ?? 'Настройки'}
            title={t.settingsTitle ?? 'Настройки'}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '9px',
              border: '1px solid rgba(148, 163, 184, 0.22)',
              backgroundColor: '#172033',
              color: '#e2e8f0',
              fontSize: '0.9rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              flexShrink: 0,
            }}
          >
            ⚙️
          </button>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {renderHelpButton()}
            {renderHomeButton()}
          </div>
        </div>
      )}

      {isLevelPlay && activeLevel && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.84rem',
            color: '#38bdf8',
            fontWeight: 700,
          }}
        >
          <span>
            {isDailySession ? '⚡ ' : ''}
            {gameTitleById[activeLevel.gameId]}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>
              {formatText(t.levelLabel, { level: activeLevel.levelNumber })}
            </span>
            {renderHelpButton()}
            {renderHomeButton()}
          </div>
        </div>
      )}
    </header>
  );
}