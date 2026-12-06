import { useMemo } from 'react';
import { APP_VERSION_NAME } from '../config/appRelease';
import { formatText, getTranslations, type AppLocale } from '../i18n/translations';

interface WhatsNewModalProps {
  open: boolean;
  locale: AppLocale;
  updateAvailable?: boolean;
  latestVersionName?: string;
  onUpdateNow?: () => void;
  onClose: () => void;
}

export function WhatsNewModal({
  open,
  locale,
  updateAvailable = false,
  latestVersionName,
  onUpdateNow,
  onClose,
}: WhatsNewModalProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);

  if (!open) return null;

  const title = formatText(
    t.whatsNewTitle ?? "What's new in v{version}",
    { version: APP_VERSION_NAME }
  );

  const items: string[] = Array.isArray(t.whatsNewItems) ? t.whatsNewItems : [];

  const updateNotice = formatText(
    t.updateAvailableNotice ?? 'A newer version is available on Google Play ({version}).',
    { version: latestVersionName ?? '' }
  ).replace(/\s*\(\s*\)/, '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        backgroundColor: 'rgba(2, 6, 23, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '380px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }}>
          {title}
        </div>

        {items.length > 0 && (
          <ul
            style={{
              margin: 0,
              paddingLeft: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              fontSize: '0.86rem',
              color: '#cbd5e1',
            }}
          >
            {items.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}

        {updateAvailable && onUpdateNow && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ fontSize: '0.82rem', color: '#e0f2fe' }}>
              {updateNotice}
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={onUpdateNow}
              style={{ padding: '8px 12px', fontSize: '0.84rem' }}
            >
              {t.updateInPlayStoreCta ?? 'Update in Google Play'}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'rgba(30, 41, 59, 0.9)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            color: '#f8fafc',
            borderRadius: '10px',
            padding: '10px 12px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {t.whatsNewGotIt ?? 'Got it'}
        </button>
      </div>
    </div>
  );
}