/**
 * Tests for notificationRouter.ts
 *
 * Covers:
 *  - All supported `type` values → correct route
 *  - Legacy `screen` fallback when `type` is absent
 *  - Deep params (article slug)
 *  - Unknown / empty payload → null
 *  - type takes priority over screen when both present
 *
 * / Kiểm thử resolveNotificationLink:
 *   - Tất cả type được hỗ trợ → route đúng
 *   - Fallback sang `screen` cũ khi không có `type`
 *   - Params sâu hơn (slug bài viết)
 *   - Payload không hợp lệ / rỗng → null
 *   - `type` ưu tiên hơn `screen` khi cả hai có mặt
 */

import { resolveNotificationLink, NotificationPayload } from '../../services/notificationRouter';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const byType = (type: string, params?: NotificationPayload['params']): NotificationPayload =>
  ({ type, ...(params ? { params } : {}) });

const byScreen = (screen: string): NotificationPayload => ({ screen });

// ─── Type-based routing ───────────────────────────────────────────────────────

describe('resolveNotificationLink — type-based routing', () => {
  test('morning_insight → /insights', () => {
    expect(resolveNotificationLink(byType('morning_insight'))).toBe('/insights');
  });

  test('weekly_insight → /insights', () => {
    expect(resolveNotificationLink(byType('weekly_insight'))).toBe('/insights');
  });

  test('evening_reminder → /(tabs)/reflect', () => {
    expect(resolveNotificationLink(byType('evening_reminder'))).toBe('/(tabs)/reflect');
  });

  test('article_published with slug → /articles/[slug]', () => {
    const result = resolveNotificationLink(byType('article_published', { slug: 'tarot-101' }));
    expect(result).toBe('/articles/tarot-101');
  });

  test('article_published without slug → /articles (list fallback)', () => {
    expect(resolveNotificationLink(byType('article_published'))).toBe('/articles');
  });

  test('home → /(tabs)/home', () => {
    expect(resolveNotificationLink(byType('home'))).toBe('/(tabs)/home');
  });

  test('test (dev QA) → /(tabs)/home', () => {
    expect(resolveNotificationLink(byType('test'))).toBe('/(tabs)/home');
  });

  test('tarot → /(tabs)/tarot', () => {
    expect(resolveNotificationLink(byType('tarot'))).toBe('/(tabs)/tarot');
  });

  test('journal → /(tabs)/journal', () => {
    expect(resolveNotificationLink(byType('journal'))).toBe('/(tabs)/journal');
  });

  test('gratitude → /(tabs)/gratitude', () => {
    expect(resolveNotificationLink(byType('gratitude'))).toBe('/(tabs)/gratitude');
  });

  test('unknown type → null', () => {
    expect(resolveNotificationLink(byType('community_reply_xyz'))).toBeNull();
  });
});

// ─── Legacy screen fallback ───────────────────────────────────────────────────

describe('resolveNotificationLink — legacy screen fallback', () => {
  test('screen=insights → /insights (backward compat)', () => {
    expect(resolveNotificationLink(byScreen('insights'))).toBe('/insights');
  });

  test('screen=reflect → /(tabs)/reflect', () => {
    expect(resolveNotificationLink(byScreen('reflect'))).toBe('/(tabs)/reflect');
  });

  test('screen=home → /(tabs)/home', () => {
    expect(resolveNotificationLink(byScreen('home'))).toBe('/(tabs)/home');
  });

  test('screen=tarot → /(tabs)/tarot', () => {
    expect(resolveNotificationLink(byScreen('tarot'))).toBe('/(tabs)/tarot');
  });

  test('screen=journal → /(tabs)/journal', () => {
    expect(resolveNotificationLink(byScreen('journal'))).toBe('/(tabs)/journal');
  });

  test('screen=gratitude → /(tabs)/gratitude', () => {
    expect(resolveNotificationLink(byScreen('gratitude'))).toBe('/(tabs)/gratitude');
  });

  test('screen=unknown → null', () => {
    expect(resolveNotificationLink(byScreen('no_such_screen'))).toBeNull();
  });
});

// ─── Priority: type over screen ───────────────────────────────────────────────

describe('resolveNotificationLink — type priority over screen', () => {
  test('type wins when both type and screen are present', () => {
    // Backend sends both for backward compat; type must be the deciding key.
    const payload: NotificationPayload = { type: 'morning_insight', screen: 'home' };
    expect(resolveNotificationLink(payload)).toBe('/insights');
  });

  test('falls back to screen when type is undefined', () => {
    const payload: NotificationPayload = { screen: 'tarot' };
    expect(resolveNotificationLink(payload)).toBe('/(tabs)/tarot');
  });
});

// ─── Article deep-link params ─────────────────────────────────────────────────

describe('resolveNotificationLink — article deep link', () => {
  test('legacy screen=article with slug → /articles/[slug]', () => {
    const payload: NotificationPayload = { screen: 'article', params: { slug: 'healing-crystals' } };
    expect(resolveNotificationLink(payload)).toBe('/articles/healing-crystals');
  });

  test('legacy screen=article without slug → /articles (list)', () => {
    expect(resolveNotificationLink({ screen: 'article' })).toBe('/articles');
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe('resolveNotificationLink — edge cases', () => {
  test('empty payload → null', () => {
    expect(resolveNotificationLink({})).toBeNull();
  });

  test('both type and screen undefined → null', () => {
    expect(resolveNotificationLink({ params: { slug: 'foo' } })).toBeNull();
  });
});
