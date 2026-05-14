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
  const unsubRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  const loadAd = useCallback(() => {
    if (!showInterstitial) return;

    const ad = InterstitialAd.createForAdRequest(INTERSTITIAL_UNIT_ID, {
      requestNonPersonalizedAdsOnly: false,
    });
    adRef.current = ad;
    isLoadedRef.current = false;

    const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      if (mountedRef.current) isLoadedRef.current = true;
      if (__DEV__) console.log('[Ads] Interstitial loaded ✓');
    });
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, (err) => {
      console.warn('[Ads] Interstitial failed to load:', err?.message ?? err, '| unitId=', INTERSTITIAL_UNIT_ID);
      cleanup();
      isLoadedRef.current = false;
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      cleanup();
      // Only reload if still mounted and ads still enabled
      if (mountedRef.current && showInterstitial) {
        loadAd();
      }
    });

    function cleanup() {
      unsubLoaded();
      unsubError();
      unsubClosed();
      unsubRef.current = null;
    }

    unsubRef.current = cleanup;
    ad.load();
  }, [showInterstitial]);

  useEffect(() => {
    mountedRef.current = true;
    loadAd();
    return () => {
      mountedRef.current = false;
      unsubRef.current?.();
      unsubRef.current = null;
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

    try {
      adRef.current.show();
      _lastShownAt = now;
      return true;
    } catch (err) {
      if (__DEV__) console.warn('[Ads] Interstitial show failed:', err);
      return false;
    }
  }, [showInterstitial]);

  return { show };
}
