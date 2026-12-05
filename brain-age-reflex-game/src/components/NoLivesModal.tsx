import { useMemo } from 'react';
import { formatText, getTranslations, type AppLocale } from '../i18n/translations';
import { formatCountdown, MAX_LIVES } from '../utils/lives';

interface NoLivesModalProps {
  open: boolean;
  locale: AppLocale;
  lives: number;
  msUntilNextLife: number;
  watchingAd: boolean;
  onWatchAd: () => void;
  onClose: () => void;
}

export function NoLivesModal({
  open,
  locale,
  lives,
  msUntilNextLife,
  watchingAd,
  onWatchAd,
  onClose,
}: NoLivesModalProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);

  if (!open) return null;

  return (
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
          {lives > 0 ? '❤️' : '💔'}
        </div>

        <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
          {lives > 0
            ? formatText(t.livesLabel, {
                lives,
                max: MAX_LIVES,
              })
            : t.noLivesTitle}
        </h2>

        {lives < MAX_LIVES ? (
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
              onClick={onWatchAd}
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
          onClick={onClose}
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
  );
}