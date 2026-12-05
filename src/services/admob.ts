import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

const DEFAULT_ANDROID_REWARDED_ID = 'ca-app-pub-3758080049091248/1203365366';
const DEFAULT_ANDROID_INTERSTITIAL_ID = 'ca-app-pub-3758080049091248/1011793678';

let initialized = false;

export function isNativeAndroidApp(): boolean {
  return Capacitor.isNativePlatform();
}

export async function initializeNativeAdMob(): Promise<void> {
  if (!isNativeAndroidApp() || initialized) return;
  try {
    await AdMob.initialize({
      initializeForTesting: false,
    });
    initialized = true;
  } catch {
    // Allow retry on next ad request
  }
}

export async function showNativeRewardedAd(): Promise<{
  rewarded: boolean;
  error?: string;
}> {
  if (!isNativeAndroidApp()) {
    return { rewarded: false, error: 'Native Android runtime not active.' };
  }

  await initializeNativeAdMob();

  const adId =
    import.meta.env.VITE_ADMOB_REWARDED_ID?.trim() || DEFAULT_ANDROID_REWARDED_ID;

  const listeners: PluginListenerHandle[] = [];
  let earnedReward = false;

  const cleanup = async () => {
    await Promise.all(listeners.map((handle) => handle.remove().catch(() => {})));
  };

  try {
    let settle!: (result: { rewarded: boolean; error?: string }) => void;
    const resultPromise = new Promise<{ rewarded: boolean; error?: string }>(
      (resolve) => {
        settle = resolve;
      }
    );

    listeners.push(
      await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        earnedReward = true;
      }),
      await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        settle({ rewarded: earnedReward });
      }),
      await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (err) => {
        settle({ rewarded: false, error: err.message || 'Rewarded ad failed to load.' });
      }),
      await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (err) => {
        settle({ rewarded: false, error: err.message || 'Rewarded ad failed to show.' });
      })
    );

    await AdMob.prepareRewardVideoAd({
      adId,
      isTesting: false,
      immersiveMode: true,
    });
    await AdMob.showRewardVideoAd();

    return await resultPromise;
  } catch (err) {
    return {
      rewarded: false,
      error: err instanceof Error ? err.message : 'Unable to show rewarded ad.',
    };
  } finally {
    await cleanup();
  }
}

export async function showNativeInterstitialAd(): Promise<{
  completed: boolean;
  error?: string;
}> {
  if (!isNativeAndroidApp()) {
    return { completed: false, error: 'Native Android runtime not active.' };
  }

  await initializeNativeAdMob();

  const adId =
    import.meta.env.VITE_ADMOB_INTERSTITIAL_ID?.trim() ||
    DEFAULT_ANDROID_INTERSTITIAL_ID;

  const listeners: PluginListenerHandle[] = [];

  const cleanup = async () => {
    await Promise.all(listeners.map((handle) => handle.remove().catch(() => {})));
  };

  try {
    let settle!: (result: { completed: boolean; error?: string }) => void;
    const resultPromise = new Promise<{ completed: boolean; error?: string }>(
      (resolve) => {
        settle = resolve;
      }
    );

    listeners.push(
      await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
        settle({ completed: true });
      }),
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (err) => {
        settle({ completed: false, error: err.message || 'Interstitial ad failed to load.' });
      }),
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (err) => {
        settle({ completed: false, error: err.message || 'Interstitial ad failed to show.' });
      })
    );

    await AdMob.prepareInterstitial({
      adId,
      isTesting: false,
      immersiveMode: true,
    });
    await AdMob.showInterstitial();

    return await resultPromise;
  } catch (err) {
    return {
      completed: false,
      error: err instanceof Error ? err.message : 'Unable to show interstitial ad.',
    };
  } finally {
    await cleanup();
  }
}
