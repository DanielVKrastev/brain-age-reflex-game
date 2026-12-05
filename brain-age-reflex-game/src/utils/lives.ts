import { Capacitor } from '@capacitor/core';
import {
    AdMob,
    RewardAdPluginEvents,
    type RewardAdOptions,
} from '@capacitor-community/admob';

export const MAX_LIVES = 5;
export const REGEN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes for +1 health
const LIVES_STORAGE_KEY = 'brain_age_lives_v1';

// Official Google test Rewarded Ad Unit ID for Android
const TEST_REWARDED_AD_UNIT_ID = 'ca-app-pub-3940256099942544/5224354917';

export interface LivesState {
    lives: number;
    lastRegenAt: number | null;
}

let admobInitialized = false;
let adOperationQueue: Promise<unknown> = Promise.resolve();

export function getDefaultLivesState(): LivesState {
    return {
        lives: MAX_LIVES,
        lastRegenAt: null,
    };
}

export function syncLivesWithTime(state: LivesState, now = Date.now()): LivesState {
    const safeLives =
        typeof state.lives === 'number' && Number.isFinite(state.lives)
            ? Math.max(0, Math.min(MAX_LIVES, Math.floor(state.lives)))
            : MAX_LIVES;

    if (safeLives >= MAX_LIVES) {
        return { lives: MAX_LIVES, lastRegenAt: null };
    }

    const anchor =
        typeof state.lastRegenAt === 'number' && Number.isFinite(state.lastRegenAt)
            ? state.lastRegenAt
            : now;

    if (now <= anchor) {
        return { lives: safeLives, lastRegenAt: anchor };
    }

    const gained = Math.floor((now - anchor) / REGEN_INTERVAL_MS);
    if (gained <= 0) {
        return { lives: safeLives, lastRegenAt: anchor };
    }

    const nextLives = Math.min(MAX_LIVES, safeLives + gained);
    if (nextLives >= MAX_LIVES) {
        return { lives: MAX_LIVES, lastRegenAt: null };
    }

    return {
        lives: nextLives,
        lastRegenAt: anchor + gained * REGEN_INTERVAL_MS,
    };
}

export function loadLivesState(now = Date.now()): LivesState {
    try {
        const raw = localStorage.getItem(LIVES_STORAGE_KEY);
        if (!raw) return getDefaultLivesState();
        const parsed = JSON.parse(raw) as Partial<LivesState>;
        return syncLivesWithTime(
            {
                lives: typeof parsed.lives === 'number' ? parsed.lives : MAX_LIVES,
                lastRegenAt:
                    typeof parsed.lastRegenAt === 'number' ? parsed.lastRegenAt : null,
            },
            now
        );
    } catch {
        return getDefaultLivesState();
    }
}

export function saveLivesState(state: LivesState): void {
    try {
        localStorage.setItem(LIVES_STORAGE_KEY, JSON.stringify(state));
    } catch {
        // ignore errors for full storage
    }
}

export function getMsUntilNextLife(state: LivesState, now = Date.now()): number {
    if (state.lives >= MAX_LIVES || state.lastRegenAt === null) return 0;
    return Math.max(0, REGEN_INTERVAL_MS - (now - state.lastRegenAt));
}

export function formatCountdown(ms: number): string {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function deductOneLifeOnFail(state: LivesState, now = Date.now()): LivesState {
    const synced = syncLivesWithTime(state, now);
    if (synced.lives <= 0) {
        return {
            lives: 0,
            lastRegenAt: synced.lastRegenAt ?? now,
        };
    }

    const nextLives = synced.lives - 1;
    return {
        lives: nextLives,
        lastRegenAt: synced.lastRegenAt ?? now,
    };
}

export function grantOneLifeFromAd(state: LivesState, now = Date.now()): LivesState {
    const synced = syncLivesWithTime(state, now);
    if (synced.lives >= MAX_LIVES) {
        return { lives: MAX_LIVES, lastRegenAt: null };
    }

    const nextLives = synced.lives + 1;
    return {
        lives: nextLives,
        lastRegenAt: nextLives >= MAX_LIVES ? null : (synced.lastRegenAt ?? now),
    };
}

function getRewardedAdUnitId(): string {
    const envId = (import.meta.env.VITE_ADMOB_REWARDED_ID as string | undefined)?.trim();
    return envId && envId.length > 0 ? envId : TEST_REWARDED_AD_UNIT_ID;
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

export async function showRewardedAdForLife(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
        return new Promise<boolean>((resolve) => {
            window.setTimeout(() => {
                resolve(true);
            }, 900);
        });
    }

    return runSerializedAdTask(async () => {
        const options: RewardAdOptions = {
            adId: getRewardedAdUnitId(),
        };

        try {
            await ensureAdMobReady();

            return await new Promise<boolean>((resolve) => {
                let settled = false;
                let earnedReward = false;
                const listeners: Array<{ remove: () => Promise<void> }> = [];

                const finish = (granted: boolean) => {
                    if (settled) return;
                    settled = true;
                    void Promise.allSettled(listeners.map((l) => l.remove())).finally(() => {
                        resolve(granted);
                    });
                };

                const attachAndShow = async () => {
                    try {
                        listeners.push(
                            await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
                                earnedReward = true;
                            })
                        );

                        listeners.push(
                            await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
                                finish(earnedReward);
                            })
                        );

                        listeners.push(
                            await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
                                finish(false);
                            })
                        );

                        listeners.push(
                            await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
                                finish(false);
                            })
                        );

                        await AdMob.prepareRewardVideoAd(options);
                        await AdMob.showRewardVideoAd();
                    } catch {
                        finish(false);
                    }
                };

                void attachAndShow();
            });
        } catch {
            return false;
        }
    });
}