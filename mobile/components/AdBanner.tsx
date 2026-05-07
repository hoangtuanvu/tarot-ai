/**
 * AdBanner.tsx — Adaptive Banner ad component
 *
 * Shows a bottom banner ad when ads are enabled (non-premium user).
 * Returns null for premium users — no space reserved, no layout shift.
 *
 * Placement: Add at the BOTTOM of each tab screen's root view, outside ScrollView.
 *
 * EN: Use ADAPTIVE_BANNER for best fill rates across device sizes.
 * VI: Dùng ADAPTIVE_BANNER để tối ưu tỷ lệ hiển thị trên mọi kích thước màn hình.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  BannerAd,
  BannerAdSize,
} from 'react-native-google-mobile-ads';
import { BANNER_UNIT_ID } from '../constants/adUnits';
import { useAds } from '../hooks/useAds';

export function AdBanner() {
  const { showBanner } = useAds();

  if (!showBanner) return null;

  return (
    <View style={styles.container}>
      <BannerAd
        unitId={BANNER_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: false,
        }}
        onAdFailedToLoad={__DEV__ ? (err) => console.warn('[Ads] Banner failed:', err) : undefined}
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
