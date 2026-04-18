import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, setApiAccessToken } from '../services/api';

interface User {
  id: number;
  email: string;
  name?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  loginWithGoogle: () => Promise<void>;
  loginWithApple: (identityToken: string, email?: string | null, name?: string | null) => Promise<void>;
  loginAsDev: () => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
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

      await AsyncStorage.multiSet([
        ['accessToken', response.access_token],
        ['user', JSON.stringify({ id: response.id, email: response.email, name: response.name })],
      ]);
      setApiAccessToken(response.access_token);

      set({
        user: { id: response.id, email: response.email, name: response.name },
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loginWithApple: async (identityToken, email, name) => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInApple(identityToken, email, name);

      await AsyncStorage.multiSet([
        ['accessToken', response.access_token],
        ['user', JSON.stringify({ id: response.id, email: response.email, name: response.name })],
      ]);
      setApiAccessToken(response.access_token);

      set({
        user: { id: response.id, email: response.email, name: response.name },
        accessToken: response.access_token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // Dev mode bypass - sets mock credentials without API call
  loginAsDev: async () => {
    try {
      set({ isLoading: true });
      const response = await authApi.signInDev();
      const devUser = {
        id: response.id,
        email: response.email,
        name: response.name,
      };
      const accessToken = response.access_token;

      await AsyncStorage.multiSet([
        ['accessToken', accessToken],
        ['user', JSON.stringify(devUser)],
      ]);
      setApiAccessToken(accessToken);

      set({
        user: devUser,
        accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authApi.signOut();
    } catch {
      // ignore — sign out locally regardless
    } finally {
      await AsyncStorage.multiRemove(['accessToken', 'user']);
      setApiAccessToken(null);
      set({
        user: null,
        accessToken: null,
        isAuthenticated: false,
      });
    }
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
}));
