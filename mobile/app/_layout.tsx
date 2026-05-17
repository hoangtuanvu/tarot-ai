import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Platform, AppState } from 'react-native';
import { Stack, router, usePathname } from 'expo-router';
import { analytics } from '../services/analytics';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../utils/queryClient';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { ThemeProvider, useTheme } from '../constants/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import '../i18n';
import { notificationsApi } from '../services/api';
import { configureGoogleSignIn } from '../services/googleSignIn';
import { initAds } from '../services/ads';
import { getStableDeviceId } from '../utils/deviceId';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  Lora_400Regular,
  Lora_500Medium,
  Lora_600SemiBold,
  Lora_700Bold,
} from '@expo-google-fonts/lora';

// Configure Google Sign-In if available (not available in Expo Go)
try {
  configureGoogleSignIn(Constants.expoConfig?.extra?.googleIosClientId as string | undefined);
} catch (e) {
  console.warn('Google Sign-In configuration skipped:', e);
}

async function registerForPushNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') return;

  try {
    // getDevicePushTokenAsync returns the native APNs token (iOS) or FCM token (Android)
    // — no EAS project ID required, works in any standalone build.
    const tokenData = await Notifications.getDevicePushTokenAsync();
    const deviceId = await getStableDeviceId();
    await notificationsApi.registerToken({
      device_id: deviceId,
      device_token: tokenData.data,
      platform: tokenData.type, // 'ios' | 'android'
    });
  } catch {
    // Expected in dev/simulator environments without the "aps-environment" entitlement.
    // Fail silently — the app works fine without push tokens.
  }
}

const INSIGHT_SPLASH_KEY = 'insight_splash_shown_date';

/**
 * Map a backend notification `screen` value to an expo-router path.
 * Keep in sync with notification_sender.py data payloads.
 * / Ánh xạ giá trị `screen` từ backend sang đường dẫn expo-router.
 */
function resolveNotificationRoute(screen: string): string | null {
  switch (screen) {
    case 'insights':  return '/insights';
    case 'home':      return '/(tabs)/home';
    case 'tarot':     return '/(tabs)/tarot';
    case 'journal':   return '/(tabs)/journal';
    case 'gratitude': return '/(tabs)/gratitude';
    case 'reflect':   return '/(tabs)/reflect';
    default:          return null;
  }
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loadStoredAuth } = useAuthStore();
  const { loadSettings } = useSettingsStore();
  const [checking, setChecking] = useState(true);
  const { colors } = useTheme();

  // Holds the `screen` value from a cold-launch notification tap.
  // Navigation must be deferred until auth has resolved to prevent the deep
  // link being clobbered by the login redirect.
  // / Lưu giá trị `screen` khi app mở từ notification (cold launch).
  // Phải chờ auth xong mới navigate để tránh bị redirect về /login mất deep link.
  const pendingNotifScreenRef = React.useRef<string | null>(null);
  // Flipped to true once checking=false && isAuthenticated — lets the async
  // getLastNotificationResponseAsync callback navigate immediately if it
  // resolves after auth has already completed.
  const authReadyRef = React.useRef(false);

  useEffect(() => {
    Promise.all([loadStoredAuth(), loadSettings()])
      .then(() => initAds())
      .catch(() => {}) // initAds() has its own error handling; this prevents unhandled rejection
      .finally(() => setChecking(false));
  }, []);

  // Auth resolution: redirect to login OR navigate to pending deep link.
  useEffect(() => {
    if (checking) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    // User is authenticated — flush any pending cold-launch deep link.
    authReadyRef.current = true;
    const pending = pendingNotifScreenRef.current;
    if (pending) {
      pendingNotifScreenRef.current = null;
      const route = resolveNotificationRoute(pending);
      if (route) router.push(route as never);
    }
  }, [checking, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    registerForPushNotifications();
  }, [isAuthenticated]);

  // Notification tap routing
  useEffect(() => {
    // Cold-launch case: app was closed when user tapped the notification.
    // Store the screen and let the auth-resolution effect handle navigation
    // so the deep link survives the login redirect.
    // / App đang đóng khi user nhấn notification: lưu screen, để auth effect navigate sau.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      const data = response?.notification.request.content.data;
      console.log('[push] cold-launch data:', data);
      const screen = data?.screen as string | undefined;
      if (!screen) return;
      if (authReadyRef.current) {
        // Auth already resolved before this async resolved — navigate now.
        const route = resolveNotificationRoute(screen);
        console.log('[push] cold-launch → push route:', route);
        if (route) router.push(route as never);
      } else {
        // Auth still pending — store for the auth-resolution effect.
        pendingNotifScreenRef.current = screen;
      }
    });

    // Foreground / background case: app is already running.
    // User is authenticated at this point so navigate immediately.
    // / App đang chạy khi user nhấn notification: navigate ngay lập tức.
    const notifSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      console.log('[push] tap data:', data);
      const screen = data?.screen as string | undefined;
      if (!screen) return;
      const route = resolveNotificationRoute(screen);
      console.log('[push] tap → push route:', route);
      if (route) router.push(route as never);
    });

    return () => notifSubscription.remove();
  }, []);

  // Daily insight splash — once per day, authenticated users only
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkAndShowInsightSplash = async () => {
      try {
        const today = new Date().toISOString().slice(0, 10);
        const lastShown = await AsyncStorage.getItem(INSIGHT_SPLASH_KEY);
        if (lastShown === today) return;
        await AsyncStorage.setItem(INSIGHT_SPLASH_KEY, today);
        router.push('/insights');
      } catch {
        // Never crash on this optional feature
      }
    };

    const timer = setTimeout(checkAndShowInsightSplash, 1500);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkAndShowInsightSplash();
      }
    });

    return () => {
      clearTimeout(timer);
      appStateSub.remove();
    };
  }, [isAuthenticated]);

  if (checking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

/** Tracks expo-router screen changes as GA4 screen_view events. */
function ScreenTracker() {
  const pathname = usePathname();
  useEffect(() => {
    analytics.screenView(pathname);
  }, [pathname]);
  return null;
}

function ThemedStack() {
  const { colors } = useTheme();
  return (
    <>
      <ScreenTracker />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" options={{ animation: 'none' }} />
        <Stack.Screen
          name="tarot/reading"
          options={{ presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
        />
        <Stack.Screen
          name="tarot/result"
          options={{ presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Lora_400Regular,
    Lora_500Medium,
    Lora_600SemiBold,
    Lora_700Bold,
  });

  useEffect(() => {
    if (fontError) {
      console.warn('Custom fonts failed to load. Falling back to system fonts.', fontError);
    }
  }, [fontError]);

  // Keep splash behavior while fonts load, but fail open on load errors.
  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ThemedStatusBar />
          <AuthGate>
            <ThemedStack />
          </AuthGate>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
