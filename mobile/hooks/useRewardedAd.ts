/**
 * useRewardedAd.ts — Rewarded ad management hook
 *
 * User watches an ad voluntarily in exchange for unlocking an extra reading.
 *
 * Usage:
 *   const { isLoaded, show } = useRewardedAd({ onReward: () => grantExtraReading() });
 *
 * EN: The reward callback fires only if the user earns the reward (watched full ad).
 * VI: Callback reward chỉ chạy nếu user nhận được phần thưởng (xem xong quảng cáo).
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

  const loadAd = useCallback(() => {
    if (!showRewarded) return;

    const ad = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, {
      requestNonPersonalizedAdsOnly: false,
    });
    adRef.current = ad;
    setIsLoaded(false);

    const unsubLoaded = ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setIsLoaded(true);
    });
    const unsubEarned = ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
      onReward();
    });
    const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
      unsubLoaded();
      unsubEarned();
      unsubClosed();
      setIsLoaded(false);
      // Reload for next use
      loadAd();
    });
    const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
      unsubLoaded();
      unsubEarned();
      unsubClosed();
      unsubError();
      setIsLoaded(false);
    });

    ad.load();
  }, [showRewarded, onReward]);

  useEffect(() => {
    loadAd();
    return () => {
      adRef.current = null;
    };
  }, [loadAd]);

  const show = useCallback(() => {
    if (!isLoaded || !adRef.current) return;
    adRef.current.show();
  }, [isLoaded]);

  return { isLoaded, show };
}
