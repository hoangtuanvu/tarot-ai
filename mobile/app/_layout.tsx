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
import { useAppVersionCheck } from '../hooks/useAppVersionCheck';
import { ForceUpdateModal } from '../components/ForceUpdateModal';
import { SoftUpdateBanner } from '../components/SoftUpdateBanner';

// Configure Google Sign-In if available (not available in Expo Go)
try {
  configureGoogleSignIn(Constants.expoConfig?.extra?.googleIosClientId as string | undefined);
} catch (e) {
  console.warn('Google Sign-In configuration skipped:', e);
}

// Allow notifications to show a banner even when the app is in the foreground.
// Without this handler, iOS silently drops foreground notifications and the
// addNotificationResponseReceivedListener tap callback never fires.
// / Cho phép hiển thị banner notification khi app đang mở ở foreground.
// Không có handler này, iOS bỏ qua notification foreground và tap callback
// không bao giờ được gọi.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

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

  // Tracks notification request identifiers already routed in this session so
  // the same tap is never processed twice — guards against the case where
  // `getLastNotificationResponseAsync` (cold-launch) AND the foreground
  // listener both fire for a single tap.
  // / Lưu các identifier đã xử lý — tránh route trùng khi cả cold-launch
  // callback và listener foreground đều fire cho cùng 1 lần nhấn.
  const handledNotifIdsRef = React.useRef<Set<string>>(new Set());

  /**
   * Route a notification tap, or defer it until auth is ready. Dedupes by
   * notification request identifier so the same tap is processed exactly once.
   *
   * / Điều hướng theo notification, hoặc hoãn đến khi auth xong. Khử trùng
   * theo identifier để mỗi lần nhấn chỉ xử lý đúng 1 lần.
   */
  const handleNotificationTap = React.useCallback(
    (identifier: string | undefined, payload: NotificationPayload) => {
      if (identifier) {
        if (handledNotifIdsRef.current.has(identifier)) return;
        handledNotifIdsRef.current.add(identifier);
      }
      if (!payload.type && !payload.screen) return;
      // Mark session as notification-launched so the insight splash is suppressed.
      // / Đánh dấu session mở từ notification — ngăn insight splash cướp navigation.
      notificationLaunchedRef.current = true;
      if (authReadyRef.current) {
        const route = resolveNotificationLink(payload);
        if (route) router.push(route as never);
      } else {
        // Auth still pending — store for the auth-resolution effect to flush.
        // / Auth chưa xong — lưu lại, effect dưới sẽ navigate sau.
        pendingNotifDataRef.current = payload;
      }
    },
    [],
  );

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
      // Defer to the next event-loop tick so the initial navigation
      // (index.tsx <Redirect href="/(tabs)/home">) has fully committed before
      // we push the deep-link screen.  Without this, router.push can race
      // with the replace() inside <Redirect> and be overwritten.
      // / Trì hoãn sang tick tiếp theo để <Redirect> ở index.tsx hoàn thành
      // trước khi push màn deep link — tránh bị replace() ghi đè.
      setTimeout(() => {
        const route = resolveNotificationLink(pending);
        if (route) router.push(route as never);
      }, 0);
    }
  }, [checking, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    registerForPushNotifications();
  }, [isAuthenticated]);

  // Notification tap routing
  useEffect(() => {
    // Cold-launch case: app was closed when user tapped the notification.
    // Build the full typed payload and route via the shared handler, which
    // either navigates immediately (auth ready) or defers (auth pending).
    // / App đang đóng khi user nhấn notification: build payload, dùng handler
    // chung để navigate ngay hoặc hoãn đến khi auth xong.
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const rawData = response.notification.request.content.data;
      console.log('[push] cold-launch data:', rawData);
      if (!rawData) return;
      handleNotificationTap(response.notification.request.identifier, {
        type:   rawData.type   as string            | undefined,
        screen: rawData.screen as string            | undefined,
        params: rawData.params as NotificationParams | undefined,
      });
    });

    // Foreground / background case: app is already running when user taps.
    // Goes through the same dedup + auth-defer pipeline so a tap that fires
    // before auth resolves is not lost to the /login redirect, and so a
    // duplicate event for the same notification is ignored.
    // / Khi app đang chạy: dùng chung pipeline khử trùng + hoãn theo auth.
    const notifSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const rawData = response.notification.request.content.data;
      console.log('[push] tap data:', rawData);
      handleNotificationTap(response.notification.request.identifier, {
        type:   rawData?.type   as string            | undefined,
        screen: rawData?.screen as string            | undefined,
        params: rawData?.params as NotificationParams | undefined,
      });
    });

    return () => notifSubscription.remove();
  }, [handleNotificationTap]);

  // Daily insight splash — once per day, authenticated users only
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkAndShowInsightSplash = async () => {
      // Guard 1 (sync): bail immediately if this session was notification-launched.
      // / Kiểm tra trước (sync): thoát ngay nếu session mở từ notification.
      if (notificationLaunchedRef.current) return;
      try {
        const today = new Date().toISOString().slice(0, 10);
        const lastShown = await AsyncStorage.getItem(INSIGHT_SPLASH_KEY);
        // Guard 2 (post-await): the notification tap event may have arrived during
        // the async gap above — re-check so we don't push /insights over the deep link.
        // This is the main remaining race: AppState 'active' fires before the
        // notification tap event reaches JS; getItem resolves while the tap is
        // in-flight; without this re-check the splash would override the deep link.
        // / Kiểm tra lại sau await: sự kiện tap notification có thể đến trong khoảng
        // async trên — nếu đến rồi thì không push /insights đè lên deep link.
        if (notificationLaunchedRef.current) return;
        if (lastShown === today) return;
        await AsyncStorage.setItem(INSIGHT_SPLASH_KEY, today);
        // Guard 3 (post-await): same reasoning — covers the setItem async gap.
        // / Kiểm tra lần 3 sau setItem: cùng lý do như trên.
        if (notificationLaunchedRef.current) return;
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

  // Check server-configured version gates.
  // forceUpdate → block the app entirely (non-dismissable modal).
  // softUpdate  → show a dismissable banner at the top of the screen.
  // Runs in parallel with font loading so it doesn't add to startup time.
  // / Kiểm tra gate phiên bản từ server.
  // forceUpdate → chặn app (modal bắt buộc). softUpdate → banner gợi ý.
  // Chạy song song với tải font để không tăng thời gian khởi động.
  const { forceUpdate, softUpdate, storeUrl, checking: versionChecking } = useAppVersionCheck();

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
          {/* Force-update gate: shown before AuthGate so even unauthenticated
              users are blocked.  Checks skip until versionChecking=false to
              avoid a flash of the modal before the server responds.
              / Gate bắt buộc cập nhật: hiện trước AuthGate, kể cả người dùng
              chưa đăng nhập.  Chờ versionChecking=false để tránh flash modal. */}
          {!versionChecking && (
            <ForceUpdateModal visible={forceUpdate} storeUrl={storeUrl} />
          )}
          {/* Soft-update banner: overlays the full app UI but is dismissable. */}
          <SoftUpdateBanner visible={!versionChecking && softUpdate} storeUrl={storeUrl} />
          <AuthGate>
            <ThemedStack />
          </AuthGate>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
