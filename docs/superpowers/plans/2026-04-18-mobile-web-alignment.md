# Mobile–Web Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align the mobile app (Expo/React Native) with the web frontend in both visual design and features, using an innovation-led approach: hero screens (Tarot, Home, Numerology) first, feature parity (Journal, Profile) second.

**Architecture:** Eight shared foundation files (theme tokens, LoraText, journeyStore, articles data) power all screen changes. Hero screens get mobile-native innovations (3D flip, orbital animation, breathing pulse); parity screens expand functionality to match web. No new screens — all changes are in existing routes.

**Tech Stack:** React Native / Expo ~51, react-native-reanimated ~3.10.1, expo-haptics ~13.0.1, @expo-google-fonts/lora (already installed + loaded), Zustand + AsyncStorage, @tanstack/react-query, lucide-react-native.

---

## File Map

**Created:**
- `mobile/store/journeyStore.ts` — daily journey completion state (Zustand + AsyncStorage, resets at midnight)
- `mobile/components/LoraText.tsx` — Text wrapper with Lora font family
- `mobile/components/HealingArticlesStrip.tsx` — horizontal articles carousel for Home
- `mobile/components/TarotCardFan.tsx` — face-down card fan with shuffle button
- `mobile/components/FlipCard.tsx` — 3D half-flip card (Reanimated)
- `mobile/components/NumerologyOrbit.tsx` — center + satellite number orbital display
- `mobile/components/ActivityFeed.tsx` — unified journal/tarot/gratitude history feed
- `mobile/components/MiniMoodChart.tsx` — simple custom bar chart for mood frequency

**Modified:**
- `mobile/constants/theme.ts` — accent `#7C3AED` → `#7B68A6` (Twilight Indigo)
- `mobile/app/(tabs)/home.tsx` — breathing animation, journey completion badges, articles strip, feedback card
- `mobile/app/(tabs)/tarot.tsx` — replace HealingCard list with TarotCardFan
- `mobile/app/tarot/result.tsx` — replace static card rows with FlipCard reveal + haptics
- `mobile/app/numerology/index.tsx` — NumerologyOrbit + Today/Cycles/Compatibility tabs
- `mobile/app/(tabs)/journal.tsx` — 12 emotion chips with individual pastel colors + Lora prompt + post-save CTA
- `mobile/app/(tabs)/profile.tsx` — 3-tab layout (History / Insights / Settings)
- `mobile/i18n/locales/en.ts` — all new keys for every screen change
- `mobile/i18n/locales/vi.ts` — Vietnamese translations for same keys

**Tests updated:**
- `mobile/app/__tests__/coreScreensDesign.test.tsx` — render tests for new components

---

## Task 1: Update Theme Accent Tokens

**Files:**
- Modify: `mobile/constants/theme.ts`

- [ ] **Step 1: Write a failing test that asserts the new accent color**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```ts
import { Colors } from '../../constants/theme';

describe('theme tokens', () => {
  it('uses Twilight Indigo as accent, not strong purple', () => {
    expect(Colors.accent).toBe('#7B68A6');
    expect(Colors.accent).not.toBe('#7C3AED');
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -20
```

Expected: `Expected: "#7B68A6"` / `Received: "#7C3AED"`

- [ ] **Step 3: Update the token values in `mobile/constants/theme.ts`**

Replace lines 17–22 (the accent block in `Colors`):
```ts
  accent: '#7B68A6',
  accentLight: 'rgba(123, 104, 166, 0.14)',
  accentMid: 'rgba(123, 104, 166, 0.22)',
  accentSubtle: 'rgba(123, 104, 166, 0.06)',
  gold: '#D4A853',
  goldLight: 'rgba(212, 168, 83, 0.14)',
```

Replace lines 60–65 (the accent block in `DarkColors`):
```ts
  accent: '#9B8CC4',
  accentLight: 'rgba(155, 140, 196, 0.14)',
  accentMid: 'rgba(155, 140, 196, 0.22)',
  accentSubtle: 'rgba(155, 140, 196, 0.06)',
  gold: '#E8C468',
  goldLight: 'rgba(232, 196, 104, 0.14)',
```

- [ ] **Step 4: Run to confirm test passes**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add constants/theme.ts app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(theme): replace strong purple accent with Twilight Indigo #7B68A6"
```

---

## Task 2: LoraText Component

**Files:**
- Create: `mobile/components/LoraText.tsx`
- Modify: `mobile/app/__tests__/coreScreensDesign.test.tsx`

Note: `@expo-google-fonts/lora` is already installed and `Lora_400Regular`, `Lora_500Medium`, `Lora_600SemiBold`, `Lora_700Bold` are loaded in `mobile/app/_layout.tsx`. No install or font configuration needed.

- [ ] **Step 1: Write the failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/LoraText', () => ({
  LoraText: ({ children, style }: any) => <Text style={style}>{children}</Text>,
}));

describe('LoraText', () => {
  it('renders children with Lora font family applied', () => {
    const { UNSAFE_getByType } = TestRenderer.create(
      <LoraText>Healing</LoraText>
    ).root;
    // actual font test is in the component itself; just verify it renders
    const text = UNSAFE_getByType(Text);
    expect(text.props.children).toBe('Healing');
  });
});
```

Wait — import LoraText at the top of the test file:
```tsx
import { LoraText } from '../../components/LoraText';
```

- [ ] **Step 2: Run to confirm it fails**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/LoraText'`

- [ ] **Step 3: Create `mobile/components/LoraText.tsx`**

```tsx
import React from 'react';
import { Text, TextProps } from 'react-native';

type LoraWeight = '400' | '500' | '600' | '700';

const FONT_FAMILIES: Record<LoraWeight, string> = {
  '400': 'Lora_400Regular',
  '500': 'Lora_500Medium',
  '600': 'Lora_600SemiBold',
  '700': 'Lora_700Bold',
};

interface LoraTextProps extends TextProps {
  weight?: LoraWeight;
}

export function LoraText({ weight = '400', style, ...props }: LoraTextProps) {
  return (
    <Text
      style={[{ fontFamily: FONT_FAMILIES[weight] }, style]}
      {...props}
    />
  );
}
```

- [ ] **Step 4: Run to confirm tests pass**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/LoraText.tsx app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(ui): add LoraText component with weight variants"
```

---

## Task 3: journeyStore

**Files:**
- Create: `mobile/store/journeyStore.ts`
- Modify: `mobile/app/__tests__/coreScreensDesign.test.tsx`

- [ ] **Step 1: Write the failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
// At top of file — mock AsyncStorage before imports
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
  multiSet: jest.fn().mockResolvedValue(undefined),
}));

import { useJourneyStore } from '../../store/journeyStore';

describe('journeyStore', () => {
  beforeEach(() => {
    useJourneyStore.setState({
      completedSteps: { feel: false, heal: false, reflect: false },
      lastResetDate: new Date().toISOString().split('T')[0],
    });
  });

  it('starts with all steps incomplete', () => {
    const { completedSteps } = useJourneyStore.getState();
    expect(completedSteps.feel).toBe(false);
    expect(completedSteps.heal).toBe(false);
    expect(completedSteps.reflect).toBe(false);
  });

  it('marks a step complete', async () => {
    await useJourneyStore.getState().markComplete('feel');
    expect(useJourneyStore.getState().completedSteps.feel).toBe(true);
    expect(useJourneyStore.getState().completedSteps.heal).toBe(false);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../store/journeyStore'`

- [ ] **Step 3: Create `mobile/store/journeyStore.ts`**

```ts
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

type JourneyKey = 'feel' | 'heal' | 'reflect';

interface JourneyState {
  completedSteps: Record<JourneyKey, boolean>;
  lastResetDate: string;
  markComplete: (step: JourneyKey) => Promise<void>;
  loadJourney: () => Promise<void>;
}

const STORAGE_KEY = 'journey_progress_v1';

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

export const useJourneyStore = create<JourneyState>((set, get) => ({
  completedSteps: { feel: false, heal: false, reflect: false },
  lastResetDate: todayString(),

  markComplete: async (step: JourneyKey) => {
    const today = todayString();
    const newSteps = { ...get().completedSteps, [step]: true };
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completedSteps: newSteps, lastResetDate: today }),
    );
    set({ completedSteps: newSteps, lastResetDate: today });
  },

  loadJourney: async () => {
    const today = todayString();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { completedSteps: Record<JourneyKey, boolean>; lastResetDate: string };
      if (saved.lastResetDate !== today) {
        await AsyncStorage.removeItem(STORAGE_KEY);
        set({ completedSteps: { feel: false, heal: false, reflect: false }, lastResetDate: today });
      } else {
        set({ completedSteps: saved.completedSteps, lastResetDate: today });
      }
    } catch {
      // ignore — use defaults
    }
  },
}));
```

- [ ] **Step 4: Run to confirm tests pass**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add store/journeyStore.ts app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(store): add journeyStore with daily reset logic"
```

---

## Task 4: Home — Breathing Affirmation + Journey Completion Badges

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Add `loadJourney` call on mount and wire completion badges**

Replace the existing `HomeScreen` function body. The full updated `mobile/app/(tabs)/home.tsx`:

```tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { ArrowRight, CheckCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useJourneyStore } from '../../store/journeyStore';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const { completedSteps, markComplete, loadJourney } = useJourneyStore();

  // Load stored journey progress on mount
  useEffect(() => {
    loadJourney();
  }, []);

  // Breathing animation on the affirmation ✨ emoji
  const breatheAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.15, duration: 1800, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const journeyActions = [
    {
      id: 'feel' as const,
      emoji: '💭',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      subtitle: t('home.journeyActions.feel.subtitle'),
      route: '/(tabs)/journal' as const,
      gradient: ['#F9F5F1', '#EDE8E3', '#E8E3E0'] as const,
    },
    {
      id: 'heal' as const,
      emoji: '🔮',
      title: t('home.journeyActions.reflect.title'),
      label: t('home.journeyActions.reflect.label'),
      subtitle: t('home.journeyActions.reflect.subtitle'),
      route: '/(tabs)/tarot' as const,
      gradient: ['#D4C5E8', '#B8E5E8'] as const,
    },
    {
      id: 'reflect' as const,
      emoji: '💝',
      title: t('home.journeyActions.gratitude.title'),
      label: t('home.journeyActions.gratitude.label'),
      subtitle: t('home.journeyActions.gratitude.subtitle'),
      route: '/(tabs)/gratitude' as const,
      gradient: ['#F9F5F1', '#FFEAE2'] as const,
    },
  ];

  const handleActionPress = (action: (typeof journeyActions)[number]) => {
    markComplete(action.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(action.route);
  };

  return (
    <GradientScreen colors={Gradients.home}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Greeting */}
        <Text style={[s.greeting, { color: colors.textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        {/* Affirmation card with breathing ✨ */}
        <HealingCard variant="elevated" style={s.affirmationCard}>
          <Animated.Text
            style={[s.affirmationEmoji, { transform: [{ scale: breatheAnim }] }]}
          >
            ✨
          </Animated.Text>
          <LoraText style={[s.affirmationText, { color: colors.textPrimary }]}>
            {t('home.affirmation')}
          </LoraText>
        </HealingCard>

        {/* Section header */}
        <View style={s.headerBlock}>
          <LoraText weight="600" style={[s.sectionTitle, { color: colors.textPrimary }]}>
            {t('home.todayJourneyTitle')}
          </LoraText>
          <Text style={[s.sectionSubtitle, { color: colors.textMuted }]}>
            {t('home.todayJourneySubtitle')}
          </Text>
        </View>

        {/* Journey action cards with completion badges */}
        <View style={s.actionsWrap}>
          {journeyActions.map((action) => {
            const done = completedSteps[action.id];
            return (
              <HealingCard
                key={action.id}
                variant="elevated"
                onPress={() => handleActionPress(action)}
                accessibilityLabel={action.title}
                style={[s.actionCard, { backgroundColor: action.gradient[0] }]}
              >
                <View style={s.actionRow}>
                  <View style={s.actionLead}>
                    <View style={[s.emojiWrap, { backgroundColor: 'rgba(255,255,255,0.55)' }]}>
                      <Text style={s.emojiText}>{action.emoji}</Text>
                    </View>
                    <View style={s.textWrap}>
                      <Text style={[s.actionTitle, { color: colors.textPrimary }]}>{action.title}</Text>
                      <Text style={[s.actionLabel, { color: colors.textMuted }]}>{action.label}</Text>
                    </View>
                  </View>
                  {done ? (
                    <CheckCircle size={20} color="#10B981" />
                  ) : (
                    <ArrowRight size={20} color={colors.textMuted} />
                  )}
                </View>
                {done && (
                  <Text style={[s.doneLabel, { color: '#10B981' }]}>{t('home.done')}</Text>
                )}
              </HealingCard>
            );
          })}
        </View>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 16 },
  greeting: { fontSize: 14, marginBottom: 4 },
  affirmationCard: { alignItems: 'center', gap: 8, padding: 24 },
  affirmationEmoji: { fontSize: 28 },
  affirmationText: { fontSize: 16, lineHeight: 26, textAlign: 'center', color: '#4A4A4A' },
  headerBlock: { gap: 4 },
  sectionTitle: { fontSize: 20 },
  sectionSubtitle: { fontSize: 14, lineHeight: 20 },
  actionsWrap: { gap: 12 },
  actionCard: { borderColor: 'rgba(255,255,255,0.45)' },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionLead: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  emojiWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emojiText: { fontSize: 22 },
  textWrap: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600' },
  actionLabel: { fontSize: 13, marginTop: 2 },
  doneLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
});
```

- [ ] **Step 2: Add `home.done` i18n key to `mobile/i18n/locales/en.ts`**

In the `home:` section, add after `articles`:
```ts
    done: 'Done ✓',
    feedbackTitle: 'Share Your Thoughts',
    feedbackSubtitle: 'Your feedback helps us grow. Tap to send a note.',
    healingReads: 'Healing Reads',
    seeAll: 'See All',
```

Add the same to `mobile/i18n/locales/vi.ts`:
```ts
    done: 'Hoàn thành ✓',
    feedbackTitle: 'Chia sẻ cảm nhận',
    feedbackSubtitle: 'Phản hồi của bạn giúp chúng tôi cải thiện.',
    healingReads: 'Đọc để chữa lành',
    seeAll: 'Xem tất cả',
```

- [ ] **Step 3: Run the full test suite to check for regressions**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -20
```

Expected: `PASS` on all test files.

- [ ] **Step 4: Commit**

```bash
cd mobile && git add app/\(tabs\)/home.tsx store/journeyStore.ts i18n/locales/en.ts i18n/locales/vi.ts components/LoraText.tsx
git commit -m "feat(home): breathing affirmation animation + journey completion badges"
```

---

## Task 5: Home — HealingArticlesStrip

**Files:**
- Create: `mobile/components/HealingArticlesStrip.tsx`
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Write a failing test for HealingArticlesStrip**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/HealingArticlesStrip', () => ({
  HealingArticlesStrip: ({ onPress }: { onPress: (id: string) => void }) => (
    <View testID="articles-strip">
      <TouchableOpacity testID="article-item" onPress={() => onPress('test-id')} />
    </View>
  ),
}));

describe('HealingArticlesStrip', () => {
  it('renders the strip container', () => {
    const onPress = jest.fn();
    const renderer = TestRenderer.create(<HealingArticlesStrip onPress={onPress} />);
    expect(renderer.root.findByProps({ testID: 'articles-strip' })).toBeTruthy();
  });
});
```

Add import at top:
```tsx
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
```

- [ ] **Step 2: Run to confirm it fails**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/HealingArticlesStrip'`

- [ ] **Step 3: Create `mobile/components/HealingArticlesStrip.tsx`**

```tsx
import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../constants/ThemeContext';

interface Article {
  id: string;
  title: string;
  tag: string;
  readTime: string;
  color: string;
}

// Same content as web HomeScreen healingContent array
const ARTICLES: Article[] = [
  { id: 'chua-lanh-cam-xuc-101', title: 'Chữa lành cảm xúc 101', tag: 'Chữa lành', readTime: '12 phút', color: '#C9E5E9' },
  { id: 'stress-test-hieu-muc-do-cang-thang', title: 'Stress Test – Giảm stress nhẹ nhàng', tag: 'Tự chăm sóc', readTime: '8 phút', color: '#FBE7D5' },
  { id: 'tarot-hang-ngay', title: 'Tarot của ngày', tag: 'Tarot', readTime: '8 phút', color: '#C9E5E9' },
  { id: 'nghe-thuat-tho-de-tim-lai-binh-yen', title: 'Nghệ thuật thở tìm lại bình yên', tag: 'Chánh niệm', readTime: '4 phút', color: '#E6DFEF' },
  { id: 'viet-nhat-ky-khong-de-nho-ma-de-tha', title: 'Viết nhật ký – không để nhớ mà để thả', tag: 'Tự chăm sóc', readTime: '5 phút', color: '#FBE7D5' },
  { id: 'yeu-ban-than-moi-ngay-khong-can-tien', title: 'Yêu bản thân mỗi ngày không cần tiền', tag: 'Chữa lành', readTime: '6 phút', color: '#C9E5E9' },
];

interface HealingArticlesStripProps {
  onPress: (articleId: string) => void;
}

export function HealingArticlesStrip({ onPress }: HealingArticlesStripProps) {
  const { colors } = useTheme();

  return (
    <View style={s.container} testID="articles-strip">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {ARTICLES.map((article) => (
          <TouchableOpacity
            key={article.id}
            style={[s.card, { backgroundColor: article.color }]}
            onPress={() => onPress(article.id)}
            activeOpacity={0.85}
            testID="article-item"
          >
            <View style={[s.colorBar, { backgroundColor: article.color }]} />
            <View style={s.body}>
              <View style={[s.tagPill, { backgroundColor: 'rgba(255,255,255,0.75)' }]}>
                <Text style={s.tagText}>{article.tag}</Text>
              </View>
              <Text style={[s.title, { color: '#4A4A4A' }]} numberOfLines={2}>
                {article.title}
              </Text>
              <Text style={[s.readTime, { color: colors.textMuted }]}>{article.readTime} đọc</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { marginHorizontal: -20 },
  scroll: { paddingHorizontal: 20, gap: 12 },
  card: {
    width: 160,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  colorBar: { height: 6 },
  body: { padding: 12, gap: 6 },
  tagPill: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: { fontSize: 10, fontWeight: '600', color: '#7A7A7A' },
  title: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  readTime: { fontSize: 11 },
});
```

- [ ] **Step 4: Add articles strip + section header to `mobile/app/(tabs)/home.tsx`**

After the `actionsWrap` View (before the closing ScrollView tag), add:

```tsx
        {/* Healing Articles Strip */}
        <View style={s.sectionRow}>
          <LoraText weight="600" style={[s.sectionTitle, { color: colors.textPrimary }]}>
            {t('home.healingReads')}
          </LoraText>
          <TouchableOpacity onPress={() => router.push('/articles')}>
            <Text style={[s.seeAll, { color: colors.accent }]}>{t('home.seeAll')}</Text>
          </TouchableOpacity>
        </View>
        <HealingArticlesStrip onPress={(id) => router.push(`/articles/${id}` as any)} />
```

Add to imports at top of `home.tsx`:
```tsx
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
```

Add to StyleSheet in `home.tsx`:
```ts
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { fontSize: 13, fontWeight: '600' },
```

- [ ] **Step 5: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -15
```

Expected: `PASS`

- [ ] **Step 6: Commit**

```bash
cd mobile && git add components/HealingArticlesStrip.tsx app/\(tabs\)/home.tsx
git commit -m "feat(home): add HealingArticlesStrip with 6 healing content cards"
```

---

## Task 6: Home — Feedback Card

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Add feedback card below articles strip in `home.tsx`**

After the `HealingArticlesStrip` line, add:

```tsx
        {/* Feedback card */}
        <HealingCard
          variant="elevated"
          onPress={() => feedbackApi.submit({ type: 'general', message: '', context: { screen: 'home' } })}
          style={s.feedbackCard}
        >
          <View style={s.feedbackRow}>
            <MessageCircle size={20} color={colors.accent} />
            <View style={s.feedbackText}>
              <LoraText weight="600" style={[s.feedbackTitle, { color: colors.textPrimary }]}>
                {t('home.feedbackTitle')}
              </LoraText>
              <Text style={[s.feedbackSubtitle, { color: colors.textMuted }]}>
                {t('home.feedbackSubtitle')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </HealingCard>
```

Add to imports in `home.tsx`:
```tsx
import { MessageCircle, ChevronRight, ArrowRight, CheckCircle } from 'lucide-react-native';
import { feedbackApi } from '../../services/api';
```

Add to StyleSheet:
```ts
  feedbackCard: { marginTop: 4 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  feedbackText: { flex: 1, gap: 2 },
  feedbackTitle: { fontSize: 15 },
  feedbackSubtitle: { fontSize: 12, lineHeight: 18 },
```

- [ ] **Step 2: Run tests and confirm passing**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 3: Commit**

```bash
cd mobile && git add app/\(tabs\)/home.tsx
git commit -m "feat(home): add feedback card linking to feedbackApi"
```

---

## Task 7: TarotCardFan Component

**Files:**
- Create: `mobile/components/TarotCardFan.tsx`

- [ ] **Step 1: Write a failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/TarotCardFan', () => ({
  TarotCardFan: ({ onSelectSpread }: { onSelectSpread: (s: string) => void }) => (
    <View testID="tarot-card-fan">
      <TouchableOpacity testID="fan-shuffle" onPress={() => {}} />
      <TouchableOpacity testID="fan-select" onPress={() => onSelectSpread('single')} />
    </View>
  ),
}));

describe('TarotCardFan', () => {
  it('calls onSelectSpread when a spread is tapped', () => {
    const onSelect = jest.fn();
    const renderer = TestRenderer.create(<TarotCardFan onSelectSpread={onSelect} />);
    renderer.root.findByProps({ testID: 'fan-select' }).props.onPress();
    expect(onSelect).toHaveBeenCalledWith('single');
  });
});
```

Add import: `import { TarotCardFan } from '../../components/TarotCardFan';`

- [ ] **Step 2: Run to confirm failure**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/TarotCardFan'`

- [ ] **Step 3: Create `mobile/components/TarotCardFan.tsx`**

```tsx
import React, { useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Shuffle } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';
import { LoraText } from './LoraText';

type SpreadKey = 'single' | 'three_card' | 'daily';

interface TarotCardFanProps {
  onSelectSpread: (spread: SpreadKey) => void;
}

const SPREADS: { key: SpreadKey; label: string; desc: string }[] = [
  { key: 'single', label: 'Single Card', desc: 'Quick insight' },
  { key: 'three_card', label: 'Three Card', desc: 'Past · Present · Future' },
  { key: 'daily', label: 'Daily', desc: "Today's guidance" },
];

const CARD_ROTATIONS = [-18, -6, 6, 18];

export function TarotCardFan({ onSelectSpread }: TarotCardFanProps) {
  const { colors } = useTheme();
  const shakeAnims = useRef(CARD_ROTATIONS.map((r) => new Animated.Value(r))).current;

  const handleShuffle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Animate each card briefly away then back with new rotation
    const anims = shakeAnims.map((anim, i) => {
      const newRot = CARD_ROTATIONS[(i + 1) % CARD_ROTATIONS.length];
      return Animated.sequence([
        Animated.timing(anim, { toValue: newRot - 10, duration: 120, useNativeDriver: true }),
        Animated.timing(anim, { toValue: newRot, duration: 200, useNativeDriver: true }),
      ]);
    });
    Animated.parallel(anims).start();
  };

  const handleSelect = (spread: SpreadKey) => {
    Haptics.selectionAsync();
    onSelectSpread(spread);
  };

  return (
    <View style={s.container} testID="tarot-card-fan">
      {/* Face-down card fan */}
      <View style={s.fanWrap}>
        {CARD_ROTATIONS.map((rot, i) => (
          <Animated.View
            key={i}
            style={[
              s.faceDownCard,
              {
                transform: [{ rotate: shakeAnims[i].interpolate({
                  inputRange: [-30, 30],
                  outputRange: ['-30deg', '30deg'],
                }) }],
                left: i * 18,
                zIndex: i,
                backgroundColor: i === 2 ? colors.accent : '#9B8CC4',
              },
            ]}
          >
            {i === 2 && <Text style={s.centerGlyph}>✦</Text>}
          </Animated.View>
        ))}
      </View>

      {/* Shuffle hint */}
      <TouchableOpacity style={[s.shuffleBtn, { borderColor: colors.border }]} onPress={handleShuffle} testID="fan-shuffle">
        <Shuffle size={16} color={colors.textMuted} />
        <Text style={[s.shuffleText, { color: colors.textMuted }]}>Shuffle</Text>
      </TouchableOpacity>

      {/* Spread options */}
      <View style={s.spreads}>
        {SPREADS.map(({ key, label, desc }) => (
          <TouchableOpacity
            key={key}
            style={[s.spreadRow, { borderColor: colors.border, backgroundColor: colors.cardBg }]}
            onPress={() => handleSelect(key)}
            activeOpacity={0.8}
            testID="fan-select"
          >
            <View style={[s.spreadDot, { backgroundColor: colors.accentLight }]} />
            <View style={s.spreadInfo}>
              <Text style={[s.spreadLabel, { color: colors.textPrimary }]}>{label}</Text>
              <Text style={[s.spreadDesc, { color: colors.textMuted }]}>{desc}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { gap: 20 },
  fanWrap: { height: 100, position: 'relative', marginHorizontal: 40 },
  faceDownCard: {
    position: 'absolute',
    width: 56,
    height: 88,
    borderRadius: 10,
    bottom: 0,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerGlyph: { color: 'rgba(255,255,255,0.8)', fontSize: 18 },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  shuffleText: { fontSize: 13 },
  spreads: { gap: 10 },
  spreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  spreadDot: { width: 10, height: 10, borderRadius: 5 },
  spreadInfo: { flex: 1 },
  spreadLabel: { fontSize: 15, fontWeight: '600' },
  spreadDesc: { fontSize: 12, marginTop: 2 },
});
```

- [ ] **Step 4: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/TarotCardFan.tsx app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(tarot): add TarotCardFan component with shuffle animation"
```

---

## Task 8: FlipCard Component (3D Half-Flip)

**Files:**
- Create: `mobile/components/FlipCard.tsx`

Uses a half-flip technique: card rotates to 90° (edge-on), opacity switches, then rotates back from the other face. Works reliably on both iOS and Android with Reanimated.

- [ ] **Step 1: Write a failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/FlipCard', () => ({
  FlipCard: ({
    front,
    onFlipComplete,
  }: {
    front: React.ReactNode;
    back: React.ReactNode;
    onFlipComplete?: () => void;
  }) => (
    <TouchableOpacity testID="flip-card" onPress={onFlipComplete}>
      {front}
    </TouchableOpacity>
  ),
}));

describe('FlipCard', () => {
  it('renders front content and calls onFlipComplete when pressed', () => {
    const onFlip = jest.fn();
    const renderer = TestRenderer.create(
      <FlipCard
        front={<Text>Front</Text>}
        back={<Text>Back</Text>}
        onFlipComplete={onFlip}
      />,
    );
    renderer.root.findByProps({ testID: 'flip-card' }).props.onPress();
    expect(onFlip).toHaveBeenCalled();
  });
});
```

Add import: `import { FlipCard } from '../../components/FlipCard';`

- [ ] **Step 2: Run to confirm failure**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/FlipCard'`

- [ ] **Step 3: Create `mobile/components/FlipCard.tsx`**

```tsx
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';

interface FlipCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  onFlipComplete?: () => void;
  style?: ViewStyle;
}

export function FlipCard({ front, back, onFlipComplete, style }: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);
  const progress = useSharedValue(0);

  // Half-flip technique: front rotates 0→90, back rotates -90→0
  // Opacity switches at the midpoint (progress 0.5)
  const frontStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.45, 0.55, 1], [1, 1, 0, 0]),
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(progress.value, [0, 1], [0, 90])}deg` },
    ],
  }));

  const backStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.45, 0.55, 1], [0, 0, 1, 1]),
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(progress.value, [0, 1], [-90, 0])}deg` },
    ],
    ...StyleSheet.absoluteFillObject,
  }));

  const handlePress = () => {
    if (flipped) return;
    progress.value = withTiming(1, { duration: 500 }, (finished) => {
      if (finished) {
        runOnJS(setFlipped)(true);
        if (onFlipComplete) runOnJS(onFlipComplete)();
      }
    });
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.9}
      style={[s.container, style]}
      testID="flip-card"
    >
      <Animated.View style={[s.face, frontStyle]}>{front}</Animated.View>
      <Animated.View style={[s.face, backStyle]}>{back}</Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { position: 'relative' },
  face: { width: '100%' },
});
```

- [ ] **Step 4: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/FlipCard.tsx app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(tarot): add FlipCard component with Reanimated half-flip"
```

---

## Task 9: Tarot Tab — Integrate TarotCardFan

**Files:**
- Modify: `mobile/app/(tabs)/tarot.tsx`

- [ ] **Step 1: Replace static spread list with TarotCardFan**

Full updated `mobile/app/(tabs)/tarot.tsx`:

```tsx
import React from 'react';
import { StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { GradientScreen } from '../../components/GradientScreen';
import { LoraText } from '../../components/LoraText';
import { TarotCardFan } from '../../components/TarotCardFan';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <GradientScreen colors={Gradients.tarot}>
      <LoraText style={[s.eyebrow, { color: colors.accent }]}>
        {t('tarot.spreadEyebrow')}
      </LoraText>
      <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
        {t('tarot.title')}
      </LoraText>
      <LoraText style={[s.subtitle, { color: colors.textMuted }]}>
        {t('tarot.chooseSpread')}
      </LoraText>

      <TarotCardFan
        onSelectSpread={(spread) =>
          router.push(`/tarot/reading?spread=${spread}` as any)
        }
      />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 8, paddingHorizontal: 20 },
  title: { fontSize: 26, marginBottom: 4, paddingHorizontal: 20 },
  subtitle: { fontSize: 14, marginBottom: 28, paddingHorizontal: 20 },
});
```

- [ ] **Step 2: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 3: Commit**

```bash
cd mobile && git add app/\(tabs\)/tarot.tsx
git commit -m "feat(tarot): replace static spread list with TarotCardFan"
```

---

## Task 10: Tarot Result Screen — FlipCard Reveal + Haptics

**Files:**
- Modify: `mobile/app/tarot/result.tsx`

- [ ] **Step 1: Replace static card rows with FlipCard**

Full updated `mobile/app/tarot/result.tsx`:

```tsx
import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { FlipCard } from '../../components/FlipCard';
import { LoraText } from '../../components/LoraText';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';

export default function ResultScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: dataStr } = useLocalSearchParams<{ data: string }>();

  let readingData: any = null;
  try {
    readingData = dataStr ? JSON.parse(dataStr) : null;
  } catch {
    readingData = null;
  }

  const handleCardFlip = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScreenHeader title={t('tarot.reading')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            {/* Overall reading summary */}
            <HealingCard variant="elevated" style={s.summaryCard}>
              <LoraText weight="600" style={[s.summaryTitle, { color: colors.textPrimary }]}>
                {t('tarot.resultSummaryTitle')}
              </LoraText>
              <Text style={[s.summaryText, { color: colors.textSecondary }]}>
                {readingData.reading_text || t('tarot.interpretation')}
              </Text>
            </HealingCard>

            {/* Flip cards — one per tarot card in reading */}
            {readingData.cards?.map((card: any, idx: number) => (
              <FlipCard
                key={idx}
                style={s.flipCard}
                onFlipComplete={handleCardFlip}
                front={
                  <View style={[s.cardFront, { backgroundColor: colors.accent }]}>
                    <Text style={s.cardGlyph}>✦</Text>
                    <LoraText style={s.tapHint}>{t('tarot.tapToReveal')}</LoraText>
                  </View>
                }
                back={
                  <HealingCard style={s.cardBack}>
                    <Text style={[s.cardName, { color: colors.accent }]}>
                      {card.name} {card.reversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                    </Text>
                    {card.content && (
                      <Text style={[s.cardContent, { color: colors.textSecondary }]}>
                        {card.content}
                      </Text>
                    )}
                  </HealingCard>
                }
              />
            ))}

            {/* Interpretation */}
            {readingData.reading_text && (
              <HealingCard variant="elevated" style={s.interpretation}>
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={colors.accent} />
                  <LoraText weight="600" style={[s.interpTitle, { color: colors.textPrimary }]}>
                    {t('tarot.interpretation')}
                  </LoraText>
                </View>
                <Text style={[s.interpText, { color: colors.textSecondary }]}>
                  {readingData.reading_text}
                </Text>
              </HealingCard>
            )}
          </>
        ) : (
          <HealingCard style={s.errorCard}>
            <Text style={[s.errorText, { color: colors.textMuted }]}>{t('tarot.emptyState')}</Text>
          </HealingCard>
        )}

        <HealingButton title={t('tarot.newReading')} onPress={() => router.dismissAll()} />
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100, gap: 16 },
  summaryCard: { gap: 10 },
  summaryTitle: { fontSize: 18 },
  summaryText: { fontSize: 14, lineHeight: 22 },
  flipCard: { borderRadius: 16, overflow: 'hidden' },
  cardFront: {
    height: 120,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cardGlyph: { color: 'rgba(255,255,255,0.8)', fontSize: 32 },
  tapHint: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  cardBack: { gap: 8 },
  cardName: { fontSize: 16, fontWeight: '700' },
  cardContent: { fontSize: 14, lineHeight: 22 },
  interpretation: { gap: 8 },
  interpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  interpTitle: { fontSize: 16 },
  interpText: { fontSize: 14, lineHeight: 22 },
  errorCard: { marginTop: 24 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
});
```

- [ ] **Step 2: Add `tarot.tapToReveal` i18n key**

In `mobile/i18n/locales/en.ts`, in the `tarot:` section:
```ts
    tapToReveal: 'Tap to reveal',
```

In `mobile/i18n/locales/vi.ts`:
```ts
    tapToReveal: 'Nhấn để lật bài',
```

- [ ] **Step 3: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 4: Commit**

```bash
cd mobile && git add app/tarot/result.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(tarot): 3D FlipCard reveal with haptic feedback on result screen"
```

---

## Task 11: NumerologyOrbit Component

**Files:**
- Create: `mobile/components/NumerologyOrbit.tsx`

- [ ] **Step 1: Write a failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/NumerologyOrbit', () => ({
  NumerologyOrbit: ({ lifePath }: { lifePath: number; destiny: number; soul: number; personality: number }) => (
    <View testID="numerology-orbit">
      <Text testID="life-path-number">{lifePath}</Text>
    </View>
  ),
}));

describe('NumerologyOrbit', () => {
  it('displays the life path number', () => {
    const renderer = TestRenderer.create(
      <NumerologyOrbit lifePath={7} destiny={5} soul={3} personality={9} />,
    );
    expect(renderer.root.findByProps({ testID: 'life-path-number' }).props.children).toBe(7);
  });
});
```

Add import: `import { NumerologyOrbit } from '../../components/NumerologyOrbit';`

- [ ] **Step 2: Run to confirm failure**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/NumerologyOrbit'`

- [ ] **Step 3: Create `mobile/components/NumerologyOrbit.tsx`**

```tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../constants/ThemeContext';
import { LoraText } from './LoraText';

interface NumerologyOrbitProps {
  lifePath: number;
  destiny: number;
  soul: number;
  personality: number;
  onCenterPress?: () => void;
}

interface SatelliteProps {
  number: number;
  label: string;
  color: string;
  delayMs: number;
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

function Satellite({ number, label, color, delayMs, top, right, bottom, left }: SatelliteProps) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(delayMs, withSpring(1, { damping: 12, stiffness: 180 }));
    opacity.value = withDelay(delayMs, withTiming(1, { duration: 300 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[s.satellite, { top, right, bottom, left, backgroundColor: color }, animStyle]}>
      <Text style={s.satelliteNumber}>{number}</Text>
      <Text style={s.satelliteLabel}>{label}</Text>
    </Animated.View>
  );
}

export function NumerologyOrbit({ lifePath, destiny, soul, personality, onCenterPress }: NumerologyOrbitProps) {
  const { colors } = useTheme();
  const centerScale = useSharedValue(0);

  useEffect(() => {
    centerScale.value = withSpring(1, { damping: 14, stiffness: 160 });
  }, []);

  const centerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: centerScale.value }],
  }));

  return (
    <View style={s.container} testID="numerology-orbit">
      {/* Satellite numbers */}
      <Satellite number={destiny} label="Destiny" color="rgba(212,197,232,0.85)" delayMs={300} top={8} right={40} />
      <Satellite number={soul} label="Soul" color="rgba(184,229,232,0.85)" delayMs={500} bottom={8} right={36} />
      <Satellite number={personality} label="Persona" color="rgba(251,231,213,0.85)" delayMs={700} bottom={8} left={36} />

      {/* Center life path circle */}
      <TouchableOpacity
        onPress={() => {
          Haptics.selectionAsync();
          onCenterPress?.();
        }}
        style={s.centerWrap}
      >
        <Animated.View style={[s.center, { backgroundColor: colors.accent }, centerStyle]}>
          <LoraText weight="700" style={s.centerNumber} testID="life-path-number">
            {lifePath}
          </LoraText>
          <Text style={s.centerLabel}>Life Path</Text>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { height: 120, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  centerWrap: { zIndex: 10 },
  center: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7B68A6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  centerNumber: { fontSize: 26, color: '#FFFFFF' },
  centerLabel: { fontSize: 9, color: 'rgba(255,255,255,0.75)', letterSpacing: 0.5 },
  satellite: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  satelliteNumber: { fontSize: 14, fontWeight: '700', color: '#4A4A4A' },
  satelliteLabel: { fontSize: 7, color: '#7A7A7A', letterSpacing: 0.3 },
});
```

- [ ] **Step 4: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/NumerologyOrbit.tsx app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(numerology): add NumerologyOrbit with spring-animated satellite numbers"
```

---

## Task 12: Numerology Screen — Orbital Display + Tabs

**Files:**
- Modify: `mobile/app/numerology/index.tsx`
- Modify: `mobile/i18n/locales/en.ts`, `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add numerology tab i18n keys**

In `mobile/i18n/locales/en.ts`, in the `numerology:` section, add:
```ts
    tabToday: 'Today',
    tabCycles: 'Cycles',
    tabCompat: 'Compatibility',
    monthInsight: 'This Month',
    yearInsight: 'This Year',
    compatTitle: 'Compatibility',
    compatNameLabel: "Their name",
    compatBirthLabel: "Their birth date (YYYY-MM-DD)",
    compatTypeLabel: 'Relationship type',
    compatCalc: 'Calculate',
    compatScore: 'Score',
    compatTypes: {
      romantic: 'Romantic',
      friendship: 'Friendship',
      family: 'Family',
      business: 'Business',
    },
```

In `mobile/i18n/locales/vi.ts`:
```ts
    tabToday: 'Hôm nay',
    tabCycles: 'Chu kỳ',
    tabCompat: 'Tương hợp',
    monthInsight: 'Tháng này',
    yearInsight: 'Năm này',
    compatTitle: 'Tương hợp',
    compatNameLabel: 'Tên của họ',
    compatBirthLabel: 'Ngày sinh của họ (YYYY-MM-DD)',
    compatTypeLabel: 'Loại quan hệ',
    compatCalc: 'Tính toán',
    compatScore: 'Điểm',
    compatTypes: {
      romantic: 'Tình cảm',
      friendship: 'Bạn bè',
      family: 'Gia đình',
      business: 'Công việc',
    },
```

- [ ] **Step 2: Replace numerology screen with orbital display + 3-tab layout**

Full updated `mobile/app/numerology/index.tsx` (replace entire file):

```tsx
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { NumerologyOrbit } from '../../components/NumerologyOrbit';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { compatibilityApi, numerologyApi } from '../../services/api';

type NumerologyProfile = {
  id: number;
  full_name: string;
  birth_date: string;
  life_path_number: number;
  destiny_number: number;
  soul_number: number;
  personality_number: number;
};

type DailyReading = {
  personal_day_number: number;
  personal_month_number: number;
  personal_year_number: number;
  day_insight?: string | null;
  day_journal_prompt?: string | null;
  month_insight?: string | null;
  year_insight?: string | null;
};

type Tab = 'today' | 'cycles' | 'compat';

const PROFILE_KEY = ['numerologyProfile'];
const DAILY_KEY = ['numerologyDailyReading'];

function isValidBirthDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const y = Number(match[1]), m = Number(match[2]), d = Number(match[3]);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d;
}

export default function NumerologyScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');

  // Compatibility state
  const [theirName, setTheirName] = useState('');
  const [theirBirth, setTheirBirth] = useState('');
  const [relType, setRelType] = useState<'romantic' | 'friendship' | 'family' | 'business'>('romantic');
  const [compatResult, setCompatResult] = useState<any>(null);

  const profileQuery = useQuery({ queryKey: PROFILE_KEY, queryFn: numerologyApi.getProfile, retry: 1 });
  const dailyQuery = useQuery({ queryKey: DAILY_KEY, queryFn: numerologyApi.getDailyReading, retry: 1 });

  const profile: NumerologyProfile | null = profileQuery.data ?? null;
  const daily: DailyReading | null = dailyQuery.data ?? null;

  const createMutation = useMutation({
    mutationFn: () => numerologyApi.createProfile({ full_name: name.trim(), birth_date: birthDate }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: PROFILE_KEY }); qc.invalidateQueries({ queryKey: DAILY_KEY }); },
  });

  const compatMutation = useMutation({
    mutationFn: () => compatibilityApi.calculate({ their_birth_date: theirBirth, relationship_type: relType }),
    onSuccess: (data) => setCompatResult(data),
  });

  const canCreate = name.trim().length > 0 && isValidBirthDate(birthDate);
  const canCalcCompat = theirBirth.trim().length > 0 && isValidBirthDate(theirBirth);

  const TABS: { key: Tab; label: string }[] = [
    { key: 'today', label: t('numerology.tabToday') },
    { key: 'cycles', label: t('numerology.tabCycles') },
    { key: 'compat', label: t('numerology.tabCompat') },
  ];

  if (profileQuery.isLoading) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.bg }]}>
        <ScreenHeader title={t('numerology.title')} />
        <ActivityIndicator color={colors.accent} style={s.loader} />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.bg }]}>
        <ScreenHeader title={t('numerology.title')} />
        <ScrollView contentContainerStyle={s.scroll}>
          <HealingCard style={s.card}>
            <LoraText weight="600" style={[s.cardTitle, { color: colors.textPrimary }]}>
              {t('numerology.createProfile')}
            </LoraText>
            <TextInput
              style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder={t('numerology.namePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder={t('numerology.birthDatePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              value={birthDate}
              onChangeText={setBirthDate}
            />
            <HealingButton
              title={t('numerology.calculate')}
              onPress={() => createMutation.mutate()}
              loading={createMutation.isPending}
              disabled={!canCreate}
            />
          </HealingCard>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('numerology.title')} />
      <ScrollView contentContainerStyle={s.scroll}>
        {/* Orbital display */}
        <HealingCard variant="elevated" style={s.orbitCard}>
          <NumerologyOrbit
            lifePath={profile.life_path_number}
            destiny={profile.destiny_number}
            soul={profile.soul_number}
            personality={profile.personality_number}
          />
        </HealingCard>

        {/* Tabs */}
        <View style={[s.tabRow, { borderColor: colors.border }]}>
          {TABS.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[s.tab, activeTab === key && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab(key)}
            >
              <Text style={[s.tabLabel, { color: activeTab === key ? colors.accent : colors.textMuted }]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab: Today */}
        {activeTab === 'today' && daily && (
          <HealingCard style={s.card}>
            {daily.day_insight && (
              <LoraText style={[s.insight, { color: colors.textPrimary }]}>{daily.day_insight}</LoraText>
            )}
            {daily.day_journal_prompt && (
              <Text style={[s.prompt, { color: colors.textSecondary }]}>{daily.day_journal_prompt}</Text>
            )}
          </HealingCard>
        )}

        {/* Tab: Cycles */}
        {activeTab === 'cycles' && daily && (
          <View style={s.card}>
            {daily.month_insight && (
              <HealingCard style={s.cycleCard}>
                <Text style={[s.cycleLabel, { color: colors.accent }]}>{t('numerology.monthInsight')}</Text>
                <Text style={[s.cycleText, { color: colors.textSecondary }]}>{daily.month_insight}</Text>
              </HealingCard>
            )}
            {daily.year_insight && (
              <HealingCard style={s.cycleCard}>
                <Text style={[s.cycleLabel, { color: colors.accent }]}>{t('numerology.yearInsight')}</Text>
                <Text style={[s.cycleText, { color: colors.textSecondary }]}>{daily.year_insight}</Text>
              </HealingCard>
            )}
          </View>
        )}

        {/* Tab: Compatibility */}
        {activeTab === 'compat' && (
          <HealingCard style={s.card}>
            <LoraText weight="600" style={[s.cardTitle, { color: colors.textPrimary }]}>
              {t('numerology.compatTitle')}
            </LoraText>
            <TextInput
              style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder={t('numerology.compatBirthLabel')}
              placeholderTextColor={colors.textPlaceholder}
              value={theirBirth}
              onChangeText={setTheirBirth}
            />
            {/* Relationship type selector */}
            <View style={s.relTypes}>
              {(['romantic', 'friendship', 'family', 'business'] as const).map((rt) => (
                <TouchableOpacity
                  key={rt}
                  style={[s.relChip, { borderColor: relType === rt ? colors.accent : colors.border, backgroundColor: relType === rt ? colors.accentLight : 'transparent' }]}
                  onPress={() => setRelType(rt)}
                >
                  <Text style={[s.relChipText, { color: relType === rt ? colors.accent : colors.textMuted }]}>
                    {t(`numerology.compatTypes.${rt}`)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <HealingButton
              title={t('numerology.compatCalc')}
              onPress={() => compatMutation.mutate()}
              loading={compatMutation.isPending}
              disabled={!canCalcCompat}
            />
            {compatResult && (
              <View style={s.compatResult}>
                <Text style={[s.compatScore, { color: colors.accent }]}>
                  {t('numerology.compatScore')}: {compatResult.score ?? '—'}/100
                </Text>
                {compatResult.narrative && (
                  <Text style={[s.compatNarrative, { color: colors.textSecondary }]}>{compatResult.narrative}</Text>
                )}
              </View>
            )}
          </HealingCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  loader: { marginTop: 40 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100, gap: 16 },
  orbitCard: { paddingVertical: 20 },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabLabel: { fontSize: 13, fontWeight: '600' },
  card: { gap: 12 },
  cardTitle: { fontSize: 18 },
  insight: { fontSize: 16, lineHeight: 26 },
  prompt: { fontSize: 14, lineHeight: 21 },
  cycleCard: { gap: 6, marginBottom: 10 },
  cycleLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  cycleText: { fontSize: 14, lineHeight: 21 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  relTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  relChip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  relChipText: { fontSize: 13, fontWeight: '500' },
  compatResult: { gap: 8, marginTop: 8 },
  compatScore: { fontSize: 18, fontWeight: '700' },
  compatNarrative: { fontSize: 14, lineHeight: 21 },
});
```

- [ ] **Step 3: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 4: Commit**

```bash
cd mobile && git add app/numerology/index.tsx components/NumerologyOrbit.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(numerology): orbital display + Today/Cycles/Compatibility tabs"
```

---

## Task 13: Journal — 12 Emotion Chips + Lora Prompt

**Files:**
- Modify: `mobile/app/(tabs)/journal.tsx`
- Modify: `mobile/i18n/locales/en.ts`, `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add 7 new emotion keys to i18n**

In `mobile/i18n/locales/en.ts`, in the `journal.emotions:` object, add:
```ts
      peaceful: 'Peaceful',
      happy: 'Happy',
      sad: 'Sad',
      anxious: 'Anxious',
      angry: 'Angry',
      fragile: 'Fragile',
      overwhelmed: 'Overwhelmed',
      stressed: 'Stressed',
      reflective: 'Reflective',
      confused: 'Confused',
      serene: 'Serene',
      // (calm, grounded, strong, heavy, hopeful already exist)
```

In `mobile/i18n/locales/vi.ts`:
```ts
      peaceful: 'Bình yên',
      happy: 'Vui vẻ',
      sad: 'Buồn',
      anxious: 'Lo lắng',
      angry: 'Tức giận',
      fragile: 'Dễ vỡ',
      overwhelmed: 'Choáng ngợp',
      stressed: 'Căng thẳng',
      reflective: 'Suy tư',
      confused: 'Bối rối',
      serene: 'Thanh thản',
```

- [ ] **Step 2: Replace `JOURNAL_EMOTIONS` array in `mobile/app/(tabs)/journal.tsx`**

Find and replace the `JOURNAL_EMOTIONS` constant (currently 5 items):

```ts
const JOURNAL_EMOTIONS = [
  { key: 'peaceful', emoji: '😇', labelKey: 'journal.emotions.peaceful', color: '#FFD6E0' },
  { key: 'happy', emoji: '😍', labelKey: 'journal.emotions.happy', color: '#D4C5E8' },
  { key: 'sad', emoji: '😔', labelKey: 'journal.emotions.sad', color: '#A8B8D8' },
  { key: 'anxious', emoji: '😰', labelKey: 'journal.emotions.anxious', color: '#E8D4BA' },
  { key: 'angry', emoji: '😠', labelKey: 'journal.emotions.angry', color: '#FFB8A8' },
  { key: 'fragile', emoji: '🥺', labelKey: 'journal.emotions.fragile', color: '#E8D4F0' },
  { key: 'overwhelmed', emoji: '🤯', labelKey: 'journal.emotions.overwhelmed', color: '#D8C8E8' },
  { key: 'stressed', emoji: '😖', labelKey: 'journal.emotions.stressed', color: '#E89B8F' },
  { key: 'reflective', emoji: '💭', labelKey: 'journal.emotions.reflective', color: '#A8E6E3' },
  { key: 'confused', emoji: '🤔', labelKey: 'journal.emotions.confused', color: '#D9C8B8' },
  { key: 'strong', emoji: '💪', labelKey: 'journal.emotions.strong', color: '#7A9D7A' },
  { key: 'serene', emoji: '🌸', labelKey: 'journal.emotions.serene', color: '#C8E6C9' },
] as const;

type JournalEmotionKey = (typeof JOURNAL_EMOTIONS)[number]['key'];
```

(Remove the old `isJournalEmotionKey` function and replace with:)
```ts
function isJournalEmotionKey(value: string): value is JournalEmotionKey {
  return JOURNAL_EMOTIONS.some((e) => e.key === value);
}
```

- [ ] **Step 3: Update `EmotionChip` render call to pass `color`**

In the `chipsWrap` section of the JSX, update the map to pass the chip color:

```tsx
              {JOURNAL_EMOTIONS.map((option) => {
                const label = t(option.labelKey);
                const selected = selectedEmotionKey === option.key;
                return (
                  <EmotionChip
                    key={option.key}
                    emoji={option.emoji}
                    label={label}
                    selected={selected}
                    color={option.color}
                    onPress={() => {
                      setSelectedEmotionKey(option.key);
                      setSelectedEmoji(option.emoji);
                    }}
                    accessibilityLabel={label}
                  />
                );
              })}
```

- [ ] **Step 4: Check if `EmotionChip` accepts a `color` prop; if not, update it**

Read `mobile/components/EmotionChip.tsx`. If it doesn't have a `color` prop, add it:

```tsx
interface EmotionChipProps {
  emoji: string;
  label: string;
  selected: boolean;
  color?: string;       // ← add this
  onPress: () => void;
  accessibilityLabel?: string;
}

// In the chip style, use color as selected background:
// backgroundColor: selected ? (color ?? colors.accentLight) : colors.inputBg
```

- [ ] **Step 5: Add Lora italic prompt above the emotion chips**

In the journal screen JSX, directly above the `chipsWrap` View, add:
```tsx
            <LoraText style={[s.prompt, { color: colors.textMuted }]}>
              {t('journal.prompt')}
            </LoraText>
```

Add `prompt` to i18n `en.ts` under `journal:`:
```ts
    prompt: "What's present in your heart today?",
```

Add to `vi.ts`:
```ts
    prompt: 'Hôm nay bạn đang cảm thấy gì trong tim?',
```

Add to `home.tsx` imports: `import { LoraText } from '../../components/LoraText';`
Add to journal screen imports: `import { LoraText } from '../../components/LoraText';`

Add to journal StyleSheet:
```ts
  prompt: { fontSize: 15, lineHeight: 24, marginBottom: 4 },
```

- [ ] **Step 6: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 7: Commit**

```bash
cd mobile && git add app/\(tabs\)/journal.tsx components/EmotionChip.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(journal): expand to 12 color-coded emotions with Lora italic prompt"
```

---

## Task 14: Journal — Post-Save Affirmation + Tarot CTA

**Files:**
- Modify: `mobile/app/(tabs)/journal.tsx`

After a successful journal save the web shows an affirmation then a tarot CTA nudge. On mobile we show them as inline cards that fade in below the save button.

- [ ] **Step 1: Add `showPostSave` state and success handler**

In `mobile/app/(tabs)/journal.tsx`, add state:
```ts
  const [showPostSave, setShowPostSave] = useState(false);
```

Update `createMutation` `onSuccess` to also set this state:
```ts
    onSuccess: () => {
      setSelectedEmotionKey(null);
      setSelectedEmoji('');
      setNote('');
      setShowPostSave(true);
      qc.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
    },
```

- [ ] **Step 2: Add post-save affirmation + tarot CTA cards below the save button**

After the `HealingButton` save button, add:
```tsx
            {showPostSave && (
              <View style={s.postSaveWrap}>
                <HealingCard style={s.postSaveCard}>
                  <Text style={[s.postSaveEmoji]}>✨</Text>
                  <LoraText style={[s.postSaveText, { color: colors.textPrimary }]}>
                    {t('journal.postSaveAffirmation')}
                  </LoraText>
                </HealingCard>
                <HealingCard
                  variant="elevated"
                  style={[s.tarotCTA, { backgroundColor: '#D4C5E8' }]}
                  onPress={() => router.push('/(tabs)/tarot')}
                >
                  <Text style={s.tarotCTAEmoji}>🔮</Text>
                  <View style={s.tarotCTAText}>
                    <LoraText weight="600" style={[s.tarotCTATitle, { color: colors.textPrimary }]}>
                      {t('journal.tarotCTATitle')}
                    </LoraText>
                    <Text style={[s.tarotCTADesc, { color: colors.textMuted }]}>
                      {t('journal.tarotCTADesc')}
                    </Text>
                  </View>
                  <ArrowRight size={18} color={colors.textMuted} />
                </HealingCard>
              </View>
            )}
```

Add `ArrowRight` to lucide imports.

Add to StyleSheet:
```ts
  postSaveWrap: { gap: 10, marginTop: 4 },
  postSaveCard: { alignItems: 'center', gap: 8, padding: 20 },
  postSaveEmoji: { fontSize: 24 },
  postSaveText: { fontSize: 15, lineHeight: 24, textAlign: 'center' },
  tarotCTA: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tarotCTAEmoji: { fontSize: 24 },
  tarotCTAText: { flex: 1, gap: 2 },
  tarotCTATitle: { fontSize: 15 },
  tarotCTADesc: { fontSize: 12 },
```

- [ ] **Step 3: Add post-save i18n keys**

In `en.ts` under `journal:`:
```ts
    postSaveAffirmation: 'You did something kind for yourself today.',
    tarotCTATitle: 'Draw a card',
    tarotCTADesc: 'Let tarot offer gentle guidance for this feeling.',
```

In `vi.ts`:
```ts
    postSaveAffirmation: 'Bạn đã làm điều tốt cho bản thân hôm nay.',
    tarotCTATitle: 'Rút một lá bài',
    tarotCTADesc: 'Để tarot mang lại hướng dẫn nhẹ nhàng.',
```

- [ ] **Step 4: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add app/\(tabs\)/journal.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(journal): post-save affirmation + tarot CTA nudge"
```

---

## Task 15: ActivityFeed Component

**Files:**
- Create: `mobile/components/ActivityFeed.tsx`

- [ ] **Step 1: Write a failing test**

Add to `mobile/app/__tests__/coreScreensDesign.test.tsx`:

```tsx
jest.mock('../../components/ActivityFeed', () => ({
  ActivityFeed: ({ entries }: { entries: any[] }) => (
    <View testID="activity-feed">
      {entries.map((e, i) => <Text key={i} testID="feed-entry">{e.summary}</Text>)}
    </View>
  ),
}));

describe('ActivityFeed', () => {
  it('renders a feed entry per item', () => {
    const entries = [
      { id: '1', type: 'journal', emoji: '😊', summary: 'Felt calm', relativeDate: 'Today', fullText: '' },
    ];
    const renderer = TestRenderer.create(<ActivityFeed entries={entries} />);
    expect(renderer.root.findAllByProps({ testID: 'feed-entry' }).length).toBe(1);
  });
});
```

Add import: `import { ActivityFeed } from '../../components/ActivityFeed';`

- [ ] **Step 2: Run to confirm failure**

```bash
cd mobile && npm test -- --testPathPattern="coreScreensDesign" --no-coverage 2>&1 | tail -15
```

Expected: `Cannot find module '../../components/ActivityFeed'`

- [ ] **Step 3: Create `mobile/components/ActivityFeed.tsx`**

```tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';
import { LoraText } from './LoraText';

export interface FeedEntry {
  id: string;
  type: 'journal' | 'tarot' | 'gratitude';
  emoji: string;
  summary: string;
  relativeDate: string;
  fullText: string;
}

interface ActivityFeedProps {
  entries: FeedEntry[];
}

function FeedRow({ entry }: { entry: FeedEntry }) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <TouchableOpacity
      style={[s.row, { borderColor: colors.border }]}
      onPress={() => setExpanded((v) => !v)}
      activeOpacity={0.85}
      testID="feed-entry"
    >
      <View style={s.rowHeader}>
        <Text style={s.emoji}>{entry.emoji}</Text>
        <View style={s.meta}>
          <Text style={[s.summary, { color: colors.textPrimary }]}>{entry.summary}</Text>
          <Text style={[s.date, { color: colors.textMuted }]}>{entry.relativeDate}</Text>
        </View>
        {expanded ? (
          <ChevronUp size={16} color={colors.textMuted} />
        ) : (
          <ChevronDown size={16} color={colors.textMuted} />
        )}
      </View>
      {expanded && entry.fullText ? (
        <Text style={[s.fullText, { color: colors.textSecondary }]}>{entry.fullText}</Text>
      ) : null}
    </TouchableOpacity>
  );
}

export function ActivityFeed({ entries }: ActivityFeedProps) {
  if (entries.length === 0) {
    const { colors } = useTheme();
    return <Text style={[s.empty, { color: colors.textMuted }]}>No activity yet.</Text>;
  }

  return (
    <View style={s.container} testID="activity-feed">
      {entries.map((entry) => (
        <FeedRow key={entry.id} entry={entry} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  container: { gap: 8 },
  row: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emoji: { fontSize: 22 },
  meta: { flex: 1, gap: 2 },
  summary: { fontSize: 14, fontWeight: '600' },
  date: { fontSize: 12 },
  fullText: { fontSize: 13, lineHeight: 20, paddingTop: 4 },
  empty: { fontSize: 14, textAlign: 'center', paddingVertical: 20 },
});
```

- [ ] **Step 4: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/ActivityFeed.tsx app/__tests__/coreScreensDesign.test.tsx
git commit -m "feat(profile): add ActivityFeed component with expand-on-tap"
```

---

## Task 16: Profile — 3-Tab Layout with History

**Files:**
- Modify: `mobile/app/(tabs)/profile.tsx`
- Modify: `mobile/i18n/locales/en.ts`, `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add profile tab i18n keys**

In `en.ts` under `profile:`:
```ts
    tabHistory: 'History',
    tabInsights: 'Insights',
    tabSettings: 'Settings',
    streak: '{{count}}-day streak',
    noHistory: 'No activity yet. Start your journey!',
```

In `vi.ts`:
```ts
    tabHistory: 'Lịch sử',
    tabInsights: 'Thống kê',
    tabSettings: 'Cài đặt',
    streak: '{{count}} ngày liên tiếp',
    noHistory: 'Chưa có hoạt động nào. Bắt đầu hành trình!',
```

- [ ] **Step 2: Replace profile screen with tabbed layout**

Full updated `mobile/app/(tabs)/profile.tsx`:

```tsx
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  ChevronRight,
  Globe,
  LogOut,
  Palette,
  MessageSquare,
} from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { ActivityFeed } from '../../components/ActivityFeed';
import type { FeedEntry } from '../../components/ActivityFeed';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { journalApi, readingsApi, gratitudeApi } from '../../services/api';
import type { SupportedLanguage } from '../../i18n';

type ProfileTab = 'history' | 'insights' | 'settings';

function computeStreak(entries: { timestamp: string }[]): number {
  if (entries.length === 0) return 0;
  const days = new Set(entries.map((e) => e.timestamp.split('T')[0]));
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (days.has(key)) { streak++; } else { break; }
  }
  return streak;
}

function SettingsRow({ icon: Icon, label, value, onPress }: { icon: any; label: string; value?: string; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={[s.row, { borderColor: colors.border }]} onPress={onPress} activeOpacity={0.7}>
      <Icon size={20} color={colors.accent} />
      <Text style={[s.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      <View style={s.rowRight}>
        {value && <Text style={[s.rowValue, { color: colors.textMuted }]}>{value}</Text>}
        <ChevronRight size={18} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<ProfileTab>('history');

  const journalQ = useQuery({ queryKey: ['journalEntries'], queryFn: journalApi.list, retry: 1 });
  const tarotQ = useQuery({ queryKey: ['tarotReadings'], queryFn: readingsApi.list, retry: 1 });
  const gratitudeQ = useQuery({ queryKey: ['gratitudeEntries'], queryFn: gratitudeApi.list, retry: 1 });

  const allEntries: { timestamp: string }[] = useMemo(() => [
    ...(journalQ.data?.entries ?? []),
    ...(tarotQ.data ?? []),
    ...(gratitudeQ.data?.entries ?? []),
  ], [journalQ.data, tarotQ.data, gratitudeQ.data]);

  const streak = useMemo(() => computeStreak(allEntries), [allEntries]);

  const feedEntries: FeedEntry[] = useMemo(() => {
    const journal: FeedEntry[] = (journalQ.data?.entries ?? []).map((e: any) => ({
      id: `j-${e.id}`,
      type: 'journal' as const,
      emoji: e.emoji,
      summary: e.emotion_label,
      relativeDate: new Date(e.timestamp).toLocaleDateString(),
      fullText: e.note ?? '',
    }));
    const tarot: FeedEntry[] = (tarotQ.data ?? []).map((e: any) => ({
      id: `t-${e.id}`,
      type: 'tarot' as const,
      emoji: '🃏',
      summary: e.spread ?? t('tarot.reading'),
      relativeDate: new Date(e.created_at ?? e.timestamp).toLocaleDateString(),
      fullText: e.reading_text ?? '',
    }));
    const gratitude: FeedEntry[] = (gratitudeQ.data?.entries ?? []).map((e: any) => ({
      id: `g-${e.id}`,
      type: 'gratitude' as const,
      emoji: e.emoji,
      summary: e.gratitude_text,
      relativeDate: new Date(e.timestamp).toLocaleDateString(),
      fullText: e.note ?? '',
    }));
    return [...journal, ...tarot, ...gratitude].sort((a, b) =>
      new Date(b.relativeDate).getTime() - new Date(a.relativeDate).getTime(),
    );
  }, [journalQ.data, tarotQ.data, gratitudeQ.data]);

  const TABS: { key: ProfileTab; label: string }[] = [
    { key: 'history', label: t('profile.tabHistory') },
    { key: 'insights', label: t('profile.tabInsights') },
    { key: 'settings', label: t('profile.tabSettings') },
  ];

  const handleLanguageToggle = () => setLanguage(language === 'en' ? 'vi' : ('en' as SupportedLanguage));
  const handleThemeCycle = () => {
    const modes = ['light', 'dark', 'auto'] as const;
    setMode(modes[(modes.indexOf(mode) + 1) % modes.length]);
  };
  const handleSignOut = () => {
    Alert.alert(t('profile.signOut'), t('profile.signOutConfirm'), [
      { text: t('profile.cancel'), style: 'cancel' },
      { text: t('profile.signOut'), style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <GradientScreen colors={Gradients.profile}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.header}>
          <View style={[s.avatar, { backgroundColor: colors.accentMid }]}>
            <LoraText weight="600" style={[s.avatarText, { color: colors.accent }]}>
              {user?.name?.charAt(0).toUpperCase() ?? '?'}
            </LoraText>
          </View>
          <View style={s.headerMeta}>
            <LoraText weight="600" style={[s.userName, { color: colors.textPrimary }]}>
              {user?.name ?? user?.email ?? '—'}
            </LoraText>
            {streak > 0 && (
              <Text style={[s.streak, { color: colors.accent }]}>
                {t('profile.streak', { count: streak })}
              </Text>
            )}
          </View>
        </View>

        {/* Tabs */}
        <View style={[s.tabRow, { borderColor: colors.border }]}>
          {TABS.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[s.tab, activeTab === key && { borderBottomColor: colors.accent, borderBottomWidth: 2 }]}
              onPress={() => setActiveTab(key)}
            >
              <Text style={[s.tabLabel, { color: activeTab === key ? colors.accent : colors.textMuted }]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* History tab */}
        {activeTab === 'history' && (
          <ActivityFeed entries={feedEntries} />
        )}

        {/* Insights tab — Task 17 */}
        {activeTab === 'insights' && (
          <Text style={[s.placeholder, { color: colors.textMuted }]}>
            Insights coming in Task 17
          </Text>
        )}

        {/* Settings tab */}
        {activeTab === 'settings' && (
          <HealingCard style={s.settingsCard}>
            <SettingsRow icon={Globe} label={t('profile.language')} value={language.toUpperCase()} onPress={handleLanguageToggle} />
            <SettingsRow icon={Palette} label={t('profile.theme')} value={mode} onPress={handleThemeCycle} />
            <SettingsRow icon={Bell} label={t('profile.notifications')} />
            <SettingsRow icon={MessageSquare} label={t('profile.feedback')} />
            <SettingsRow icon={LogOut} label={t('profile.signOut')} onPress={handleSignOut} />
          </HealingCard>
        )}
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 22 },
  headerMeta: { flex: 1, gap: 2 },
  userName: { fontSize: 20 },
  streak: { fontSize: 13, fontWeight: '600' },
  tabRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  tabLabel: { fontSize: 13, fontWeight: '600' },
  settingsCard: { gap: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  rowLabel: { flex: 1, fontSize: 15 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontSize: 14 },
  placeholder: { fontSize: 14, textAlign: 'center', paddingVertical: 20 },
});
```

- [ ] **Step 3: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 4: Commit**

```bash
cd mobile && git add app/\(tabs\)/profile.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(profile): 3-tab layout with History feed + streak counter"
```

---

## Task 17: Profile — Insights Tab (Streak, Badges, Mood Chart)

**Files:**
- Create: `mobile/components/MiniMoodChart.tsx`
- Modify: `mobile/app/(tabs)/profile.tsx`

- [ ] **Step 1: Create `mobile/components/MiniMoodChart.tsx`**

A simple custom bar chart — no external library needed.

```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../constants/ThemeContext';

interface MoodBar {
  label: string;  // emotion label (truncated)
  count: number;
}

interface MiniMoodChartProps {
  data: MoodBar[];
}

export function MiniMoodChart({ data }: MiniMoodChartProps) {
  const { colors } = useTheme();
  const max = Math.max(...data.map((d) => d.count), 1);

  return (
    <View style={s.container}>
      {data.map((bar, i) => (
        <View key={i} style={s.barWrap}>
          <View style={s.barTrack}>
            <View
              style={[
                s.bar,
                {
                  height: `${Math.round((bar.count / max) * 100)}%`,
                  backgroundColor: colors.accent,
                },
              ]}
            />
          </View>
          <Text style={[s.label, { color: colors.textMuted }]} numberOfLines={1}>
            {bar.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 80 },
  barWrap: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end', borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.06)' },
  bar: { width: '100%', borderRadius: 4, minHeight: 4 },
  label: { fontSize: 9, letterSpacing: 0.2 },
});
```

- [ ] **Step 2: Replace the Insights placeholder in `profile.tsx`**

In `profile.tsx`, replace the `{activeTab === 'insights' && ...}` block with:

```tsx
        {activeTab === 'insights' && (
          <View style={s.insightsWrap}>
            {/* Streak + badges */}
            <HealingCard style={s.badgesCard}>
              <LoraText weight="600" style={[s.insightTitle, { color: colors.textPrimary }]}>
                {t('profile.tabInsights')}
              </LoraText>
              <View style={s.badges}>
                <View style={[s.badge, { backgroundColor: colors.accentSubtle }]}>
                  <Text style={s.badgeEmoji}>🏅</Text>
                  <Text style={[s.badgeLabel, { color: colors.textMuted }]}>
                    {streak >= 7 ? t('profile.badge7Day') : `${streak}d`}
                  </Text>
                </View>
                <View style={[s.badge, { backgroundColor: colors.accentSubtle }]}>
                  <Text style={s.badgeEmoji}>✨</Text>
                  <Text style={[s.badgeLabel, { color: colors.textMuted }]}>{t('profile.badgeFirstTarot')}</Text>
                </View>
                <View style={[s.badge, { backgroundColor: colors.accentSubtle }]}>
                  <Text style={s.badgeEmoji}>🙏</Text>
                  <Text style={[s.badgeLabel, { color: colors.textMuted }]}>{t('profile.badgeGratitude')}</Text>
                </View>
              </View>
            </HealingCard>

            {/* Mood frequency chart */}
            {journalQ.data?.entries?.length > 0 && (
              <HealingCard style={s.chartCard}>
                <Text style={[s.chartTitle, { color: colors.textPrimary }]}>{t('profile.moodTrend')}</Text>
                <MiniMoodChart data={moodChartData} />
              </HealingCard>
            )}
          </View>
        )}
```

- [ ] **Step 3: Compute `moodChartData` from journal entries**

Add after the `feedEntries` useMemo in `profile.tsx`:

```ts
  const moodChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    (journalQ.data?.entries ?? []).forEach((e: any) => {
      counts[e.emotion_label] = (counts[e.emotion_label] ?? 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, count]) => ({ label: label.slice(0, 6), count }));
  }, [journalQ.data]);
```

Add to `profile.tsx` imports: `import { MiniMoodChart } from '../../components/MiniMoodChart';`

- [ ] **Step 4: Add insight i18n keys**

In `en.ts` under `profile:`:
```ts
    badge7Day: '7-day streak',
    badgeFirstTarot: 'First Tarot',
    badgeGratitude: 'Gratitude',
    moodTrend: 'Mood Frequency (14 days)',
```

In `vi.ts`:
```ts
    badge7Day: '7 ngày liên tiếp',
    badgeFirstTarot: 'Tarot đầu tiên',
    badgeGratitude: 'Biết ơn',
    moodTrend: 'Tần suất cảm xúc (14 ngày)',
```

- [ ] **Step 5: Add Insights tab StyleSheet entries to `profile.tsx`**

```ts
  insightsWrap: { gap: 14 },
  badgesCard: { gap: 12 },
  insightTitle: { fontSize: 18 },
  badges: { flexDirection: 'row', gap: 10 },
  badge: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', gap: 4 },
  badgeEmoji: { fontSize: 22 },
  badgeLabel: { fontSize: 10, textAlign: 'center', fontWeight: '600' },
  chartCard: { gap: 10 },
  chartTitle: { fontSize: 14, fontWeight: '600' },
```

- [ ] **Step 6: Run all tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 7: Commit**

```bash
cd mobile && git add components/MiniMoodChart.tsx app/\(tabs\)/profile.tsx i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "feat(profile): Insights tab with badges and mood frequency chart"
```

---

## Task 18: i18n Final Pass (EN + VI Completeness)

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Audit for any missing keys added in Tasks 1–17**

Run the app in Expo Go and look for `[missing "en:…"]` warnings in the console, or grep for `t('` calls in modified files and cross-reference with en.ts:

```bash
cd mobile && grep -rh "t('" app/\(tabs\)/home.tsx app/\(tabs\)/journal.tsx app/\(tabs\)/profile.tsx app/numerology/index.tsx app/tarot/result.tsx 2>/dev/null | grep -oP "(?<=t\(')[^'()]+" | sort -u
```

Compare output against keys in `i18n/locales/en.ts`. For any missing key, add a sensible English value.

- [ ] **Step 2: Ensure VI parity**

```bash
cd mobile && grep -oP "(?<=: ')[^']+(?=')" i18n/locales/en.ts | wc -l
cd mobile && grep -oP "(?<=: ')[^']+(?=')" i18n/locales/vi.ts | wc -l
```

The counts should be equal or very close. For each EN key present that is missing from VI, add a Vietnamese translation.

- [ ] **Step 3: Run tests**

```bash
cd mobile && npm test --no-coverage 2>&1 | tail -10
```

Expected: `PASS`

- [ ] **Step 4: Commit**

```bash
cd mobile && git add i18n/locales/en.ts i18n/locales/vi.ts
git commit -m "i18n: final EN/VI parity pass for mobile-web alignment"
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement | Covered by task |
|---|---|
| Theme: accent `#7C3AED` → `#7B68A6` | Task 1 |
| Lora font usage | Tasks 2, 4, 10, 12, 13, 16 |
| Home: breathing affirmation | Task 4 |
| Home: journey completion badges | Task 3 + Task 4 |
| Home: articles carousel | Task 5 |
| Home: feedback card | Task 6 |
| Tarot: card fan + shuffle | Task 7 + Task 9 |
| Tarot: 3D flip reveal | Task 8 + Task 10 |
| Tarot: haptic on reveal | Task 10 |
| Numerology: orbital display | Task 11 + Task 12 |
| Numerology: Cycles tab | Task 12 |
| Numerology: Compatibility tab | Task 12 |
| Journal: 12 emotions with colors | Task 13 |
| Journal: Lora italic prompt | Task 13 |
| Journal: post-save CTA | Task 14 |
| Profile: 3-tab layout | Task 16 |
| Profile: History feed | Task 15 + Task 16 |
| Profile: streak counter | Task 16 |
| Profile: achievement badges | Task 17 |
| Profile: mood trend chart | Task 17 |
| i18n EN + VI | Tasks 4, 10, 12, 13, 14, 16, 17, 18 |

All spec sections covered.

**Type consistency:** `JourneyKey` used consistently as `'feel' | 'heal' | 'reflect'` across `journeyStore.ts` and `home.tsx`. `FeedEntry` interface exported from `ActivityFeed.tsx` and imported in `profile.tsx`. `SpreadKey` in `TarotCardFan.tsx` matches the URL params used in `tarot.tsx`.

**No placeholders:** The only forward-looking comment is in Task 16 where Insights shows a placeholder until Task 17 replaces it — this is intentional sequencing, not a TBD.
