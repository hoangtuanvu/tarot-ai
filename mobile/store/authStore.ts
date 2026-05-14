import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as ImageManipulator from 'expo-image-manipulator';
import { authApi, userApi, notificationsApi, userSettingsApi, setApiAccessToken, type AuthSession } from '../services/api';
import { useJourneyStore } from './journeyStore';

// Must match STORAGE_KEY in journeyStore.ts
const JOURNEY_STORAGE_KEY = 'journey_progress_v1';

interface User {
  id: number;
  email: string;
  name?: string;
  auth_provider?: 'email' | 'google' | 'apple';
  avatar_url?: string | null;
}

export type EmailLoginErrorReason = 'unverified' | 'invalid' | 'email_taken' | 'email_send_failed' | 'otp_invalid' | 'reset_invalid' | 'unknown';

export class EmailLoginError extends Error {
  reason: EmailLoginErrorReason;
  email: string;
  constructor(reason: EmailLoginErrorReason, email: string, message?: string) {
    super(message ?? reason);
    this.reason = reason;
    this.email = email;
  }
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    name?: string,
  ) => Promise<{ verificationRequired: true; email: string }>;
  verifyOtp: (email: string, code: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  uploadAvatar: (localUri: string, mimeType?: string) => Promise<void>;
  deleteAvatar: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
}

async function persistSession(session: AuthSession) {
  // If a different user is logging in on this device, clear their journey cache
  try {
    const storedUserStr = await AsyncStorage.getItem('user');
    if (storedUserStr) {
      const storedUser = JSON.parse(storedUserStr) as { id: number };
      if (storedUser.id !== session.id) {
        await AsyncStorage.removeItem(JOURNEY_STORAGE_KEY);
        useJourneyStore.getState().reset();
      }
    }
  } catch {
    // ignore — continue with login
  }

  const userPayload: User = {
    id: session.id,
    email: session.email,
    name: session.name,
    auth_provider: session.auth_provider ?? 'email',
    avatar_url: session.avatar_url ?? null,
  };
  await AsyncStorage.multiSet([
    ['accessToken', session.access_token],
    ['user', JSON.stringify(userPayload)],
  ]);
  setApiAccessToken(session.access_token);

  // Sync the device timezone to the backend so morning notifications
  // arrive at the correct local time. Fire-and-forget — login must not
  // fail if this request fails.
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) {
      userSettingsApi.update({ timezone: tz }).catch(() => {});
    }
  } catch {
    // ignore
  }

  return userPayload;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: false,
  isAuthenticated: false,

  loginWithGoogle: async () => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInGoogle();
      const user = await persistSession(response);
      set({
        user,
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginWithApple: async () => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInApple();
      const user = await persistSession(response);
      set({
        user,
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginWithEmail: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await authApi.login(email, password);
      const user = await persistSession(response);
      set({
        user,
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({ isLoading: false });
      const status = error?.response?.status;
      const detail: string = error?.response?.data?.detail ?? error?.response?.data?.message ?? '';
      if (status === 403 && (detail === 'email_not_verified' || detail.includes('email_not_verified'))) {
        throw new EmailLoginError('unverified', email);
      }
      if (status === 401) {
        throw new EmailLoginError('invalid', email, detail);
      }
      if (status === 400 && detail.toLowerCase().includes('social sign-in')) {
        throw new EmailLoginError('invalid', email, detail);
      }
      throw error;
    }
  },

  registerWithEmail: async (email, password, name) => {
    set({ isLoading: true });
    try {
      await authApi.register(email, password, name);
      set({ isLoading: false });
      return { verificationRequired: true, email };
    } catch (error: any) {
      set({ isLoading: false });
      const status = error?.response?.status;
      const detail: string = error?.response?.data?.detail ?? error?.response?.data?.message ?? '';
      if (status === 400 && detail.toLowerCase().includes('already exists')) {
        throw new EmailLoginError('email_taken', email, detail);
      }
      if ((status === 400 || status === 503) && detail.toLowerCase().includes('could not send')) {
        throw new EmailLoginError('email_send_failed', email, detail);
      }
      throw error;
    }
  },

  verifyOtp: async (email, code) => {
    set({ isLoading: true });
    try {
      const response = await authApi.verifyOtp(email, code);
      const user = await persistSession(response);
      set({
        user,
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({ isLoading: false });
      const status = error?.response?.status;
      const detail: string = error?.response?.data?.detail ?? error?.response?.data?.message ?? '';
      if (status === 400 && (detail.toLowerCase().includes('incorrect') || detail.toLowerCase().includes('expired'))) {
        throw new EmailLoginError('otp_invalid', email, detail);
      }
      throw error;
    }
  },

  resendOtp: async (email) => {
    await authApi.resendOtp(email);
  },

  resetPassword: async (email, code, newPassword) => {
    set({ isLoading: true });
    try {
      const response = await authApi.resetPassword(email, code, newPassword);
      const user = await persistSession(response);
      set({
        user,
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({ isLoading: false });
      const status = error?.response?.status;
      const detail: string = error?.response?.data?.detail ?? error?.response?.data?.message ?? '';
      if (
        status === 400 &&
        (detail.toLowerCase().includes('incorrect') || detail.toLowerCase().includes('expired'))
      ) {
        throw new EmailLoginError('reset_invalid', email, detail);
      }
      throw error;
    }
  },

  logout: async () => {
    // Unregister the push token from the backend before clearing auth so the
    // backend scheduler stops sending to this device. Fire-and-forget — if it
    // fails we still sign out locally.
    try {
      const deviceId = Constants.installationId || 'unknown';
      await notificationsApi.unregisterToken(deviceId);
    } catch {
      // non-blocking
    }
    try {
      await authApi.signOut();
    } catch {
      // ignore — sign out locally regardless
    } finally {
      // Keep journey data so same user can see their progress if they log back in today
      await AsyncStorage.multiRemove(['accessToken', 'user']);
      setApiAccessToken(null);
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
      });
    }
  },

  deleteAccount: async (password?: string) => {
    await authApi.deleteAccount(password);
    await AsyncStorage.multiRemove(['accessToken', 'user', JOURNEY_STORAGE_KEY]);
    setApiAccessToken(null);
    useJourneyStore.getState().reset();
    set({
      user: null,
      accessToken: null,
      isAuthenticated: false,
    });
  },

  loadStoredAuth: async () => {
    try {
      const [[, accessToken], [, userStr]] = await AsyncStorage.multiGet([
        'accessToken',
        'user',
      ]);

      if (!accessToken || !userStr) return;

      // Validate JWT structure (3 base64 segments)
      const parts = accessToken.split('.');
      if (parts.length !== 3) {
        await AsyncStorage.multiRemove(['accessToken', 'user']);
        return;
      }

      // Check expiry
      try {
        const payload = JSON.parse(atob(parts[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          await AsyncStorage.multiRemove(['accessToken', 'user']);
          return;
        }
      } catch {
        await AsyncStorage.multiRemove(['accessToken', 'user']);
        return;
      }

      set({
        user: JSON.parse(userStr),
        accessToken,
        isAuthenticated: true,
      });
      setApiAccessToken(accessToken);
    } catch {
      // silent — user will see login screen
    }
  },

  uploadAvatar: async (localUri, mimeType) => {
    // Compress & resize client-side before uploading: max 800px wide, JPEG 82% quality.
    // The server will further center-crop to 400×400, so we just need to reduce raw size.
    const compressed = await ImageManipulator.manipulateAsync(
      localUri,
      [{ resize: { width: 800 } }],
      { compress: 0.82, format: ImageManipulator.SaveFormat.JPEG },
    );
    const profile = await userApi.uploadAvatar(compressed.uri, 'image/jpeg');
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, avatar_url: profile.avatar_url };
      AsyncStorage.setItem('user', JSON.stringify(updated)).catch(() => {});
      return { user: updated };
    });
  },

  deleteAvatar: async () => {
    await userApi.deleteAvatar();
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, avatar_url: null };
      AsyncStorage.setItem('user', JSON.stringify(updated)).catch(() => {});
      return { user: updated };
    });
  },

  updateUser: async (patch) => {
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, ...patch };
      AsyncStorage.setItem('user', JSON.stringify(updated)).catch(() => {});
      return { user: updated };
    });
  },
}));
