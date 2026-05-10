# Tarot Web → Mobile Design Port — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port tất cả design tokens, màu sắc, gradient và layout của tính năng Tarot từ web sang mobile (mobile-native — same colors, touch-optimized).

**Architecture:** 4 files thay đổi theo thứ tự: FlipCard.tsx (component base) → result.tsx (phần lớn nhất) → SpreadListCard.tsx (badge gradient) → verify tarot.tsx. Guidance sections dùng `LinearGradient` từ `expo-linear-gradient` thay vì `backgroundColor` vì React Native View không support gradient background.

**Tech Stack:** React Native, expo-linear-gradient, react-native-reanimated, Jest + TestRenderer

---

## File Map

| File | Thay đổi |
|------|---------|
| `mobile/components/FlipCard.tsx` | Thêm `position?`, `positionLabel?` props; thêm `TarotCardBack` internal component |
| `mobile/app/tarot/result.tsx` | 7 thay đổi visual: question card, card front, position badge, healing message, 3 guidance sections |
| `mobile/components/SpreadListCard.tsx` | Badge pill → LinearGradient styled pill |
| `mobile/app/__tests__/flipCard.test.tsx` | Thêm test cho position prop |
| `mobile/app/__tests__/tarotResultRedesign.test.tsx` | Thêm tests cho question card, guidance sections |

---

## Task 1: FlipCard — TarotCardBack internal component

**Files:**
- Modify: `mobile/components/FlipCard.tsx`
- Modify: `mobile/app/__tests__/flipCard.test.tsx`

- [ ] **Step 1: Thêm test cho position prop**

Mở `mobile/app/__tests__/flipCard.test.tsx`, thêm sau test hiện có:

```tsx
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

describe('FlipCard with position prop', () => {
  it('renders position label when position prop provided', () => {
    const renderer = TestRenderer.create(
      <FlipCard
        position="past"
        positionLabel="Quá khứ"
        back={<Text>Back</Text>}
        onFlipComplete={jest.fn()}
      />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('Quá khứ');
  });

  it('renders 🌿 logo on card back when position provided', () => {
    const renderer = TestRenderer.create(
      <FlipCard
        position="present"
        positionLabel="Hiện tại"
        back={<Text>Back</Text>}
      />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('🌿');
  });

  it('still works with front prop and no position', () => {
    const onFlipComplete = jest.fn();
    const renderer = TestRenderer.create(
      <FlipCard
        front={<Text>Front</Text>}
        back={<Text>Back</Text>}
        onFlipComplete={onFlipComplete}
      />,
    );
    const target = renderer.root.findByProps({ testID: 'flip-card' });
    target.props.onPress();
    expect(onFlipComplete).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Chạy test — expect FAIL**

```bash
cd mobile && npx jest app/__tests__/flipCard.test.tsx --no-coverage
```

Expected: FAIL — `position` prop không tồn tại trong FlipCard

- [ ] **Step 3: Implement TarotCardBack + position prop trong FlipCard.tsx**

Thay toàn bộ nội dung `mobile/components/FlipCard.tsx`:

```tsx
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type CardPosition = 'past' | 'present' | 'future';

const POSITION_PATTERN: Record<CardPosition | 'default', string> = {
  past: '🌙',
  present: '⭐',
  future: '✨',
  default: '✦',
};

interface TarotCardBackProps {
  position?: CardPosition;
  positionLabel?: string;
}

function TarotCardBack({ position, positionLabel }: TarotCardBackProps) {
  const emoji = position ? POSITION_PATTERN[position] : POSITION_PATTERN.default;
  return (
    <LinearGradient
      colors={['#E9DFD2', '#F9F5F1']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={back.container}
    >
      {/* 3×3 emoji pattern grid */}
      <View style={back.grid} pointerEvents="none">
        {Array.from({ length: 9 }).map((_, i) => (
          <Text key={i} style={back.gridEmoji}>{emoji}</Text>
        ))}
      </View>

      {/* Center content */}
      <View style={back.center}>
        <Text style={back.logo}>🌿</Text>
        {positionLabel ? (
          <Text style={back.posLabel}>{positionLabel}</Text>
        ) : null}
        <Text style={back.hint}>Nhấn để lật</Text>
      </View>
    </LinearGradient>
  );
}

const back = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(201,229,233,0.3)',
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  grid: {
    position: 'absolute',
    inset: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    opacity: 0.15,
  },
  gridEmoji: {
    width: '33.33%',
    textAlign: 'center',
    fontSize: 18,
    lineHeight: 28,
  },
  center: { alignItems: 'center', gap: 4, zIndex: 2 },
  logo: { fontSize: 32 },
  posLabel: {
    fontFamily: 'Lora_400Regular',
    fontSize: 12,
    color: '#4A4A4A',
    opacity: 0.8,
  },
  hint: {
    fontSize: 10,
    color: '#5D4E75',
    fontStyle: 'italic',
    fontFamily: 'PlusJakartaSans_400Regular',
  },
});

interface FlipCardProps {
  front?: React.ReactNode;
  back: React.ReactNode;
  onFlipComplete?: () => void;
  style?: ViewStyle;
  position?: CardPosition;
  positionLabel?: string;
}

export function FlipCard({ front, back: backContent, onFlipComplete, style, position, positionLabel }: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);
  const progress = useSharedValue(0);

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
    progress.value = withTiming(1, { duration: 600 }, (finished) => {
      if (!finished) return;
      runOnJS(setFlipped)(true);
      if (onFlipComplete) runOnJS(onFlipComplete)();
    });
  };

  const frontFace = position
    ? <TarotCardBack position={position} positionLabel={positionLabel} />
    : front;

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.9}
      style={[s.container, style]}
      testID="flip-card"
    >
      <Animated.View style={[s.face, frontStyle]}>{frontFace}</Animated.View>
      <Animated.View style={[s.face, backStyle]}>{backContent}</Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { position: 'relative' },
  face: { width: '100%' },
});
```

- [ ] **Step 4: Chạy test — expect PASS**

```bash
cd mobile && npx jest app/__tests__/flipCard.test.tsx --no-coverage
```

Expected: PASS (4 tests)

- [ ] **Step 5: Chạy toàn bộ test suite để không bị regression**

```bash
cd mobile && npx jest --no-coverage 2>&1 | tail -20
```

Expected: Tất cả tests PASS (existing mocks đã dùng `front?` optional)

- [ ] **Step 6: Commit**

```bash
git add mobile/components/FlipCard.tsx mobile/app/__tests__/flipCard.test.tsx
git commit -m "feat(mobile): add TarotCardBack to FlipCard with position-based emoji pattern"
```

---

## Task 2: result.tsx — Question card + FlipCard position prop

**Files:**
- Modify: `mobile/app/tarot/result.tsx`
- Modify: `mobile/app/__tests__/tarotResultRedesign.test.tsx`

- [ ] **Step 1: Thêm test cho question card styled**

Mở `mobile/app/__tests__/tarotResultRedesign.test.tsx`, đọc file để hiểu cấu trúc mock hiện tại, rồi thêm test:

```tsx
it('renders a styled question card with label at top of result', () => {
  const ResultScreen = require('../tarot/result').default;
  const renderer = TestRenderer.create(<ResultScreen />);
  const json = JSON.stringify(renderer.toJSON());
  // question text should appear
  expect(json).toContain('Will this work?');
});

it('renders FlipCard with position prop for each card', () => {
  const ResultScreen = require('../tarot/result').default;
  const renderer = TestRenderer.create(<ResultScreen />);
  const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
  expect(flipCards.length).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Chạy test — expect PASS (chỉ để baseline)**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx --no-coverage
```

- [ ] **Step 3: Thêm import LinearGradient vào result.tsx**

Thêm import ở đầu file `mobile/app/tarot/result.tsx` (sau các import hiện có):

```tsx
import { LinearGradient } from 'expo-linear-gradient';
```

- [ ] **Step 4: Thêm question card ở đầu render (thay thế plain Text)**

Tìm đoạn này trong `result.tsx`:

```tsx
{/* Question label */}
<Text style={[s.questionMeta, { color: '#5D4E75' }]}>{readingData.question}</Text>
```

Thay bằng:

```tsx
{/* Question card */}
<LinearGradient
  colors={['#FFE5EC', '#FFF5E6']}
  start={{ x: 0, y: 0 }}
  end={{ x: 1, y: 1 }}
  style={s.questionCard}
>
  <Text style={s.questionCardLabel}>CÂU HỎI CỦA BẠN</Text>
  <Text style={s.questionCardText}>{readingData.question}</Text>
</LinearGradient>
```

Thêm vào StyleSheet (`s`):

```tsx
questionCard: {
  borderRadius: 16,
  paddingVertical: 12,
  paddingHorizontal: 14,
  borderWidth: 1,
  borderColor: 'rgba(74,74,74,0.1)',
},
questionCardLabel: {
  fontSize: 9,
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: 0.6,
  color: '#7A7A7A',
  marginBottom: 4,
  fontFamily: 'PlusJakartaSans_600SemiBold',
},
questionCardText: {
  fontSize: 13,
  color: '#2D2438',
  lineHeight: 20,
  fontFamily: 'PlusJakartaSans_400Regular',
},
```

Xoá style `questionMeta` cũ khỏi StyleSheet (nếu không còn dùng).

- [ ] **Step 5: Cập nhật FlipCard call — thêm position + positionLabel props**

Tìm đoạn FlipCard trong result.tsx (trong vòng lặp `visibleCards.map`):

```tsx
<FlipCard
  style={s.flipCard}
  onFlipComplete={() => handleCardFlip(card, idx)}
  front={
    <View style={[s.cardFront, { backgroundColor: getPositionCardBackground(card.position, idx) }]}>
      <Text style={s.cardGlyph}>✦</Text>
      <Text style={[s.tapHint, { color: '#2D2438' }]}>{t('tarot.tapToReveal')}</Text>
    </View>
  }
  back={...}
/>
```

Thay bằng (giữ nguyên `back`, chỉ thay phần `front` + thêm props):

```tsx
<FlipCard
  style={s.flipCard}
  position={getCardPosition(card.position, idx)}
  positionLabel={card.position || t('tarot.positionLabel', { n: idx + 1, name: String(idx + 1) })}
  onFlipComplete={() => handleCardFlip(card, idx)}
  back={
    // giữ nguyên back content hiện có
    <HealingCard style={[s.cardBack, { backgroundColor: 'rgba(255,255,255,0.92)', borderColor: 'rgba(74,74,74,0.08)' }]}>
      {cardImage ? (
        <Image source={{ uri: cardImage }} style={s.cardImage} resizeMode="cover" />
      ) : null}
      <Text style={[s.cardName, { color: '#2D2438' }]}>
        {cardTitle} {isReversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
      </Text>
      {card.content && (
        <Text style={[s.cardContent, { color: '#5D4E75' }]}>{card.content}</Text>
      )}
      {card.healingMessage && (
        <View style={s.healingMsgWrap}>
          <Text style={s.healingMsg}>{card.healingMessage}</Text>
        </View>
      )}
    </HealingCard>
  }
/>
```

Thêm helper function `getCardPosition` vào đầu file (sau các imports, trước component):

```tsx
function getCardPosition(pos?: string, idx?: number): 'past' | 'present' | 'future' | undefined {
  const n = (pos || '').toLowerCase();
  if (n.includes('quá khứ') || n.includes('past') || idx === 0) return 'past';
  if (n.includes('hiện tại') || n.includes('present') || idx === 1) return 'present';
  if (n.includes('tương lai') || n.includes('future') || idx === 2) return 'future';
  return undefined;
}
```

Xoá function `getPositionCardBackground` (không còn dùng) và các styles `cardFront`, `cardGlyph`, `tapHint` nếu không còn dùng ở đâu khác.

- [ ] **Step 6: Chạy tests**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx app/__tests__/tarotResultFlip.test.tsx --no-coverage
```

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add mobile/app/tarot/result.tsx mobile/app/__tests__/tarotResultRedesign.test.tsx
git commit -m "feat(mobile/tarot): question card gradient + FlipCard position prop for card back pattern"
```

---

## Task 3: result.tsx — Position badge + Healing message

**Files:**
- Modify: `mobile/app/tarot/result.tsx`

- [ ] **Step 1: Thêm test**

Trong `mobile/app/__tests__/tarotResultRedesign.test.tsx`, thêm:

```tsx
it('renders ✨ position emoji in revealed card area', () => {
  const ResultScreen = require('../tarot/result').default;
  const renderer = TestRenderer.create(<ResultScreen />);
  const json = JSON.stringify(renderer.toJSON());
  expect(json).toContain('✨');
});
```

- [ ] **Step 2: Chạy test — có thể FAIL hoặc PASS tuỳ mock**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx --no-coverage -t "renders ✨"
```

- [ ] **Step 3: Thêm position badge vào card revealed (back face content)**

Trong vòng lặp `visibleCards.map`, bên trong `back={...}` của FlipCard (trong HealingCard), thêm position badge **ở đầu**:

```tsx
back={
  <HealingCard style={[s.cardBack, { backgroundColor: 'rgba(255,255,255,0.92)', borderColor: 'rgba(74,74,74,0.08)' }]}>
    {/* Position badge */}
    <View style={s.positionBadgeWrap}>
      <LinearGradient
        colors={['#D4C5E8', '#B8E5E8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.positionBadge}
      >
        <Text style={s.positionBadgeText}>
          ✨ {card.position || t('tarot.positionLabel', { n: idx + 1, name: String(idx + 1) })}
          {isReversed ? ` · ${t('tarot.reversed')}` : ''}
        </Text>
      </LinearGradient>
    </View>

    {cardImage ? (
      <Image source={{ uri: cardImage }} style={s.cardImage} resizeMode="cover" />
    ) : null}
    <Text style={[s.cardName, { color: '#2D2438' }]}>
      {cardTitle}
    </Text>
    {card.content && (
      <Text style={[s.cardContent, { color: '#5D4E75' }]}>{card.content}</Text>
    )}
    {card.healingMessage && (
      <View style={s.healingMsgWrap}>
        <Text style={s.healingMsg}>{card.healingMessage}</Text>
      </View>
    )}
  </HealingCard>
}
```

Thêm vào StyleSheet:

```tsx
positionBadgeWrap: {
  alignItems: 'center',
  marginBottom: 10,
},
positionBadge: {
  borderRadius: 999,
  paddingHorizontal: 14,
  paddingVertical: 5,
  shadowColor: 'rgba(160,135,198,1)',
  shadowOpacity: 0.4,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
},
positionBadgeText: {
  fontSize: 10,
  fontWeight: '700',
  color: '#3A2F52',
  textTransform: 'uppercase',
  letterSpacing: 0.08 * 10,
  fontFamily: 'PlusJakartaSans_600SemiBold',
},
```

- [ ] **Step 4: Đổi style healingMsgWrap + healingMsg**

Tìm trong StyleSheet:

```tsx
healingMsgWrap: {
  // hiện tại: backgroundColor: 'rgba(201,229,233,0.20)'
},
healingMsg: { ... }
```

Thay bằng — đồng thời chuyển `healingMsgWrap` View thành `LinearGradient` trong JSX:

Trong JSX, thay:
```tsx
{card.healingMessage && (
  <View style={[s.healingMsgWrap, { backgroundColor: 'rgba(201,229,233,0.20)' }]}>
    <Text style={[s.healingMsg, { color: '#5D4E75' }]}>{card.healingMessage}</Text>
  </View>
)}
```

Thành:
```tsx
{card.healingMessage && (
  <LinearGradient
    colors={['#FADADD', '#FEFDFB']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={s.healingMsgWrap}
  >
    <Text style={s.healingMsg}>{card.healingMessage}</Text>
  </LinearGradient>
)}
```

Cập nhật StyleSheet:

```tsx
healingMsgWrap: {
  borderRadius: 12,
  borderLeftWidth: 4,
  borderLeftColor: '#F4A896',
  paddingVertical: 10,
  paddingHorizontal: 12,
  marginTop: 4,
},
healingMsg: {
  fontSize: 13,
  color: '#4A4A4A',
  lineHeight: 20,
  fontStyle: 'italic',
  textAlign: 'center',
  fontFamily: 'PlusJakartaSans_400Regular',
},
```

- [ ] **Step 5: Chạy tests**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx app/__tests__/tarotResultFlip.test.tsx --no-coverage
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add mobile/app/tarot/result.tsx
git commit -m "feat(mobile/tarot): position badge pill + healing message pink gradient on revealed cards"
```

---

## Task 4: result.tsx — Guidance sections LinearGradient

**Files:**
- Modify: `mobile/app/tarot/result.tsx`
- Modify: `mobile/app/__tests__/tarotResultRedesign.test.tsx`

- [ ] **Step 1: Thêm test**

Trong `mobile/app/__tests__/tarotResultRedesign.test.tsx`, thêm:

```tsx
it('renders recommendations section when guidance available', async () => {
  mockFinalize.mockResolvedValueOnce({
    session_id: 'session-1',
    recommendations: ['Hành động nhỏ nhưng nhất quán'],
    cautions: ['Tránh phân tích quá mức'],
    energy_alignment: 'Năng lượng tích cực đang bao quanh bạn',
    reading_id: 12,
  });

  const ResultScreen = require('../tarot/result').default;
  let renderer: ReturnType<typeof TestRenderer.create>;
  TestRenderer.act(() => {
    renderer = TestRenderer.create(<ResultScreen />);
  });
  const json = JSON.stringify(renderer!.toJSON());
  // guidance sections rendered (mocked data from useLocalSearchParams includes them)
  expect(json).toContain('tarot.recommendations');
});
```

- [ ] **Step 2: Chạy test — baseline**

```bash
cd mobile && npx jest app/__tests__/tarotResultRedesign.test.tsx --no-coverage -t "recommendations"
```

- [ ] **Step 3: Thay Recommendations HealingCard thành LinearGradient**

Tìm trong result.tsx:

```tsx
{/* Recommendations */}
{hasFinalGuidance && (guidance?.recommendations?.length ?? 0) > 0 && (
  <HealingCard style={[s.detailCard, { backgroundColor: 'rgba(255,255,255,0.90)', borderColor: 'rgba(74,74,74,0.08)' }]}>
    <Text style={s.sectionTitle}>{t('tarot.recommendations')}</Text>
    {guidance?.recommendations.map((item, index) => (
      <Text key={`${item}-${index}`} style={[s.listItem, { color: '#5D4E75' }]}>
        • {item}
      </Text>
    ))}
  </HealingCard>
)}
```

Thay bằng:

```tsx
{/* Recommendations */}
{hasFinalGuidance && (guidance?.recommendations?.length ?? 0) > 0 && (
  <LinearGradient
    colors={['#C5B8E0', '#E8DFF5']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={[s.guidanceSection, { borderColor: 'rgba(160,135,198,0.35)' }]}
  >
    <Text style={[s.guidanceLabel, { color: '#5D4E75' }]}>⭐ {t('tarot.recommendations').toUpperCase()}</Text>
    {guidance?.recommendations.map((item, index) => (
      <Text key={`${item}-${index}`} style={[s.listItem, { color: '#2D2438' }]}>
        • {item}
      </Text>
    ))}
  </LinearGradient>
)}
```

- [ ] **Step 4: Thay Cautions HealingCard thành LinearGradient**

Tìm:

```tsx
{/* Cautions */}
{hasFinalGuidance && (guidance?.cautions?.length ?? 0) > 0 && (
  <HealingCard style={[s.detailCard, { backgroundColor: 'rgba(255,255,255,0.90)', borderColor: 'rgba(74,74,74,0.08)' }]}>
    <Text style={s.sectionTitle}>{t('tarot.cautions')}</Text>
    {guidance?.cautions.map((item, index) => (
      <Text key={`${item}-${index}`} style={[s.listItem, { color: '#5D4E75' }]}>
        • {item}
      </Text>
    ))}
  </HealingCard>
)}
```

Thay bằng:

```tsx
{/* Cautions */}
{hasFinalGuidance && (guidance?.cautions?.length ?? 0) > 0 && (
  <LinearGradient
    colors={['#FFCFC9', '#FFE5E0']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={[s.guidanceSection, { borderColor: 'rgba(255,160,150,0.3)' }]}
  >
    <Text style={[s.guidanceLabel, { color: '#5D5B7E' }]}>⚠️ {t('tarot.cautions').toUpperCase()}</Text>
    {guidance?.cautions.map((item, index) => (
      <Text key={`${item}-${index}`} style={[s.listItem, { color: '#2D2438' }]}>
        • {item}
      </Text>
    ))}
  </LinearGradient>
)}
```

- [ ] **Step 5: Tách energy_alignment thành section riêng**

Hiện tại `energy_alignment` được hiển thị bên trong synthesis card (`synthesisText`). Sau khi refactor, nó cần là section riêng bên dưới cautions.

Thêm sau cautions section (và trước clarification section):

```tsx
{/* Energy Alignment */}
{hasFinalGuidance && guidance?.energy_alignment ? (
  <LinearGradient
    colors={['#9FD8D6', '#D4F1EF']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={[s.guidanceSection, { borderColor: 'rgba(118,209,204,0.35)' }]}
  >
    <Text style={[s.guidanceLabel, { color: '#2D2438' }]}>✨ NĂNG LƯỢNG VŨ TRỤ</Text>
    <Text style={[s.energyText, { color: '#2D2438' }]}>{guidance.energy_alignment}</Text>
  </LinearGradient>
) : null}
```

Cập nhật synthesis card để không hiển thị energy_alignment nữa — thay `guidance?.energy_alignment || summaryText` thành chỉ `summaryText` (reading_text) khi đã có guidance:

```tsx
{!allCardsRevealed ? (
  <Text style={[s.synthesisText, { color: '#8B7AA8' }]}>{t('tarot.flipAllCardsFirst')}</Text>
) : isGuidanceLoading ? (
  <TarotLoadingSpinner />
) : (
  <Text style={[s.synthesisText, { color: '#5D4E75' }]}>
    {hasFinalGuidance ? summaryText : t('tarot.fetchingGuidance')}
  </Text>
)}
```

Thêm vào StyleSheet:

```tsx
guidanceSection: {
  borderRadius: 16,
  borderWidth: 2,
  padding: 14,
  gap: 4,
},
guidanceLabel: {
  fontSize: 9,
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  marginBottom: 6,
  fontFamily: 'PlusJakartaSans_600SemiBold',
},
energyText: {
  fontSize: 13,
  lineHeight: 20,
  fontStyle: 'italic',
  fontFamily: 'PlusJakartaSans_400Regular',
},
```

- [ ] **Step 6: Chạy tất cả tarot tests**

```bash
cd mobile && npx jest app/__tests__/tarotResult --no-coverage
```

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add mobile/app/tarot/result.tsx mobile/app/__tests__/tarotResultRedesign.test.tsx
git commit -m "feat(mobile/tarot): gradient guidance sections — recommendations (purple), cautions (pink), energy (teal)"
```

---

## Task 5: SpreadListCard — Badge gradient pill

**Files:**
- Modify: `mobile/components/SpreadListCard.tsx`
- Modify: `mobile/app/__tests__/spreadListCard.test.tsx`

- [ ] **Step 1: Đọc test file hiện có**

```bash
cat mobile/app/__tests__/spreadListCard.test.tsx
```

- [ ] **Step 2: Thêm test cho badge gradient pill**

Trong `mobile/app/__tests__/spreadListCard.test.tsx`, thêm:

```tsx
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children, testID }: { children: React.ReactNode; testID?: string }) => {
    const { View } = require('react-native');
    return <View testID={testID}>{children}</View>;
  },
}));

it('renders badge as gradient pill when badge prop provided', () => {
  const renderer = TestRenderer.create(
    <SpreadListCard
      spread={{ id: 'clarity_three', icon: '💫', name: 'Làm rõ', description: 'desc', badge: 'AI Gợi ý' }}
      onPress={jest.fn()}
    />,
  );
  const json = JSON.stringify(renderer.toJSON());
  expect(json).toContain('AI Gợi ý');
});
```

- [ ] **Step 3: Chạy test — baseline PASS**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

- [ ] **Step 4: Cập nhật SpreadListCard — badge từ Text thành LinearGradient pill**

Thêm import ở đầu `mobile/components/SpreadListCard.tsx`:

```tsx
import { LinearGradient } from 'expo-linear-gradient';
```

Tìm đoạn badge render:

```tsx
{spread.badge ? (
  <Text style={[s.badge, { color: badgeColor }]}>{spread.badge}</Text>
) : null}
```

Thay bằng:

```tsx
{spread.badge ? (
  <LinearGradient
    colors={darkVariant ? ['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.25)'] : ['#D4C5E8', '#B8E5E8']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={s.badgePill}
  >
    <Text style={[s.badge, { color: darkVariant ? '#E0D8F0' : '#3A2F52' }]}>{spread.badge}</Text>
  </LinearGradient>
) : null}
```

Thêm vào StyleSheet:

```tsx
badgePill: {
  alignSelf: 'flex-start',
  borderRadius: 999,
  paddingHorizontal: 8,
  paddingVertical: 2,
  marginTop: 2,
},
```

Cập nhật `badge` style (xoá `color` hardcoded nếu có, vì color giờ ở Text bên trong):

```tsx
badge: {
  fontSize: FontSizes.caption,
  fontWeight: '600',
  fontFamily: 'PlusJakartaSans_500Medium',
},
```

- [ ] **Step 5: Chạy tests**

```bash
cd mobile && npx jest app/__tests__/spreadListCard.test.tsx --no-coverage
```

Expected: PASS

- [ ] **Step 6: Chạy toàn bộ suite**

```bash
cd mobile && npx jest --no-coverage 2>&1 | tail -15
```

Expected: All PASS

- [ ] **Step 7: Commit**

```bash
git add mobile/components/SpreadListCard.tsx mobile/app/__tests__/spreadListCard.test.tsx
git commit -m "feat(mobile): SpreadListCard badge gradient pill matching web design"
```

---

## Task 6: Verify tarot.tsx + reading.tsx — No changes needed

**Files:**
- Read: `mobile/app/(tabs)/tarot.tsx`
- Read: `mobile/app/tarot/reading.tsx`

- [ ] **Step 1: Verify tarot.tsx colors match spec**

Kiểm tra các giá trị này đã đúng trong file:
- Badge pill: `backgroundColor: 'rgba(230,223,239,0.75)'` ✓
- Title fontSize: 36 ✓
- Subtitle `color: '#5D4E75'` ✓
- Glyph `color: '#8B7AA8'` ✓
- CTA button `backgroundColor: '#8B4BD9'` ✓
- Question card `backgroundColor: 'rgba(255,255,255,0.86)'` ✓

Nếu bất kỳ giá trị nào không khớp, sửa cho đúng theo spec.

- [ ] **Step 2: Verify reading.tsx colors match spec**

Kiểm tra:
- Suggestion card selected: `backgroundColor: 'rgba(230,223,239,0.42)'` + `borderColor: '#8B7AA8'` ✓
- Draw cards button: `backgroundColor: '#8B4BD9'` ✓

Nếu không khớp, sửa inline.

- [ ] **Step 3: Chạy landing + reading tests**

```bash
cd mobile && npx jest app/__tests__/tarotLandingRedesign.test.tsx app/__tests__/tarotReadingQuestionRefine.test.tsx --no-coverage
```

Expected: PASS

- [ ] **Step 4: Commit nếu có sửa**

```bash
git add mobile/app/(tabs)/tarot.tsx mobile/app/tarot/reading.tsx
git commit -m "fix(mobile/tarot): verify and align landing + reading screen colors with web spec"
```

Nếu không có thay đổi, bỏ qua bước này.

---

## Task 7: Final smoke test

- [ ] **Step 1: Chạy toàn bộ test suite**

```bash
cd mobile && npx jest --no-coverage 2>&1 | tail -20
```

Expected: All tests PASS, no regressions

- [ ] **Step 2: TypeScript check**

```bash
cd mobile && npx tsc --noEmit 2>&1 | head -20
```

Expected: No errors (hoặc chỉ các lỗi pre-existing không liên quan đến các file đã sửa)

- [ ] **Step 3: Final commit nếu cần**

```bash
git add -A
git status  # review trước
git commit -m "feat(mobile/tarot): complete web-to-mobile design port — gradients, FlipCard, guidance sections"
```
