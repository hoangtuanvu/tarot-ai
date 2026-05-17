/**
 * googleMobileAds.ts — Safe wrapper for react-native-google-mobile-ads
 *
 * Loads the native module lazily via require() inside try-catch so the app
 * does NOT crash in Expo Go where RNGoogleMobileAdsModule is not registered
 * (TurboModuleRegistry.getEnforcing throws at import time in that environment).
 *
 * All ad files must import from here instead of directly from the package.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _mod: any = null;

try {
  _mod = require('react-native-google-mobile-ads');
} catch {
  if (__DEV__) console.warn('[Ads] RNGoogleMobileAdsModule not found — ads disabled (Expo Go?)');
}

/** True when the native ads module is registered and available. */
export const adsAvailable: boolean = _mod !== null;

export const MobileAds = _mod?.default ?? (() => ({ initialize: async () => {} }));

export const AdsConsent = _mod?.AdsConsent ?? {
  requestInfoUpdate: async () => ({ isConsentFormAvailable: false, status: 0, canRequestAds: false }),
  showForm: async () => {},
};

export const AdsConsentDebugGeography = _mod?.AdsConsentDebugGeography ?? {
  DISABLED: 0,
  EEA: 1,
  NOT_EEA: 2,
};

export const AdsConsentStatus = _mod?.AdsConsentStatus ?? {
  UNKNOWN: 0,
  REQUIRED: 1,
  NOT_REQUIRED: 2,
  OBTAINED: 3,
};

export const BannerAd = _mod?.BannerAd ?? (() => null);

export const BannerAdSize = _mod?.BannerAdSize ?? {
  ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER',
};

export const InterstitialAd = _mod?.InterstitialAd ?? {
  createForAdRequest: () => ({
    addAdEventListener: () => () => {},
    load: () => {},
    show: async () => {},
  }),
};

export const RewardedAd = _mod?.RewardedAd ?? {
  createForAdRequest: () => ({
    addAdEventListener: () => () => {},
    load: () => {},
    show: async () => {},
  }),
};

export const AdEventType = _mod?.AdEventType ?? {
  LOADED: 'loaded',
  ERROR: 'error',
  CLOSED: 'closed',
  OPENED: 'opened',
};

export const RewardedAdEventType = _mod?.RewardedAdEventType ?? {
  LOADED: 'loaded',
  EARNED_REWARD: 'earned_reward',
};

export const TestIds = _mod?.TestIds ?? {
  ADAPTIVE_BANNER: 'ca-app-pub-3940256099942544/2934735716',
  BANNER: 'ca-app-pub-3940256099942544/6300978111',
  INTERSTITIAL: 'ca-app-pub-3940256099942544/1033173712',
  REWARDED: 'ca-app-pub-3940256099942544/5224354917',
};
