/**
 * ads.ts — AdMob consent + initialization
 *
 * Call `initAds()` once at app startup, BEFORE loading any ad components.
 * Handles:
 *   - Google UMP consent (GDPR for EU users)
 *   - iOS ATT (App Tracking Transparency) — triggered automatically by UMP
 *   - MobileAds SDK initialization
 *
 * EN: Must be called after auth state is resolved (see app/_layout.tsx).
 * VI: Phải được gọi sau khi kiểm tra auth xong (xem app/_layout.tsx).
 */
import MobileAds, {
  AdsConsent,
  AdsConsentDebugGeography,
  AdsConsentStatus,
} from 'react-native-google-mobile-ads';

let _initialized = false;

/**
 * Initialize AdMob with UMP consent flow.
 * Safe to call multiple times — runs only once per app session.
 *
 * EN: Consent must complete before any ad is loaded.
 * VI: Consent phải hoàn tất trước khi tải bất kỳ quảng cáo nào.
 */
export async function initAds(): Promise<void> {
  if (_initialized) return;

  try {
    const consentInfo = await AdsConsent.requestInfoUpdate({
      // In dev, simulate being in the EEA to test the consent form.
      // In production, disable debug geography so real location is used.
      debugGeography: __DEV__
        ? AdsConsentDebugGeography.EEA
        : AdsConsentDebugGeography.DISABLED,
    });

    // Show consent form if required (GDPR / EEA users, or status unknown)
    if (
      consentInfo.isConsentFormAvailable &&
      (consentInfo.status === AdsConsentStatus.REQUIRED ||
        consentInfo.status === AdsConsentStatus.UNKNOWN)
    ) {
      await AdsConsent.showForm();
    }
  } catch (err) {
    // Consent errors are non-fatal — continue to initialize ads without personalization
    if (__DEV__) console.warn('[Ads] Consent request failed:', err);
  }

  try {
    await MobileAds().initialize();
    _initialized = true;
    if (__DEV__) console.log('[Ads] MobileAds initialized ✓');
  } catch (err) {
    if (__DEV__) console.warn('[Ads] MobileAds initialization failed:', err);
  }
}
