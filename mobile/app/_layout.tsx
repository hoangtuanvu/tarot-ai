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
import {
  resolveNotificationLink,
  type NotificationPayload,
  type NotificationParams,
} from '../services/notificationRouter';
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

// Notification routing is handled by services/notificationRouter.ts.
// resolveNotificationLink is imported above.

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loadStoredAuth } = useAuthStore();
  const { loadSettings } = useSettingsStore();
  const [checking, setChecking] = useState(true);
  const { colors } = useTheme();

  // Holds the full notification payload from a cold-launch tap.
  // Navigation is deferred until auth resolves so the deep link survives
  // the login redirect.
  // / Lưu toàn bộ payload notification khi app mở từ cold-launch.
  // Phải chờ auth xong mới navigate để tránh bị redirect về /login mất deep link.
  const pendingNotifDataRef = React.useRef<NotificationPayload | null>(null);

  // Flipped to true once checking=false && isAuthenticated — lets the async
  // getLastNotificationResponseAsync callback navigate immediately if it
  // resolves after auth has already completed.
  // / Đánh dấu auth đã xong — cho phép cold-launch callback navigate ngay.
  const authReadyRef = React.useRef(false);

  // True whenever the current app session was triggered by a notification tap
  // (cold-launch OR background→foreground resume).
  // Used to suppress the daily insight splash so it does not fight with the
  // notification's own deep link.
  // / True khi session được mở/resume qua notification — ngăn insight splash
  // cướp điều hướng của deep link notification.
  const notificationLaunchedRef = React.useRef(false);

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
    const pending = pendingNotifDataRef.current;
    if (pending) {
      pendingNotifDataRef.current = null;
      const route = resolveNotificationLink(pending);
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
    // Build the full typed payload and defer navigation until auth resolves.
    // / App đang đóng khi user nhấn notification: build payload, chờ auth xong mới navigate.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      const rawData = response?.notification.request.content.data;
      console.log('[push] cold-launch data:', rawData);
      if (!rawData) return;
      const payload: NotificationPayload = {
        type:   rawData.type   as string            | undefined,
        screen: rawData.screen as string            | undefined,
        params: rawData.params as NotificationParams | undefined,
      };
      if (!payload.type && !payload.screen) return;
      // Mark session as notification-launched so the insight splash is suppressed.
      // / Đánh dấu session mở từ notification — ngăn insight splash cướp navigation.
      notificationLaunchedRef.current = true;
      if (authReadyRef.current) {
        // Auth already resolved before this async resolved — navigate now.
        const route = resolveNotificationLink(payload);
        console.log('[push] cold-launch → push route:', route);
        if (route) router.push(route as never);
      } else {
        // Auth still pending — store for the auth-resolution effect.
        pendingNotifDataRef.current = payload;
      }
    });

    // Foreground / background case: app is already running.
    // User is authenticated at this point so navigate immediately.
    // / App đang chạy (foreground/background) khi user nhấn notification: navigate ngay.
    const notifSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const rawData = response.notification.request.content.data;
      console.log('[push] tap data:', rawData);
      const payload: NotificationPayload = {
        type:   rawData?.type   as string            | undefined,
        screen: rawData?.screen as string            | undefined,
        params: rawData?.params as NotificationParams | undefined,
      };
      if (!payload.type && !payload.screen) return;
      // Mark session as notification-launched so the insight splash is suppressed.
      // / Đánh dấu session resume từ notification — ngăn insight splash cướp navigation.
      notificationLaunchedRef.current = true;
      const route = resolveNotificationLink(payload);
      console.log('[push] tap → push route:', route);
      if (route) router.push(route as never);
    });

    return () => notifSubscription.remove();
  }, []);

  // Daily insight splash — once per day, authenticated users only
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkAndShowInsightSplash = async () => {
      // If this session was opened via a notification tap, the notification's
      // own deep link already handles routing — skip the splash to avoid a
      // double-push and the race condition that caused the redirect bug.
      // / Nếu session được mở từ notification, deep link của notification đã xử lý
      // routing — bỏ qua splash để tránh double-push và race condition.
      if (notificationLaunchedRef.current) return;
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
