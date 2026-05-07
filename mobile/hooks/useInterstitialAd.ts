/**
 * useInterstitialAd.ts — Interstitial ad management hook
 *
 * Preloads an interstitial ad and exposes a `show()` function.
 * Throttle: maximum 1 interstitial per 120 seconds globally.
 *
 * Usage:
 *   const { show } = useInterstitialAd();
 *   // After tarot reading result is shown:
 *   await show();
 *
 * EN: The ad is preloaded when the hook mounts, and reloaded automatically after closing.
 * VI: Quảng cáo được tải trước khi hook mount, và tự động tải lại sau khi đóng.
 */
import { useEffect, useRef, useCallback } from 'react';
import {
  InterstitialAd,
  AdEventType,
} from 'react-native-google-mobile-ads';
import { INTERSTITIAL_UNIT_ID } from '../constants/adUnits';
import { useAds } from './useAds';

// Global throttle — shared across all component instances
const THROTTLE_MS = 120_000; // 2 minutes
let _lastShownAt = 0;

export function useInterstitialAd() {
  const { showInterstitial } = useAds();
  const adRef = useRef<InterstitialAd | null>(null);
  const isLoadedRef = useRef(false);

  const loadAd = useCallback(() => {
    if (!showInterstitial) return;

    const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_UNIT_ID, {
      requestNonPersonalizedAdsOnly: false,
    });
    adRef.current = ad;
    isLoadedRef.current = false;

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      isLoadedRef.current = true;
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      unsubLoaded();
      unsubClosed();
      // Reload for next use
      loadAd();
    });
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      unsubLoaded();
      unsubClosed();
      unsubError();
      isLoadedRef.current = false;
    });

    ad.load();
  }, [showInterstitial]);

  useEffect(() => {
    loadAd();
    return () => {
      adRef.current = null;
    };
  }, [loadAd]);

  /**
   * Show the interstitial if loaded and throttle permits.
   * @returns Promise<boolean> — true if ad was shown, false if skipped
   *
   * EN: Non-blocking — caller does not need to await. Returns immediately.
   * VI: Không blocking — caller không cần await. Trả về ngay.
   */
  const show = useCallback(async (): Promise<boolean> => {
    if (!showInterstitial) return false;
    if (!isLoadedRef.current || !adRef.current) return false;

    const now = Date.now();
    if (now - _lastShownAt < THROTTLE_MS) {
      if (__DEV__) {
        const remainingSec = Math.round((THROTTLE_MS - (now - _lastShownAt)) / 1000);
        console.log(`[Ads] Interstitial throttled — ${remainingSec}s remaining`);
      }
      return false;
    }

    _lastShownAt = now;
    adRef.current.show();
    return true;
  }, [showInterstitial]);

  return { show };
}
