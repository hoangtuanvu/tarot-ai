import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Platform, AppState } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { ThemeProvider, useTheme } from '../constants/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import '../i18n';
import { notificationsApi } from '../services/api';
import { configureGoogleSignIn } from '../services/googleSignIn';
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
    const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
    const easExtra = extra?.eas as { projectId?: string } | undefined;
    const easConfig = Constants.easConfig as { projectId?: string } | undefined;
    const projectId = easExtra?.projectId || easConfig?.projectId;
    if (!projectId) {
      console.warn('[Push] No projectId found — push token registration skipped. Set EXPO_EAS_PROJECT_ID in your environment.');
      return;
    }
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const deviceId = Constants.installationId || 'unknown';
    await notificationsApi.registerToken({
      device_id: deviceId,
      expo_push_token: tokenData.data,
      platform: Platform.OS,
    });
  } catch (e) {
    console.warn('Push token registration failed:', e);
  }
}

const INSIGHT_SPLASH_KEY = 'insight_splash_shown_date';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
    mutations: { retry: 1 },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loadStoredAuth } = useAuthStore();
  const { loadSettings } = useSettingsStore();
  const [checking, setChecking] = useState(true);
  const { colors } = useTheme();

  useEffect(() => {
    Promise.all([loadStoredAuth(), loadSettings()]).finally(() =>
      setChecking(false),
    );
  }, []);

  useEffect(() => {
    if (!checking && !isAuthenticated) {
      router.replace('/login');
    }
  }, [checking, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    registerForPushNotifications();
  }, [isAuthenticated]);

  // Notification tap routing
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response?.notification.request.content.data?.screen === 'insights') {
        router.push('/insights');
      }
    });

    const notifSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const screen = response.notification.request.content.data?.screen;
      if (screen === 'insights') {
        router.push('/insights');
      }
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

function ThemedStack() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" options={{ headerShown: false, animation: 'none' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="numerology/index" options={{ headerShown: false }} />
      <Stack.Screen name="articles/index" options={{ headerShown: false }} />
      <Stack.Screen name="articles/[id]" options={{ headerShown: false }} />
      <Stack.Screen
        name="tarot/reading"
        options={{ headerShown: false, presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
      />
      <Stack.Screen
        name="tarot/result"
        options={{ headerShown: false, presentation: 'card', contentStyle: { backgroundColor: colors.bg } }}
      />
    </Stack>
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
