import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { runGoogleNativeSignIn } from './googleSignIn';

const configuredApiBaseUrl =
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined)?.trim() || '';

function detectExpoHost(): string | null {
  const expoConfigHostUri = (Constants.expoConfig as { hostUri?: string } | null)?.hostUri;
  if (expoConfigHostUri) {
    return expoConfigHostUri.split(':')[0] ?? null;
  }

  const legacyManifestHost = (
    (Constants as unknown as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost
  );
  if (legacyManifestHost) {
    return legacyManifestHost.split(':')[0] ?? null;
  }

  return null;
}

function resolveApiBaseUrl(): string {
  if (configuredApiBaseUrl) {
    return configuredApiBaseUrl.replace(/\/$/, '');
  }

  if (!__DEV__) {
    return 'https://healinglinh.life:8443';
  }

  const expoHost = detectExpoHost();
  if (expoHost && expoHost !== 'localhost' && expoHost !== '127.0.0.1') {
    return `http://${expoHost}:6868`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:6868';
  }

  return 'http://localhost:6868';
}

export const API_BASE_URL = resolveApiBaseUrl();

const API_PREFIX = '/api/v1/tarot-ai';
const DEFAULT_DECK_ID = 1;

export interface SpreadObjectPayload {
  id: string;
  name: string;
  description: string;
  positions: string[];
}

const LEGACY_SPREAD_TO_ID: Record<string, string> = {
  single: 'single-card',
  three_card: 'three-card',
  daily: 'single-card',
  five_card: 'five-card',
  clarity_three: 'clarity-three',
  action_three: 'action-three',
};

export function buildAgentQueryPayload(data: {
  question: string;
  spread?: string;
  spread_id?: string;
  deck_id?: number;
  spread_object?: SpreadObjectPayload;
  lang?: string;
}) {
  const spreadId = data.spread_id ?? (data.spread ? LEGACY_SPREAD_TO_ID[data.spread] ?? data.spread : 'single-card');

  return {
    question: data.question,
    deck_id: data.deck_id ?? DEFAULT_DECK_ID,
    spread_id: spreadId,
    ...(data.spread_object ? { spread_object: data.spread_object } : {}),
    ...(data.lang ? { lang: data.lang } : {}),
  };
}

export function buildClarificationPayload(data: {
  question: string;
  spread?: string;
  spread_id?: string;
  deck_id?: number;
  spread_object?: SpreadObjectPayload;
  lang?: string;
}) {
  return buildAgentQueryPayload(data);
}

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
    // Forward the device's IANA timezone so the backend can compute
    // "today" against the user's local midnight (fixes daily-card /
    // numerology / journey reset bugs in non-UTC timezones).
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        config.headers['X-Timezone'] = tz;
      }
    } catch {
      // Intl may not be available in some JS engines — ignore.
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

export interface AuthUser {
  id: number;
  email: string;
  name?: string;
  is_admin?: boolean;
  email_verified?: boolean;
  auth_provider?: 'email' | 'google' | 'apple';
  avatar_url?: string | null;
}

export interface AuthSession extends AuthUser {
  access_token: string;
  token_type: string;
}

export interface RegisterPendingResponse {
  email: string;
  email_verification_required: true;
  message?: string;
}

export const authApi = {
  signInGoogle: async (): Promise<AuthSession> => {
    const googleUser = await runGoogleNativeSignIn();
    const response = await api.post(`${API_PREFIX}/auth/signin-google`, {
      id_token: googleUser.idToken,
      // name is used as fallback in case the token claim is missing
      name: googleUser.name,
    });
    return response.data;
  },

  signInApple: async (): Promise<AuthSession> => {
    // Dynamic require avoids a module-load crash on Android where the
    // native Apple Authentication framework is not available.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AppleAuth = require('expo-apple-authentication');
    const credential = await AppleAuth.signInAsync({
      requestedScopes: [
        AppleAuth.AppleAuthenticationScope.FULL_NAME,
        AppleAuth.AppleAuthenticationScope.EMAIL,
      ],
    });
    const name = credential.fullName
      ? [credential.fullName.givenName, credential.fullName.familyName]
          .filter(Boolean)
          .join(' ') || null
      : null;
    const response = await api.post(`${API_PREFIX}/auth/signin-apple`, {
      identity_token: credential.identityToken,
      email: credential.email ?? null,
      name,
    });
    return response.data;
  },

  signOut: async () => {
    const response = await api.post(`${API_PREFIX}/auth/signout`);
    return response.data;
  },

  // Email + password flow ----------------------------------------------------
  register: async (
    email: string,
    password: string,
    name?: string,
  ): Promise<RegisterPendingResponse> => {
    const response = await api.post(`${API_PREFIX}/auth/register`, {
      email,
      password,
      name,
    });
    return response.data;
  },

  login: async (email: string, password: string): Promise<AuthSession> => {
    const response = await api.post(`${API_PREFIX}/auth/login`, {
      email,
      password,
    });
    return response.data;
  },

  verifyOtp: async (email: string, code: string): Promise<AuthSession> => {
    const response = await api.post(`${API_PREFIX}/auth/verify-otp`, {
      email,
      code,
    });
    return response.data;
  },

  resendOtp: async (email: string): Promise<{ message: string }> => {
    const response = await api.post(`${API_PREFIX}/auth/resend-otp`, { email });
    return response.data;
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const response = await api.post(`${API_PREFIX}/auth/forgot-password`, { email });
    return response.data;
  },

  resetPassword: async (email: string, code: string, newPassword: string): Promise<AuthSession> => {
    const response = await api.post(`${API_PREFIX}/auth/reset-password`, {
      email,
      code,
      new_password: newPassword,
    });
    return response.data;
  },

  deleteAccount: async (password?: string): Promise<void> => {
    await api.delete(`${API_PREFIX}/auth/delete-account`, {
      data: { password: password ?? null },
    });
  },

  signInDev: async () => {
    const response = await api.post(`${API_PREFIX}/auth/signin-dev`, {
      email: 'dev@test.local',
      name: 'Dev User',
    });
    return response.data;
  },
};

// ── User Profile API ──────────────────────────────────────────────────────────

export interface UserProfile {
  id: number;
  email: string;
  name: string | null;
  avatar_url: string | null;
  auth_provider: string;
}

export const userApi = {
  getProfile: async (): Promise<UserProfile> => {
    const response = await api.get(`${API_PREFIX}/users/me`);
    return response.data;
  },

  updateProfile: async (payload: { name?: string }): Promise<UserProfile> => {
    const response = await api.put(`${API_PREFIX}/users/me`, payload);
    return response.data;
  },

  uploadAvatar: async (localUri: string, mimeType?: string): Promise<UserProfile> => {
    const formData = new FormData();
    const filename = localUri.split('/').pop() ?? 'avatar.jpg';
    const type = mimeType ?? 'image/jpeg';
    // React Native's FormData accepts plain objects for file parts
    formData.append('file', { uri: localUri, name: filename, type } as unknown as Blob);
    const response = await api.post(`${API_PREFIX}/users/me/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  deleteAvatar: async (): Promise<UserProfile> => {
    const response = await api.delete(`${API_PREFIX}/users/me/avatar`);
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

export interface ReadingSummaryCard {
  id: number;
  reading_id: number;
  card_id: number;
  position: string;
  reversed: boolean;
  content: string | null;
  card: {
    id: number;
    code: string;
    name: string;
    keywords?: string[] | string | null;
    meaning_short?: string | null;
    meaning_long?: string | null;
    image_url?: string | null;
  } | null;
}

export interface ReadingSummaryResponse {
  id: number;
  question: string | null;
  spread: string;
  deck_id: number;
  seed: number | null;
  reading_text: string;
  created_at: string;
  cards_count: number;
  cards: ReadingSummaryCard[];
}

export interface ShareLinkResponse {
  share_token: string;
  share_url: string;
  expires_at: string;
}

export interface SuggestedSpread {
  id: string;
  name: string;
  description: string;
  positions: string[];
  reason: string;
  card_count: number;
}

export interface SuggestSpreadsResponse {
  spreads: SuggestedSpread[];
}

export interface FinalizeReadingResponse {
  session_id: string;
  recommendations: string[];
  cautions: string[];
  energy_alignment: string;
  reading_id?: number;
}

export interface RevealedCardResponse {
  id: string;
  title: string;
  deck_card_id: number;
  image_url?: string;
  content: string;
  position?: string;
}

export interface SuggestClarifyQuestionsResponse {
  questions: string[];
}

export interface SuggestClarifySpreadsResponse {
  spreads: SuggestedSpread[];
}

export interface SuggestedQuestionsData {
  questions: string[];
  is_personalized: boolean;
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

export interface ArticleSummary {
  id: number;
  slug: string;
  category: string;
  cover_image_url?: string;
  title: string;
  excerpt: string;
  content: string;
  read_time_minutes?: number;
  is_featured: boolean;
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ArticleListResponse {
  items: ArticleSummary[];
  total: number;
  limit: number;
  offset: number;
}

export const readingsApi = {
  create: async (data: { spread: string; question: string; deck_id?: number }) => {
    const response = await api.post(`${API_PREFIX}/readings/entries`, data);
    return response.data;
  },

  list: async (params?: { days?: number; limit?: number }) => {
    const response = await api.get(`${API_PREFIX}/readings/entries`, {
      params: { days: params?.days ?? 90, limit: params?.limit ?? 200 },
    });
    return response.data;
  },

  getSummary: async (readingId: number): Promise<ReadingSummaryResponse> => {
    const response = await api.get(`${API_PREFIX}/readings/${readingId}/summary`);
    return response.data;
  },

  createShare: async (readingId: number): Promise<ShareLinkResponse> => {
    const response = await api.post(`${API_PREFIX}/readings/${readingId}/share`);
    return response.data;
  },

  delete: async (readingId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${API_PREFIX}/readings/entries/${readingId}`);
    return response.data;
  },
};

// ── Agent API (AI) ────────────────────────────────────────────────────────────

export const agentApi = {
  suggestSpreads: async (question: string, lang?: string): Promise<SuggestSpreadsResponse> => {
    const response = await api.post(`${API_PREFIX}/agent/suggest-spreads`, { question, ...(lang ? { lang } : {}) });
    return response.data;
  },

  query: async (data: {
    question: string;
    spread?: string;
    spread_id?: string;
    deck_id?: number;
    spread_object?: SpreadObjectPayload;
    lang?: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/agent/query`, buildAgentQueryPayload(data));
    return response.data;
  },

  finalize: async (sessionId: string): Promise<FinalizeReadingResponse> => {
    const response = await api.post(`${API_PREFIX}/agent/${sessionId}/finalize`);
    return response.data;
  },

  revealCard: async (
    sessionId: string,
    cardId: string,
  ): Promise<RevealedCardResponse> => {
    const response = await api.get(`${API_PREFIX}/agent/${sessionId}/cards/${cardId}`);
    return response.data;
  },

  suggestClarifyQuestions: async (data: {
    original_question: string;
    original_reading_text: string;
    clarification_round?: number;
  }): Promise<SuggestClarifyQuestionsResponse> => {
    const response = await api.post(`${API_PREFIX}/agent/suggest-clarify-questions`, data);
    return response.data;
  },

  suggestClarifySpreads: async (data: {
    original_question: string;
    clarification_question: string;
    current_synthesis?: Record<string, unknown>;
  }): Promise<SuggestClarifySpreadsResponse> => {
    const response = await api.post(`${API_PREFIX}/agent/suggest-clarify-spreads`, data);
    return response.data;
  },

  createClarification: async (
    parentReadingId: number,
    data: {
      question: string;
      spread?: string;
      spread_id?: string;
      deck_id?: number;
      spread_object?: SpreadObjectPayload;
      lang?: string;
    },
  ) => {
    const response = await api.post(
      `${API_PREFIX}/agent/readings/${parentReadingId}/clarify`,
      buildClarificationPayload(data),
    );
    return response.data;
  },

  getSuggestedQuestions: async (lang: string = 'en'): Promise<SuggestedQuestionsData> => {
    const response = await api.get(`${API_PREFIX}/agent/suggested-questions`, {
      params: { lang },
    });
    return response.data as SuggestedQuestionsData;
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

  getFullAnalysis: async (language?: string) => {
    const response = await api.get(`${API_PREFIX}/numerology/full`, {
      params: { language: language ?? 'vi' },
    });
    return response.data;
  },
};

// ── Compatibility API ─────────────────────────────────────────────────────────

export const compatibilityApi = {
  calculate: async (data: {
    their_birth_date: string;
    relationship_type: string;
    language?: string;
  }) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility`, data);
    return response.data;
  },

  getHistory: async (limit = 20, offset = 0) => {
    const response = await api.get(`${API_PREFIX}/numerology/compatibility/history`, {
      params: { limit, offset },
    });
    return response.data as { total: number; results: CompatibilityHistoryItem[] };
  },

  getReading: async (readingId: number) => {
    const response = await api.get(`${API_PREFIX}/numerology/compatibility/${readingId}`);
    return response.data;
  },

  deleteReading: async (readingId: number) => {
    const response = await api.delete(`${API_PREFIX}/numerology/compatibility/${readingId}`);
    return response.data;
  },

  share: async (readingId: number) => {
    const response = await api.post(`${API_PREFIX}/numerology/compatibility/share`, {
      reading_id: readingId,
    });
    return response.data;
  },
};

export interface CompatibilityHistoryItem {
  id: number;
  relationship_type: string;
  their_life_path_number: number;
  compatibility_score: number;
  created_at: string;
}

// ── Journal API ───────────────────────────────────────────────────────────────

export const journalApi = {
  create: async (data: { emoji: string; emotion_label: string; note?: string }) => {
    const response = await api.post(`${API_PREFIX}/journal/entries`, data);
    return response.data;
  },

  list: async (params?: { days?: number; limit?: number }) => {
    const response = await api.get(`${API_PREFIX}/journal/entries`, {
      params: { days: params?.days ?? 90, limit: params?.limit ?? 200 },
    });
    return response.data;
  },

  delete: async (entryId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${API_PREFIX}/journal/entries/${entryId}`);
    return response.data;
  },
};

// ── Gratitude API ─────────────────────────────────────────────────────────────

export interface GratitudeStreakResponse {
  current_streak: number;
  longest_streak: number;
  total_entries: number;
  week_days: boolean[]; // 7 items: Mon(0)–Sun(6) of current ISO week
}

export interface GratitudePromptsResponse {
  prompts: string[];
}

export const gratitudeApi = {
  create: async (data: { emoji: string; gratitude_text: string; note?: string; mood_tag?: string }) => {
    const response = await api.post(`${API_PREFIX}/gratitude/entries`, data);
    return response.data;
  },

  list: async (params?: { days?: number; limit?: number }) => {
    const response = await api.get(`${API_PREFIX}/gratitude/entries`, {
      params: { days: params?.days ?? 90, limit: params?.limit ?? 200 },
    });
    return response.data;
  },

  delete: async (entryId: number): Promise<{ message: string }> => {
    const response = await api.delete(`${API_PREFIX}/gratitude/entries/${entryId}`);
    return response.data;
  },

  getStreak: async (): Promise<GratitudeStreakResponse> => {
    const response = await api.get(`${API_PREFIX}/gratitude/streak`);
    return response.data;
  },

  getPrompts: async (language = 'en'): Promise<GratitudePromptsResponse> => {
    const response = await api.get(`${API_PREFIX}/gratitude/prompts`, { params: { language } });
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
    device_token: string;  // raw APNs hex (iOS) or FCM registration token (Android)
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

  testPush: async () => {
    const response = await api.post(`${API_PREFIX}/notifications/test-push`);
    return response.data as { message: string; devices: { device_id: string; platform: string }[] };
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

// ── Articles API ─────────────────────────────────────────────────────────────

export const articlesApi = {
  list: async (params?: {
    lang?: 'vi' | 'en';
    category?: string;
    featured?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<ArticleListResponse> => {
    const search = new URLSearchParams();
    if (params?.lang) search.set('lang', params.lang);
    if (params?.category) search.set('category', params.category);
    if (typeof params?.featured === 'boolean') search.set('featured', String(params.featured));
    if (typeof params?.limit === 'number') search.set('limit', String(params.limit));
    if (typeof params?.offset === 'number') search.set('offset', String(params.offset));

    const query = search.toString();
    const response = await api.get(`${API_PREFIX}/articles${query ? `?${query}` : ''}`);
    return response.data;
  },

  detail: async (slug: string, lang: 'vi' | 'en' = 'vi'): Promise<ArticleSummary> => {
    const response = await api.get(`${API_PREFIX}/articles/${slug}?lang=${lang}`);
    return response.data;
  },

  categories: async (): Promise<string[]> => {
    const response = await api.get(`${API_PREFIX}/articles/categories`);
    return (response.data?.categories as string[]) ?? [];
  },
};

// ── Insights ──────────────────────────────────────────────────────────────────

export interface CardBasic {
  id: number;
  name: string;
  image_url: string | null;
  keywords: string[] | null;
}

export interface DailyInsight {
  id: number;
  user_id: number;
  date: string;           // "YYYY-MM-DD"
  insight_type: 'daily' | 'weekly';
  content_vi: string;
  content_en: string;
  action_suggestions_vi: string[];
  action_suggestions_en: string[];
  source_data: Record<string, unknown>;
  card_of_day_id: number | null;
  card_of_day_reversed: boolean;
  morning_prompt_vi: string;
  morning_prompt_en: string;
  is_read: boolean;
  created_at: string | null;
  card_of_day: CardBasic | null;
}

// ── Streaks ───────────────────────────────────────────────────────────────────

export interface Badge {
  badge_type: string;
  earned_at: string;
  label_vi: string;
  label_en: string;
}

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_activity_date: string | null;
  badges: Badge[];
}

export interface StreakPingData extends StreakData {
  newly_earned_badges: Badge[];
}

// ── Intelligence ──────────────────────────────────────────────────────────────

export interface GreetingContext {
  personal_day_number: number | null;
  personal_day_insight_vi: string | null;
  personal_day_insight_en: string | null;
}

export interface CardOfDayContext {
  name: string;
  image_url: string | null;
  keywords: string[] | null;
}

export interface DailyContextData {
  greeting_context: GreetingContext;
  card_of_day: CardOfDayContext | null;
  today_energy_message_vi: string | null;
  today_energy_message_en: string | null;
  last_emotion_today: string | null;
  streak_current: number;
  recommended_next_step: 'feel' | 'heal' | 'reflect' | 'all_done';
}

export interface TopEmotion {
  emotion: string;
  count: number;
}

export interface ReadingCardSummary {
  card_name: string;
  reversed: boolean;
  reading_date: string; // ISO date string
}

export interface TopCard {
  card_name: string;
  times_drawn: number;
  reversed_count: number;
}

export interface WeeklySynthesisData {
  week_start: string;
  week_end: string;
  top_emotions: TopEmotion[];
  content_vi: string;
  content_en: string;
  action_suggestions_vi: string[];
  action_suggestions_en: string[];
  reading_cards_week: ReadingCardSummary[];
}

export interface PatternsData {
  emotion_trend: TopEmotion[];
  peak_activity_hour: number | null;
  most_used_spread: string | null;
  total_readings_30d: number;
  total_journals_30d: number;
  consistency_score: number;
  // AI narrative — null when no data or LLM unavailable
  narrative_vi: string | null;
  narrative_en: string | null;
  key_insights_vi: string[];
  key_insights_en: string[];
  is_new_user: boolean;
  top_cards_30d: TopCard[];
}

// ── User Settings ─────────────────────────────────────────────────────────────

export interface UserSettings {
  user_id: number;
  notification_morning_time: string;   // "HH:MM"
  timezone: string;
  evening_reminder_enabled: boolean;
  notifications_enabled: boolean;
}

export interface UserSettingsUpdate {
  notification_morning_time?: string;
  timezone?: string;
  evening_reminder_enabled?: boolean;
  notifications_enabled?: boolean;
}

// ── Insights API ──────────────────────────────────────────────────────────────

export const insightsApi = {
  getToday: async (): Promise<DailyInsight> => {
    const response = await api.get(`${API_PREFIX}/insights/today`);
    return response.data;
  },

  getWeekly: async (): Promise<DailyInsight> => {
    const response = await api.get(`${API_PREFIX}/insights/weekly`);
    return response.data;
  },

  markRead: async (insightId: number): Promise<DailyInsight> => {
    const response = await api.patch(`${API_PREFIX}/insights/${insightId}/read`);
    return response.data;
  },

  generateDaily: async (): Promise<{ message: string }> => {
    const response = await api.post(`${API_PREFIX}/insights/generate-daily`);
    return response.data;
  },
};

// ── Streak API ────────────────────────────────────────────────────────────────

export const streakApi = {
  get: async (): Promise<StreakData> => {
    const response = await api.get(`${API_PREFIX}/streaks/`);
    return response.data;
  },

  ping: async (): Promise<StreakPingData> => {
    const response = await api.post(`${API_PREFIX}/streaks/ping`);
    return response.data;
  },
};

// ── Journey API ───────────────────────────────────────────────────────────────

export interface JourneyProgressData {
  date: string;
  feel: boolean;
  heal: boolean;
  reflect: boolean;
  all_done: boolean;
}

export const journeyApi = {
  getToday: async (): Promise<JourneyProgressData> => {
    const response = await api.get(`${API_PREFIX}/journey/today`);
    return response.data;
  },

  completeStep: async (step: 'feel' | 'heal' | 'reflect'): Promise<JourneyProgressData> => {
    const response = await api.post(`${API_PREFIX}/journey/complete/${step}`);
    return response.data;
  },
};

// ── User Settings API ─────────────────────────────────────────────────────────

export const userSettingsApi = {
  get: async (): Promise<UserSettings> => {
    const response = await api.get(`${API_PREFIX}/settings/`);
    return response.data;
  },

  update: async (data: UserSettingsUpdate): Promise<UserSettings> => {
    const response = await api.patch(`${API_PREFIX}/settings/`, data);
    return response.data;
  },
};

// ── Intelligence API ──────────────────────────────────────────────────────────

export const intelligenceApi = {
  getDailyContext: async (): Promise<DailyContextData> => {
    const response = await api.get(`${API_PREFIX}/intelligence/daily-context`);
    return response.data;
  },

  getWeeklySynthesis: async (): Promise<WeeklySynthesisData> => {
    const response = await api.get(`${API_PREFIX}/intelligence/weekly-synthesis`);
    return response.data;
  },

  getPatterns: async (): Promise<PatternsData> => {
    const response = await api.get(`${API_PREFIX}/intelligence/patterns`);
    return response.data;
  },
};

export default api;

