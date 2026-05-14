/**
 * useAds.ts — Central ads configuration hook
 *
 * Controls whether ads are shown based on user's subscription status.
 * Currently all users see ads (isPremium = false).
 *
 * When subscription is added:
 *   Replace `const isPremium = false;`
 *   with: `const isPremium = useSubscriptionStore(s => s.isPremium);`
 *   No other ad files need to change.
 *
 * EN: Hook controls ALL ad visibility. Never put ad logic in individual components.
 * VI: Hook này kiểm soát TẤT CẢ hiển thị quảng cáo. Không đặt logic ads trong component riêng lẻ.
 */

export interface AdsConfig {
  /** Whether any ads should be shown at all */
  adsEnabled: boolean;
  /** Show banner ads on tab screens */
  showBanner: boolean;
  /** Allow showing interstitial ads */
  showInterstitial: boolean;
  /** Allow showing rewarded ads */
  showRewarded: boolean;
}

export function useAds(): AdsConfig {
  // TODO: When subscription is implemented, replace this with:
  // const isPremium = useSubscriptionStore(s => s.isPremium);
  const isPremium = false;

  // EN: Ads temporarily disabled — re-enable by setting adsEnabled = !isPremium.
  // VI: Quảng cáo tạm thời bị tắt — bật lại bằng cách đổi thành adsEnabled = !isPremium.
  const adsEnabled = false;

  return {
    adsEnabled,
    showBanner: adsEnabled,
    showInterstitial: adsEnabled,
    showRewarded: adsEnabled,
  };
}
