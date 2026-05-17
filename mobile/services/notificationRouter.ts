/**
 * notificationRouter.ts — Typed notification payload → route resolver.
 *
 * Centralises all notification-type routing so that:
 *  - New notification types are added here, not scattered across _layout.tsx
 *  - Params (slug, id, date …) enable deep navigation to specific content
 *  - Backward-compatible: falls back to the legacy `screen` string when `type`
 *    is absent (old backend builds send only `screen`).
 *
 * Keep in sync with backend  notification_sender.py  data payloads.
 *
 * / Ánh xạ tập trung notification type → route expo-router.
 *   Thêm loại thông báo mới chỉ cần thêm 1 case vào switch bên dưới.
 *   Backward-compatible: dùng `screen` làm fallback khi `type` chưa có.
 *   Giữ đồng bộ với notification_sender.py ở backend.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Optional route-level params carried inside the notification data.
 * All values are strings because APNs/FCM data must be string-valued.
 *
 * / Các tham số route tùy chọn bên trong data của notification.
 * Tất cả đều là string vì APNs/FCM chỉ cho phép string trong data payload.
 */
export interface NotificationParams {
  /** Article slug for 'article_published' / 'article' notifications. */
  slug?: string;
  /** Generic resource ID (future use). */
  id?: string;
  /** ISO date string (future use, e.g. weekly reading date). */
  date?: string;
  [key: string]: string | undefined;
}

/**
 * Structured payload attached to every push notification's data dict.
 *
 * Backend sends:
 * ```json
 * { "type": "morning_insight", "screen": "insights" }
 * { "type": "article_published", "screen": "article", "params": { "slug": "tarot-101" } }
 * ```
 *
 * `screen` is kept for backward-compat with older app builds that only know
 * about the legacy field.
 *
 * / Payload cấu trúc đính kèm trong data của mỗi push notification.
 */
export interface NotificationPayload {
  /**
   * Structured notification type — primary routing key.
   * Present in all new backend builds.
   * / Loại thông báo — key chính để route. Có từ backend build mới.
   */
  type?: string;
  /**
   * Legacy screen name — fallback when `type` is absent.
   * Keep sending this from backend for backward compat.
   * / Tên màn hình cũ — dùng khi `type` chưa có. Backend vẫn gửi để compat.
   */
  screen?: string;
  /**
   * Optional params for deep navigation (article slug, resource id, etc.).
   * / Tham số tùy chọn cho navigate sâu hơn (slug bài viết, id, …).
   */
  params?: NotificationParams;
}

// ─── Routing table ────────────────────────────────────────────────────────────

/**
 * Resolve a notification payload to an expo-router href string.
 * Returns `null` when no route matches — caller should silently ignore.
 *
 * Routing table (keep in sync with notification_sender.py):
 *
 * | type / screen (fallback)  | route                    | notes                     |
 * |---------------------------|--------------------------|---------------------------|
 * | morning_insight           | /insights                | daily card-of-day         |
 * | weekly_insight            | /insights                | weekly deep-dive          |
 * | insights (legacy)         | /insights                |                           |
 * | evening_reminder          | /(tabs)/reflect          | evening reflection        |
 * | reflect (legacy)          | /(tabs)/reflect          |                           |
 * | article_published         | /articles/[slug] or /articles | specific article     |
 * | article (legacy)          | /articles/[slug] or /articles |                      |
 * | home                      | /(tabs)/home             |                           |
 * | tarot                     | /(tabs)/tarot            |                           |
 * | journal                   | /(tabs)/journal          |                           |
 * | gratitude                 | /(tabs)/gratitude        |                           |
 * | test                      | /(tabs)/home             | dev/QA only               |
 *
 * / Giải quyết payload thành đường dẫn expo-router.
 * Trả về `null` nếu không có route phù hợp — caller bỏ qua im lặng.
 */
export function resolveNotificationLink(payload: NotificationPayload): string | null {
  // Primary key: structured type; fallback: legacy screen string.
  // / Key chính: type; fallback: screen cũ.
  const key = payload.type ?? payload.screen;
  if (!key) return null;

  switch (key) {
    // ─── Wellness / Insight ──────────────────────────────────────────────────
    case 'morning_insight':
    case 'weekly_insight':
    case 'insights':          // legacy
      return '/insights';

    // ─── Evening reflection ──────────────────────────────────────────────────
    case 'evening_reminder':
    case 'reflect':           // legacy
      return '/(tabs)/reflect';

    // ─── Articles ────────────────────────────────────────────────────────────
    case 'article_published':
    case 'article': {         // legacy
      const slug = payload.params?.slug;
      return slug ? `/articles/${slug}` : '/articles';
    }

    // ─── Core tabs ───────────────────────────────────────────────────────────
    case 'home':
    case 'test':              // dev/QA test notification → home
      return '/(tabs)/home';

    case 'tarot':
      return '/(tabs)/tarot';

    case 'journal':
      return '/(tabs)/journal';

    case 'gratitude':
      return '/(tabs)/gratitude';

    // ─── Unknown ─────────────────────────────────────────────────────────────
    default:
      return null;
  }
}
