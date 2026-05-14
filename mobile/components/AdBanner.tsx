/**
 * AdBanner.tsx — Adaptive Banner ad component
 *
 * Shows a bottom banner ad when ads are enabled (non-premium user).
 * Returns null for premium users — no space reserved, no layout shift.
 *
 * Placement: Add at the BOTTOM of each tab screen's root view, outside ScrollView.
 *
 * insideTabBar — pass this prop on tab screens so the banner clears the floating
 * tab bar. The tab bar is position:absolute (h=88 iOS / h=70 Android), and the
 * screen's SafeAreaView already accounts for the home-indicator inset, so we only
 * need to add the difference: tabBarHeight − insets.bottom.
 *
 * EN: Use ANCHORED_ADAPTIVE_BANNER for best fill rates across device sizes.
 * VI: Dùng ANCHORED_ADAPTIVE_BANNER để tối ưu tỷ lệ hiển thị trên mọi kích thước màn hình.
 */
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  BannerAd,
  BannerAdSize,
} from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BANNER_UNIT_ID } from '../constants/adUnits';
import { useAds } from '../hooks/useAds';

// Must match the height defined in app/(tabs)/_layout.tsx tabBarStyle
const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 88 : 70;

interface AdBannerProps {
  /**
   * Set true when rendering inside a tab screen. Adds the margin needed to
   * clear the absolute-positioned tab bar.
   * VI: Đặt true khi dùng trong màn tab để banner không bị che bởi thanh tab.
   */
  insideTabBar?: boolean;
}

export function AdBanner({ insideTabBar = false }: AdBannerProps) {
  const { showBanner } = useAds();
  const { bottom: bottomInset } = useSafeAreaInsets();

  if (!showBanner) return null;

  // SafeAreaView already handles bottomInset, so we only add the remaining
  // gap between the safe area edge and the top of the tab bar.
  const marginBottom = insideTabBar ? Math.max(0, TAB_BAR_HEIGHT - bottomInset) : 0;

  return (
    <View style={[styles.container, { marginBottom }]}>
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: false,
        }}
        // EN/VI: Always log so we can diagnose "no fill" / network errors in TestFlight.
        onAdFailedToLoad={(err) => {
          console.warn('[Ads] Banner failed to load:', err?.message ?? err, '| unitId=', BANNER_UNIT_ID);
        }}
        onAdLoaded={() => {
          if (__DEV__) console.log('[Ads] Banner loaded ✓');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
});
