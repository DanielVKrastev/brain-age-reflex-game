export const MAX_LIVES = 5;
export const REGEN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes for +1 health
const LIVES_STORAGE_KEY = 'brain_age_lives_v1';

export interface LivesState {
    lives: number;
    lastRegenAt: number | null;
}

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

/**
 * тук реален Rewarded Ad SDK (напр. AdMob / Capacitor plugin).
 * Трябва да върне `true` само когато потребителят е получил награда.
 */
export async function showRewardedAdForLife(): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
        window.setTimeout(() => {
            resolve(true);
        }, 900);
    });
}