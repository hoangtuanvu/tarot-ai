# Feature Connectivity & Intelligence Design

**Date:** 2026-05-07  
**Status:** Approved  
**Scope:** Mobile app (React Native / Expo) + Backend (FastAPI)  
**Languages:** English (EN) + Vietnamese (VI)  

---

## Problem

The app has 7 strong features (Tarot, Journal, Gratitude, Numerology, Community, Articles, Daily Insights) that operate as **independent islands**. A user who journals "anxious" receives no suggestion to ask the Tarot about it. A user who finishes a powerful reading has no prompt to capture that insight in their journal. Numerology knows today is a "Number 8 day of power" but Tarot and Journal don't know this. The home screen shows 3 steps with no intelligence about *which* step matters most today.

This creates a product that feels like 7 separate apps rather than one coherent healing companion.

---

## Solution: Hybrid Progressive Intelligence (Phương Án 3C)

Build connectivity in 3 layers, each shipping standalone value:

### Layer 1 — Bridge Moments (Frontend Only)
Context-aware navigation between features. When a user finishes one feature, the app gently suggests the natural next step based on what they just experienced.

### Layer 2 — Home Intelligence
A new backend endpoint (`/intelligence/daily-context`) synthesizes the user's numerology day, card of day, and today's activity into a single "Today's Energy" message shown on the home screen.

### Layer 3 — AI Insight Across Time
Weekly synthesis screen + pattern detection. The app begins to recognize the user's emotional rhythms and offer personalized, time-aware guidance.

---

## Layer 1: Bridge Moments

### 1a. Tarot Result → Journal
**Trigger:** `hasFinalGuidance === true` in `result.tsx`  
**UI:** A "Reflect on this reading" card appears below the guidance section  
**Action:** Routes to `/(tabs)/reflect` with params: `prefillContext` (energy_alignment text) + `sourceReadingId`  
**Effect in reflect.tsx:** Shows a context banner "From your Tarot reading" above the note input  

### 1b. Journal Emotion → Tarot
**Trigger:** After successful journal save (`onSuccess` mutation callback in `reflect.tsx`)  
**UI:** A bottom modal/sheet with "The cards may have answers" + 2 buttons (Ask Tarot / Dismiss)  
**Action:** Routes to `/(tabs)/tarot` with `prefillQuestion` (emotion-specific question) + `suggestedSpread` (emotion-to-spread mapping)  
**Effect in tarot.tsx:** Pre-fills question input; highlights the suggested spread card  

Emotion → Question + Spread mapping (12 emotions):

| Emotion | Suggested Question | Spread |
|---------|-------------------|--------|
| anxious | What is causing my anxiety and what can I release? | clarity_three |
| angry | What boundary or need is unheard right now? | clarity_three |
| overwhelmed | What one step will lighten my load most? | action_three |
| stressed | What energy do I need to ease this stress? | action_three |
| confused | What clarity is trying to emerge right now? | clarity_three |
| sad | What do I need to grieve, and what wants to heal? | single |
| fragile | What would help me feel more grounded? | single |
| peaceful | How can I carry this peace through my day? | single |
| happy | How can I share or deepen this joy? | single |
| reflective | What insight is my soul trying to surface? | three_card |
| strong | How can I use this strength for what matters most? | action_three |
| serene | What is this stillness inviting me to notice? | single |

### 1c. Numerology Day Question → Tarot
**Trigger:** User taps the "Tarot question" chip in `cosmos.tsx`  
**UI:** Chip becomes a tappable button  
**Action:** Routes to `/(tabs)/tarot` with `prefillQuestion` set to `day_tarot_question`  

### 1d. Streak Milestone → Article Suggestion
**Trigger:** When a streak badge (`streak_7`, `streak_30`, `streak_100`) is earned in `journeyStore.triggerAllCompleteIfNeeded()`  
**Storage:** `pendingStreakMilestone: number | null` added to `JourneyState`  
**UI:** Banner on home screen after all-complete  
**Action:** Routes to `/(tabs)/articles` with category filter  

---

## Layer 2: Home Intelligence

### Backend: `GET /api/v1/tarot-ai/intelligence/daily-context`

**Auth:** Required (JWT)  
**Cache:** Per-user per-day (recomputed if numerology/journal changes)  

**Response schema:**
```json
{
  "greeting_context": {
    "personal_day_number": 3,
    "personal_day_insight_vi": "Ngày sáng tạo — hãy thể hiện bản thân",
    "personal_day_insight_en": "Creative day — express yourself freely"
  },
  "card_of_day": {
    "name": "The Star",
    "image_url": "/images/cards/rws/17-the-star.jpg",
    "keywords": ["hope", "renewal", "calm"]
  },
  "today_energy_message_vi": "Số 3 kết hợp The Star: Hôm nay là ngày để...",
  "today_energy_message_en": "Number 3 with The Star: Today is a day to...",
  "last_emotion_today": "anxious",
  "streak_current": 7,
  "recommended_next_step": "heal"
}
```

**`recommended_next_step` logic:**
- No journal entry today → `"feel"`
- No tarot reading today → `"heal"`
- No gratitude today → `"reflect"`
- All three done → `"all_done"`

**`today_energy_message` generation:**  
LLM prompt combining `personal_day_number` + card name + card keywords → 1-2 sentence bilingual message.  
Graceful degradation: if no numerology profile, message uses card only. If LLM fails, `null`.

**New files:**
- `backend/app/api/v1/intelligence.py`
- `backend/app/services/intelligence_service.py`
- `backend/app/schemas/intelligence.py`
- `backend/tests/api/test_intelligence_api.py`

**Modified files:**
- `backend/app/main.py` (register router)

### Mobile: "Today's Energy" section

New query in `home.tsx`:
```typescript
const dailyContextQuery = useQuery({
  queryKey: ['intelligence', 'daily-context'],
  queryFn: intelligenceApi.getDailyContext,
  staleTime: 300_000,
});
```

UI (renders between greeting and journey steps):
```
┌──────────────────────────────────────┐
│  ✨ NĂNG LƯỢNG HÔM NAY               │  ← eyebrow (HIDDEN if no data)
│  Số 3 · The Star                     │  ← number + card
│  "Hôm nay là ngày để chia sẻ ánh    │
│   sáng của bạn..."                   │  ← LLM message
└──────────────────────────────────────┘
```

The `recommended_next_step` subtly highlights one of the 3 journey action cards with an accent border animation.

---

## Layer 3: AI Insight Across Time

### Backend: `GET /api/v1/tarot-ai/intelligence/weekly-synthesis`

Extends existing `InsightsService.generate_weekly_deep_dive()`, adds:
- `top_emotions: [{emotion, count}]`  
- `week_start` / `week_end` dates  
- Reuses same LLM prompt pattern  

### Backend: `GET /api/v1/tarot-ai/intelligence/patterns`

Pure SQL, no LLM:
```json
{
  "emotion_trend": [
    {"emotion": "anxious", "count": 5},
    {"emotion": "peaceful", "count": 3}
  ],
  "peak_activity_hour": 21,
  "most_used_spread": "three_card",
  "total_readings_30d": 12,
  "total_journals_30d": 18,
  "consistency_score": 0.72
}
```

`consistency_score` = (days with at least 1 activity in last 30 days) / 30

### Mobile: Weekly Synthesis Screen

New file: `mobile/app/insights/weekly.tsx`

Entry points:
1. Home screen — "View this week" link visible when `allDone === true` and it's Friday/Saturday/Sunday
2. Profile tab — persistent link in dashboard section

---

## i18n Keys (EN + VI)

### New `bridge` namespace:
```typescript
bridge: {
  tarotToJournal: {
    eyebrow: string;           // 'Reflect' / 'Chiêm nghiệm'
    title: string;             // 'Capture this insight'
    subtitle: string;
    cta: string;               // 'Write in journal'
  };
  journalToTarot: {
    title: string;             // 'The cards may have answers'
    subtitle: string;
    cta: string;               // 'Ask Tarot now'
    dismiss: string;           // 'Maybe later'
  };
  numerologyToTarot: {
    eyebrow: string;           // 'Today\'s Tarot question'
    cta: string;               // 'Draw cards for this question'
  };
  streakMilestone: {
    title: string;             // '{{count}}-day streak! 🔥'
    subtitle: string;
    cta: string;               // 'Explore articles'
    dismiss: string;           // 'Dismiss'
  };
}
```

### New `home.todayEnergy` keys:
```typescript
home: {
  todayEnergy: {
    eyebrow: string;           // 'Today\'s Energy'
    combinedLabel: string;     // 'Number {{n}} · {{card}}'
    cardOnly: string;          // 'Your card: {{card}}'
    recommendedNext: string;   // 'Suggested next step'
  };
}
```

### New `weeklySynthesis` namespace:
```typescript
weeklySynthesis: {
  title: string;               // 'Your week'
  dateRange: string;           // '{{from}} — {{to}}'
  topEmotions: string;         // 'Key emotions this week'
  narrative: string;           // 'Weekly insight'
  suggestions: string;         // 'Suggestions for next week'
  loading: string;
  error: string;
  empty: string;
  viewThisWeek: string;        // 'View this week' (link from home)
}
```

### New `patterns` namespace:
```typescript
patterns: {
  title: string;               // 'Your patterns'
  emotionTrend: string;        // 'Emotion trends (30 days)'
  peakHour: string;            // 'You usually reflect around {{hour}}'
  favoriteSpread: string;      // 'Favourite spread: {{spread}}'
  consistencyScore: string;    // '{{score}}% consistency this month'
}
```

---

## Non-Goals
- No community feature changes in this spec
- No web frontend changes (mobile-only scope)
- No breaking changes to existing API contracts
- No database schema migrations (intelligence layer is computed from existing data)

---

## Success Criteria
1. Tapping "Write in journal" from Tarot result opens Reflect with reading context visible
2. After saving an anxious journal entry, a modal suggests Tarot with pre-filled question
3. Tapping the Cosmos "Tarot question" chip opens Tarot with question pre-filled
4. Home screen shows "Today's Energy" when numerology profile exists
5. Home screen gracefully shows card-only energy when no numerology profile
6. Weekly synthesis screen renders with narrative + top emotions
7. All text renders correctly in both EN and VI (no Indonesian/Malay leakage)
8. All new backend endpoints return 401 without auth
9. All tests pass in both backend (pytest) and mobile (jest)
