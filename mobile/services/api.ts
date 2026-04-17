import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { runGoogleNativeSignIn } from './googleSignIn';

const configuredApiBaseUrl =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined)?.trim() || '';

const API_BASE_URL = (
  configuredApiBaseUrl || (__DEV__ ? 'http://localhost:6868' : 'https://healinglinh.life')
).replace(/\/$/, '');

const API_PREFIX = '/api/v1/tarot-ai';

let cachedAccessToken: string | null = null;
let accessTokenHydrated = false;
let cachedLanguage: string | null = null;
let languageHydrated = false;

export function setApiAccessToken(token: string | null) {
  cachedAccessToken = token;
  accessTokenHydrated = true;
}

export function setApiLanguage(language: string | null) {
  cachedLanguage = language;
  languageHydrated = true;
}

async function getAccessTokenCached() {
  if (!accessTokenHydrated) {
    cachedAccessToken = await AsyncStorage.getItem('accessToken');
    accessTokenHydrated = true;
  }
  return cachedAccessToken;
}

async function getLanguageCached() {
  if (!languageHydrated) {
    cachedLanguage = await AsyncStorage.getItem('app_language');
    languageHydrated = true;
  }
  return cachedLanguage;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor
api.interceptors.request.use(
  async (config) => {
    const token = await getAccessTokenCached();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const lang = await getLanguageCached();
    if (lang) {
      config.headers['Accept-Language'] = lang;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — clear auth on 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    if (status === 401) {
      await AsyncStorage.multiRemove(['accessToken', 'user']);
      setApiAccessToken(null);
    }
    return Promise.reject(error);
  },
);

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  signInGoogle: async () => {
    const googleUser = await runGoogleNativeSignIn();
    const response = await api.post(`${API_PREFIX}/auth/signin-google`, {
      email: googleUser.email,
      name: googleUser.name,
    });
    return response.data;
  },

  signInApple: async (identityToken: string, email?: string | null, name?: string | null) => {
    const response = await api.post(`${API_PREFIX}/auth/signin-apple`, {
      identity_token: identityToken,
      email,
      name,
    });
    return response.data;
  },

  signOut: async () => {
    const response = await api.post(`${API_PREFIX}/auth/signout`);
    return response.data;
  },
};

// ── Readings API ──────────────────────────────────────────────────────────────

export interface Reading {
  id: number;
  spread: string;
  question: string;
  reading_text: string;
  created_at: string;
  cards?: ReadingCard[];
}

export interface ReadingCard {
  id: number;
  card_id: number;
  position: number;
  reversed: boolean;
  content: string;
  card?: Card;
}

export interface Card {
  id: number;
  deck_id: number;
  code: string;
  name: string;
  keywords: string;
  meaning_short: string;
  meaning_long: string;
  image_url: string;
}

export interface Deck {
  id: number;
  slug: string;
  name: string;
  description: string;
  cover_image_url: string;
}

export const readingsApi = {
  create: async (data: { spread: string; question: string; deck_id?: number }) => {
    const response = await api.post(`${API_PREFIX}/readings/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/readings/entries`);
    return response.data;
  },
};

// ── Agent API (AI) ────────────────────────────────────────────────────────────

export const agentApi = {
  suggestSpreads: async (question: string) => {
    const response = await api.post(`${API_PREFIX}/agent/suggest-spreads`, { question });
    return response.data;
  },

  query: async (data: { question: string; spread: string; deck_id?: number }) => {
    const response = await api.post(`${API_PREFIX}/agent/query`, data);
    return response.data;
  },
};

// ── Cards & Decks API ─────────────────────────────────────────────────────────

export const cardsApi = {
  getCards: async (deckId: number) => {
    const response = await api.get(`${API_PREFIX}/cards/${deckId}/cards`);
    return response.data;
  },

  getDecks: async (): Promise<Deck[]> => {
    const response = await api.get(`${API_PREFIX}/decks/`);
    return response.data;
  },
};

// ── Numerology API ────────────────────────────────────────────────────────────

export const numerologyApi = {
  getProfile: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/profile`);
    return response.data;
  },

  createProfile: async (data: { full_name: string; birth_date: string }) => {
    const response = await api.post(`${API_PREFIX}/numerology/profile`, data);
    return response.data;
  },

  getDailyReading: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/reading/today`);
    return response.data;
  },

  getFullAnalysis: async () => {
    const response = await api.get(`${API_PREFIX}/numerology/full`);
    return response.data;
  },
};

// ── Compatibility API ─────────────────────────────────────────────────────────

export const compatibilityApi = {
  calculate: async (data: {
    their_birth_date: string;
    relationship_type: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility`, data);
    return response.data;
  },

  share: async (readingId: number) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility/share`, {
      reading_id: readingId,
    });
    return response.data;
  },
};

// ── Journal API ───────────────────────────────────────────────────────────────

export const journalApi = {
  create: async (data: { emoji: string; emotion_label: string; note?: string }) => {
    const response = await api.post(`${API_PREFIX}/journal/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/journal/entries`);
    return response.data;
  },
};

// ── Gratitude API ─────────────────────────────────────────────────────────────

export const gratitudeApi = {
  create: async (data: { emoji: string; gratitude_text: string; note?: string }) => {
    const response = await api.post(`${API_PREFIX}/gratitude/entries`, data);
    return response.data;
  },

  list: async () => {
    const response = await api.get(`${API_PREFIX}/gratitude/entries`);
    return response.data;
  },
};

// ── Feedback API ──────────────────────────────────────────────────────────────

export const feedbackApi = {
  submit: async (data: { type: string; message: string; email?: string; context?: object }) => {
    const response = await api.post(`${API_PREFIX}/feedback`, data);
    return response.data;
  },
};

// ── Notifications API ─────────────────────────────────────────────────────────

export const notificationsApi = {
  registerToken: async (data: {
    device_id: string;
    expo_push_token: string;
    platform?: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/notifications/register`, data);
    return response.data;
  },

  unregisterToken: async (deviceId: string) => {
    const response = await api.delete(`${API_PREFIX}/notifications/unregister`, {
      params: { device_id: deviceId },
    });
    return response.data;
  },
};

// ── Share API ─────────────────────────────────────────────────────────────────

export const shareApi = {
  getReading: async (token: string) => {
    const response = await api.get(`${API_PREFIX}/readings/share/${token}`);
    return response.data;
  },

  getCompatibility: async (token: string) => {
    const response = await api.get(`${API_PREFIX}/numerology/compatibility/share/${token}`);
    return response.data;
  },
};

export default api;
