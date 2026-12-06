import { useMemo } from 'react';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../config/appRelease';
import {
  formatText,
  getIssueReportTranslations,
  getTranslations,
  SUPPORTED_LOCALES,
  type AppLocale,
} from '../i18n/translations';

interface SettingsModalProps {
  open: boolean;
  locale: AppLocale;
  onLocaleChange: (nextLocale: AppLocale) => void;
  onOpenReportIssue: () => void;
  onOpenWhatsNew: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  locale,
  onLocaleChange,
  onOpenReportIssue,
  onOpenWhatsNew,
  onClose,
}: SettingsModalProps) {
  const t = useMemo(() => getTranslations(locale), [locale]);
  const rt = useMemo(() => getIssueReportTranslations(locale), [locale]);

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
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>⚙️ {t.settingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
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
            {rt.reportIssueMetaLocale}
          </label>
          <select
            id="settings-language-select"
            value={locale}
            onChange={(e) => onLocaleChange(e.target.value as AppLocale)}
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
            onClose();
            onOpenReportIssue();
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

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            paddingTop: '10px',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            fontSize: '0.82rem',
            color: '#94a3b8',
          }}
        >
          <span>
            {formatText(t.appVersionLabel ?? 'Версия: v{version} ({code})', {
              version: APP_VERSION_NAME,
              code: APP_VERSION_CODE,
            })}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWhatsNew();
            }}
            style={{
              background: 'transparent',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              color: '#e2e8f0',
              borderRadius: '8px',
              padding: '6px 10px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {t.whatsNewButtonLabel ?? 'Какво е новото'}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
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
  );
}