import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

let consentFlowCompleted = false;

export interface ConsentFlowResult {
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
}

export async function ensureAdMobConsent(): Promise<ConsentFlowResult> {
  if (!Capacitor.isNativePlatform()) {
    return { canRequestAds: false, privacyOptionsRequired: false };
  }

  try {
    await AdMob.initialize({
      initializeForTesting: import.meta.env.DEV,
    });

    let consentInfo = await AdMob.requestConsentInfo();

    if (
      consentInfo.isConsentFormAvailable &&
      consentInfo.status === AdmobConsentStatus.REQUIRED
    ) {
      consentInfo = await AdMob.showConsentForm();
    }

    consentFlowCompleted = true;

    const privacyOptionsRequired =
      consentInfo.privacyOptionsRequirementStatus === 'REQUIRED';

    return {
      canRequestAds: Boolean(consentInfo.canRequestAds),
      privacyOptionsRequired,
    };
  } catch {
    return {
      canRequestAds: consentFlowCompleted,
      privacyOptionsRequired: false,
    };
  }
}

export async function isPrivacyOptionsRequired(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  try {
    const info = await AdMob.requestConsentInfo();
    return info.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch {
    return false;
  }
}

export async function openAdPrivacyOptions(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await AdMob.showPrivacyOptionsForm();
  } catch {
    //
  }
}