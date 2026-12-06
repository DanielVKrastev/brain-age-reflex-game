import { Capacitor } from '@capacitor/core';
import { PLAY_STORE_URL } from '../config/appRelease';

export interface PlayUpdateStatus {
  updateAvailable: boolean;
  latestVersionName?: string;
}

interface CapAppUpdateResult {
  updateAvailability?: number;
  availableVersionName?: string;
}

interface CapAppUpdatePlugin {
  getAppUpdateInfo: () => Promise<CapAppUpdateResult>;
  startFlexibleUpdate?: () => Promise<void>;
  completeFlexibleUpdate?: () => Promise<void>;
}

function getAppUpdatePlugin(): CapAppUpdatePlugin | null {
  const win = window as unknown as {
    Capacitor?: { Plugins?: { AppUpdate?: CapAppUpdatePlugin } };
  };
  return win.Capacitor?.Plugins?.AppUpdate ?? null;
}

export async function checkPlayStoreUpdate(): Promise<PlayUpdateStatus> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return { updateAvailable: false };
  }

  try {
    const plugin = getAppUpdatePlugin();
    if (!plugin?.getAppUpdateInfo) {
      return { updateAvailable: false };
    }

    const info = await plugin.getAppUpdateInfo();
    // In @capawesome/capacitor-app-update value 2 = UPDATE_AVAILABLE
    const available = info.updateAvailability === 2;
    return {
      updateAvailable: available,
      latestVersionName: info.availableVersionName,
    };
  } catch {
    return { updateAvailable: false };
  }
}

export async function triggerPlayStoreUpdate(): Promise<void> {
  try {
    const plugin = getAppUpdatePlugin();
    if (plugin?.startFlexibleUpdate) {
      await plugin.startFlexibleUpdate();
      return;
    }
  } catch {
    // Next to open the page in Play Store
  }

  window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
}