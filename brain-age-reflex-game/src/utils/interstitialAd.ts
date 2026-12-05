import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  InterstitialAdPluginEvents,
  type AdOptions,
} from '@capacitor-community/admob';

// Offical tester Interstitial Ad Unit ID  Google for Android
const TEST_INTERSTITIAL_AD_UNIT_ID =
  'ca-app-pub-3940256099942544/1033173712';

const EVERY_N_LEVELS = 2;

let admobInitialized = false;
let adOperationQueue: Promise<unknown> = Promise.resolve();
let levelsSinceLastAd = 0;

function getInterstitialAdUnitId(): string {
  const envId = (
    import.meta.env.VITE_ADMOB_INTERSTITIAL_ID as string | undefined
  )?.trim();
  return envId && envId.length > 0 ? envId : TEST_INTERSTITIAL_AD_UNIT_ID;
}

async function ensureAdMobReady(): Promise<void> {
  if (admobInitialized) return;
  await AdMob.initialize();
  admobInitialized = true;
}

function runSerializedAdTask<T>(task: () => Promise<T>): Promise<T> {
  const next = adOperationQueue.then(task, task);
  adOperationQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function recordLevelCompletedForInterstitial(): void {
  levelsSinceLastAd += 1;
}

export function shouldShowInterstitialOnTransition(): boolean {
  return levelsSinceLastAd >= EVERY_N_LEVELS;
}

export async function showInterstitialAdEveryTwoLevels(): Promise<void> {
  if (!shouldShowInterstitialOnTransition()) {
    return;
  }

  // Counter for display
  levelsSinceLastAd = 0;

  if (!Capacitor.isNativePlatform()) {
    return;
  }

  await runSerializedAdTask(async () => {
    const options: AdOptions = {
      adId: getInterstitialAdUnitId(),
    };

    try {
      await ensureAdMobReady();

      await new Promise<void>((resolve) => {
        let settled = false;
        const listeners: Array<{ remove: () => Promise<void> }> = [];

        const finish = () => {
          if (settled) return;
          settled = true;
          void Promise.allSettled(listeners.map((l) => l.remove())).finally(
            () => {
              resolve();
            }
          );
        };

        const attachAndShow = async () => {
          try {
            listeners.push(
              await AdMob.addListener(
                InterstitialAdPluginEvents.Dismissed,
                () => {
                  finish();
                }
              )
            );

            listeners.push(
              await AdMob.addListener(
                InterstitialAdPluginEvents.FailedToLoad,
                () => {
                  finish();
                }
              )
            );

            listeners.push(
              await AdMob.addListener(
                InterstitialAdPluginEvents.FailedToShow,
                () => {
                  finish();
                }
              )
            );

            await AdMob.prepareInterstitial(options);
            await AdMob.showInterstitial();
          } catch {
            finish();
          }
        };

        void attachAndShow();
      });
    } catch {
      // We ignore errors — the transition to the next level or the list of levels must continue.
    }
  });
}