/**
 * adUnits.ts — AdMob Unit IDs
 *
 * Development: Uses Google test IDs (safe, always return test ads).
 * Production: Replace TODO placeholders with real unit IDs from AdMob Console.
 *
 * Test IDs: https://developers.google.com/admob/android/test-ads
 *
 * VI: Development dùng test IDs của Google (an toàn, luôn trả về quảng cáo test).
 * Production: Thay thế các TODO bằng real unit IDs từ AdMob Console.
 */
import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

const IS_DEV = __DEV__;

// ── Banner ────────────────────────────────────────────────────────────────────
export const BANNER_UNIT_ID: string = IS_DEV
    ? TestIds.ADAPTIVE_BANNER
    : Platform.select({
        ios: 'ca-app-pub-2697033536882620/7941491811',
        android: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',  // TODO: replace with real Android banner unit ID
    }) ?? TestIds.ADAPTIVE_BANNER;

// ── Interstitial ──────────────────────────────────────────────────────────────
export const INTERSTITIAL_UNIT_ID: string = IS_DEV
    ? TestIds.INTERSTITIAL
    : Platform.select({
        ios: 'ca-app-pub-2697033536882620/4475899842',
        android: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',  // TODO: replace with real Android interstitial unit ID
    }) ?? TestIds.INTERSTITIAL;

// ── Rewarded ──────────────────────────────────────────────────────────────────
export const REWARDED_UNIT_ID: string = IS_DEV
    ? TestIds.REWARDED
    : Platform.select({
        ios: 'ca-app-pub-2697033536882620/5162295553',
        android: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',  // TODO: replace with real Android rewarded unit ID
    }) ?? TestIds.REWARDED;
