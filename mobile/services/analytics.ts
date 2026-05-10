/**
 * analytics.ts — GA4 Measurement Protocol client for React Native / Expo
 *
 * Mirrors the web gtag events (G-78TFGZ4PDB) for consistent cross-platform
 * tracking.  Events are silently dropped when the API secret is absent (e.g.
 * local development builds).
 *
 * Required env vars (set in .env.production):
 *   EXPO_PUBLIC_GA4_MEASUREMENT_ID  – e.g. G-78TFGZ4PDB
 *   EXPO_PUBLIC_GA4_API_SECRET      – GA4 Admin › Data Streams › Measurement Protocol API secrets
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// ── Config ─────────────────────────────────────────────────────────────────────
const MEASUREMENT_ID =
  (process.env.EXPO_PUBLIC_GA4_MEASUREMENT_ID as string | undefined) ?? '';
const API_SECRET =
  (process.env.EXPO_PUBLIC_GA4_API_SECRET as string | undefined) ?? '';

// Always use the standard /mp/collect endpoint — events are actually recorded here.
// For DebugView visibility in dev: pass debug_mode: 1 in event params (see send()).
// The /debug/mp/collect endpoint is for payload validation ONLY and does NOT record events.
const GA4_ENDPOINT = 'https://www.google-analytics.com/mp/collect';
const CLIENT_ID_KEY = '@ga4/client_id';

// ── Session ID ──────────────────────────────────────────────────────────────────
// GA4 requires `session_id` (number) + `engagement_time_msec` in EVERY event for
// events to appear in Realtime reports and DebugView.
// Without these, GA4 accepts the payload (HTTP 204) but never surfaces the events.
// One session ID per app launch — does not need to persist across sessions.
const _sessionId = String(Date.now());

// ── Init-time config check (dev only) ──────────────────────────────────────────
if (__DEV__) {
  if (!MEASUREMENT_ID && !API_SECRET) {
    console.warn('[Analytics] Not configured — set EXPO_PUBLIC_GA4_MEASUREMENT_ID and EXPO_PUBLIC_GA4_API_SECRET in .env then rebuild.');
  } else if (!API_SECRET) {
    console.warn('[Analytics] EXPO_PUBLIC_GA4_API_SECRET is empty — events will be logged to console only. Rebuild after setting the secret.');
  } else {
    console.log(`[Analytics] Ready ✓  measurement_id=${MEASUREMENT_ID}  secret=***${API_SECRET.slice(-4)}`);
  }
}

// ── Client ID ──────────────────────────────────────────────────────────────────
/** Lightweight persistent ID — GA4 accepts any stable unique string. */
function newClientId(): string {
  return `${Date.now()}.${Math.floor(Math.random() * 1_000_000_000)}`;
}

let _cachedClientId: string | null = null;

async function getClientId(): Promise<string> {
  if (_cachedClientId) return _cachedClientId;
  try {
    const stored = await AsyncStorage.getItem(CLIENT_ID_KEY);
    if (stored) {
      _cachedClientId = stored;
      return stored;
    }
  } catch {
    // ignore storage errors — fall through to generate
  }
  const id = newClientId();
  try {
    await AsyncStorage.setItem(CLIENT_ID_KEY, id);
  } catch {
    // ignore storage errors
  }
  _cachedClientId = id;
  return id;
}

// ── Internal send ──────────────────────────────────────────────────────────────
type Primitive = string | number | boolean | null | undefined;

interface GA4Event {
  name: string;
  params?: Record<string, Primitive>;
}

async function send(events: GA4Event[]): Promise<void> {
  // No-op only when the Measurement ID is absent (misconfigured build).
  // If API_SECRET is also missing, we still log in dev so the developer can see what would fire.
  if (!MEASUREMENT_ID) return;

  // ── Dev console logging ────────────────────────────────────────────────────
  if (__DEV__) {
    for (const e of events) {
      console.log(
        `[Analytics] ${e.name}`,
        { platform: Platform.OS, ...e.params },
      );
    }
    // If no API secret configured in dev, stop here — just log.
    if (!API_SECRET) {
      console.warn('[Analytics] API_SECRET not set — events logged but NOT sent. Rebuild the app after setting EXPO_PUBLIC_GA4_API_SECRET in .env');
      return;
    }
  }

  if (!API_SECRET) return;

  const clientId = await getClientId();
  const url = `${GA4_ENDPOINT}?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`;

  const body = {
    client_id: clientId,
    events: events.map(({ name, params }) => ({
      name,
      params: {
        platform: Platform.OS,
        session_id: _sessionId,
        engagement_time_msec: 100,
        // debug_mode: 1 (integer, NOT boolean true) routes events to GA4 DebugView.
        // Must be the integer 1 per Measurement Protocol spec.
        ...(__DEV__ ? { debug_mode: 1 } : {}),
        ...params,
      },
    })),
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (__DEV__) {
      console.log(`[Analytics] sent ${events.map((e) => e.name).join(', ')} → HTTP ${res.status}`);
    }
  } catch (err) {
    if (__DEV__) console.warn('[Analytics] fetch error:', err);
    // Analytics failures must never crash the app
  }
}

// ── Public API ──────────────────────────────────────────────────────────────────
/**
 * Analytics service — GA4 Measurement Protocol.
 * All methods fire-and-forget (return void synchronously).
 */
export const analytics = {
  // ── Navigation ───────────────────────────────────────────────────────────────
  /**
   * Track a screen view.  Called automatically from ScreenTracker on every
   * expo-router pathname change.  Equivalent to page_view on web.
   *
   * @param screenName  expo-router pathname, e.g. "/(tabs)/home"
   */
  screenView(screenName: string): void {
    void send([{
      name: 'screen_view',
      params: {
        screen_name: screenName,
        screen_class: screenName,
      },
    }]);
  },

  // ── Authentication ────────────────────────────────────────────────────────────
  /**
   * User successfully signed in (or completed OTP verification).
   * Matches web event `user_login_success`.
   */
  loginSuccess(method: 'google' | 'email'): void {
    void send([{ name: 'user_login_success', params: { method } }]);
  },

  /**
   * User authentication attempt failed.
   * Matches web event `user_login_failed`.
   */
  loginFailed(method: 'google' | 'email', errorType: string): void {
    void send([{ name: 'user_login_failed', params: { method, error_type: errorType } }]);
  },

  /**
   * New account registered (before OTP verification step).
   * Mobile-only event (web uses a different signup flow).
   */
  registered(method: 'email'): void {
    void send([{ name: 'user_registered', params: { method } }]);
  },

  // ── Tarot ─────────────────────────────────────────────────────────────────────
  /**
   * User tapped "Draw Cards" — question submitted to AI.
   * Matches web event `tarot_question_submitted`.
   */
  tarotQuestionSubmitted(questionLength: number, spreadType: string): void {
    void send([{
      name: 'tarot_question_submitted',
      params: { question_length: questionLength, spread_type: spreadType },
    }]);
  },

  /**
   * AI guidance is available (reading finalised).
   * Matches web event `tarot_reading_completed`.
   */
  tarotReadingCompleted(
    spreadType: string,
    cardCount: number,
    readingId: number | undefined,
    isFollowUp: boolean,
  ): void {
    void send([{
      name: 'tarot_reading_completed',
      params: {
        spread_type: spreadType,
        card_count: cardCount,
        reading_id: readingId ?? null,
        is_follow_up: isFollowUp,
      },
    }]);
  },

  /**
   * User created a shareable link for a reading.
   * Matches web event `reading_share_link_created`.
   */
  readingShareLinkCreated(readingId: number, shareUrl: string): void {
    void send([{
      name: 'reading_share_link_created',
      params: { reading_id: readingId, share_url: shareUrl },
    }]);
  },

  /**
   * User opened a past reading from the Profile timeline.
   * Matches web event `reading_opened`.
   */
  readingOpened(readingId: number): void {
    void send([{
      name: 'reading_opened',
      params: { reading_id: readingId, type: 'tarot' },
    }]);
  },

  // ── Journal / Wellness ────────────────────────────────────────────────────────
  /**
   * Emotion entry saved.
   * Matches web event `emotion_recorded`.
   */
  emotionRecorded(emotion: string, hasNote: boolean): void {
    void send([{
      name: 'emotion_recorded',
      params: { emotion, has_note: hasNote },
    }]);
  },

  /**
   * Gratitude entry saved.
   * Matches web event `gratitude_recorded`.
   */
  gratitudeRecorded(textLength: number, hasMoodTag: boolean): void {
    void send([{
      name: 'gratitude_recorded',
      params: { text_length: textLength, has_mood_tag: hasMoodTag },
    }]);
  },

  // ── Home ─────────────────────────────────────────────────────────────────────
  /**
   * User tapped a journey action card on the Home screen (Feel / Heal / Reflect).
   */
  homeJourneyActionPressed(actionKey: string, route: string): void {
    void send([{
      name: 'home_journey_action_pressed',
      params: { action_key: actionKey, route },
    }]);
  },

  /**
   * User tapped the article strip or "See all articles" CTA from Home.
   */
  homeArticleOpened(articleId: string | number): void {
    void send([{
      name: 'home_article_opened',
      params: { article_id: String(articleId) },
    }]);
  },

  // ── Cosmos / Numerology ────────────────────────────────────────────────────
  /**
   * User submitted the numerology onboarding form (birth date + name).
   * Fires before the API response — indicates intent, not success.
   */
  cosmosProfileCreated(): void {
    void send([{ name: 'cosmos_profile_created', params: {} }]);
  },

  /**
   * User switched between Reading and Compatibility tabs in Cosmos.
   */
  cosmosTabViewed(tab: 'reading' | 'compatibility'): void {
    void send([{ name: 'cosmos_tab_viewed', params: { tab } }]);
  },

  /**
   * User navigated from Cosmos to Journal (cross-feature bridge).
   */
  cosmosJournalBridgePressed(): void {
    void send([{ name: 'cosmos_journal_bridge_pressed', params: {} }]);
  },

  /**
   * User navigated from Cosmos to Tarot (cross-feature bridge).
   */
  cosmosTarotBridgePressed(): void {
    void send([{ name: 'cosmos_tarot_bridge_pressed', params: {} }]);
  },

  // ── Tarot entry screen ────────────────────────────────────────────────────
  /**
   * User selected a spread and pressed "Start Reading" (navigates to reading screen).
   */
  tarotSpreadSelected(spreadId: string, hasQuestion: boolean): void {
    void send([{
      name: 'tarot_spread_selected',
      params: { spread_id: spreadId, has_question: hasQuestion },
    }]);
  },

  /**
   * User pressed "Suggest Spreads" — requesting AI spread recommendation.
   */
  tarotAiSuggestPressed(questionLength: number): void {
    void send([{
      name: 'tarot_ai_suggest_pressed',
      params: { question_length: questionLength },
    }]);
  },

  // ── Insights ─────────────────────────────────────────────────────────────────
  /**
   * User tapped an action suggestion chip on the Daily Insights screen.
   */
  insightChipTapped(chipIndex: number, chipLabel: string): void {
    void send([{
      name: 'insight_chip_tapped',
      params: { chip_index: chipIndex, chip_label: chipLabel },
    }]);
  },

  /**
   * User dismissed the daily insight ("Mark as read").
   */
  insightMarkedRead(insightId: number | string): void {
    void send([{
      name: 'insight_marked_read',
      params: { insight_id: String(insightId) },
    }]);
  },

  // ── Articles ─────────────────────────────────────────────────────────────────
  /**
   * User opened an article detail screen.
   */
  articleViewed(articleId: string | number, title: string): void {
    void send([{
      name: 'article_viewed',
      params: { article_id: String(articleId), article_title: title.slice(0, 100) },
    }]);
  },

  /**
   * User filtered articles by category.
   */
  articleCategoryFiltered(category: string | null): void {
    void send([{
      name: 'article_category_filtered',
      params: { category: category ?? 'all' },
    }]);
  },

  // ── Settings ─────────────────────────────────────────────────────────────────
  /**
   * User changed the app language.
   */
  settingsLanguageChanged(from: string, to: string): void {
    void send([{
      name: 'settings_language_changed',
      params: { from, to },
    }]);
  },

  /**
   * User toggled notifications on/off from settings.
   */
  settingsNotificationsToggled(enabled: boolean): void {
    void send([{
      name: 'settings_notifications_toggled',
      params: { enabled },
    }]);
  },

  /**
   * User confirmed sign-out.
   */
  settingsSignedOut(): void {
    void send([{ name: 'settings_signed_out', params: {} }]);
  },

  /**
   * User successfully confirmed account deletion.
   */
  settingsAccountDeleted(): void {
    void send([{ name: 'settings_account_deleted', params: {} }]);
  },
};
