# Gratitude "Sacred Journal" Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Gratitude tab into a premium "Sacred Journal" experience with glassmorphism, streak counter, mood tags, AI-sourced prompts, and shareable entry card — in both English and Vietnamese.

**Architecture:** Backend adds `mood_tag` to entries + new streak + prompts endpoints. Frontend redesigns `gratitude.tsx` using existing `expo-blur`, `expo-linear-gradient`, `react-native-reanimated` with no new native deps.

**Tech Stack:** FastAPI (Python), Alembic, React Native / Expo, TypeScript, i18next, TanStack Query

**Spec:** `docs/superpowers/specs/2026-04-30-gratitude-sacred-journal-redesign.md`

---

### Task 1: Backend — Add `mood_tag` column (model + migration + schema)

**Files:**
- Modify: `backend/app/models/gratitude.py`
- Modify: `backend/app/schemas/gratitude.py`
- Create: `backend/alembic/versions/<new>_add_mood_tag_to_gratitude_entries.py`

- [ ] **Step 1:** Add `mood_tag = Column(String, nullable=True)` to `GratitudeEntry` model in `backend/app/models/gratitude.py`
- [ ] **Step 2:** Add `mood_tag: Optional[str] = None` to `GratitudeEntryCreate` in `backend/app/schemas/gratitude.py`
- [ ] **Step 3:** Add `mood_tag: Optional[str]` to `GratitudeEntryResponse` in `backend/app/schemas/gratitude.py`
- [ ] **Step 4:** Generate Alembic migration: `cd backend && ./../.venv/bin/alembic revision --autogenerate -m "add_mood_tag_to_gratitude_entries"`
- [ ] **Step 5:** Run migration: `./../.venv/bin/alembic upgrade head`
- [ ] **Step 6:** Update `create_gratitude_entry` in `backend/app/api/v1/gratitude.py` to persist `mood_tag` from the incoming payload

---

### Task 2: Backend — Streak endpoint

**Files:**
- Modify: `backend/app/api/v1/gratitude.py`

- [ ] **Step 1:** Add `GET /gratitude/streak` endpoint that:
  - Requires auth (uses `get_current_user_id`)
  - Queries all entries for user grouped by calendar date (UTC)
  - Computes `current_streak`: walk backward from today counting consecutive days with ≥1 entry
  - Computes `longest_streak`: maximum run of consecutive days
  - Computes `week_days`: array of 7 booleans (Mon=0 → Sun=6) for current ISO week
  - Returns `{ current_streak, longest_streak, total_entries, week_days }`

```python
# Example streak logic skeleton
from datetime import date, timedelta

def compute_streak(dates: list[date]) -> tuple[int, int]:
    """Returns (current_streak, longest_streak) from sorted date set."""
    if not dates:
        return 0, 0
    date_set = set(dates)
    today = date.today()
    # current streak
    current = 0
    check = today
    while check in date_set:
        current += 1
        check -= timedelta(days=1)
    # If today has no entry, check yesterday as streak start
    if today not in date_set:
        check = today - timedelta(days=1)
        current = 0
        while check in date_set:
            current += 1
            check -= timedelta(days=1)
    # longest streak
    longest = 0
    run = 0
    sorted_dates = sorted(date_set)
    for i, d in enumerate(sorted_dates):
        if i == 0 or d - sorted_dates[i-1] == timedelta(days=1):
            run += 1
        else:
            run = 1
        longest = max(longest, run)
    return current, longest
```

- [ ] **Step 2:** Add `GratitudeStreakResponse` Pydantic schema to `backend/app/schemas/gratitude.py`:
```python
class GratitudeStreakResponse(BaseModel):
    current_streak: int
    longest_streak: int
    total_entries: int
    week_days: list[bool]  # 7 items: Mon–Sun current ISO week
```

---

### Task 3: Backend — Gratitude prompts endpoint

**Files:**
- Modify: `backend/app/api/v1/gratitude.py`
- Modify: `backend/app/schemas/gratitude.py`

- [ ] **Step 1:** Add `GratitudePromptsResponse` schema: `{ prompts: list[str] }`
- [ ] **Step 2:** Add static prompt pools in `backend/app/api/v1/gratitude.py`:
  - English pool (18+ prompts covering morning/afternoon/evening)
  - Vietnamese pool (matching 18+ prompts)
- [ ] **Step 3:** Add `GET /gratitude/prompts` endpoint:
  - Optional query param `language: str = "en"` 
  - Select pool based on `language` ("vi" → Vietnamese pool, else English)
  - Pick 3 random prompts from pool (use `random.sample`)
  - No auth required (prompts are universal)
  - Returns `GratitudePromptsResponse`

**Prompt pool sample (EN):**
```python
PROMPTS_EN = [
    "What small moment today brought you comfort?",
    "Who showed up for you recently?",
    "What are you learning to appreciate about yourself?",
    "Name one thing that made you smile today.",
    "What challenge taught you something this week?",
    "Which person in your life are you most grateful for right now?",
    "What part of your daily routine do you appreciate?",
    "What did your body do for you today?",
    "What beauty did you notice — in nature, in people, in moments?",
    "What door opened recently that you didn't expect?",
    "What are you grateful for in this very moment?",
    "What simple pleasure did you enjoy today?",
    "What strength in yourself can you celebrate?",
    "Who helped you in a small way recently?",
    "What has your home or space offered you today?",
    "What learning or insight shifted something for you?",
    "What love — any kind — are you receiving right now?",
    "What are you grateful will happen tomorrow?",
]
```

**Prompt pool sample (VI):**
```python
PROMPTS_VI = [
    "Khoảnh khắc nhỏ nào hôm nay mang lại sự thoải mái cho bạn?",
    "Ai đã xuất hiện và hỗ trợ bạn gần đây?",
    "Bạn đang học cách trân trọng điều gì ở chính mình?",
    "Điều gì đã khiến bạn mỉm cười hôm nay?",
    "Thử thách nào tuần này đã dạy bạn điều gì đó?",
    "Người nào trong cuộc sống bạn đang biết ơn nhất lúc này?",
    "Thói quen hàng ngày nào bạn trân trọng?",
    "Cơ thể bạn đã làm gì cho bạn hôm nay?",
    "Vẻ đẹp nào bạn nhận ra — trong thiên nhiên, con người, khoảnh khắc?",
    "Cánh cửa nào đã mở ra mà bạn không ngờ tới?",
    "Bạn biết ơn điều gì ngay lúc này?",
    "Bạn đã thưởng thức niềm vui đơn giản nào hôm nay?",
    "Điểm mạnh nào ở bản thân bạn có thể ăn mừng?",
    "Ai đó đã giúp bạn theo một cách nhỏ gần đây?",
    "Ngôi nhà hay không gian của bạn đã mang lại gì cho bạn hôm nay?",
    "Điều học hỏi hay góc nhìn nào đã thay đổi điều gì đó trong bạn?",
    "Bạn đang nhận được tình yêu thương — dưới bất kỳ hình thức nào — từ đâu?",
    "Bạn biết ơn điều gì sẽ xảy ra vào ngày mai?",
]
```

---

### Task 4: Frontend — Update `api.ts`

**Files:**
- Modify: `mobile/services/api.ts`

- [ ] **Step 1:** Update `gratitudeApi.create` signature to accept optional `mood_tag?: string` and include it in the POST body
- [ ] **Step 2:** Add `gratitudeApi.getStreak()` → `GET /gratitude/streak`
- [ ] **Step 3:** Add `gratitudeApi.getPrompts(language?: string)` → `GET /gratitude/prompts?language=<lang>`
- [ ] **Step 4:** Export `GratitudeStreakResponse` TypeScript interface:
```ts
export interface GratitudeStreakResponse {
  current_streak: number;
  longest_streak: number;
  total_entries: number;
  week_days: boolean[]; // 7 items: Mon–Sun
}
```
- [ ] **Step 5:** Export `GratitudePromptsResponse` interface:
```ts
export interface GratitudePromptsResponse {
  prompts: string[];
}
```

---

### Task 5: Frontend — i18n updates

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1:** Add to `en.ts` inside the `gratitude` key:
```ts
streak: {
  title: 'Your streak',
  current: '{{count}} day streak',
  longest: 'Best: {{count}} days',
  total: '{{count}} total',
  noneYet: 'Start your streak today',
},
moodTags: {
  grateful: 'Grateful',
  peaceful: 'Peaceful',
  joyful: 'Joyful',
  reflective: 'Reflective',
  hopeful: 'Hopeful',
},
writing: {
  // ... keep existing keys, add:
  moodPrompt: 'How are you feeling?',
  aiPromptHint: '✨ Suggested prompt — tap to use',
},
share: {
  title: 'Share your gratitude',
  shareText: 'Share as text',
  close: 'Close',
  cardTagline: 'Tarot AI · Gratitude',
},
```

- [ ] **Step 2:** Add matching Vietnamese keys to `vi.ts` inside the `gratitude` key:
```ts
streak: {
  title: 'Chuỗi của bạn',
  current: '{{count}} ngày liên tiếp',
  longest: 'Kỷ lục: {{count}} ngày',
  total: '{{count}} tổng cộng',
  noneYet: 'Bắt đầu chuỗi hôm nay',
},
moodTags: {
  grateful: 'Biết ơn',
  peaceful: 'Bình yên',
  joyful: 'Hạnh phúc',
  reflective: 'Suy tư',
  hopeful: 'Hy vọng',
},
writing: {
  // ... keep existing, add:
  moodPrompt: 'Bạn đang cảm thấy thế nào?',
  aiPromptHint: '✨ Gợi ý hôm nay — nhấn để dùng',
},
share: {
  title: 'Chia sẻ khoảnh khắc biết ơn',
  shareText: 'Chia sẻ dạng văn bản',
  close: 'Đóng',
  cardTagline: 'Tarot AI · Biết Ơn',
},
```

---

### Task 6: Frontend — Gratitude screen redesign (`gratitude.tsx`)

**Files:**
- Modify: `mobile/app/(tabs)/gratitude.tsx`

This is the primary visual overhaul. Implement in order:

#### 6a. New state + data fetching

- [ ] **Step 1:** Add state variables:
  - `selectedMood: string | null` — currently selected mood tag
  - `preFillPrompt: string | null` — prompt pre-fill from chip tap
  - `showShareCard: boolean` — show share card modal after save
  - `savedEntry: GratitudeEntry | null` — the just-saved entry for share card
- [ ] **Step 2:** Add `streakQuery` using `useQuery`:
  ```ts
  const streakQuery = useQuery({ queryKey: ['gratitudeStreak'], queryFn: () => gratitudeApi.getStreak() });
  ```
- [ ] **Step 3:** Add `promptsQuery` using `useQuery`:
  ```ts
  const promptsQuery = useQuery({ queryKey: ['gratitudePrompts', i18n.language], queryFn: () => gratitudeApi.getPrompts(i18n.language) });
  ```
- [ ] **Step 4:** Update `createMutation.onSuccess` callback to:
  - Store saved entry in `savedEntry`
  - Set `showShareCard(true)` instead of jumping directly to tarotCta
  - Clear `selectedMood` and `preFillPrompt`

#### 6b. Landing — Glassmorphism Hero Card

- [ ] **Step 5:** Replace the plain `HealingCard` CTA card with a `BlurView`-backed glassmorphism card:
  ```tsx
  import { BlurView } from 'expo-blur';
  // ...
  <BlurView intensity={isDark ? 20 : 40} tint={isDark ? 'dark' : 'light'} style={s.glassCard}>
    {/* existing CTA card content */}
  </BlurView>
  ```
  Style `glassCard`:
  ```ts
  glassCard: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)',
    shadowColor: '#EC8CAE',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  }
  ```
- [ ] **Step 6:** Add rose glow orb shape behind the card (decorative, `pointerEvents="none"`):
  ```ts
  glowOrb: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(236,140,174,0.18)',
    top: 60,
    alignSelf: 'center',
  }
  ```

#### 6c. Landing — Streak Banner

- [ ] **Step 7:** Add streak banner row below header (above CTA card):
  ```tsx
  <View style={s.streakBanner}>
    <View style={s.streakItem}>
      <Text style={s.streakFlame}>🔥</Text>
      <Text style={[s.streakNumber, { color: colors.roseAccent }]}>
        {streakQuery.data?.current_streak ?? 0}
      </Text>
      <Text style={[s.streakLabel, { color: colors.textMuted }]}>
        {t('gratitude.streak.current', { count: streakQuery.data?.current_streak ?? 0 })}
      </Text>
    </View>
    <View style={[s.streakDivider, { backgroundColor: colors.border }]} />
    <View style={s.streakItem}>
      <Text style={[s.streakNumber, { color: colors.accent }]}>
        {streakQuery.data?.total_entries ?? 0}
      </Text>
      <Text style={[s.streakLabel, { color: colors.textMuted }]}>
        {t('gratitude.streak.total', { count: streakQuery.data?.total_entries ?? 0 })}
      </Text>
    </View>
    <View style={[s.streakDivider, { backgroundColor: colors.border }]} />
    {/* Week pip row */}
    <View style={s.weekPips}>
      {(streakQuery.data?.week_days ?? Array(7).fill(false)).map((active, i) => (
        <View
          key={i}
          style={[s.weekPip, active
            ? { backgroundColor: colors.roseAccent }
            : { backgroundColor: colors.border }
          ]}
        />
      ))}
    </View>
  </View>
  ```

  Styles:
  ```ts
  streakBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.60)', borderWidth: 1, borderColor: colors.borderSubtle },
  streakItem: { alignItems: 'center', gap: 2 },
  streakFlame: { fontSize: 20 },
  streakNumber: { fontSize: 22, fontFamily: 'Lora_500Medium', lineHeight: 28 },
  streakLabel: { fontSize: 11, fontFamily: 'PlusJakartaSans_500Medium' },
  streakDivider: { width: 1, height: 32 },
  weekPips: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  weekPip: { width: 8, height: 8, borderRadius: 4 },
  ```

#### 6d. Landing — AI Prompt Chip

- [ ] **Step 8:** Below the CTA card, render first prompt chip:
  ```tsx
  {promptsQuery.data?.prompts[0] ? (
    <Pressable
      style={[s.promptChip, { backgroundColor: isDark ? 'rgba(236,140,174,0.12)' : 'rgba(255,240,248,0.85)', borderColor: isDark ? 'rgba(236,140,174,0.20)' : 'rgba(236,140,174,0.35)' }]}
      onPress={() => {
        setPreFillPrompt(promptsQuery.data!.prompts[0]!);
        handleStartDirect();
      }}
      accessibilityRole="button"
      accessibilityLabel={t('gratitude.writing.aiPromptHint')}
    >
      <Text style={[s.promptChipText, { color: colors.roseDark }]}>
        {t('gratitude.writing.aiPromptHint')}
      </Text>
      <Text style={[s.promptChipContent, { color: colors.textSecondary }]} numberOfLines={2}>
        {promptsQuery.data.prompts[0]}
      </Text>
    </Pressable>
  ) : null}
  ```
  
  Styles:
  ```ts
  promptChip: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 12, gap: 4 },
  promptChipText: { fontSize: 11, fontFamily: 'PlusJakartaSans_600SemiBold', letterSpacing: 0.3 },
  promptChipContent: { fontSize: 14, lineHeight: 20, fontStyle: 'italic' },
  ```

#### 6e. Writing Modal — Mood Tag Row

- [ ] **Step 9:** At the top of the writing modal (inside `ScrollView contentContainerStyle`), add mood tag row before text area:
  ```tsx
  const MOOD_TAGS = [
    { key: 'grateful', emoji: '🙏' },
    { key: 'peaceful', emoji: '🌿' },
    { key: 'joyful', emoji: '✨' },
    { key: 'reflective', emoji: '🌙' },
    { key: 'hopeful', emoji: '🌱' },
  ];
  
  <View style={s.moodRow}>
    <Text style={[s.moodPromptLabel, { color: colors.textMuted }]}>
      {t('gratitude.writing.moodPrompt')}
    </Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.moodScroll}>
      {MOOD_TAGS.map((m) => {
        const isSelected = selectedMood === m.key;
        return (
          <Pressable
            key={m.key}
            style={[s.moodChip,
              isSelected
                ? { backgroundColor: isDark ? 'rgba(236,140,174,0.25)' : '#FFF0F8', borderColor: colors.roseAccent }
                : { backgroundColor: 'transparent', borderColor: colors.border }
            ]}
            onPress={() => setSelectedMood(isSelected ? null : m.key)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={t(`gratitude.moodTags.${m.key}`)}
          >
            <Text style={s.moodEmoji}>{m.emoji}</Text>
            <Text style={[s.moodLabel, { color: isSelected ? colors.roseDark : colors.textMuted }]}>
              {t(`gratitude.moodTags.${m.key}`)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
  ```
  
  Styles:
  ```ts
  moodRow: { gap: 6 },
  moodPromptLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold', letterSpacing: 0.5, textTransform: 'uppercase' },
  moodScroll: { gap: 8, paddingBottom: 2 },
  moodChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  moodEmoji: { fontSize: 14 },
  moodLabel: { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium' },
  ```

- [ ] **Step 10:** Pre-fill text area if `preFillPrompt` is set:
  ```tsx
  // In writing space, initialize text with pre-fill
  // Add useEffect to set text when modal opens:
  React.useEffect(() => {
    if (showWritingSpace && preFillPrompt) {
      setGratitudeText(preFillPrompt);
    }
  }, [showWritingSpace]);
  ```

#### 6f. Writing Modal — Glow border on focus

- [ ] **Step 11:** Add `isFocused` state; attach `onFocus`/`onBlur` to TextInput; apply glow border:
  ```tsx
  const [isFocused, setIsFocused] = useState(false);
  // TextInput:
  onFocus={() => setIsFocused(true)}
  onBlur={() => setIsFocused(false)}
  // textAreaCard style addition:
  isFocused && { borderColor: colors.roseAccent, shadowColor: colors.roseGlow, shadowOpacity: 0.45, shadowRadius: 16 }
  ```

#### 6g. Post-save flow — Share Card Modal

- [ ] **Step 12:** After `createMutation.onSuccess`, store the entry data and show share card:
  - Update onSuccess: set `savedEntry` (reconstruct from payload), set `showShareCard(true)`, hide writing space
  - After 1800ms `showAffirmation` auto-dismiss, show share card

- [ ] **Step 13:** Add share card `Modal` (transparent, animationType="slide"):
  ```tsx
  <Modal visible={showShareCard} transparent animationType="slide" statusBarTranslucent>
    <View style={[s.shareOverlay, { backgroundColor: isDark ? 'rgba(15,15,15,0.88)' : 'rgba(249,245,241,0.90)' }]}>
      <View style={[s.shareCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
        {/* Gradient accent top bar */}
        <LinearGradient colors={['#EC8CAE','#C4A0D8','#8479C8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.shareCardBar} />
        
        <View style={s.shareCardBody}>
          <Text style={s.shareCardEmoji}>{savedEntry?.emoji ?? '🌸'}</Text>
          <LoraText weight="500" style={[s.shareCardText, { color: colors.textPrimary }]}>
            {savedEntry?.gratitude_text}
          </LoraText>
          {selectedMoodAfterSave ? (
            <Text style={[s.shareCardMood, { color: colors.textMuted }]}>
              {getMoodEmoji(selectedMoodAfterSave)} {t(`gratitude.moodTags.${selectedMoodAfterSave}`)}
            </Text>
          ) : null}
          <Text style={[s.shareCardDate, { color: colors.textMuted }]}>
            {new Date().toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' })}
          </Text>
          <Text style={[s.shareCardTagline, { color: colors.textMuted }]}>
            {t('gratitude.share.cardTagline')}
          </Text>
        </View>
        
        <View style={s.shareActions}>
          <HealingButton
            title={t('gratitude.share.shareText')}
            variant="secondary"
            style={[s.shareButton, { backgroundColor: isDark ? 'rgba(236,140,174,0.18)' : '#FFF0F8', borderColor: colors.roseAccent }]}
            textStyle={[s.shareButtonText, { color: colors.roseDark }]}
            onPress={handleShareText}
          />
          <HealingButton
            title={t('gratitude.share.close')}
            variant="outline"
            style={[s.shareCloseButton, { borderColor: colors.border }]}
            textStyle={[{ color: colors.textMuted }]}
            onPress={() => { setShowShareCard(false); setShowTarotCta(true); }}
          />
        </View>
      </View>
    </View>
  </Modal>
  ```

- [ ] **Step 14:** Implement `handleShareText`:
  ```ts
  import { Share } from 'react-native';
  const handleShareText = async () => {
    const mood = savedMoodAfterSave ? `${getMoodEmoji(savedMoodAfterSave)} ${t(`gratitude.moodTags.${savedMoodAfterSave}`)}` : '';
    const date = new Date().toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });
    const message = [
      savedEntry?.emoji,
      savedEntry?.gratitude_text,
      mood,
      date,
      t('gratitude.share.cardTagline'),
    ].filter(Boolean).join('\n');
    await Share.share({ message });
  };
  ```

#### 6h. Timeline — Mood color dots + Entry detail

- [ ] **Step 15:** In each timeline entry card, add mood color dot:
  ```tsx
  // Define mood color map
  const MOOD_COLORS: Record<string, string> = {
    grateful: '#EC8CAE',
    peaceful: '#8FB9BE',
    joyful: '#E8BE6A',
    reflective: '#8479C8',
    hopeful: '#6AC4C4',
  };
  // In entry card, add dot:
  {entry.mood_tag ? (
    <View style={[s.moodDot, { backgroundColor: MOOD_COLORS[entry.mood_tag] ?? colors.accent }]} />
  ) : null}
  ```
  Style: `moodDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 }`

- [ ] **Step 16:** Make entry cards tappable — add `onPress` to open detail modal:
  ```tsx
  const [detailEntry, setDetailEntry] = useState<GratitudeEntry | null>(null);
  // HealingCard onPress:
  onPress={() => setDetailEntry(entry)}
  ```

- [ ] **Step 17:** Add entry detail bottom-sheet `Modal`:
  ```tsx
  <Modal visible={detailEntry !== null} transparent animationType="slide" onRequestClose={() => setDetailEntry(null)}>
    <Pressable style={s.detailBackdrop} onPress={() => setDetailEntry(null)}>
      <Pressable style={[s.detailSheet, { backgroundColor: colors.cardBg }]} onPress={() => {}}>
        <View style={[s.detailHandle, { backgroundColor: colors.border }]} />
        <Text style={s.detailEmoji}>{detailEntry?.emoji}</Text>
        <LoraText weight="500" style={[s.detailText, { color: colors.textPrimary }]}>
          {detailEntry?.gratitude_text}
        </LoraText>
        {detailEntry?.note ? (
          <Text style={[s.detailNote, { color: colors.textMuted }]}>{detailEntry.note}</Text>
        ) : null}
        {detailEntry?.mood_tag ? (
          <View style={[s.detailMoodPill, { borderColor: MOOD_COLORS[detailEntry.mood_tag] ?? colors.border, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.8)' }]}>
            <Text style={[s.detailMoodText, { color: MOOD_COLORS[detailEntry.mood_tag] ?? colors.textSecondary }]}>
              {getMoodEmoji(detailEntry.mood_tag)} {t(`gratitude.moodTags.${detailEntry.mood_tag}`)}
            </Text>
          </View>
        ) : null}
        <Text style={[s.detailTime, { color: colors.textMuted }]}>
          {detailEntry ? formatTime(detailEntry.timestamp, locale) : ''}
        </Text>
      </Pressable>
    </Pressable>
  </Modal>
  ```

#### 6i. Breathing Modal — Enhanced glow rings

- [ ] **Step 18:** Add 2 additional concentric `Animated.View` circles behind the main circle:
  ```tsx
  // Use outer ring scale = breathingScale * 1.18, outermost = breathingScale * 1.36
  const breathingScaleOuter = breathingScale.interpolate({ inputRange: [1, 1.28], outputRange: [1.18, 1.46] });
  const breathingScaleOutermost = breathingScale.interpolate({ inputRange: [1, 1.28], outputRange: [1.36, 1.64] });
  
  <Animated.View style={[s.pauseCircleOutermost, { transform: [{ scale: breathingScaleOutermost }], backgroundColor: isDark ? 'rgba(120,80,50,0.08)' : 'rgba(236,140,174,0.06)' }]} />
  <Animated.View style={[s.pauseCircleOuter, { transform: [{ scale: breathingScaleOuter }], backgroundColor: isDark ? 'rgba(120,80,50,0.14)' : 'rgba(236,140,174,0.12)' }]} />
  <Animated.View style={[s.pauseCircle, { transform: [{ scale: breathingScale }], ... }]}>
    <Text style={s.pauseEmoji}>🌸</Text>
  </Animated.View>
  ```
  
  Styles:
  ```ts
  pauseCircleOuter: { position: 'absolute', width: 150, height: 150, borderRadius: 75 },
  pauseCircleOutermost: { position: 'absolute', width: 180, height: 180, borderRadius: 90 },
  ```

---

### Task 7: Commit + verification

- [ ] **Step 1:** Run TypeScript check: `cd mobile && npx tsc --noEmit`
- [ ] **Step 2:** Run i18n parity check: `npm run i18n:check`
- [ ] **Step 3:** Fix any TypeScript errors
- [ ] **Step 4:** Commit all changes with message: `feat(gratitude): Sacred Journal redesign — glassmorphism, streak, mood tags, share card, AI prompts`
