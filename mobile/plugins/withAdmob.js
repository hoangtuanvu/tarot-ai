/**
 * Custom Expo config plugin for react-native-google-mobile-ads.
 *
 * Replaces the package-bundled plugin which is only available in v15+.
 * Compatible with any version of react-native-google-mobile-ads (v13–v16).
 *
 * What this does:
 *   iOS  — adds GADApplicationIdentifier, NSUserTrackingUsageDescription,
 *           and SKAdNetworkItems to Info.plist
 *   Android — adds com.google.android.gms.ads.APPLICATION_ID meta-data to
 *              AndroidManifest.xml
 *
 * @param {import('@expo/config-plugins').ConfigPlugin} config
 * @param {{ androidAppId: string, iosAppId: string, userTrackingUsageDescription?: string, skAdNetworkItems?: string[] }} props
 */

const { withInfoPlist, withAndroidManifest } = require('@expo/config-plugins');

function withAdmobIos(config, { iosAppId, userTrackingUsageDescription, skAdNetworkItems = [] }) {
  return withInfoPlist(config, (cfg) => {
    // AdMob app identifier — required, build fails without it
    cfg.modResults['GADApplicationIdentifier'] = iosAppId;

    // App Tracking Transparency usage description (iOS 14+)
    if (userTrackingUsageDescription) {
      cfg.modResults['NSUserTrackingUsageDescription'] = userTrackingUsageDescription;
    }

    // SKAdNetwork identifiers for ad attribution
    if (skAdNetworkItems.length > 0) {
      cfg.modResults['SKAdNetworkItems'] = skAdNetworkItems.map((id) => ({
        SKAdNetworkIdentifier: id,
      }));
    }

    return cfg;
  });
}

function withAdmobAndroid(config, { androidAppId }) {
  return withAndroidManifest(config, (cfg) => {
    const mainApplication = cfg.modResults.manifest.application?.[0];
    if (!mainApplication) return cfg;

    if (!Array.isArray(mainApplication['meta-data'])) {
      mainApplication['meta-data'] = [];
    }

    // Remove any existing entry to avoid duplicates
    mainApplication['meta-data'] = mainApplication['meta-data'].filter(
      (item) => item.$?.['android:name'] !== 'com.google.android.gms.ads.APPLICATION_ID'
    );

    // Add the AdMob Application ID meta-data
    mainApplication['meta-data'].push({
      $: {
        'android:name': 'com.google.android.gms.ads.APPLICATION_ID',
        'android:value': androidAppId,
      },
    });

    return cfg;
  });
}

/**
 * Main plugin export.
 */
function withAdmob(config, props) {
  config = withAdmobIos(config, props);
  config = withAdmobAndroid(config, props);
  return config;
}

module.exports = withAdmob;
