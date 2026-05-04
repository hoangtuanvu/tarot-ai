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
