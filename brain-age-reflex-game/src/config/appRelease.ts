import type { AppLocale } from '../i18n/translations';

export const APP_VERSION_NAME =
  (import.meta.env.VITE_APP_VERSION_NAME as string | undefined)?.trim() ||
  '1.0.0';

export const APP_VERSION_CODE = Number(
  import.meta.env.VITE_APP_VERSION_CODE ?? 1
);

export const PLAY_STORE_PACKAGE_NAME =
  (import.meta.env.VITE_ANDROID_PACKAGE_NAME as string | undefined)?.trim() ||
  'com.krastevdev.brainapp';

export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE_NAME}`;

export interface ReleaseNotes {
  version: string;
  title: Record<AppLocale, string>;
  items: Record<AppLocale, string[]>;
}

export const CURRENT_RELEASE_NOTES: ReleaseNotes = {
  version: APP_VERSION_NAME,
  title: {
    bg: `Какво е новото във v${APP_VERSION_NAME}`,
    en: `What's new in v${APP_VERSION_NAME}`,
  } as Record<AppLocale, string>,
  items: {
    bg: [
      'Интерстициални реклами на всеки две завършени нива при преходи и бутона „Начало“/„Назад“ в нормалния режим.',
      'По-плавни преходи и защита срещу двойно натискане на екрана за резултат.',
      'По-удобно тестване на нови версии и преглед на бележките по промените.',
    ],
    en: [
      'Interstitial ads every two completed normal levels across result transitions, Home, and Back.',
      'Transition guards to prevent double taps on the level result screen.',
      'Easier update tracking and release notes preview for testers.',
    ],
  } as Record<AppLocale, string[]>,
};