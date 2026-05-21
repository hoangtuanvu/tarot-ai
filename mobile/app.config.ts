import type { ExpoConfig } from 'expo/config';

declare const process: {
  env: Record<string, string | undefined>;
};

// When APP_ENV=production (set by `npm run prebuild:ios:prod` or CI), load
// .env.production and OVERRIDE any matching values from the default .env
// that Expo CLI already auto-loaded. This is what keeps EXPO_PUBLIC_API_BASE_URL
// pointed at https://healinglinh.life:8443 in TestFlight / App Store builds
// instead of the developer's LAN IP from .env.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const dotenv = require('dotenv') as { config: (opts: { path: string; override?: boolean }) => { parsed?: Record<string, string>; error?: Error } };
const APP_ENV = process.env.APP_ENV?.trim() || 'development';
if (APP_ENV === 'production') {
  const result = dotenv.config({ path: '.env.production', override: true });
  if (result.error) {
    // eslint-disable-next-line no-console
    console.warn('[app.config] APP_ENV=production but .env.production failed to load:', result.error.message);
  } else {
    // eslint-disable-next-line no-console
    console.log('[app.config] Loaded .env.production (override). API =', process.env.EXPO_PUBLIC_API_BASE_URL);
  }
}

const DEFAULT_GOOGLE_IOS_CLIENT_ID = '422586422691-h2mqm0mhfdkqejcuq27d2hkel2o7djm8.apps.googleusercontent.com';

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
  name: 'HealingLinh',
  slug: 'tarot-ai',
  version: '1.0.1',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'healingtarot',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#1C3A47',  // dark teal-blue — matches new icon gradient top
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.healinglinh.tarot',
    usesAppleSignIn: true,
    buildNumber: '2',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSPhotoLibraryUsageDescription:
        'Allow HealingLinh to access your photo library to set a profile picture. / Cho phép HealingLinh truy cập thư viện ảnh để đặt ảnh hồ sơ.',
      NSCameraUsageDescription:
        'Allow HealingLinh to take a photo for your profile picture. / Cho phép HealingLinh chụp ảnh cho hồ sơ của bạn.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1C3A47',  // dark teal-blue — matches new icon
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
      'expo-image-picker',
      {
        photosPermission:
          'Allow HealinhLinh to access your photos to set a profile picture. / Cho phép HealinhLinh truy cập ảnh để đặt ảnh hồ sơ.',
        cameraPermission:
          'Allow HealinhLinh to use your camera to take a profile photo. / Cho phép HealinhLinh dùng camera để chụp ảnh hồ sơ.',
      },
    ],
    [
      './plugins/withAdmob',
      {
        // Google's official test App IDs — safe for development builds.
        // Replace with real IDs from https://admob.google.com before production.
        androidAppId: process.env.ADMOB_ANDROID_APP_ID ?? 'ca-app-pub-3940256099942544~3347511713',
        iosAppId: process.env.ADMOB_IOS_APP_ID ?? 'ca-app-pub-2697033536882620~2184328710',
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
