/**
 * useRewardedAd.ts — Rewarded ad management hook
 *
 * User watches an ad voluntarily in exchange for unlocking an extra reading.
 *
 * Usage:
 *   const { isLoaded, show } = useRewardedAd({ onReward: () => grantExtraReading() });
 *
 * EN: The reward callback fires only if the user earns the reward (watched full ad).
 *     Pass an inline function safely — it's captured via ref to avoid stale closures.
 * VI: Callback reward chỉ chạy nếu user nhận được phần thưởng (xem xong quảng cáo).
 *     Có thể truyền inline function an toàn — được capture qua ref, tránh stale closure.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import {
  RewardedAd,
  RewardedAdEventType,
  AdEventType,
} from 'react-native-google-mobile-ads';
import { REWARDED_UNIT_ID } from '../constants/adUnits';
import { useAds } from './useAds';

interface UseRewardedAdOptions {
  /** Called when user earns the reward (watched full ad) */
  onReward: () => void;
}

export function useRewardedAd({ onReward }: UseRewardedAdOptions) {
  const { showRewarded } = useAds();
  const adRef = useRef<RewardedAd | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const unsubRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  // Keep onReward ref current so loadAd doesn't need it as a dependency.
  // This prevents loadAd from being re-created on every parent re-render.
  const onRewardRef = useRef(onReward);
  useEffect(() => {
    onRewardRef.current = onReward;
  }, [onReward]);

  const loadAd = useCallback(() => {
    if (!showRewarded) return;

    const ad = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, {
      requestNonPersonalizedAdsOnly: false,
    });
    adRef.current = ad;
    if (mountedRef.current) setIsLoaded(false);

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      if (mountedRef.current) setIsLoaded(true);
    });
    const unsubEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      onRewardRef.current();
    });
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      cleanup();
      if (mountedRef.current) setIsLoaded(false);
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      cleanup();
      if (mountedRef.current) setIsLoaded(false);
      // Only reload if still mounted and ads still enabled
      if (mountedRef.current && showRewarded) {
        loadAd();
      }
    });

    function cleanup() {
      unsubLoaded();
      unsubEarned();
      unsubError();
      unsubClosed();
      unsubRef.current = null;
    }

    unsubRef.current = cleanup;
    ad.load();
  }, [showRewarded]); // onReward intentionally excluded — use onRewardRef instead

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

  const show = useCallback(() => {
    if (!showRewarded) return;
    if (!isLoaded || !adRef.current) return;
    adRef.current.show();
  }, [isLoaded, showRewarded]);

  return { isLoaded, show };
}
