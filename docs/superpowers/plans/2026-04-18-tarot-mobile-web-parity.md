# Tarot Mobile Web Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign 3 Tarot screens on mobile (landing, reading, result) to match web feature parity with warm-light palette.

**Architecture:** Add question input to landing screen; refocus reading screen to spread confirmation; restructure result screen to show synthesis first, larger cards with position labels, grouped clarification, and side-by-side actions. Two new presentational components (`SpreadListCard`, `TarotLoadingSpinner`) keep screen files lean.

**Tech Stack:** React Native, Expo Router, `react-i18next`, `@tanstack/react-query`, `react-native-reanimated` (existing FlipCard)

---

## File Map

| File | Action | Purpose |
|---|---|---|
| `mobile/services/api.ts` | Modify | Add 3 new spread IDs to `LEGACY_SPREAD_TO_ID` |
| `mobile/i18n/locales/en.ts` | Modify | Add new tarot translation keys |
| `mobile/i18n/locales/vi.ts` | Modify | Add new tarot translation keys (Vietnamese) |
| `mobile/components/SpreadListCard.tsx` | **Create** | Spread row: icon + name + description + optional badge |
| `mobile/components/TarotLoadingSpinner.tsx` | **Create** | Spinning ring + 🔮 + bounce dots loader |
| `mobile/app/(tabs)/tarot.tsx` | Modify | Hero + question input + 5 spreads via SpreadListCard |
| `mobile/app/tarot/reading.tsx` | Modify | Accept pre-filled `question` URL param; polish layout |
| `mobile/app/tarot/result.tsx` | Modify | Synthesis first, position labels, card 180px, healing msg, grouped clarify, side-by-side buttons |
| `mobile/app/__tests__/spreadListCard.test.tsx` | **Create** | Unit tests for SpreadListCard |
| `mobile/app/__tests__/tarotLandingRedesign.test.tsx` | **Create** | Tests for redesigned landing |
| `mobile/app/__tests__/tarotResultRedesign.test.tsx` | **Create** | Tests for redesigned result |

---

## Task 1: Translations — new tarot keys

**Files:**
- Modify: `mobile/i18n/locales/en.ts`
- Modify: `mobile/i18n/locales/vi.ts`

- [ ] **Step 1: Add keys to `en.ts`**

In `mobile/i18n/locales/en.ts`, inside the `tarot:` object, add after the existing `guidanceFallback` key:

```ts
    fiveCard: '5 Cards · Full Picture',
    fiveCardDesc: 'Past → Present → Future + Cause & Solution',
    clarityThree: '3 Cards · Clarify the Message',
    clarityThreeDesc: 'Essence / Action / Outcome',
    actionThree: '3 Cards · Concrete Action',
    actionThreeDesc: 'Obstacle / Support / Next Step',
    questionPlaceholderLanding: 'e.g. "What should I focus on in this relationship?"',
    suggestSpreadsBtn: '✨ Suggest a spread for my question',
    orChooseSpread: 'or choose a spread',
    chooseSpreadTitle: 'Choose a spread',
    yourQuestionLabel: 'YOUR QUESTION',
    universeSuggests: '✨ The universe suggests',
    drawCardsBtn: '🃏 Draw cards now',
    synthesisTitle: '✨ OVERALL MESSAGE',
    positionLabel: 'POSITION {{n}} — {{name}}',
    healingMessageLabel: 'Healing message',
    askMoreTitle: '💬 Ask the universe more',
    askMoreBtn: '✨ Ask more with a new spread',
    loadingAnalyzing: 'Analysing your question...',
    loadingEnergizing: 'The universe is listening...',
    clarificationSpreadLabel: 'For clarification',
```

- [ ] **Step 2: Add keys to `vi.ts`**

In `mobile/i18n/locales/vi.ts`, inside the `tarot:` object, add after `guidanceFallback`:

```ts
    fiveCard: '5 Lá · Toàn Cảnh',
    fiveCardDesc: 'Quá Khứ → Hiện Tại → Tương Lai + Nguyên Nhân & Giải Pháp',
    clarityThree: '3 Lá · Làm Rõ Thông Điệp',
    clarityThreeDesc: 'Bản Chất / Hành Động / Kết Quả',
    actionThree: '3 Lá · Hành Động Cụ Thể',
    actionThreeDesc: 'Cản Trở / Hỗ Trợ / Bước Tiếp',
    questionPlaceholderLanding: 'VD: "Tôi nên làm gì về mối quan hệ này?"',
    suggestSpreadsBtn: '✨ Gợi ý trải bài phù hợp',
    orChooseSpread: 'hoặc chọn trải bài',
    chooseSpreadTitle: 'Chọn trải bài',
    yourQuestionLabel: 'CÂU HỎI CỦA BẠN',
    universeSuggests: '✨ Vũ trụ gợi ý cho bạn',
    drawCardsBtn: '🃏 Rút bài ngay',
    synthesisTitle: '✨ THÔNG ĐIỆP TỔNG QUAN',
    positionLabel: 'VỊ TRÍ {{n}} — {{name}}',
    healingMessageLabel: 'Thông điệp chữa lành',
    askMoreTitle: '💬 Hỏi thêm vũ trụ',
    askMoreBtn: '✨ Hỏi thêm với trải bài mới',
    loadingAnalyzing: 'Đang phân tích câu hỏi...',
    loadingEnergizing: 'Vũ trụ đang lắng nghe...',
    clarificationSpreadLabel: 'Dành cho làm rõ',
```

- [ ] **Step 3: Commit**

```bash
git add mobile/i18n/locales/en.ts mobile/i18n/locales/vi.ts
git commit -m "feat(tarot): add translation keys for web parity redesign"
```

---

## Task 2: API — add new spread ID mappings

**Files:**
- Modify: `mobile/services/api.ts:52-56`

- [ ] **Step 1: Extend `LEGACY_SPREAD_TO_ID`**

Replace the existing `LEGACY_SPREAD_TO_ID` constant (lines 52-56) with:

```ts
const LEGACY_SPREAD_TO_ID: Record<string, string> = {
  single: 'single-card',
  three_card: 'three-card',
  daily: 'single-card',
  five_card: 'five-card',
  clarity_three: 'clarity-three',
  action_three: 'action-three',
};
```

- [ ] **Step 2: Verify build compiles**

```bash
cd mobile && npx tsc --noEmit
```

Expected: no new errors related to `api.ts`.

- [ ] **Step 3: Commit**

```bash
git add mobile/services/api.ts
git commit -m "feat(tarot): add five_card, clarity_three, action_three spread ID mappings"
```

---

## Task 3: `SpreadListCard` component

**Files:**
- Create: `mobile/components/SpreadListCard.tsx`
- Create: `mobile/app/__tests__/spreadListCard.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `mobile/app/__tests__/spreadListCard.test.tsx`:

```tsx
import React from 'react';
import { TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';
import { SpreadListCard } from '../../components/SpreadListCard';

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      cardBg: '#ffffff',
      border: '#e8e0d8',
      textPrimary: '#4a4a4a',
      textMuted: '#746a61',
      accent: '#7B68A6',
      accentLight: 'rgba(123, 104, 166, 0.14)',
    },
  }),
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
}));

const spread = {
  id: 'three_card',
  icon: '⚡',
  name: 'Three Cards',
  description: 'Past, Present, Future',
};

describe('SpreadListCard', () => {
  it('renders spread name and description', () => {
    const renderer = TestRenderer.create(
      <SpreadListCard spread={spread} onPress={jest.fn()} />,
    );
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('Three Cards');
    expect(output).toContain('Past, Present, Future');
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const renderer = TestRenderer.create(
      <SpreadListCard spread={spread} onPress={onPress} />,
    );
    const touchable = renderer.root.findByType(TouchableOpacity);
    touchable.props.onPress();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders optional badge when provided', () => {
    const renderer = TestRenderer.create(
      <SpreadListCard spread={{ ...spread, badge: 'For clarification' }} onPress={jest.fn()} />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('For clarification');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

Expected: FAIL — `Cannot find module '../../components/SpreadListCard'`

- [ ] **Step 3: Create `SpreadListCard.tsx`**

Create `mobile/components/SpreadListCard.tsx`:

```tsx
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../constants/ThemeContext';

export interface Spread {
  id: string;
  icon: string;
  name: string;
  description: string;
  badge?: string;
}

interface SpreadListCardProps {
  spread: Spread;
  onPress: () => void;
}

export function SpreadListCard({ spread, onPress }: SpreadListCardProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <TouchableOpacity
      style={[s.row, { backgroundColor: 'rgba(255,255,255,0.55)', borderColor: 'rgba(180,140,255,0.2)' }]}
      onPress={handlePress}
      activeOpacity={0.82}
    >
      <View style={[s.iconWrap, { backgroundColor: colors.accentLight }]}>
        <Text style={s.icon}>{spread.icon}</Text>
      </View>
      <View style={s.textWrap}>
        <Text style={[s.name, { color: colors.textPrimary }]}>{spread.name}</Text>
        <Text style={[s.desc, { color: colors.textMuted }]}>{spread.description}</Text>
        {spread.badge ? (
          <Text style={[s.badge, { color: colors.accent }]}>{spread.badge}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: { fontSize: 18 },
  textWrap: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  desc: { fontSize: 12, lineHeight: 17 },
  badge: { fontSize: 10, fontWeight: '600', marginTop: 2, opacity: 0.8 },
});
```

- [ ] **Step 4: Run test to verify it passes**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

Expected: PASS — 3 tests passing.

- [ ] **Step 5: Commit**

```bash
git add mobile/components/SpreadListCard.tsx mobile/app/__tests__/spreadListCard.test.tsx
git commit -m "feat(tarot): add SpreadListCard component"
```

---

## Task 4: `TarotLoadingSpinner` component

**Files:**
- Create: `mobile/components/TarotLoadingSpinner.tsx`

- [ ] **Step 1: Write test inline with component (snapshot)**

Add to end of `mobile/app/__tests__/spreadListCard.test.tsx` (reuse the file to avoid a near-empty test file):

```tsx
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';

jest.mock('react-native-reanimated', () => {
  const Animated = require('react-native').Animated;
  return {
    ...require('react-native-reanimated/mock'),
    useSharedValue: () => ({ value: 0 }),
    useAnimatedStyle: () => ({}),
    withRepeat: jest.fn(),
    withTiming: jest.fn(),
  };
});

describe('TarotLoadingSpinner', () => {
  it('renders without crashing', () => {
    const renderer = TestRenderer.create(<TarotLoadingSpinner />);
    expect(renderer.toJSON()).not.toBeNull();
  });

  it('contains the crystal ball glyph', () => {
    const renderer = TestRenderer.create(<TarotLoadingSpinner />);
    expect(JSON.stringify(renderer.toJSON())).toContain('🔮');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

Expected: FAIL — `Cannot find module '../../components/TarotLoadingSpinner'`

- [ ] **Step 3: Create `TarotLoadingSpinner.tsx`**

Create `mobile/components/TarotLoadingSpinner.tsx`:

```tsx
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../constants/ThemeContext';

export function TarotLoadingSpinner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 3000, easing: Easing.linear }),
      -1,
    );
    pulse.value = withRepeat(
      withTiming(1.12, { duration: 1800 }),
      -1,
      true,
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const glyphStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={s.container}>
      <View style={s.ringWrap}>
        <Animated.View
          style={[
            s.ring,
            ringStyle,
            { borderColor: colors.accent },
          ]}
        />
        <Animated.Text style={[s.glyph, glyphStyle]}>🔮</Animated.Text>
      </View>
      <Text style={[s.label, { color: colors.textPrimary }]}>
        {t('tarot.loadingAnalyzing')}
      </Text>
      <Text style={[s.sub, { color: colors.textMuted }]}>
        {t('tarot.loadingEnergizing')}
      </Text>
      <View style={s.dots}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.dot, { backgroundColor: colors.accent }]} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  ringWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
  },
  glyph: { fontSize: 28 },
  label: { fontSize: 15, fontWeight: '500', letterSpacing: 0.2 },
  sub: { fontSize: 12, fontStyle: 'italic' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, opacity: 0.6 },
});
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

Expected: PASS — 5 tests passing.

- [ ] **Step 5: Commit**

```bash
git add mobile/components/TarotLoadingSpinner.tsx mobile/app/__tests__/spreadListCard.test.tsx
git commit -m "feat(tarot): add TarotLoadingSpinner component"
```

---

## Task 5: Redesign `tarot.tsx` — Landing screen

**Files:**
- Modify: `mobile/app/(tabs)/tarot.tsx`
- Create: `mobile/app/__tests__/tarotLandingRedesign.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `mobile/app/__tests__/tarotLandingRedesign.test.tsx`:

```tsx
import React from 'react';
import { TextInput, TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      cardBg: '#ffffff',
      border: '#e8e0d8',
      textPrimary: '#4a4a4a',
      textMuted: '#746a61',
      textSecondary: '#6a5f56',
      textPlaceholder: '#b0a3c2',
      accent: '#7B68A6',
      accentLight: 'rgba(123, 104, 166, 0.14)',
      inputBg: '#f5f0eb',
    },
  }),
}));

jest.mock('../../components/GradientScreen', () => ({
  GradientScreen: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../components/SpreadListCard', () => ({
  SpreadListCard: ({ spread, onPress }: { spread: { name: string }; onPress: () => void }) => {
    const { TouchableOpacity, Text } = require('react-native');
    return (
      <TouchableOpacity onPress={onPress}>
        <Text>{spread.name}</Text>
      </TouchableOpacity>
    );
  },
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));

jest.mock('expo-constants', () => ({
  expoConfig: { extra: { apiBaseUrl: 'http://localhost:6868' } },
  manifest: undefined,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('TarotLanding redesign', () => {
  it('renders 5 spread options', () => {
    const TarotScreen = require('../(tabs)/tarot').default;
    const renderer = TestRenderer.create(<TarotScreen />);
    const output = JSON.stringify(renderer.toJSON());
    // Check for each spread name key
    expect(output).toContain('tarot.single');
    expect(output).toContain('tarot.threeCard');
    expect(output).toContain('tarot.fiveCard');
    expect(output).toContain('tarot.clarityThree');
    expect(output).toContain('tarot.actionThree');
  });

  it('renders question input', () => {
    const TarotScreen = require('../(tabs)/tarot').default;
    const renderer = TestRenderer.create(<TarotScreen />);
    const inputs = renderer.root.findAllByType(TextInput);
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('navigates to reading with spread when spread is tapped', () => {
    const { router } = require('expo-router');
    const TarotScreen = require('../(tabs)/tarot').default;
    const renderer = TestRenderer.create(<TarotScreen />);
    const touchables = renderer.root.findAllByType(TouchableOpacity);
    // The first touchable on a spread card triggers navigation
    touchables[0]?.props?.onPress?.();
    expect(router.push).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd mobile && npx jest app/__tests__/tarotLandingRedesign.test.tsx --no-coverage
```

Expected: FAIL — tests expect 5 spreads and a TextInput that don't exist yet.

- [ ] **Step 3: Rewrite `tarot.tsx`**

Replace the full content of `mobile/app/(tabs)/tarot.tsx` with:

```tsx
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { SpreadListCard, type Spread } from '../../components/SpreadListCard';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';

const SPREADS: Spread[] = [
  { id: 'single', icon: '🌙', name: 'tarot.single', description: 'tarot.singleDesc' },
  { id: 'three_card', icon: '⚡', name: 'tarot.threeCard', description: 'tarot.threeCardDesc' },
  { id: 'five_card', icon: '🌟', name: 'tarot.fiveCard', description: 'tarot.fiveCardDesc' },
  { id: 'clarity_three', icon: '💫', name: 'tarot.clarityThree', description: 'tarot.clarityThreeDesc', badge: 'tarot.clarificationSpreadLabel' },
  { id: 'action_three', icon: '🎯', name: 'tarot.actionThree', description: 'tarot.actionThreeDesc' },
];

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [question, setQuestion] = React.useState('');

  const breatheAnim = useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const handleSpreadPress = (spreadId: string) => {
    const params = question.trim()
      ? `/tarot/reading?spread=${spreadId}&question=${encodeURIComponent(question.trim())}`
      : `/tarot/reading?spread=${spreadId}`;
    router.push(params as any);
  };

  const handleSuggestPress = () => {
    if (!question.trim()) return;
    router.push(`/tarot/reading?question=${encodeURIComponent(question.trim())}` as any);
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <Text style={[s.eyebrow, { color: colors.accent }]}>✦ T A R O T ✦</Text>
          <Animated.Text style={[s.glyph, { transform: [{ scale: breatheAnim }] }]}>
            🔮
          </Animated.Text>
          <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
            {t('tarot.title')}
          </LoraText>
          <Text style={[s.subtitle, { color: colors.textMuted }]}>
            {t('tarot.readingIntro')}
          </Text>
        </View>

        {/* Question input */}
        <HealingCard style={s.questionCard}>
          <Text style={[s.questionLabel, { color: colors.accent }]}>
            {t('tarot.askQuestion')}
          </Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
            placeholder={t('tarot.questionPlaceholderLanding')}
            placeholderTextColor={colors.textPlaceholder}
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
          <HealingButton
            title={t('tarot.suggestSpreadsBtn')}
            variant="secondary"
            onPress={handleSuggestPress}
            disabled={!question.trim()}
          />
        </HealingCard>

        {/* Spreads list */}
        <Text style={[s.orLabel, { color: colors.textMuted }]}>{t('tarot.orChooseSpread')}</Text>
        <View style={s.spreadList}>
          {SPREADS.map((spread) => (
            <SpreadListCard
              key={spread.id}
              spread={{
                ...spread,
                name: t(spread.name),
                description: t(spread.description),
                badge: spread.badge ? t(spread.badge) : undefined,
              }}
              onPress={() => handleSpreadPress(spread.id)}
            />
          ))}
        </View>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100, gap: 14 },
  hero: { alignItems: 'center', gap: 8, paddingBottom: 4 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' },
  glyph: { fontSize: 40 },
  title: { fontSize: 22, textAlign: 'center' },
  subtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 16 },
  questionCard: { gap: 10 },
  questionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    lineHeight: 20,
  },
  orLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', letterSpacing: 0.3 },
  spreadList: { gap: 10 },
});
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
cd mobile && npx jest app/__tests__/tarotLandingRedesign.test.tsx --no-coverage
```

Expected: PASS — 3 tests passing.

- [ ] **Step 5: Verify existing TarotCardFan tests still pass**

```bash
cd mobile && npx jest app/__tests__/tarotCardFan.test.tsx --no-coverage
```

Expected: PASS — `TarotCardFan` component is unchanged.

- [ ] **Step 6: Commit**

```bash
git add mobile/app/(tabs)/tarot.tsx mobile/app/__tests__/tarotLandingRedesign.test.tsx
git commit -m "feat(tarot): redesign landing with hero, question input, and 5 spreads"
```

---

## Task 6: Update `reading.tsx` — accept pre-filled question

**Files:**
- Modify: `mobile/app/tarot/reading.tsx:32-38`

- [ ] **Step 1: Accept `question` URL param and pre-fill state**

In `reading.tsx`, replace lines 32-38 (the params extraction and initial state):

```tsx
// Before
const { spread } = useLocalSearchParams<{ spread: string }>();
const [question, setQuestion] = useState('');
```

```tsx
// After
const { spread, question: questionParam } = useLocalSearchParams<{ spread: string; question: string }>();
const [question, setQuestion] = useState(questionParam ?? '');
```

- [ ] **Step 2: Update `SPREAD_LABELS` to include new spreads**

In `reading.tsx`, replace the `SPREAD_LABELS` constant (lines 25-29):

```tsx
// Before
const SPREAD_LABELS: Record<string, string> = {
  single: 'single',
  three_card: 'threeCard',
  daily: 'daily',
};
```

```tsx
// After
const SPREAD_LABELS: Record<string, string> = {
  single: 'single',
  three_card: 'threeCard',
  daily: 'daily',
  five_card: 'fiveCard',
  clarity_three: 'clarityThree',
  action_three: 'actionThree',
};
```

- [ ] **Step 3: Auto-trigger AI suggest when arriving with a question but no spread**

In `reading.tsx`, add a `useEffect` AFTER the `suggestionMutation` declaration (not before it — `const` is not hoisted):

```tsx
// Auto-suggest spreads when landing with a pre-filled question and no spread selected.
// Must be placed after the suggestionMutation declaration.
useEffect(() => {
  if (questionParam && !spread && question.trim() && suggestedSpreads.length === 0) {
    suggestionMutation.mutate();
  }
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

Also add `useEffect` to the React import at the top of `reading.tsx`:
```tsx
import React, { useState, useEffect } from 'react';
```

- [ ] **Step 4: Update reading header to use new title key**

In `reading.tsx`, the `ScreenHeader` title — replace:

```tsx
<ScreenHeader title={t('tarot.reading')} />
```

with:

```tsx
<ScreenHeader title={t('tarot.chooseSpreadTitle')} />
```

- [ ] **Step 5: Verify existing reading screen compiles**

```bash
cd mobile && npx tsc --noEmit
```

Expected: no errors in `reading.tsx`.

- [ ] **Step 6: Commit**

```bash
git add mobile/app/tarot/reading.tsx
git commit -m "feat(tarot): reading screen accepts pre-filled question param and new spreads"
```

---

## Task 7: Redesign `result.tsx` — synthesis first, bigger cards, polish

**Files:**
- Modify: `mobile/app/tarot/result.tsx`
- Create: `mobile/app/__tests__/tarotResultRedesign.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `mobile/app/__tests__/tarotResultRedesign.test.tsx`:

```tsx
import React from 'react';
import TestRenderer from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn(), multiRemove: jest.fn(),
}));
jest.mock('expo-constants', () => ({
  expoConfig: { extra: { apiBaseUrl: 'http://localhost:6868' } },
  manifest: undefined,
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: any) => opts ? `${key}:${JSON.stringify(opts)}` : key }),
}));
jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textPrimary: '#4a4a4a', textSecondary: '#6a5f56', textMuted: '#746a61',
      accent: '#7B68A6', accentLight: 'rgba(123,104,166,0.14)', accentSubtle: 'rgba(123,104,166,0.06)',
      border: '#e8e0d8', cardBg: '#fff',
    },
  }),
}));
jest.mock('../../components/GradientScreen', () => ({
  GradientScreen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../components/HealingButton', () => ({
  HealingButton: ({ title }: { title: string }) => title,
}));
jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => title,
}));
jest.mock('../../components/TarotLoadingSpinner', () => ({
  TarotLoadingSpinner: () => 'TarotLoadingSpinner',
}));
jest.mock('../../components/FlipCard', () => ({
  FlipCard: ({ front, back }: { front: React.ReactNode; back: React.ReactNode }) => {
    const { View } = require('react-native');
    return <View testID="flip-card">{front}{back}</View>;
  },
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-router', () => ({
  router: { dismissAll: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({
    data: JSON.stringify({
      session_id: 'sess-1',
      question: 'What should I focus on?',
      reading_text: 'Gentle message from the cards.',
      recommendations: ['Rest and reflect'],
      cautions: ['Avoid rushing'],
      energy_alignment: 'Grounded and open.',
      reading_id: 42,
      cards: [
        { id: 'c1', title: 'The Star', position: 'Present', face_down: false, image_url: '/images/star.jpg' },
        { id: 'c2', title: 'The Moon', position: 'Challenge', face_down: false },
      ],
    }),
  }),
}));

describe('Result screen redesign', () => {
  it('renders synthesis section', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.synthesisTitle');
  });

  it('renders position labels for each card', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('Present');
    expect(output).toContain('Challenge');
  });

  it('renders a flip card for each card in the data', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    expect(flipCards.length).toBe(2);
  });

  it('renders share and new reading actions', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.share');
    expect(output).toContain('tarot.newReading');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx --no-coverage
```

Expected: FAIL — `tarot.synthesisTitle` and position labels not present yet.

- [ ] **Step 3: Update `ResultCard` interface to include `healingMessage`**

In `result.tsx`, update the `ResultCard` interface (lines 24-35):

```tsx
interface ResultCard {
  id?: string;
  title?: string;
  name?: string;
  image_url?: string;
  imageUrl?: string;
  reversed?: boolean;
  face_down?: boolean;
  content?: string;
  position?: string;
  healingMessage?: string;
}
```

- [ ] **Step 4: Import `TarotLoadingSpinner`**

Add to the imports block in `result.tsx` (after the `ScreenHeader` import):

```tsx
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';
```

- [ ] **Step 5: Move synthesis section to top of results**

In `result.tsx`, the JSX currently renders in this order inside `<>`:
1. Summary card (`resultSummaryTitle` + summaryText)
2. Flip cards
3. Recommendations
4. Cautions
5. Energy alignment
6. Clarification
7. Interpretation card

Restructure to:

```tsx
{readingData ? (
  <>
    {/* 1. Question label */}
    <Text style={[s.questionMeta, { color: colors.textMuted }]}>
      {readingData.question}
    </Text>

    {/* 2. Synthesis — top of page, shows spinner while loading */}
    <HealingCard variant="elevated" style={s.synthesisCard}>
      <Text style={[s.synthesisLabel, { color: colors.accent }]}>
        {t('tarot.synthesisTitle')}
      </Text>
      {isGuidanceLoading ? (
        <TarotLoadingSpinner />
      ) : (
        <Text style={[s.synthesisText, { color: colors.textSecondary }]}>
          {guidance?.energy_alignment || summaryText}
        </Text>
      )}
    </HealingCard>

    {/* 3. Cards — one section per card with position label */}
    {visibleCards.map((card, idx) => {
      const cardTitle = card.name || card.title || t('tarot.cardRevealed');
      const isReversed = Boolean(card.reversed ?? card.face_down ?? false);
      const cardImage = resolveCardImageUrl(card.image_url || card.imageUrl);
      const positionName = card.position || String(idx + 1);

      return (
        <View key={card.id ?? idx} style={s.cardSection}>
          <Text style={[s.positionLabel, { color: colors.accent }]}>
            {t('tarot.positionLabel', { n: idx + 1, name: positionName })}
          </Text>
          <FlipCard
            style={s.flipCard}
            onFlipComplete={handleCardFlip}
            front={
              <View style={[s.cardFront, { backgroundColor: colors.accentLight }]}>
                <Text style={[s.cardGlyph, { color: colors.accent }]}>✦</Text>
                <Text style={[s.tapHint, { color: colors.accent }]}>{t('tarot.tapToReveal')}</Text>
              </View>
            }
            back={
              <HealingCard style={s.cardBack}>
                {cardImage ? (
                  <Image source={{ uri: cardImage }} style={s.cardImage} resizeMode="cover" />
                ) : null}
                <Text style={[s.cardName, { color: colors.accent }]}>
                  {cardTitle} ({isReversed ? t('tarot.reversed') : t('tarot.upright')})
                </Text>
                {card.content ? (
                  <Text style={[s.cardContent, { color: colors.textSecondary }]}>{card.content}</Text>
                ) : null}
                {card.healingMessage ? (
                  <View style={[s.healingMsgWrap, { backgroundColor: colors.accentSubtle }]}>
                    <Text style={[s.healingMsg, { color: colors.accent }]}>
                      💜 {t('tarot.healingMessageLabel')}: {card.healingMessage}
                    </Text>
                  </View>
                ) : null}
              </HealingCard>
            }
          />
        </View>
      );
    })}

    {/* 4. Recommendations */}
    {(guidance?.recommendations?.length ?? 0) > 0 && (
      <HealingCard style={s.detailCard}>
        <Text style={[s.detailTitle, { color: colors.textPrimary }]}>{t('tarot.recommendations')}</Text>
        {guidance?.recommendations.map((item, index) => (
          <Text key={`rec-${index}`} style={[s.listItem, { color: colors.textSecondary }]}>
            • {item}
          </Text>
        ))}
      </HealingCard>
    )}

    {/* 5. Cautions */}
    {(guidance?.cautions?.length ?? 0) > 0 && (
      <HealingCard style={s.detailCard}>
        <Text style={[s.detailTitle, { color: colors.textPrimary }]}>{t('tarot.cautions')}</Text>
        {guidance?.cautions.map((item, index) => (
          <Text key={`cau-${index}`} style={[s.listItem, { color: colors.textSecondary }]}>
            • {item}
          </Text>
        ))}
      </HealingCard>
    )}

    {/* 6. Clarification — grouped */}
    {(clarifyQuestions.length > 0 || clarifySpreads.length > 0) && (
      <HealingCard style={s.detailCard}>
        <Text style={[s.detailTitle, { color: colors.textPrimary }]}>{t('tarot.askMoreTitle')}</Text>
        {clarifyQuestions.length > 0 && (
          <View style={s.chipWrap}>
            {clarifyQuestions.map((q) => {
              const selected = selectedClarifyQuestion === q;
              return (
                <TouchableOpacity
                  key={q}
                  style={[
                    s.chip,
                    {
                      backgroundColor: selected ? colors.accentLight : colors.cardBg,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedClarifyQuestion(q)}
                  activeOpacity={0.85}
                >
                  <Text style={[s.chipText, { color: colors.textPrimary }]}>{q}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {clarifySpreads.length > 0 && (
          <>
            {clarifySpreads.map((sp) => {
              const selected = sp.id === selectedClarifySpreadId;
              return (
                <TouchableOpacity
                  key={sp.id}
                  style={[
                    s.suggestionCard,
                    {
                      borderColor: selected ? colors.accent : colors.border,
                      backgroundColor: selected ? colors.accentLight : colors.cardBg,
                    },
                  ]}
                  onPress={() => setSelectedClarifySpreadId(sp.id)}
                  activeOpacity={0.86}
                >
                  <Text style={[s.suggestionName, { color: colors.textPrimary }]}>{sp.name}</Text>
                  <Text style={[s.suggestionBody, { color: colors.textSecondary }]}>{sp.description}</Text>
                  {sp.reason ? (
                    <Text style={[s.suggestionReason, { color: colors.textMuted }]}>
                      {t('tarot.spreadReason', { reason: sp.reason })}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
            <HealingButton
              title={t('tarot.askMoreBtn')}
              variant="secondary"
              onPress={() => clarifyMutation.mutate()}
              loading={clarifyMutation.isPending}
            />
          </>
        )}
      </HealingCard>
    )}

    {/* 7. Interpretation */}
    {readingData.reading_text && (
      <HealingCard variant="elevated" style={s.interpretation}>
        <View style={s.interpHeader}>
          <Sparkles size={18} color={colors.accent} />
          <Text style={[s.detailTitle, { color: colors.textPrimary, marginLeft: 8 }]}>
            {t('tarot.interpretation')}
          </Text>
        </View>
        <Text style={[s.interpText, { color: colors.textSecondary }]}>{readingData.reading_text}</Text>
      </HealingCard>
    )}

    {/* 8. Actions — side by side */}
    <View style={s.actionsRow}>
      <HealingButton
        title={t('tarot.share')}
        variant="outline"
        onPress={() => shareMutation.mutate()}
        loading={shareMutation.isPending}
        disabled={!(guidance?.reading_id ?? readingData?.reading_id)}
        style={s.actionBtn}
      />
      <HealingButton
        title={t('tarot.newReading')}
        onPress={() => router.dismissAll()}
        style={s.actionBtn}
      />
    </View>
  </>
) : (
  <HealingCard style={s.errorCard}>
    <Text style={[s.errorText, { color: colors.textMuted }]}>{t('tarot.emptyState')}</Text>
  </HealingCard>
)}
```

- [ ] **Step 6: Update the StyleSheet in `result.tsx`**

Replace `const s = StyleSheet.create({...})` (lines 478-570) with:

```tsx
const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  questionMeta: { fontSize: 12, fontStyle: 'italic', textAlign: 'center', marginBottom: 4 },
  synthesisCard: { gap: 8, marginBottom: 16 },
  synthesisLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  synthesisText: { fontSize: 14, lineHeight: 22, fontStyle: 'italic' },
  cardSection: { marginBottom: 16 },
  positionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 },
  flipCard: { borderRadius: 16, overflow: 'hidden' },
  cardFront: {
    height: 180,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cardGlyph: { fontSize: 40 },
  tapHint: { fontSize: 13, fontWeight: '600' },
  cardBack: { gap: 8 },
  cardImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 6 },
  cardName: { fontSize: 16, fontWeight: '700' },
  cardContent: { fontSize: 14, lineHeight: 22 },
  healingMsgWrap: { borderRadius: 10, padding: 10, marginTop: 6 },
  healingMsg: { fontSize: 12, lineHeight: 18, fontStyle: 'italic' },
  detailCard: { marginBottom: 12, gap: 8 },
  detailTitle: { fontSize: 14, fontWeight: '700' },
  listItem: { fontSize: 14, lineHeight: 21 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { fontSize: 13, lineHeight: 18 },
  suggestionCard: { borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, gap: 3, marginTop: 6 },
  suggestionName: { fontSize: 14, fontWeight: '700' },
  suggestionBody: { fontSize: 13, lineHeight: 18 },
  suggestionReason: { fontSize: 12, lineHeight: 16 },
  interpretation: { marginTop: 4, gap: 8 },
  interpHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  interpText: { fontSize: 14, lineHeight: 22 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 8 },
  actionBtn: { flex: 1 },
  errorCard: { marginTop: 24 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
});
```

- [ ] **Step 7: Run new result tests**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx --no-coverage
```

Expected: PASS — 4 tests passing.

- [ ] **Step 8: Verify existing result flip tests still pass**

```bash
cd mobile && npx jest app/__tests__/tarotResultFlip.test.tsx --no-coverage
```

Expected: PASS — the existing flip card behavior is unchanged.

- [ ] **Step 9: Run full test suite**

```bash
cd mobile && npx jest --no-coverage
```

Expected: All tests pass. Fix any failures before committing.

- [ ] **Step 10: Commit**

```bash
git add mobile/app/tarot/result.tsx mobile/app/__tests__/tarotResultRedesign.test.tsx mobile/components/TarotLoadingSpinner.tsx
git commit -m "feat(tarot): result screen — synthesis first, position labels, 180px cards, grouped clarify, side-by-side actions"
```

---

## Task 8: Final verification

- [ ] **Step 1: Run full test suite one more time**

```bash
cd mobile && npx jest --no-coverage
```

Expected: All tests pass.

- [ ] **Step 2: TypeScript check**

```bash
cd mobile && npx tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat(tarot): mobile web parity — landing, reading, result redesign complete"
```
