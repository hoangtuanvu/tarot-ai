import type { ExpoConfig } from 'expo/config';

declare const process: {
  env: Record<string, string | undefined>;
};

const DEFAULT_GOOGLE_IOS_CLIENT_ID = 'YOUR_GOOGLE_IOS_CLIENT_ID.apps.googleusercontent.com';

function getIosUrlScheme(clientId: string): string {
  const prefix = '.apps.googleusercontent.com';
  const trimmed = clientId.trim();
  if (!trimmed.endsWith(prefix)) {
    return `com.googleusercontent.apps.${trimmed}`;
  }
  const raw = trimmed.slice(0, -prefix.length);
  return `com.googleusercontent.apps.${raw}`;
}

const googleIosClientId =
  process.env.GOOGLE_IOS_CLIENT_ID?.trim() || DEFAULT_GOOGLE_IOS_CLIENT_ID;
const googleIosUrlScheme =
  process.env.GOOGLE_IOS_URL_SCHEME?.trim() || getIosUrlScheme(googleIosClientId);

const config: ExpoConfig = {
  name: 'Healing Tarot',
  slug: 'tarot-ai',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'healingtarot',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#1a1025',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.healinglinh.tarot',
    usesAppleSignIn: true,
    buildNumber: '1',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#1a1025',
    },
    package: 'com.healinglinh.tarot',
  },
  web: {
    bundler: 'metro',
  },
  plugins: [
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: googleIosUrlScheme },
    ],
    'expo-router',
    'expo-localization',
    'expo-apple-authentication',
    [
      'react-native-google-mobile-ads',
      {
        // Google's official test App IDs — safe for development builds.
        // Replace with real IDs from https://admob.google.com before production.
        androidAppId: process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713',
        iosAppId: process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-3940256099942544~1458002511',
        userTrackingUsageDescription:
          'This identifier will be used to deliver personalized ads to you. / Mã định danh này được dùng để hiển thị quảng cáo phù hợp với bạn.',
        skAdNetworkItems: [
          'cstr6suwn9.skadnetwork',
          '4fzdc2evr5.skadnetwork',
          '2fnua5tdw4.skadnetwork',
          'ydx93a7ass.skadnetwork',
          '5a6flpkh64.skadnetwork',
          'p78axxw29g.skadnetwork',
          'v72qych5uu.skadnetwork',
          'c6k4g5qg8m.skadnetwork',
          's39g8k73mm.skadnetwork',
          '3qcr597p9d.skadnetwork',
          '3sh42y64l3.skadnetwork',
          '8s468mfl3y.skadnetwork',
          '2u9pt9hc89.skadnetwork',
          '7ug5zh24hu.skadnetwork',
          'gta9lk7p23.skadnetwork',
          'vutu7akeur.skadnetwork',
          'y5ghdn53zk.skadnetwork',
          'n38lu8286q.skadnetwork',
          '47vhws6wlr.skadnetwork',
          'v9wttpbfk9.skadnetwork',
          'n66cz3y3bx.skadnetwork',
          'kbd757ywx3.skadnetwork',
          '9t245vhmpl.skadnetwork',
          'a2p9lx4jpn.skadnetwork',
          '22mmun2rn5.skadnetwork',
          '4468km3ulz.skadnetwork',
          '2779tugn9s.skadnetwork',
          'pwdxu55a5a.skadnetwork',
          'mlmmfzh3r3.skadnetwork',
          '578prtvx9j.skadnetwork',
          '4dzt52r2t5.skadnetwork',
          'e5fvkxwrpn.skadnetwork',
          '8c4e2ghe7u.skadnetwork',
          'zq492l623r.skadnetwork',
          '3rd42ekr43.skadnetwork',
        ],
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || '',
    googleIosClientId,
    eas: {
      projectId: process.env.EXPO_EAS_PROJECT_ID?.trim() || '',
    },
  },
};

export default config;
