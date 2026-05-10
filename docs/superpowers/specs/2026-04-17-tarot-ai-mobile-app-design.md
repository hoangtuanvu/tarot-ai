# Tarot-AI Mobile App — Design Spec

**Date:** 2026-04-17
**Status:** Approved
**Approach:** Architecture clone from memory-ai with phased feature rollout

## Overview

Full-port iOS mobile app for the tarot-ai healing platform, sharing the existing FastAPI backend. Built with React Native + Expo, matching the memory-ai mobile architecture. Located in `mobile/` within the tarot-ai monorepo.

## Decisions

| Decision | Choice |
|----------|--------|
| Platform | iOS only |
| Location | `tarot-ai/mobile/` (monorepo) |
| Backend | Shared existing FastAPI |
| Auth | Google OAuth + Apple Sign-In |
| Navigation | 4 tabs: Home, Reflect, Tarot, Profile |
| Cards | Bundle Rider-Waite, fetch others on demand |
| Offline | Read cached content offline, create needs network |
| Push | Full suite (daily, nudges, achievements, results) |
| i18n | EN/VI with parity validation |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native 0.74 + Expo 51 |
| Language | TypeScript (strict) |
| Routing | Expo Router (file-based) |
| State | Zustand |
| Server State | TanStack React Query |
| HTTP | Axios with interceptors |
| Styling | Nativewind (Tailwind for RN) |
| i18n | i18next + react-i18next |
| Auth | @react-native-google-signin + expo-apple-authentication |
| Icons | Lucide React Native |
| Notifications | expo-notifications |
| Storage | AsyncStorage |
| Build/Deploy | EAS Build + EAS Submit |

## Project Structure

```
mobile/
├── app/                          # Expo Router (file-based routing)
│   ├── _layout.tsx              # Root: providers, auth gate, font loading
│   ├── index.tsx                # Entry redirect → login or tabs
│   ├── login.tsx                # Google + Apple Sign-In
│   ├── onboarding.tsx           # First-time user onboarding
│   ├── (tabs)/                  # Bottom tab navigator
│   │   ├── _layout.tsx          # 4-tab bar: Home, Reflect, Tarot, Profile
│   │   ├── home.tsx             # Today dashboard + articles + daily reading
│   │   ├── reflect.tsx          # Journal + Gratitude combined
│   │   ├── tarot.tsx            # Tarot reading entry point
│   │   └── profile.tsx          # Profile, numerology, settings, saved posts
│   ├── tarot/
│   │   ├── reading.tsx          # Active reading session
│   │   ├── result.tsx           # AI interpretation result
│   │   └── share/[token].tsx    # View shared reading
│   ├── numerology/
│   │   ├── index.tsx            # Numerology profile + daily reading
│   │   ├── compatibility.tsx    # Compatibility flow
│   │   └── share/[token].tsx    # View shared compatibility
│   ├── journal/
│   │   └── [id].tsx             # Individual journal entry
│   ├── article/
│   │   └── [id].tsx             # Individual article
│   └── feedback.tsx             # Feedback submission
│
├── components/
│   ├── TarotCard.tsx            # Card display with flip animation
│   ├── ReadingCard.tsx          # Past reading list item
│   ├── NumerologyCard.tsx       # Numerology info display
│   ├── JournalEntry.tsx         # Journal/gratitude entry card
│   ├── ArticleCard.tsx          # Article preview card
│   ├── DailyInsight.tsx         # Home screen daily insight
│   ├── ScreenHeader.tsx         # Consistent screen headers
│   ├── ShareDialog.tsx          # Share reading/compatibility
│   ├── LanguageSwitcher.tsx     # EN/VI toggle
│   └── EmptyState.tsx           # Empty state illustrations
│
├── services/
│   └── api.ts                   # Axios instance, all API endpoints
│
├── store/
│   ├── authStore.ts             # User session (JWT + refresh)
│   └── settingsStore.ts         # Language, theme, preferences
│
├── constants/
│   ├── theme.ts                 # Color tokens (healing purple/gold palette)
│   └── ThemeContext.tsx          # Light/dark/auto provider
│
├── i18n/
│   ├── index.ts                 # i18next config
│   └── locales/
│       ├── en.ts                # English translations
│       └── vi.ts                # Vietnamese translations
│
├── utils/
│   └── mediaOptimizer.ts        # Image compression for card caching
│
├── assets/
│   └── cards/                   # Bundled Rider-Waite deck images
│
├── scripts/
│   └── check-i18n-parity.mjs   # EN/VI translation parity validator
│
├── app.config.ts
├── eas.json
├── package.json
├── tsconfig.json
├── babel.config.js
├── metro.config.js
└── tailwind.config.js
```

## Navigation (4 Tabs)

| Tab | Icon | EN Label | VI Label | Contents |
|-----|------|----------|----------|----------|
| Home | `Home` | Today | Hôm nay | Daily tarot reading, numerology day insight, articles list, journey progress |
| Reflect | `Heart` | Reflect | Suy Ngẫm | Journal entries (emotions) + Gratitude entries, toggle between them |
| Tarot | `Sparkles` | Tarot | Tarot | Spread selection, question input, reading session, past readings |
| Profile | `User` | Me | Tôi | Profile info, numerology, compatibility, saved posts, settings, language, feedback |

## Authentication Flow

```
App Launch → Check AsyncStorage for JWT
  ├─ Token exists → Validate → Show tabs
  ├─ Token expired → Refresh token → Show tabs
  └─ No token → Login screen
       ├─ Google Sign-In → backend /auth/signin-google → JWT → tabs
       └─ Apple Sign-In → backend /auth/signin-apple (NEW) → JWT → tabs
```

## API Service Layer

| Module | Methods | Backend Endpoints |
|--------|---------|-------------------|
| authApi | signInGoogle(), signInApple(), signOut() | /auth/signin-google, /auth/signin-apple (new), /auth/signout |
| readingsApi | create(), list(), getById() | /readings/entries |
| agentApi | suggestSpreads(), query() | /agent/suggest-spreads, /agent/query |
| numerologyApi | getProfile(), createProfile(), getDailyReading(), getFullAnalysis() | /numerology/profile, /numerology/reading/today, /numerology/full |
| compatibilityApi | calculate(), share() | /numerology/compatibility, /numerology/compatibility/share |
| journalApi | create(), list() | /journal/entries |
| gratitudeApi | create(), list() | /gratitude/entries |
| cardsApi | getCards(), getDecks() | /cards/{deck_id}/cards, /decks/ |
| feedbackApi | submit() | /feedback |
| notificationsApi | registerToken() | /notifications/register (new) |
| shareApi | getReading(), getCompatibility() | /readings/share/{token}, /numerology/share/{token} |

## Caching Strategy (React Query)

| Data | staleTime | gcTime | Rationale |
|------|-----------|--------|-----------|
| Daily reading | 30 min | 1 hr | Changes once daily |
| Past readings list | 1 min | 5 min | May create new readings |
| Card deck data | 24 hr | 7 days | Rarely changes |
| Numerology profile | 1 hr | 24 hr | Stable user data |
| Journal/Gratitude | 1 min | 5 min | Frequently updated |
| Articles | 1 hr | 24 hr | Static content |

## Offline Behavior

- React Query serves stale cache when offline
- Create operations show "No internet connection" toast
- Bundled Rider-Waite deck always available offline
- Cached additional decks available offline after first load
- AsyncStorage persists auth tokens, language, theme

## Push Notifications

| Trigger | EN Message | VI Message | Deep Link |
|---------|-----------|------------|-----------|
| Daily reminder (9am) | "Your daily tarot card awaits ✨" | "Lá bài tarot hôm nay đang chờ bạn ✨" | /home |
| Journal nudge (3d inactive) | "How are you feeling today? Take a moment to reflect 💫" | "Hôm nay bạn cảm thấy thế nào? Hãy dành chút thời gian suy ngẫm 💫" | /reflect |
| Achievement unlock | "You earned: {badge_name} 🏆" | "Bạn đạt được: {badge_name} 🏆" | /profile |
| Compatibility result | "Your compatibility reading is ready 🔮" | "Kết quả hợp nhau của bạn đã sẵn sàng 🔮" | /numerology/compatibility |

## Backend Changes

### New Endpoints

1. **POST /api/v1/tarot-ai/auth/signin-apple** — Accept Apple identity token, create/find user, return JWT
2. **POST /api/v1/tarot-ai/notifications/register** — Store push token (device_id, expo_push_token, platform)

### Database Migration

One new table:

```sql
CREATE TABLE push_notification_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id VARCHAR(255) NOT NULL,
    expo_push_token VARCHAR(255) NOT NULL,
    platform VARCHAR(10) NOT NULL DEFAULT 'ios',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, device_id)
);
```

No changes to existing tables. Apple Sign-In uses the existing `users` table (email-based lookup).

## Card Image Strategy

- **Bundled:** Rider-Waite Major + Minor Arcana (78 cards) in `assets/cards/`
- **On-demand:** Additional decks fetched from backend, cached locally via React Query + filesystem cache
- **Optimization:** Images compressed to appropriate mobile resolution

## Testing Strategy

- Jest + jest-expo for unit tests
- Component tests for key screens
- API mock tests for service layer
- i18n parity validation script
- Manual TestFlight testing per phase

## Error Handling

- Network errors → toast with retry action
- Token expiry → auto-refresh, logout if refresh fails
- API errors → user-friendly messages (no raw errors)
- Offline → graceful degradation (serve cache, block creates)

## Phased Rollout

### Phase 1 (MVP)
- Expo project scaffold with 4-tab navigation
- Auth (Google + Apple Sign-In)
- Tarot tab (spreads, readings, AI interpretation)
- Home tab (daily reading, journey overview)
- Profile tab (basic profile, settings, language)
- Push: daily reminders
- Bundled Rider-Waite deck
- i18n EN/VI
- Backend: Apple auth endpoint, push token endpoint, DB migration

### Phase 2
- Reflect tab (Journal + Gratitude)
- Numerology (profiles, daily, compatibility)
- Achievement badges
- Additional decks (fetch on demand)
- Push: journal nudges, achievement unlocks

### Phase 3
- Articles/guides
- Sharing functionality (readings, compatibility)
- Advanced push (smart triggers, compatibility results)
- Onboarding flow polish
- Community features (if/when enabled)
