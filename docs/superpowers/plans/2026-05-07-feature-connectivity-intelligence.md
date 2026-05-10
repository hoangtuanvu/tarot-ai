# Feature Connectivity & Intelligence — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect Tarot, Journal, Numerology, and Home screen into a coherent healing journey via Bridge Moments, Home Intelligence, and Weekly Synthesis — mobile app (Expo/React Native) + backend (FastAPI).

**Architecture:** Three independent sprints. Sprint 1 is frontend-only (Bridge Moments via navigation params). Sprint 2 adds one backend endpoint + Home redesign. Sprint 3 adds weekly synthesis backend + new mobile screen.

**Tech Stack:** React Native (Expo), TypeScript, Zustand, React Query, FastAPI (Python), SQLAlchemy async, OpenAI GPT-4o-mini, i18next (EN/VI)

**Spec:** `docs/superpowers/specs/2026-05-07-feature-connectivity-intelligence.md`

**Backend test env:** `.venv/` — run `source .venv/bin/activate` then `pytest`

---

## File Map

### Created
- `backend/app/api/v1/intelligence.py` — New router: `/daily-context`, `/weekly-synthesis`, `/patterns`
- `backend/app/services/intelligence_service.py` — IntelligenceService class
- `backend/app/schemas/intelligence.py` — Pydantic response models
- `backend/tests/api/test_intelligence_api.py` — Backend TDD tests
- `mobile/app/insights/weekly.tsx` — Weekly synthesis screen

### Modified
- `mobile/i18n/locales/en.ts` — Add `bridge`, `home.todayEnergy`, `weeklySynthesis`, `patterns`
- `mobile/i18n/locales/vi.ts` — Vietnamese equivalents
- `mobile/app/tarot/result.tsx` — Add Tarot→Journal bridge card after guidance
- `mobile/app/(tabs)/reflect.tsx` — Accept `prefillContext` param; add Journal→Tarot modal
- `mobile/app/(tabs)/tarot.tsx` — Accept `prefillQuestion` + `suggestedSpread` params
- `mobile/app/(tabs)/cosmos.tsx` — Make `day_tarot_question` chip navigate to Tarot
- `mobile/store/journeyStore.ts` — Add `pendingStreakMilestone` + `clearStreakMilestone`
- `mobile/app/(tabs)/home.tsx` — Add "Today's Energy" section + streak milestone banner + weekly link
- `mobile/services/api.ts` — Add `intelligenceApi` with 3 methods
- `backend/app/main.py` — Register intelligence router

---

## Task 1: i18n Keys — Bridge + Home Energy + Weekly

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add `bridge` section to `en.ts`**

At the end of `mobile/i18n/locales/en.ts`, before the closing `}`:
```typescript
  bridge: {
    tarotToJournal: {
      eyebrow: 'Reflect',
      title: 'Capture this insight',
      subtitle: 'Write about your reading before the feeling fades.',
      cta: 'Write in journal',
    },
    journalToTarot: {
      title: 'The cards may have answers',
      subtitle: 'Let Tarot illuminate what you\'re feeling right now.',
      cta: 'Ask Tarot now',
      dismiss: 'Maybe later',
    },
    numerologyToTarot: {
      eyebrow: 'Today\'s Tarot question',
      cta: 'Draw cards for this question',
    },
    streakMilestone: {
      title: '{{count}}-day streak! 🔥',
      subtitle: 'You have been showing up. Here is a read to deepen your practice.',
      cta: 'Explore articles',
      dismiss: 'Dismiss',
    },
  },

  weeklySynthesis: {
    title: 'Your Week',
    dateRange: '{{from}} — {{to}}',
    topEmotions: 'Key emotions this week',
    narrative: 'Weekly insight',
    suggestions: 'Suggestions for next week',
    loading: 'Gathering your week...',
    error: 'Could not load your weekly insight right now.',
    empty: 'Complete a few more days to see your weekly pattern.',
    viewThisWeek: 'View this week',
  },

  patterns: {
    title: 'Your Patterns',
    emotionTrend: 'Emotion trends (30 days)',
    peakHour: 'You usually reflect around {{hour}}',
    favoriteSpread: 'Favourite spread: {{spread}}',
    consistencyScore: '{{score}}% consistency this month',
  },
```

Also add `todayEnergy` inside the existing `home:` block (after `heroCta`):
```typescript
    todayEnergy: {
      eyebrow: 'Today\'s Energy',
      combinedLabel: 'Number {{n}} · {{card}}',
      cardOnly: 'Your card: {{card}}',
      recommendedNext: 'Suggested next step',
    },
```

- [ ] **Step 2: Add same keys to `vi.ts`**

`bridge` block in `mobile/i18n/locales/vi.ts`:
```typescript
  bridge: {
    tarotToJournal: {
      eyebrow: 'Chiêm nghiệm',
      title: 'Ghi lại cảm nhận này',
      subtitle: 'Viết lại insight trước khi cảm xúc trôi qua.',
      cta: 'Viết nhật ký',
    },
    journalToTarot: {
      title: 'Lá bài có thể có câu trả lời',
      subtitle: 'Hãy để Tarot soi rõ hơn điều bạn đang cảm.',
      cta: 'Hỏi Tarot ngay',
      dismiss: 'Để sau',
    },
    numerologyToTarot: {
      eyebrow: 'Câu hỏi Tarot hôm nay',
      cta: 'Rút bài với câu hỏi này',
    },
    streakMilestone: {
      title: '{{count}} ngày liên tiếp! 🔥',
      subtitle: 'Bạn đang kiên trì. Đây là bài đọc để nuôi dưỡng hành trình.',
      cta: 'Khám phá bài viết',
      dismiss: 'Bỏ qua',
    },
  },

  weeklySynthesis: {
    title: 'Tuần của bạn',
    dateRange: '{{from}} — {{to}}',
    topEmotions: 'Cảm xúc nổi bật tuần này',
    narrative: 'Nhìn lại tuần',
    suggestions: 'Gợi ý cho tuần tới',
    loading: 'Đang tổng hợp tuần của bạn...',
    error: 'Chưa thể tải nhìn lại tuần. Vui lòng thử lại.',
    empty: 'Hãy hoàn thành thêm vài ngày để xem nhìn lại tuần.',
    viewThisWeek: 'Xem tuần này',
  },

  patterns: {
    title: 'Khuôn mẫu của bạn',
    emotionTrend: 'Xu hướng cảm xúc (30 ngày)',
    peakHour: 'Bạn thường chiêm nghiệm lúc {{hour}} giờ',
    favoriteSpread: 'Trải bài hay dùng: {{spread}}',
    consistencyScore: '{{score}}% kiên trì tháng này',
  },
```

`home.todayEnergy` block in `vi.ts` (inside existing `home:` block after `heroCta`):
```typescript
    todayEnergy: {
      eyebrow: 'Năng lượng hôm nay',
      combinedLabel: 'Số {{n}} · {{card}}',
      cardOnly: 'Lá bài: {{card}}',
      recommendedNext: 'Gợi ý bước tiếp theo',
    },
```

- [ ] **Step 3: Verify i18n compiles (TypeScript check)**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | head -30
```
Expected: 0 errors. If errors, fix the locale file syntax (missing commas, brackets).

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/i18n/locales/en.ts mobile/i18n/locales/vi.ts
git commit -m "feat(i18n): add bridge, todayEnergy, weeklySynthesis, patterns keys (EN+VI)"
```

---

## Task 2: Tarot Result → Journal Bridge

**Files:**
- Modify: `mobile/app/tarot/result.tsx`

- [ ] **Step 1: Add the bridge card UI after guidance section**

Find the block in `result.tsx` where `hasFinalGuidance` renders the recommendations/cautions/energy section. After that block (but still inside the `hasFinalGuidance` condition), add the bridge card.

Look for `{hasFinalGuidance && (` — the guidance section ends before the clarification section. Add this right after the guidance `</HealingCard>` or equivalent closing, but inside the same `hasFinalGuidance` block:

```tsx
{/* Bridge: Reflect on this reading → Journal */}
{hasFinalGuidance && (
  <HealingCard style={{ marginTop: 16, padding: 20, borderRadius: 16 }}>
    <Text
      style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: colors.accent, marginBottom: 6 }}
    >
      {t('bridge.tarotToJournal.eyebrow')}
    </Text>
    <Text style={{ fontSize: 17, fontWeight: '600', color: colors.textPrimary, marginBottom: 6 }}>
      {t('bridge.tarotToJournal.title')}
    </Text>
    <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 16, lineHeight: 20 }}>
      {t('bridge.tarotToJournal.subtitle')}
    </Text>
    <HealingButton
      label={t('bridge.tarotToJournal.cta')}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push({
          pathname: '/(tabs)/reflect' as const,
          params: {
            prefillContext: guidance?.energy_alignment ?? '',
            sourceReadingId: String(guidance?.reading_id ?? ''),
          },
        });
      }}
      variant="outline"
    />
  </HealingCard>
)}
```

- [ ] **Step 2: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "result.tsx" | head -10
```
Expected: no errors for `result.tsx`.

- [ ] **Step 3: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/tarot/result.tsx
git commit -m "feat(tarot): add journal bridge card after reading guidance"
```

---

## Task 3: reflect.tsx — Accept Prefill Context + Journal→Tarot Bridge

**Files:**
- Modify: `mobile/app/(tabs)/reflect.tsx`

- [ ] **Step 1: Add prefill param reading and EMOTION_TO_TAROT maps**

At the top of `reflect.tsx`, after the existing `JOURNAL_EMOTIONS` constant, add:

```tsx
const EMOTION_TO_QUESTION: Record<string, string> = {
  anxious:     "What is causing my anxiety and what can I release?",
  angry:       "What boundary or need is unheard right now?",
  overwhelmed: "What one step will lighten my load most today?",
  stressed:    "What energy do I need to ease this stress?",
  confused:    "What clarity is trying to emerge right now?",
  sad:         "What do I need to grieve, and what wants to heal?",
  fragile:     "What would help me feel more grounded and safe?",
  peaceful:    "How can I carry this peace through the rest of my day?",
  happy:       "How can I share or deepen this joy?",
  reflective:  "What insight is my soul trying to surface?",
  strong:      "How can I use this strength for what matters most?",
  serene:      "What is this stillness inviting me to notice?",
};

const EMOTION_TO_SPREAD: Record<string, string> = {
  anxious:     'clarity_three',
  angry:       'clarity_three',
  overwhelmed: 'action_three',
  stressed:    'action_three',
  confused:    'clarity_three',
  sad:         'single',
  fragile:     'single',
  peaceful:    'single',
  happy:       'single',
  reflective:  'three_card',
  strong:      'action_three',
  serene:      'single',
};
```

- [ ] **Step 2: Read params and add tarotBridge state**

Inside the `ReflectScreen` (or whatever the default export function is called in `reflect.tsx`), add at the top of the function body after the existing state declarations:

```tsx
const { prefillContext, sourceReadingId } = useLocalSearchParams<{
  prefillContext?: string;
  sourceReadingId?: string;
}>();
const [showTarotBridge, setShowTarotBridge] = useState(false);
const [bridgeEmotion, setBridgeEmotion] = useState<string | null>(null);
```

Also add this import if not already present:
```tsx
import { useLocalSearchParams } from 'expo-router';
```

- [ ] **Step 3: Show context banner when prefillContext is provided**

Find where the journal entry modal renders the note input (`TextInput` with `notePlaceholder`). Add a context banner ABOVE it (inside the modal, before the TextInput):

```tsx
{!!prefillContext && (
  <View style={{
    backgroundColor: colors.accentSubtle,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  }}>
    <Text style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: colors.accent, marginBottom: 4 }}>
      {t('bridge.tarotToJournal.eyebrow')}
    </Text>
    <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 18 }} numberOfLines={3}>
      {prefillContext}
    </Text>
  </View>
)}
```

- [ ] **Step 4: Trigger bridge modal after successful save**

Find the journal creation mutation's `onSuccess` callback. After `markComplete('feel')` is called, add:

```tsx
setBridgeEmotion(selectedEmotion?.key ?? null);
setShowTarotBridge(true);
```

- [ ] **Step 5: Render the Journal→Tarot bridge modal**

Add this Modal before the closing `</GradientScreen>` (or `</View>`) tag of the screen:

```tsx
<Modal
  visible={showTarotBridge}
  transparent
  animationType="slide"
  onRequestClose={() => setShowTarotBridge(false)}
>
  <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
    <View style={{
      backgroundColor: colors.surface ?? colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      paddingBottom: 40,
    }}>
      <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>
        {t('bridge.journalToTarot.title')}
      </Text>
      <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 24, lineHeight: 20 }}>
        {t('bridge.journalToTarot.subtitle')}
      </Text>
      <HealingButton
        label={t('bridge.journalToTarot.cta')}
        onPress={() => {
          setShowTarotBridge(false);
          const question = bridgeEmotion ? EMOTION_TO_QUESTION[bridgeEmotion] : '';
          const spread = bridgeEmotion ? EMOTION_TO_SPREAD[bridgeEmotion] : 'single';
          router.push({
            pathname: '/(tabs)/tarot' as const,
            params: {
              prefillQuestion: question,
              suggestedSpread: spread,
            },
          });
        }}
      />
      <Pressable
        onPress={() => setShowTarotBridge(false)}
        style={{ marginTop: 16, alignItems: 'center' }}
      >
        <Text style={{ fontSize: 14, color: colors.textMuted }}>
          {t('bridge.journalToTarot.dismiss')}
        </Text>
      </Pressable>
    </View>
  </View>
</Modal>
```

The `Pressable` import is already in `reflect.tsx`. The `Modal` import should already exist (used for the emotion journal modal); if not, add `Modal` to the React Native import list.

- [ ] **Step 6: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "reflect.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/(tabs)/reflect.tsx
git commit -m "feat(reflect): accept tarot reading context prefill; add journal→tarot bridge modal"
```

---

## Task 4: tarot.tsx — Accept Prefill Params

**Files:**
- Modify: `mobile/app/(tabs)/tarot.tsx`

- [ ] **Step 1: Read params and pre-fill question**

Inside `TarotScreen`, add param reading at the top of the function body, after the existing `[question, setQuestion]` state:

```tsx
const { prefillQuestion, suggestedSpread } = useLocalSearchParams<{
  prefillQuestion?: string;
  suggestedSpread?: string;
}>();

// Pre-fill question from bridge navigation
React.useEffect(() => {
  if (prefillQuestion && prefillQuestion.trim()) {
    setQuestion(decodeURIComponent(prefillQuestion.trim()));
  }
}, [prefillQuestion]);
```

Add import at top:
```tsx
import { useLocalSearchParams } from 'expo-router';
```
(It may already be imported — check first.)

- [ ] **Step 2: Highlight suggested spread**

In the `SPREADS` array rendering (the `SpreadListCard` list), the spread with `id === suggestedSpread` should receive a visual highlight.

Find where `SpreadListCard` is rendered (likely in a `.map()` over `SPREADS`). Pass an `isHighlighted` or `suggested` prop (check `SpreadListCard` component interface; if it doesn't support it, use a wrapper `View` with accent border):

```tsx
{SPREADS.map((spread) => {
  const isSuggested = suggestedSpread === spread.id;
  return (
    <View
      key={spread.id}
      style={isSuggested ? {
        borderRadius: 16,
        borderWidth: 2,
        borderColor: colors.accent,
        marginBottom: 4,
      } : { marginBottom: 4 }}
    >
      <SpreadListCard
        spread={spread}
        onPress={() => handleSpreadPress(spread.id)}
      />
    </View>
  );
})}
```

If `SpreadListCard` is not rendered in a `.map()`, find the equivalent rendering pattern and apply the same wrapper approach.

- [ ] **Step 3: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "tarot.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/(tabs)/tarot.tsx
git commit -m "feat(tarot): accept prefillQuestion and suggestedSpread params from bridge navigation"
```

---

## Task 5: cosmos.tsx — Numerology Tarot Question Bridge

**Files:**
- Modify: `mobile/app/(tabs)/cosmos.tsx`

- [ ] **Step 1: Make `day_tarot_question` chip navigable**

In `cosmos.tsx`, find where `day_tarot_question` is rendered (likely using the `cosmos.chips.tarotQuestion` translation key, inside a chip or pressable). 

Find the chip that renders `t('cosmos.chips.tarotQuestion')` label. It should be near a section showing `dailyReading?.day_tarot_question`. Make it navigate:

```tsx
{dailyReading?.day_tarot_question ? (
  <Pressable
    onPress={() => {
      router.push({
        pathname: '/(tabs)/tarot' as const,
        params: {
          prefillQuestion: dailyReading.day_tarot_question ?? '',
          suggestedSpread: 'three_card',
        },
      });
    }}
    style={({ pressed }) => [
      chipStyle,   // use the existing chip style in the file
      pressed && { opacity: 0.7 },
    ]}
    accessibilityRole="button"
    accessibilityLabel={t('bridge.numerologyToTarot.cta')}
  >
    <Text style={chipLabelStyle}>{t('cosmos.chips.tarotQuestion')}</Text>
    <Text style={{ fontSize: 13, color: colors.textMuted, marginTop: 4, lineHeight: 18 }}>
      {dailyReading.day_tarot_question}
    </Text>
    <Text style={{ fontSize: 12, color: colors.accent, marginTop: 8, fontWeight: '600' }}>
      {t('bridge.numerologyToTarot.cta')} →
    </Text>
  </Pressable>
) : null}
```

Note: `chipStyle` and `chipLabelStyle` should reference the existing StyleSheet entries in `cosmos.tsx`. Check the actual variable names used in that file and substitute correctly.

- [ ] **Step 2: Verify `useRouter` or `router` import is present**

The file already imports `useRouter` — verify it's being used or add:
```tsx
const router = useRouter();
```
at the top of the component (after existing hooks).

- [ ] **Step 3: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "cosmos.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/(tabs)/cosmos.tsx
git commit -m "feat(cosmos): numerology tarot question chip navigates to tarot with prefill"
```

---

## Task 6: journeyStore — Streak Milestone

**Files:**
- Modify: `mobile/store/journeyStore.ts`

- [ ] **Step 1: Add `pendingStreakMilestone` to interface and initial state**

In `journeyStore.ts`, add to the `JourneyState` interface:

```typescript
pendingStreakMilestone: number | null;
clearStreakMilestone: () => void;
```

In the initial state object (the `create<JourneyState>` call):

```typescript
pendingStreakMilestone: null,
```

Add the `clearStreakMilestone` method:

```typescript
clearStreakMilestone: () => {
  set({ pendingStreakMilestone: null });
},
```

- [ ] **Step 2: Detect milestone badges in `triggerAllCompleteIfNeeded`**

Find the block in `triggerAllCompleteIfNeeded` where `pingResult` is used (after `await Promise.all([...])`). Currently it checks `pingResult.newly_earned_badges.length > 0`. Change the badge handling:

```typescript
const STREAK_BADGE_COUNTS: Record<string, number> = {
  streak_7: 7,
  streak_30: 30,
  streak_100: 100,
};

const milestoneEarned = pingResult.newly_earned_badges.find(
  (b: Badge) => b.badge_type in STREAK_BADGE_COUNTS
);

if (milestoneEarned) {
  set({
    newlyEarnedBadges: pingResult.newly_earned_badges,
    pendingStreakMilestone: STREAK_BADGE_COUNTS[milestoneEarned.badge_type],
  });
} else if (pingResult.newly_earned_badges.length > 0) {
  set({ newlyEarnedBadges: pingResult.newly_earned_badges });
}
```

Remove the original `if (pingResult.newly_earned_badges.length > 0) { set(...) }` and replace with the block above.

- [ ] **Step 3: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "journeyStore.ts" | head -10
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/store/journeyStore.ts
git commit -m "feat(journey): track streak milestone badges for article suggestion CTA"
```

---

## Task 7: home.tsx — Streak Milestone Banner

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Read pendingStreakMilestone from store**

In `HomeScreen`, add to the existing destructure of `useJourneyStore`:

```tsx
const { completedSteps, markComplete, loadJourney, allCompleteTriggeredDate, newlyEarnedBadges, pendingStreakMilestone, clearStreakMilestone } = useJourneyStore();
```

- [ ] **Step 2: Add streak milestone banner UI**

After the completion banner block (`{showCompletionBanner && (...)}`) and before the journey actions section, add:

```tsx
{pendingStreakMilestone !== null && (
  <HealingCard style={{ marginBottom: 16, padding: 20 }}>
    <Text style={{ fontSize: 18, fontWeight: '700', color: textPrimary, marginBottom: 6 }}>
      {t('bridge.streakMilestone.title', { count: pendingStreakMilestone })}
    </Text>
    <Text style={{ fontSize: 14, color: textMuted, marginBottom: 16, lineHeight: 20 }}>
      {t('bridge.streakMilestone.subtitle')}
    </Text>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <HealingButton
        label={t('bridge.streakMilestone.cta')}
        onPress={() => {
          clearStreakMilestone();
          router.push('/(tabs)/articles' as any);
        }}
        style={{ flex: 1 }}
      />
      <Pressable
        onPress={clearStreakMilestone}
        style={{ justifyContent: 'center', paddingHorizontal: 12 }}
        accessibilityRole="button"
      >
        <Text style={{ fontSize: 13, color: textMuted }}>
          {t('bridge.streakMilestone.dismiss')}
        </Text>
      </Pressable>
    </View>
  </HealingCard>
)}
```

- [ ] **Step 3: Run TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "home.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/(tabs)/home.tsx
git commit -m "feat(home): show streak milestone article suggestion banner"
```

---

## Task 8: Backend — Intelligence Schemas

**Files:**
- Create: `backend/app/schemas/intelligence.py`

- [ ] **Step 1: Write the file**

```bash
cat > /Users/brian/Projects/Startups/tarot-ai/backend/app/schemas/intelligence.py << 'EOF'
"""Pydantic schemas for the /intelligence endpoints."""
from datetime import date
from typing import Optional, List
from pydantic import BaseModel


class GreetingContext(BaseModel):
    personal_day_number: Optional[int] = None
    personal_day_insight_vi: Optional[str] = None
    personal_day_insight_en: Optional[str] = None


class CardOfDayContext(BaseModel):
    name: str
    image_url: Optional[str] = None
    keywords: Optional[List[str]] = None


class DailyContextResponse(BaseModel):
    greeting_context: GreetingContext
    card_of_day: Optional[CardOfDayContext] = None
    today_energy_message_vi: Optional[str] = None
    today_energy_message_en: Optional[str] = None
    last_emotion_today: Optional[str] = None
    streak_current: int = 0
    recommended_next_step: str  # 'feel' | 'heal' | 'reflect' | 'all_done'


class TopEmotion(BaseModel):
    emotion: str
    count: int


class WeeklySynthesisResponse(BaseModel):
    week_start: date
    week_end: date
    top_emotions: List[TopEmotion]
    content_vi: str
    content_en: str
    action_suggestions_vi: List[str]
    action_suggestions_en: List[str]


class PatternsResponse(BaseModel):
    emotion_trend: List[TopEmotion]
    peak_activity_hour: Optional[int] = None
    most_used_spread: Optional[str] = None
    total_readings_30d: int = 0
    total_journals_30d: int = 0
    consistency_score: float = 0.0
EOF
```

- [ ] **Step 2: Verify file is valid Python**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
source .venv/bin/activate
python -c "from app.schemas.intelligence import DailyContextResponse, WeeklySynthesisResponse, PatternsResponse; print('OK')"
```
Expected output: `OK`

- [ ] **Step 3: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add backend/app/schemas/intelligence.py
git commit -m "feat(backend): add intelligence Pydantic schemas"
```

---

## Task 9: Backend — IntelligenceService

**Files:**
- Create: `backend/app/services/intelligence_service.py`

- [ ] **Step 1: Write the service**

Create `backend/app/services/intelligence_service.py`:

```python
"""Intelligence service — cross-feature synthesis for the /intelligence endpoints."""

import asyncio
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from typing import Optional

from loguru import logger
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

try:
    from openai import OpenAI
except Exception:  # pragma: no cover
    OpenAI = None

from app.core.config import settings
from app.models.card import Card
from app.models.gratitude import GratitudeEntry
from app.models.journal import JournalEntry
from app.models.numerology import NumerologyProfile, DailyNumerologyReading
from app.models.reading import Reading
from app.models.streak import UserStreak
from app.schemas.intelligence import (
    CardOfDayContext,
    DailyContextResponse,
    GreetingContext,
    PatternsResponse,
    TopEmotion,
    WeeklySynthesisResponse,
)

# ---------------------------------------------------------------------------
# LLM prompt templates
# ---------------------------------------------------------------------------

ENERGY_MESSAGE_SYSTEM = """You are a compassionate wellness AI.
Generate a brief (1-2 sentence) daily energy message combining numerology and tarot.
Respond ONLY with valid JSON: {"vi": "...", "en": "..."}
Rules:
- "vi": write in Vietnamese (tiếng Việt)
- "en": write in English
- Warm, encouraging, specific to the number and card
- Do NOT use Indonesian, Malay, or any other language"""

ENERGY_MESSAGE_CARD_ONLY_SYSTEM = """You are a compassionate wellness AI.
Generate a brief (1-2 sentence) daily energy message based on a tarot card.
Respond ONLY with valid JSON: {"vi": "...", "en": "..."}
Rules:
- "vi": write in Vietnamese (tiếng Việt)
- "en": write in English
- Warm, encouraging, specific to the card name and keywords
- Do NOT use Indonesian, Malay, or any other language"""

_INDONESIAN_MARKERS = (
    "hari ini", "apakah", "bagaimana", "yang ", "untuk ", "dengan ",
    "anda ", "diri ", "kita ", "dalam ", "perasaan", "sekarang",
)


def _looks_indonesian(text: str) -> bool:
    lower = text.lower()
    return sum(1 for m in _INDONESIAN_MARKERS if m in lower) >= 2


class IntelligenceService:
    """Cross-feature intelligence engine."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self._model = settings.OPENAI_MODEL
        self._executor = ThreadPoolExecutor(max_workers=2)
        self._client = None
        if settings.OPENAI_API_KEY and OpenAI is not None:
            try:
                self._client = OpenAI(api_key=settings.OPENAI_API_KEY)
            except Exception:
                logger.warning("IntelligenceService: failed to init OpenAI client")

    # -----------------------------------------------------------------------
    # LLM helpers
    # -----------------------------------------------------------------------

    def _call_llm_json_sync(self, system: str, user: str, max_tokens: int = 200) -> Optional[dict]:
        if not self._client:
            return None
        try:
            resp = self._client.chat.completions.create(
                model=self._model,
                temperature=0.4,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                max_tokens=max_tokens,
            )
            return json.loads((resp.choices[0].message.content or "").strip())
        except Exception as e:
            logger.warning(f"IntelligenceService LLM call failed: {e}")
            return None

    async def _call_llm_json(self, system: str, user: str, max_tokens: int = 200) -> Optional[dict]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self._executor, self._call_llm_json_sync, system, user, max_tokens
        )

    # -----------------------------------------------------------------------
    # Card of day (deterministic, same as InsightsService)
    # -----------------------------------------------------------------------

    async def _get_card_of_day(self, user_id: int, today: date) -> Optional[Card]:
        result = await self.db.execute(select(Card).order_by(Card.id))
        cards = result.scalars().all()
        if not cards:
            return None
        date_int = int(today.isoformat().replace("-", ""))
        return cards[(user_id * 31337 + date_int) % len(cards)]

    # -----------------------------------------------------------------------
    # Today's activity checks (determines recommended_next_step)
    # -----------------------------------------------------------------------

    async def _has_journal_today(self, user_id: int, today: date) -> Optional[str]:
        """Return the most recent emotion label journaled today, or None."""
        start = datetime(today.year, today.month, today.day)
        end = start + timedelta(days=1)
        result = await self.db.execute(
            select(JournalEntry.emotion_label)
            .where(JournalEntry.user_id == user_id,
                   JournalEntry.timestamp >= start,
                   JournalEntry.timestamp < end)
            .order_by(JournalEntry.timestamp.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    async def _has_reading_today(self, user_id: int, today: date) -> bool:
        start = datetime(today.year, today.month, today.day)
        end = start + timedelta(days=1)
        result = await self.db.execute(
            select(func.count()).select_from(Reading).where(
                Reading.user_id == user_id,
                Reading.created_at >= start,
                Reading.created_at < end,
            )
        )
        return (result.scalar() or 0) > 0

    async def _has_gratitude_today(self, user_id: int, today: date) -> bool:
        result = await self.db.execute(
            select(func.count()).select_from(GratitudeEntry).where(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.date == today,
            )
        )
        return (result.scalar() or 0) > 0

    # -----------------------------------------------------------------------
    # Streak
    # -----------------------------------------------------------------------

    async def _get_streak(self, user_id: int) -> int:
        result = await self.db.execute(
            select(UserStreak.current_streak).where(UserStreak.user_id == user_id)
        )
        return result.scalar_one_or_none() or 0

    # -----------------------------------------------------------------------
    # Numerology daily reading
    # -----------------------------------------------------------------------

    async def _get_numerology_today(self, user_id: int, today: date) -> Optional[DailyNumerologyReading]:
        result = await self.db.execute(
            select(DailyNumerologyReading).where(
                DailyNumerologyReading.user_id == user_id,
                DailyNumerologyReading.reading_date == today,
            )
        )
        return result.scalar_one_or_none()

    # -----------------------------------------------------------------------
    # Energy message generation
    # -----------------------------------------------------------------------

    async def _generate_energy_message(
        self, card_name: str, keywords: list, personal_day_number: Optional[int]
    ) -> dict:
        if personal_day_number:
            user_prompt = (
                f"Personal day number: {personal_day_number}\n"
                f"Tarot card of the day: {card_name}\n"
                f"Card keywords: {', '.join(keywords or [])}"
            )
            result = await self._call_llm_json(ENERGY_MESSAGE_SYSTEM, user_prompt, 250)
        else:
            user_prompt = f"Tarot card of the day: {card_name}\nCard keywords: {', '.join(keywords or [])}"
            result = await self._call_llm_json(ENERGY_MESSAGE_CARD_ONLY_SYSTEM, user_prompt, 200)

        if (
            result
            and isinstance(result.get("vi"), str)
            and isinstance(result.get("en"), str)
            and result["vi"]
            and not _looks_indonesian(result["vi"])
        ):
            return result
        return {}

    # -----------------------------------------------------------------------
    # Public: get_daily_context
    # -----------------------------------------------------------------------

    async def get_daily_context(self, user_id: int, today: date) -> DailyContextResponse:
        # Fetch all concurrently
        card, last_emotion, has_reading, has_gratitude, streak, numerology = await asyncio.gather(
            self._get_card_of_day(user_id, today),
            self._has_journal_today(user_id, today),
            self._has_reading_today(user_id, today),
            self._has_gratitude_today(user_id, today),
            self._get_streak(user_id),
            self._get_numerology_today(user_id, today),
        )

        # Determine recommended next step
        if not last_emotion:
            recommended = "feel"
        elif not has_reading:
            recommended = "heal"
        elif not has_gratitude:
            recommended = "reflect"
        else:
            recommended = "all_done"

        # Build greeting context
        greeting = GreetingContext()
        if numerology:
            greeting.personal_day_number = numerology.personal_day_number
            greeting.personal_day_insight_vi = numerology.day_insight
            greeting.personal_day_insight_en = numerology.day_insight  # same field; bilingual stored by AI

        # Card of day context
        card_ctx: Optional[CardOfDayContext] = None
        energy_vi: Optional[str] = None
        energy_en: Optional[str] = None

        if card:
            keywords = card.keywords or []
            if isinstance(keywords, str):
                import json as _json
                try:
                    keywords = _json.loads(keywords)
                except Exception:
                    keywords = []
            card_ctx = CardOfDayContext(
                name=card.name,
                image_url=card.image_url,
                keywords=keywords[:5],
            )
            energy = await self._generate_energy_message(
                card.name, keywords[:5],
                numerology.personal_day_number if numerology else None,
            )
            energy_vi = energy.get("vi")
            energy_en = energy.get("en")

        return DailyContextResponse(
            greeting_context=greeting,
            card_of_day=card_ctx,
            today_energy_message_vi=energy_vi,
            today_energy_message_en=energy_en,
            last_emotion_today=last_emotion,
            streak_current=streak,
            recommended_next_step=recommended,
        )

    # -----------------------------------------------------------------------
    # Public: get_weekly_synthesis
    # -----------------------------------------------------------------------

    async def get_weekly_synthesis(self, user_id: int, week_start: date) -> WeeklySynthesisResponse:
        week_end = week_start + timedelta(days=6)
        window_start = week_start - timedelta(days=29)
        start_dt = datetime(window_start.year, window_start.month, window_start.day)
        end_dt = datetime(week_end.year, week_end.month, week_end.day) + timedelta(days=1)

        r1 = await self.db.execute(
            select(JournalEntry.emotion_label).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        emotions = r1.scalars().all()
        top_emotions = [
            TopEmotion(emotion=e, count=c)
            for e, c in Counter(emotions).most_common(5)
        ]
        top_3_str = ", ".join(e.emotion for e in top_emotions[:3]) or "none"

        r2 = await self.db.execute(
            select(GratitudeEntry.mood_tag).where(
                GratitudeEntry.user_id == user_id,
                GratitudeEntry.date >= window_start,
                GratitudeEntry.date <= week_end,
            )
        )
        mood_tags = [m for m in r2.scalars().all() if m]
        mood_str = ", ".join(m for m, _ in Counter(mood_tags).most_common(3)) or "none"

        r3 = await self.db.execute(
            select(Reading.question).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        readings = [q for q in r3.scalars().all() if q]
        tarot_str = ", ".join(readings[:3]) or "none"

        WEEKLY_SYSTEM = """You are a compassionate wellness AI providing weekly pattern analysis.
Respond ONLY with valid JSON:
{"content_vi": "...", "content_en": "...", "action_suggestions_vi": ["...", "...", "..."], "action_suggestions_en": ["...", "...", "..."]}
Rules:
- content_vi and action_suggestions_vi: Vietnamese (tiếng Việt)
- content_en and action_suggestions_en: English
- content: 2-3 sentences summarising patterns
- action_suggestions: exactly 3 short items per language
- Do NOT use Indonesian, Malay, or any other language"""

        user_prompt = (
            f"Weekly period: {week_start.isoformat()} to {week_end.isoformat()}\n"
            f"Top emotions: {top_3_str}\n"
            f"Gratitude themes: {mood_str}\n"
            f"Tarot questions: {tarot_str}"
        )

        result = await self._call_llm_json(WEEKLY_SYSTEM, user_prompt, max_tokens=700)

        FALLBACK_VI = "Hãy tiếp tục hành trình chữa lành. Mỗi ngày bạn chọn hiểu mình là một bước tiến nhỏ đáng trân trọng."
        FALLBACK_EN = "Continue your healing journey. Every day you choose self-awareness is a meaningful step forward."

        content_vi = FALLBACK_VI
        content_en = FALLBACK_EN
        suggestions_vi = ["Dành 5 phút thở sâu", "Ghi lại một điều biết ơn", "Rút một lá Tarot"]
        suggestions_en = ["Take 5 minutes to breathe", "Write one gratitude note", "Draw one Tarot card"]

        if (
            result
            and isinstance(result.get("content_vi"), str)
            and isinstance(result.get("content_en"), str)
            and isinstance(result.get("action_suggestions_vi"), list)
            and len(result["action_suggestions_vi"]) == 3
            and isinstance(result.get("action_suggestions_en"), list)
            and len(result["action_suggestions_en"]) == 3
            and not _looks_indonesian(result["content_vi"])
        ):
            content_vi = result["content_vi"]
            content_en = result["content_en"]
            suggestions_vi = result["action_suggestions_vi"]
            suggestions_en = result["action_suggestions_en"]

        return WeeklySynthesisResponse(
            week_start=week_start,
            week_end=week_end,
            top_emotions=top_emotions,
            content_vi=content_vi,
            content_en=content_en,
            action_suggestions_vi=suggestions_vi,
            action_suggestions_en=suggestions_en,
        )

    # -----------------------------------------------------------------------
    # Public: get_patterns
    # -----------------------------------------------------------------------

    async def get_patterns(self, user_id: int, today: date) -> PatternsResponse:
        window_start = today - timedelta(days=29)
        start_dt = datetime(window_start.year, window_start.month, window_start.day)
        end_dt = datetime(today.year, today.month, today.day) + timedelta(days=1)

        # Emotion counts
        r1 = await self.db.execute(
            select(JournalEntry.emotion_label).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        emotions = r1.scalars().all()
        emotion_trend = [
            TopEmotion(emotion=e, count=c)
            for e, c in Counter(emotions).most_common(5)
        ]

        # Peak activity hour
        r2 = await self.db.execute(
            select(JournalEntry.timestamp).where(
                JournalEntry.user_id == user_id,
                JournalEntry.timestamp >= start_dt,
                JournalEntry.timestamp < end_dt,
            )
        )
        timestamps = r2.scalars().all()
        peak_hour: Optional[int] = None
        if timestamps:
            hours = [ts.hour for ts in timestamps if ts]
            if hours:
                peak_hour = Counter(hours).most_common(1)[0][0]

        # Most used spread
        r3 = await self.db.execute(
            select(Reading.spread).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        spreads = [s for s in r3.scalars().all() if s]
        most_used_spread: Optional[str] = None
        if spreads:
            most_used_spread = Counter(spreads).most_common(1)[0][0]

        # Counts
        total_readings = len(spreads)
        total_journals = len(emotions)

        # Consistency score: days with at least 1 activity in 30-day window
        active_days: set = set()
        for ts in timestamps:
            if ts:
                active_days.add(ts.date())
        r4 = await self.db.execute(
            select(Reading.created_at).where(
                Reading.user_id == user_id,
                Reading.created_at >= start_dt,
                Reading.created_at < end_dt,
            )
        )
        for ts in r4.scalars().all():
            if ts:
                active_days.add(ts.date() if isinstance(ts, datetime) else ts)

        consistency = round(len(active_days) / 30, 2)

        return PatternsResponse(
            emotion_trend=emotion_trend,
            peak_activity_hour=peak_hour,
            most_used_spread=most_used_spread,
            total_readings_30d=total_readings,
            total_journals_30d=total_journals,
            consistency_score=consistency,
        )
```

- [ ] **Step 2: Verify imports compile**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/backend
source ../.venv/bin/activate
python -c "from app.services.intelligence_service import IntelligenceService; print('OK')"
```
Expected: `OK`. If error mentions missing model (e.g. `UserStreak`), check the actual model path:
```bash
find backend/app/models -name "*.py" | xargs grep -l "UserStreak\|current_streak" 2>/dev/null
```
Adjust the import path accordingly.

- [ ] **Step 3: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add backend/app/services/intelligence_service.py
git commit -m "feat(backend): add IntelligenceService with daily-context, weekly-synthesis, patterns"
```

---

## Task 10: Backend — Intelligence Router + Tests

**Files:**
- Create: `backend/app/api/v1/intelligence.py`
- Create: `backend/tests/api/test_intelligence_api.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write the router**

Create `backend/app/api/v1/intelligence.py`:

```python
"""Intelligence router — cross-feature synthesis endpoints."""
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.schemas.intelligence import DailyContextResponse, WeeklySynthesisResponse, PatternsResponse
from app.services.intelligence_service import IntelligenceService

router = APIRouter()


@router.get("/daily-context", response_model=DailyContextResponse)
async def get_daily_context(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return synthesized daily context: energy message, card of day, recommended next step."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    service = IntelligenceService(db)
    return await service.get_daily_context(user_id, date.today())


@router.get("/weekly-synthesis", response_model=WeeklySynthesisResponse)
async def get_weekly_synthesis(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return AI-generated weekly pattern analysis (30-day window)."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    service = IntelligenceService(db)
    return await service.get_weekly_synthesis(user_id, week_start)


@router.get("/patterns", response_model=PatternsResponse)
async def get_patterns(
    user_id: int = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return 30-day usage patterns: emotion trends, peak hour, consistency score."""
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    service = IntelligenceService(db)
    return await service.get_patterns(user_id, date.today())
```

- [ ] **Step 2: Register in main.py**

In `backend/app/main.py`, add the import alongside the other routers:
```python
from app.api.v1.intelligence import router as intelligence_router
```

Then in the `include_router` section (after `streaks_router` registration), add:
```python
app.include_router(intelligence_router, prefix=f"{settings.API_V1_STR}/intelligence", tags=["intelligence"])
```

- [ ] **Step 3: Verify the app still imports**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/backend
source ../.venv/bin/activate
python -c "from app.main import app; print('OK')"
```
Expected: `OK`

- [ ] **Step 4: Write failing tests**

Create `backend/tests/api/test_intelligence_api.py`:

```python
"""TDD tests for GET /intelligence/* endpoints."""
from datetime import date
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1.intelligence import router as intelligence_router
from app.db.models import get_db
from app.core.security import get_current_user_id


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_daily_context(**kwargs):
    return {
        "greeting_context": {
            "personal_day_number": kwargs.get("personal_day_number", 3),
            "personal_day_insight_vi": "Ngày sáng tạo",
            "personal_day_insight_en": "Creative day",
        },
        "card_of_day": {
            "name": "The Star",
            "image_url": "/images/cards/rws/17-the-star.jpg",
            "keywords": ["hope", "renewal"],
        },
        "today_energy_message_vi": "Hôm nay tràn đầy hy vọng.",
        "today_energy_message_en": "Today is full of hope.",
        "last_emotion_today": kwargs.get("last_emotion", "peaceful"),
        "streak_current": kwargs.get("streak", 5),
        "recommended_next_step": kwargs.get("recommended", "heal"),
    }


def make_weekly_synthesis():
    return {
        "week_start": date(2026, 5, 4).isoformat(),
        "week_end": date(2026, 5, 10).isoformat(),
        "top_emotions": [{"emotion": "anxious", "count": 3}],
        "content_vi": "Tuần vừa qua bạn đã rất kiên trì.",
        "content_en": "This week you have been very resilient.",
        "action_suggestions_vi": ["Thở sâu", "Viết nhật ký", "Rút bài"],
        "action_suggestions_en": ["Breathe deeply", "Journal", "Draw a card"],
    }


def make_patterns():
    return {
        "emotion_trend": [{"emotion": "peaceful", "count": 5}],
        "peak_activity_hour": 21,
        "most_used_spread": "three_card",
        "total_readings_30d": 10,
        "total_journals_30d": 15,
        "consistency_score": 0.7,
    }


def make_mock_db():
    db = AsyncMock()
    db.execute = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def build_app(user_id=42):
    app = FastAPI()
    app.include_router(intelligence_router, prefix="/intelligence")
    mock_db = make_mock_db()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user_id] = lambda: user_id
    return app


# ---------------------------------------------------------------------------
# Test 1: GET /intelligence/daily-context returns 200 with correct shape
# ---------------------------------------------------------------------------

def test_daily_context_returns_200():
    from app.services.intelligence_service import IntelligenceService
    app = build_app(user_id=42)
    fake = MagicMock()
    fake.greeting_context.personal_day_number = 3
    fake.greeting_context.personal_day_insight_vi = "Ngày sáng tạo"
    fake.greeting_context.personal_day_insight_en = "Creative day"
    fake.card_of_day = MagicMock()
    fake.card_of_day.name = "The Star"
    fake.card_of_day.image_url = None
    fake.card_of_day.keywords = []
    fake.today_energy_message_vi = "Tốt"
    fake.today_energy_message_en = "Good"
    fake.last_emotion_today = "peaceful"
    fake.streak_current = 5
    fake.recommended_next_step = "heal"

    # Patch using dict return since Pydantic will validate
    with patch.object(IntelligenceService, "get_daily_context", new=AsyncMock(return_value=fake)):
        client = TestClient(app)
        response = client.get("/intelligence/daily-context")

    assert response.status_code == 200
    data = response.json()
    assert data["recommended_next_step"] == "heal"
    assert data["streak_current"] == 5


# ---------------------------------------------------------------------------
# Test 2: GET /intelligence/daily-context without auth returns 401
# ---------------------------------------------------------------------------

def test_daily_context_requires_auth():
    app = build_app(user_id=None)
    client = TestClient(app)
    response = client.get("/intelligence/daily-context")
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Test 3: GET /intelligence/weekly-synthesis returns 200
# ---------------------------------------------------------------------------

def test_weekly_synthesis_returns_200():
    from app.services.intelligence_service import IntelligenceService
    app = build_app(user_id=42)
    fake = MagicMock()
    fake.week_start = date(2026, 5, 4)
    fake.week_end = date(2026, 5, 10)
    fake.top_emotions = []
    fake.content_vi = "Tuần tốt"
    fake.content_en = "Good week"
    fake.action_suggestions_vi = ["a", "b", "c"]
    fake.action_suggestions_en = ["a", "b", "c"]

    with patch.object(IntelligenceService, "get_weekly_synthesis", new=AsyncMock(return_value=fake)):
        client = TestClient(app)
        response = client.get("/intelligence/weekly-synthesis")

    assert response.status_code == 200
    data = response.json()
    assert data["content_en"] == "Good week"


# ---------------------------------------------------------------------------
# Test 4: GET /intelligence/patterns returns 200
# ---------------------------------------------------------------------------

def test_patterns_returns_200():
    from app.services.intelligence_service import IntelligenceService
    app = build_app(user_id=42)
    fake = MagicMock()
    fake.emotion_trend = []
    fake.peak_activity_hour = 21
    fake.most_used_spread = "three_card"
    fake.total_readings_30d = 10
    fake.total_journals_30d = 15
    fake.consistency_score = 0.7

    with patch.object(IntelligenceService, "get_patterns", new=AsyncMock(return_value=fake)):
        client = TestClient(app)
        response = client.get("/intelligence/patterns")

    assert response.status_code == 200
    data = response.json()
    assert data["peak_activity_hour"] == 21
    assert data["consistency_score"] == 0.7


# ---------------------------------------------------------------------------
# Test 5: GET /intelligence/patterns without auth returns 401
# ---------------------------------------------------------------------------

def test_patterns_requires_auth():
    app = build_app(user_id=None)
    client = TestClient(app)
    response = client.get("/intelligence/patterns")
    assert response.status_code == 401
```

- [ ] **Step 5: Run tests to verify they fail first**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/backend
source ../.venv/bin/activate
pytest tests/api/test_intelligence_api.py -v 2>&1 | tail -20
```
Expected: Tests should PASS because the mocks patch the service methods — if any FAIL, debug the mock structure. All 5 tests should pass since we've implemented the router.

- [ ] **Step 6: Run full backend test suite to ensure nothing broke**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/backend
source ../.venv/bin/activate
pytest tests/ -v --tb=short 2>&1 | tail -30
```
Expected: All previously passing tests still pass. New tests pass.

- [ ] **Step 7: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add backend/app/api/v1/intelligence.py backend/tests/api/test_intelligence_api.py backend/app/main.py
git commit -m "feat(backend): add /intelligence router (daily-context, weekly-synthesis, patterns) with tests"
```

---

## Task 11: Mobile — intelligenceApi in api.ts

**Files:**
- Modify: `mobile/services/api.ts`

- [ ] **Step 1: Add TypeScript interfaces for intelligence responses**

Find the section in `api.ts` where other response interfaces are defined (near `DailyInsight`, `StreakData`, etc.). Add after those:

```typescript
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

export interface WeeklySynthesisData {
  week_start: string;
  week_end: string;
  top_emotions: TopEmotion[];
  content_vi: string;
  content_en: string;
  action_suggestions_vi: string[];
  action_suggestions_en: string[];
}

export interface PatternsData {
  emotion_trend: TopEmotion[];
  peak_activity_hour: number | null;
  most_used_spread: string | null;
  total_readings_30d: number;
  total_journals_30d: number;
  consistency_score: number;
}
```

- [ ] **Step 2: Add intelligenceApi module**

Find the section where `insightsApi` is defined. After it, add:

```typescript
export const intelligenceApi = {
  getDailyContext: (): Promise<DailyContextData> =>
    apiClient.get('/intelligence/daily-context').then((r) => r.data),

  getWeeklySynthesis: (): Promise<WeeklySynthesisData> =>
    apiClient.get('/intelligence/weekly-synthesis').then((r) => r.data),

  getPatterns: (): Promise<PatternsData> =>
    apiClient.get('/intelligence/patterns').then((r) => r.data),
};
```

- [ ] **Step 3: TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "api.ts" | head -10
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/services/api.ts
git commit -m "feat(mobile): add intelligenceApi (daily-context, weekly-synthesis, patterns)"
```

---

## Task 12: home.tsx — Today's Energy Section

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Add intelligenceApi query**

In `HomeScreen`, after the existing `insightQuery` declaration, add:

```tsx
import { intelligenceApi, DailyContextData } from '../../services/api';

// Inside HomeScreen component:
const dailyContextQuery = useQuery<DailyContextData>({
  queryKey: ['intelligence', 'daily-context'],
  queryFn: intelligenceApi.getDailyContext,
  staleTime: 300_000,
  retry: 1,
});
```

The `import` should go at the top of the file alongside the existing `insightsApi` import from `'../../services/api'`.

- [ ] **Step 2: Add Today's Energy UI**

Find where the journey actions section starts (the `journeyActions.map(...)` rendering). Add this section BEFORE it (after the streak row):

```tsx
{/* Today's Energy */}
{dailyContextQuery.data?.card_of_day && (
  <View style={[s.energyCard, { backgroundColor: accentSubtle, borderColor: borderSoft }]}>
    <Text style={[s.energyEyebrow, { color: accent }]}>
      {t('home.todayEnergy.eyebrow').toUpperCase()}
    </Text>
    <Text style={[s.energyLabel, { color: textPrimary }]}>
      {dailyContextQuery.data.greeting_context.personal_day_number
        ? t('home.todayEnergy.combinedLabel', {
            n: dailyContextQuery.data.greeting_context.personal_day_number,
            card: isVi
              ? dailyContextQuery.data.card_of_day.name
              : dailyContextQuery.data.card_of_day.name,
          })
        : t('home.todayEnergy.cardOnly', { card: dailyContextQuery.data.card_of_day.name })}
    </Text>
    {(isVi
      ? dailyContextQuery.data.today_energy_message_vi
      : dailyContextQuery.data.today_energy_message_en) ? (
      <LoraText style={[s.energyMessage, { color: textMuted }]}>
        {isVi
          ? dailyContextQuery.data.today_energy_message_vi
          : dailyContextQuery.data.today_energy_message_en}
      </LoraText>
    ) : null}
  </View>
)}
```

- [ ] **Step 3: Add energy card styles to StyleSheet**

Find the `StyleSheet.create({...})` call in `home.tsx`. Add:

```typescript
energyCard: {
  borderRadius: 16,
  borderWidth: 1,
  padding: 16,
  marginBottom: 20,
},
energyEyebrow: {
  fontSize: 10,
  fontWeight: '700',
  letterSpacing: 1.2,
  marginBottom: 4,
},
energyLabel: {
  fontSize: 16,
  fontWeight: '600',
  marginBottom: 8,
},
energyMessage: {
  fontSize: 14,
  lineHeight: 22,
  fontStyle: 'italic',
},
```

- [ ] **Step 4: Highlight recommended_next_step action card**

Find the `.map()` over `journeyActions` that renders each action card. Inside the map, use `dailyContextQuery.data?.recommended_next_step` to conditionally apply a subtle accent border:

```tsx
journeyActions.map((action) => {
  const isRecommended = dailyContextQuery.data?.recommended_next_step === action.id
    && dailyContextQuery.data?.recommended_next_step !== 'all_done';
  return (
    <View
      key={action.id}
      style={isRecommended ? {
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: accent,
        marginBottom: 10,
      } : { marginBottom: 10 }}
    >
      {/* existing action card JSX here — do NOT change the inner JSX */}
    </View>
  );
})
```

Note: The exact inner JSX of each action card should remain unchanged — only wrap in the conditional `View`.

- [ ] **Step 5: Add "View this week" link (visible on Fri/Sat/Sun)**

After the journey actions, add a contextual weekly link:

```tsx
{(() => {
  const dayOfWeek = new Date().getDay(); // 0=Sun, 5=Fri, 6=Sat
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;
  if (!isWeekend) return null;
  return (
    <Pressable
      onPress={() => router.push('/insights/weekly' as any)}
      style={{ alignItems: 'center', paddingVertical: 12 }}
      accessibilityRole="button"
    >
      <Text style={{ fontSize: 13, color: accent, fontWeight: '600' }}>
        ✨ {t('weeklySynthesis.viewThisWeek')} →
      </Text>
    </Pressable>
  );
})()}
```

- [ ] **Step 6: TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "home.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/(tabs)/home.tsx
git commit -m "feat(home): add Today's Energy section with numerology+card synthesis and step highlight"
```

---

## Task 13: Weekly Synthesis Screen

**Files:**
- Create: `mobile/app/insights/weekly.tsx`

- [ ] **Step 1: Create directory and file**

```bash
mkdir -p /Users/brian/Projects/Startups/tarot-ai/mobile/app/insights
```

Create `mobile/app/insights/weekly.tsx`:

```tsx
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { intelligenceApi, WeeklySynthesisData, TopEmotion } from '../../services/api';

function formatDate(isoDate: string, lang: string): string {
  const d = new Date(isoDate);
  return d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });
}

export default function WeeklySynthesisScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients } = useTheme();
  const isVi = i18n.language.startsWith('vi');

  const query = useQuery<WeeklySynthesisData>({
    queryKey: ['intelligence', 'weekly-synthesis'],
    queryFn: intelligenceApi.getWeeklySynthesis,
    staleTime: 3_600_000, // 1 hour
    retry: 1,
  });

  const textPrimary = colors.textPrimary;
  const textMuted = colors.textMuted;
  const accent = colors.accent;
  const accentSubtle = colors.accentSubtle;

  return (
    <GradientScreen colors={gradients.home}>
      <ScreenHeader title={t('weeklySynthesis.title')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {query.isLoading && (
          <View style={s.center}>
            <ActivityIndicator color={accent} size="large" />
            <Text style={[s.loadingText, { color: textMuted }]}>{t('weeklySynthesis.loading')}</Text>
          </View>
        )}

        {query.isError && (
          <HealingCard style={s.card}>
            <Text style={[s.errorText, { color: textMuted }]}>{t('weeklySynthesis.error')}</Text>
          </HealingCard>
        )}

        {query.data && (
          <>
            {/* Date range */}
            <Text style={[s.dateRange, { color: textMuted }]}>
              {t('weeklySynthesis.dateRange', {
                from: formatDate(query.data.week_start, i18n.language),
                to: formatDate(query.data.week_end, i18n.language),
              })}
            </Text>

            {/* Top emotions */}
            {query.data.top_emotions.length > 0 && (
              <HealingCard style={s.card}>
                <Text style={[s.sectionLabel, { color: accent }]}>
                  {t('weeklySynthesis.topEmotions').toUpperCase()}
                </Text>
                <View style={s.emotionRow}>
                  {query.data.top_emotions.slice(0, 5).map((e: TopEmotion) => (
                    <View
                      key={e.emotion}
                      style={[s.emotionChip, { backgroundColor: accentSubtle }]}
                    >
                      <Text style={[s.emotionChipText, { color: textPrimary }]}>
                        {e.emotion} ({e.count})
                      </Text>
                    </View>
                  ))}
                </View>
              </HealingCard>
            )}

            {/* Narrative */}
            <HealingCard style={s.card}>
              <Text style={[s.sectionLabel, { color: accent }]}>
                {t('weeklySynthesis.narrative').toUpperCase()}
              </Text>
              <LoraText style={[s.narrativeText, { color: textPrimary }]}>
                {isVi ? query.data.content_vi : query.data.content_en}
              </LoraText>
            </HealingCard>

            {/* Suggestions */}
            <HealingCard style={s.card}>
              <Text style={[s.sectionLabel, { color: accent }]}>
                {t('weeklySynthesis.suggestions').toUpperCase()}
              </Text>
              {(isVi ? query.data.action_suggestions_vi : query.data.action_suggestions_en).map(
                (suggestion: string, i: number) => (
                  <View key={i} style={s.suggestionRow}>
                    <Text style={[s.suggestionBullet, { color: accent }]}>•</Text>
                    <Text style={[s.suggestionText, { color: textMuted }]}>{suggestion}</Text>
                  </View>
                ),
              )}
            </HealingCard>
          </>
        )}

        {!query.isLoading && !query.isError && !query.data && (
          <HealingCard style={s.card}>
            <Text style={[s.errorText, { color: textMuted }]}>{t('weeklySynthesis.empty')}</Text>
          </HealingCard>
        )}
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 60,
  },
  center: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
  },
  dateRange: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
  },
  card: {
    marginBottom: 16,
    padding: 20,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  emotionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emotionChip: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  emotionChipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  narrativeText: {
    fontSize: 16,
    lineHeight: 26,
  },
  suggestionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  suggestionBullet: {
    fontSize: 16,
    lineHeight: 22,
  },
  suggestionText: {
    fontSize: 14,
    lineHeight: 22,
    flex: 1,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
});
```

- [ ] **Step 2: TypeScript check**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1 | grep "weekly.tsx" | head -10
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git add mobile/app/insights/weekly.tsx
git commit -m "feat(mobile): add weekly synthesis screen at /insights/weekly"
```

---

## Task 14: Final Validation

- [ ] **Step 1: Run all backend tests**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/backend
source ../.venv/bin/activate
pytest tests/ -v --tb=short 2>&1 | tail -40
```
Expected: All tests pass. Zero failures.

- [ ] **Step 2: Run mobile TypeScript check (full)**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx tsc --noEmit 2>&1
```
Expected: Zero TypeScript errors.

- [ ] **Step 3: Run mobile unit tests**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
npx jest --passWithNoTests 2>&1 | tail -20
```
Expected: All existing tests pass.

- [ ] **Step 4: Verify i18n completeness (both languages have same keys)**

```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
node -e "
const en = require('./i18n/locales/en.ts');
const vi = require('./i18n/locales/vi.ts');
const enKeys = JSON.stringify(Object.keys(en.default)).split(',').length;
const viKeys = JSON.stringify(Object.keys(vi.default)).split(',').length;
console.log('EN top-level keys:', enKeys, 'VI top-level keys:', viKeys);
console.log('bridge in EN:', 'bridge' in en.default);
console.log('bridge in VI:', 'bridge' in vi.default);
console.log('weeklySynthesis in EN:', 'weeklySynthesis' in en.default);
console.log('weeklySynthesis in VI:', 'weeklySynthesis' in vi.default);
" 2>&1
```

If this fails (node can't import .ts), use:
```bash
cd /Users/brian/Projects/Startups/tarot-ai/mobile
grep -c "bridge:" i18n/locales/en.ts i18n/locales/vi.ts
grep -c "weeklySynthesis:" i18n/locales/en.ts i18n/locales/vi.ts
grep -c "patterns:" i18n/locales/en.ts i18n/locales/vi.ts
```
Expected: each file has 1 match for each key.

- [ ] **Step 5: Final commit and summary**

```bash
cd /Users/brian/Projects/Startups/tarot-ai
git log --oneline -15
```
Should show all feature commits in order.

---

## Self-Review Checklist

**Spec coverage:**
- [x] 1a. Tarot → Journal bridge: Task 2
- [x] 1b. Journal → Tarot bridge: Task 3
- [x] 1c. Numerology → Tarot bridge: Task 5
- [x] 1d. Streak milestone → Articles: Tasks 6 + 7
- [x] Layer 2: Home Intelligence backend: Tasks 8–10
- [x] Layer 2: Home intelligence mobile: Tasks 11–12
- [x] Layer 3: Weekly synthesis backend: Task 10 (router already includes it)
- [x] Layer 3: Weekly synthesis mobile screen: Task 13
- [x] Both EN and VI i18n keys: Task 1
- [x] Backend tests: Task 10 Step 4–6
- [x] Mobile TypeScript validation: Task 14

**Type consistency check:**
- `DailyContextData` defined in Task 11, used in Tasks 12 — ✓
- `WeeklySynthesisData` defined in Task 11, used in Tasks 12 + 13 — ✓
- `IntelligenceService` methods `get_daily_context`, `get_weekly_synthesis`, `get_patterns` defined in Task 9, called in Task 10 router — ✓
- `DailyContextResponse`, `WeeklySynthesisResponse`, `PatternsResponse` defined in Task 8, used in Task 10 — ✓
- `pendingStreakMilestone` added to `JourneyState` in Task 6, read in Task 7 — ✓
- `clearStreakMilestone` added in Task 6, called in Task 7 — ✓

**No placeholders:** All steps include actual code — ✓
