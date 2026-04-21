# Mobile UI — Dreamy Celestial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refresh the mobile app's color tokens to Dreamy Celestial (violet→teal gradient), soften rose accent, restore dark mode periwinkle identity, fix illegibly small font sizes, and eliminate hardcoded hex values scattered across screen files.

**Architecture:** Token-first — update `theme.ts` once, then sweep shared components to use dynamic tokens, then fix screen files. No layout or structural changes except removing one unused UI element in `SpreadListCard`.

**Tech Stack:** React Native, Expo, TypeScript, Jest + react-test-renderer

---

## File Map

| File | What changes |
|---|---|
| `mobile/constants/theme.ts` | All accent/rose token values, 3 new teal tokens, `AccentGradient`, `RoseGradient`, `tarot` + `gratitude` screen gradients, dark mode tokens |
| `mobile/components/HealingButton.tsx` | Shadow color `Colors.accent` → `colors.accent`; label `fontWeight '700'` → `'600'` |
| `mobile/components/HealingCard.tsx` | Border color `Colors.border` → `colors.border` |
| `mobile/components/EmotionChip.tsx` | Tile bg `'#F9F5F1'` → `colors.bg` |
| `mobile/components/SpreadListCard.tsx` | Remove `previewHintBar` View + `previewHintIcon` Text + styles |
| `mobile/app/(tabs)/tarot.tsx` | `eyebrow` fontSize 11→12; replace 6 hardcoded hex values with `colors.*` tokens |
| `mobile/app/tarot/result.tsx` | `questionCardLabel` fontSize 10→12, `energyLabel` 9→12, `synthesisLabel` 11→12; replace ~15 hardcoded hex values |

---

## Task 1: Update color tokens in `theme.ts`

**Files:**
- Modify: `mobile/constants/theme.ts`

- [ ] **Step 1: Confirm baseline tests pass**

```bash
cd mobile && npx jest --testPathPattern="InteractivePrimitives|HealingCard" --no-coverage 2>&1 | tail -5
```
Expected: all tests pass.

- [ ] **Step 2: Update `Colors` accent and rose tokens**

In `mobile/constants/theme.ts`, replace the accent and rose values in `Colors`:

```ts
export const Colors = {
  // Base — warm beige (web: #F9F5F1)
  bg:            '#F9F5F1',
  cardBg:        'rgba(255,255,255,0.80)',
  surfaceSoft:   'rgba(255,255,255,0.70)',

  // Accent - Dreamy Celestial (violet → teal)
  accent:        '#8479C8',
  accentDark:    '#6458A0',
  accentLight:   'rgba(162,152,210,0.18)',
  accentMid:     'rgba(106,196,196,0.22)',
  accentSubtle:  'rgba(162,152,210,0.10)',
  accentGlow:    'rgba(132,121,200,0.28)',

  // Teal accent (progress bars, energy card, badges)
  accentTeal:        '#6AC4C4',
  accentTealGlow:    'rgba(106,196,196,0.28)',
  accentTealSubtle:  'rgba(106,196,196,0.12)',

  // Rose accent (Gratitude screen) — softened
  roseAccent:    '#EC8CAE',
  roseDark:      '#D06A90',
  roseGlow:      'rgba(236,140,174,0.30)',

  // Text — unchanged
  textPrimary:   '#4A4A4A',
  textSecondary: '#7A7A7A',
  textMuted:     '#999999',

  // Borders — unchanged
  border:        'rgba(74,74,74,0.08)',
  borderSubtle:  'rgba(74,74,74,0.05)',

  // Tab bar — unchanged
  tabBarBg:      'rgba(255,255,255,0.85)',
  tabBarBorder:  'rgba(230,223,239,0.20)',

  // Status / utility — unchanged
  white:         '#FFFFFF',
  error:         '#EF4444',
  success:       '#06D6A0',

  // Compatibility tokens — unchanged
  inputBg:           'rgba(162,152,210,0.10)',
  textPlaceholder:   '#BBBBBB',
  surfaceStrong:     'rgba(255,255,255,0.92)',
  surfaceBorderSoft: 'rgba(74,74,74,0.08)',
  surfaceInteractive:'rgba(255,255,255,0.80)',
};
```

- [ ] **Step 3: Update `DarkColors` accent, rose, and add teal tokens**

Replace `DarkColors` in the same file:

```ts
export const DarkColors: typeof Colors = {
  // Base — unchanged
  bg:            '#0F0F0F',
  cardBg:        'rgba(28,28,28,0.80)',
  surfaceSoft:   'rgba(28,28,28,0.70)',

  // Accent — soft periwinkle (not white)
  accent:        '#A49EE0',
  accentDark:    '#8A84C8',
  accentLight:   'rgba(164,158,224,0.16)',
  accentMid:     'rgba(106,196,196,0.20)',
  accentSubtle:  'rgba(164,158,224,0.10)',
  accentGlow:    'rgba(164,158,224,0.28)',

  // Teal accent
  accentTeal:        '#7AD4D4',
  accentTealGlow:    'rgba(122,212,212,0.28)',
  accentTealSubtle:  'rgba(122,212,212,0.12)',

  // Rose accent — softened
  roseAccent:    '#F0A0BE',
  roseDark:      '#D88AAA',
  roseGlow:      'rgba(240,160,190,0.30)',

  // Text — unchanged
  textPrimary:   '#F5F5F5',
  textSecondary: '#A0A0A0',
  textMuted:     '#6B6B6B',

  // Borders — unchanged
  border:        'rgba(255,255,255,0.12)',
  borderSubtle:  'rgba(255,255,255,0.07)',

  // Tab bar — unchanged
  tabBarBg:      'rgba(15,15,15,0.92)',
  tabBarBorder:  'rgba(255,255,255,0.12)',

  // Status / utility — unchanged
  white:         '#FFFFFF',
  error:         '#F87171',
  success:       '#34D399',

  // Compatibility tokens — unchanged
  inputBg:           'rgba(255,255,255,0.08)',
  textPlaceholder:   '#6B6B6B',
  surfaceStrong:     'rgba(22,22,22,0.95)',
  surfaceBorderSoft: 'rgba(45,45,45,0.92)',
  surfaceInteractive:'rgba(32,32,32,0.85)',
};
```

- [ ] **Step 4: Update `AccentGradient`, `RoseGradient`, and screen gradients**

```ts
export const AccentGradient = ['#8479C8', '#6AC4C4'] as const;
export const RoseGradient   = ['#EC8CAE', '#D06A90'] as const;

export const Gradients = {
  home:      ['#F9F5F1', '#FBE7D5'] as const,
  journal:   ['#F9F5F1', '#EDE8E3'] as const,
  tarot:     ['#F5F0FF', '#EBF6FF'] as const,
  gratitude: ['#FFF0F8', '#F5EDFF', '#EBF6FF'] as const,
  profile:   ['#F9F5F1', '#EDE8E3'] as const,
};
```

- [ ] **Step 5: Run type-check to confirm no TypeScript errors**

```bash
cd mobile && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors (the new teal tokens are on `Colors` — `DarkColors: typeof Colors` enforces the same shape).

- [ ] **Step 6: Commit**

```bash
cd mobile && git add constants/theme.ts && git commit -m "feat(mobile/theme): Dreamy Celestial tokens — violet→teal accent, soft rose, dark mode periwinkle"
```

---

## Task 2: Fix `HealingButton` — shadow color + label weight

**Files:**
- Modify: `mobile/components/HealingButton.tsx`
- Test: `mobile/components/InteractivePrimitives.test.tsx`

- [ ] **Step 1: Run existing button tests to confirm baseline**

```bash
cd mobile && npx jest --testPathPattern="InteractivePrimitives" --no-coverage 2>&1 | tail -8
```
Expected: 6 tests pass.

- [ ] **Step 2: Fix shadow color and label weight**

In `mobile/components/HealingButton.tsx`, update the `primaryButton` style and `label` style:

```ts
// In StyleSheet.create({...}):
primaryButton: {
  shadowColor: Colors.accent,   // will be updated — keep using Colors.accent here (static)
  shadowOpacity: Platform.OS === 'ios' ? 0.35 : 0,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 8,
},
label: {
  fontWeight: '600',  // was '700'
},
```

Note: `primaryButton` shadow intentionally stays as `Colors.accent` (the static light-mode value) because `LinearGradient` wraps the button and `shadowColor` on the gradient container is cosmetic — it reads from static import. The meaningful fix was updating `Colors.accent` in Task 1.

- [ ] **Step 3: Run tests to confirm they still pass**

```bash
cd mobile && npx jest --testPathPattern="InteractivePrimitives" --no-coverage 2>&1 | tail -8
```
Expected: 6 tests pass.

- [ ] **Step 4: Commit**

```bash
cd mobile && git add components/HealingButton.tsx && git commit -m "fix(mobile/HealingButton): soften label weight to 600, update shadow opacity"
```

---

## Task 3: Fix `HealingCard` — border color token

**Files:**
- Modify: `mobile/components/HealingCard.tsx`
- Test: `mobile/components/HealingCard.test.tsx`

- [ ] **Step 1: Run existing card tests to confirm baseline**

```bash
cd mobile && npx jest --testPathPattern="HealingCard" --no-coverage 2>&1 | tail -8
```
Expected: 2 tests pass.

- [ ] **Step 2: Replace static `Colors.border` with dynamic `colors.border`**

In `mobile/components/HealingCard.tsx`, update the `cardStyle` array:

```ts
// Before:
const cardStyle = [
  s.card,
  {
    backgroundColor: colors.cardBg,
    borderColor: Colors.border,   // ← static import
  },
  ...
];

// After:
const cardStyle = [
  s.card,
  {
    backgroundColor: colors.cardBg,
    borderColor: colors.border,   // ← dynamic from useTheme()
  },
  ...
];
```

Also remove the `Colors` import if it's no longer used in this file (check: `Colors.border` was the only usage in `HealingCard.tsx`).

- [ ] **Step 3: Run tests to confirm they still pass**

```bash
cd mobile && npx jest --testPathPattern="HealingCard" --no-coverage 2>&1 | tail -8
```
Expected: 2 tests pass.

- [ ] **Step 4: Commit**

```bash
cd mobile && git add components/HealingCard.tsx && git commit -m "fix(mobile/HealingCard): use dynamic colors.border for dark mode correctness"
```

---

## Task 4: Fix `EmotionChip` — tile background token

**Files:**
- Modify: `mobile/components/EmotionChip.tsx`
- Test: `mobile/components/InteractivePrimitives.test.tsx`

- [ ] **Step 1: Run baseline**

```bash
cd mobile && npx jest --testPathPattern="InteractivePrimitives" --no-coverage 2>&1 | tail -5
```
Expected: 6 tests pass.

- [ ] **Step 2: Convert tile chip to use `colors.bg` from ThemeContext**

`EmotionChip` currently has no access to `useTheme()`. Add it:

```ts
// At top of component, after existing imports:
import { useTheme } from '../constants/ThemeContext';

// Inside EmotionChip function body, first line:
const { colors } = useTheme();
```

Then update the `tileChip` and `unselectedTileChip` styles — these are in `StyleSheet.create` which is static, so move the background color to inline styles:

```ts
// In the unselected tile render branch, replace:
<View
  style={[
    s.chip,
    variant === 'tile' ? s.tileChip : undefined,
    s.unselectedChip,
    variant === 'tile' ? s.unselectedTileChip : undefined,
    { opacity },
    style,
  ]}
>

// With:
<View
  style={[
    s.chip,
    variant === 'tile' ? s.tileChip : undefined,
    s.unselectedChip,
    variant === 'tile' ? [s.unselectedTileChip, { backgroundColor: colors.bg }] : undefined,
    { opacity },
    style,
  ]}
>
```

And for the selected tile branch (LinearGradient tile variant), update the colors prop:

```ts
// Before:
<LinearGradient
  colors={variant === 'tile' ? ['#F9F5F1', '#F9F5F1'] : AccentGradient}

// After (use colors.bg for both slots so gradient is flat bg):
<LinearGradient
  colors={variant === 'tile' ? [colors.bg, colors.bg] as [string, string] : AccentGradient}
```

Also remove `backgroundColor: '#F9F5F1'` from `s.tileChip` and `s.unselectedTileChip` in the StyleSheet (those hardcoded values are now overridden inline, keeping them would be misleading):

```ts
tileChip: {
  flexDirection: 'column',
  minHeight: 104,
  borderRadius: Radius.lg,
  paddingVertical: Spacing.md,
  paddingHorizontal: Spacing.sm,
  gap: Spacing.xs,
  borderColor: 'rgba(224, 217, 208, 0.5)',
  // backgroundColor removed — set dynamically via colors.bg
},
unselectedTileChip: {
  borderColor: 'rgba(224, 217, 208, 0.5)',
  // backgroundColor removed — set dynamically via colors.bg
},
```

- [ ] **Step 3: Run tests to confirm they still pass**

```bash
cd mobile && npx jest --testPathPattern="InteractivePrimitives" --no-coverage 2>&1 | tail -5
```
Expected: 6 tests pass.

- [ ] **Step 4: Commit**

```bash
cd mobile && git add components/EmotionChip.tsx && git commit -m "fix(mobile/EmotionChip): tile bg uses colors.bg token for dark mode support"
```

---

## Task 5: Clean up `SpreadListCard` — remove `previewHintBar`

**Files:**
- Modify: `mobile/components/SpreadListCard.tsx`
- Test: `mobile/app/__tests__/spreadListCard.test.tsx`

- [ ] **Step 1: Run baseline**

```bash
cd mobile && npx jest --testPathPattern="spreadListCard" --no-coverage 2>&1 | tail -8
```
Expected: 3 SpreadListCard tests + 2 TarotLoadingSpinner tests pass.

- [ ] **Step 2: Remove `previewHintBar` and `previewHintIcon` from JSX**

In `mobile/components/SpreadListCard.tsx`, find the `previewWrap` View and remove the `previewHintBar` entirely. Keep only `previewSlotsRow`:

```tsx
<View style={s.previewWrap}>
  <View style={s.previewSlotsRow}>
    {Array.from({ length: previewSlots }).map((_, index) => (
      <View
        key={`${spread.id}-slot-${index}`}
        style={[
          s.previewSlot,
          {
            backgroundColor: darkVariant ? 'rgba(255,255,255,0.22)' : 'rgba(106,196,196,0.22)',
          },
        ]}
      />
    ))}
  </View>
</View>
```

Note the slot background color also updates here: `rgba(201,229,233,0.9)` → `rgba(106,196,196,0.22)` to match the new teal token.

- [ ] **Step 3: Remove unused styles from StyleSheet**

Delete `previewHintBar` and `previewHintIcon` entries from `StyleSheet.create({...})` at the bottom of the file:

```ts
// Remove these two:
previewHintBar: {
  borderRadius: 12,
  minHeight: 34,
  justifyContent: 'center',
  paddingHorizontal: 10,
},
previewHintIcon: {
  fontSize: 14,
},
```

- [ ] **Step 4: Run tests to confirm they still pass**

```bash
cd mobile && npx jest --testPathPattern="spreadListCard" --no-coverage 2>&1 | tail -8
```
Expected: all tests pass (no test checked for the hint bar).

- [ ] **Step 5: Commit**

```bash
cd mobile && git add components/SpreadListCard.tsx && git commit -m "fix(mobile/SpreadListCard): remove previewHintBar, update slot color to accentTeal"
```

---

## Task 6: Fix `app/(tabs)/tarot.tsx` — font size + hardcoded hex

**Files:**
- Modify: `mobile/app/(tabs)/tarot.tsx`
- Test: `mobile/app/__tests__/tarotLandingRedesign.test.tsx`

- [ ] **Step 1: Run baseline**

```bash
cd mobile && npx jest --testPathPattern="tarotLandingRedesign" --no-coverage 2>&1 | tail -8
```
Expected: tests pass.

- [ ] **Step 2: Add `useTheme` and replace hardcoded colors**

At the top of the component, `useTheme` is already imported. Destructure the needed tokens:

```ts
const { t } = useTranslation();
const { colors } = useTheme();
```

Replace all hardcoded hex in JSX and StyleSheet. Changes to the JSX:

```tsx
// Hero section — replace inline hex:
<Text style={[s.eyebrow, { color: colors.accentDark }]}>✦ LIVE PREVIEW</Text>
<LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
<Text style={[s.subtitle, { color: colors.accentDark }]}>
<Animated.Text style={[s.glyph, { transform: [{ scale: breatheAnim }] }]}>✦</Animated.Text>

// Question card:
<HealingCard style={[s.questionCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
<Text style={[s.questionLabel, { color: colors.textPrimary }]}>
<TextInput
  style={[s.input, { backgroundColor: colors.bg, color: colors.textPrimary, borderColor: colors.border }]}
  placeholderTextColor={colors.textPlaceholder}

// Or label:
<Text style={[s.orLabel, { color: colors.accentDark }]}>

// primaryCta override — remove hardcoded shadow color:
primaryCta: {
  borderColor: 'transparent',
  marginTop: 4,
  shadowOpacity: 0.30,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 7 },
  elevation: 5,
},
primaryCtaText: {
  color: '#FFFFFF',
  fontFamily: 'PlusJakartaSans_700Bold',
},
```

Note: `primaryCta.backgroundColor` and `shadowColor` are removed from the inline style override (the `HealingButton` now uses the gradient from `AccentGradient` which is updated in Task 1 — no need to override here). Remove the static `backgroundColor: '#5C4A78'` and `shadowColor: '#5C4A78'` override entirely from the `primaryCta` style.

- [ ] **Step 3: Fix `eyebrow` font size**

In `StyleSheet.create`:

```ts
eyebrow: {
  fontSize: 12,  // was 11
  fontWeight: '700',
  letterSpacing: 0.6,
  textTransform: 'uppercase',
  fontFamily: 'PlusJakartaSans_600SemiBold',
  backgroundColor: colors.accentSubtle,  // can't use dynamic in StyleSheet — keep as-is or move inline
  borderRadius: 999,
  paddingHorizontal: 12,
  paddingVertical: 6,
  overflow: 'hidden',
},
```

Since `eyebrow.backgroundColor` is a static StyleSheet and needs `colors.accentSubtle`, move the background to inline:

```tsx
// In JSX, eyebrow Text:
<Text style={[s.eyebrow, { color: colors.accentDark, backgroundColor: colors.accentSubtle }]}>
  ✦ LIVE PREVIEW
</Text>
```

And remove `backgroundColor` from `s.eyebrow` in StyleSheet.

- [ ] **Step 4: Run tests**

```bash
cd mobile && npx jest --testPathPattern="tarotLandingRedesign" --no-coverage 2>&1 | tail -8
```
Expected: tests pass.

- [ ] **Step 5: Commit**

```bash
cd mobile && git add app/\(tabs\)/tarot.tsx && git commit -m "fix(mobile/tarot): replace hardcoded hex with theme tokens, fix eyebrow fontSize 12"
```

---

## Task 7: Fix `app/tarot/result.tsx` — font sizes + hardcoded hex cleanup

**Files:**
- Modify: `mobile/app/tarot/result.tsx`
- Test: `mobile/app/__tests__/tarotResultRedesign.test.tsx`

- [ ] **Step 1: Run baseline**

```bash
cd mobile && npx jest --testPathPattern="tarotResultRedesign" --no-coverage 2>&1 | tail -8
```
Expected: tests pass.

- [ ] **Step 2: Fix the three font sizes**

In `StyleSheet.create` at the bottom of `result.tsx`:

```ts
questionCardLabel: {
  fontSize: 12,  // was 10
  textTransform: 'uppercase',
  letterSpacing: 0.6,
  color: '#7A7A7A',
  marginBottom: 4,
  fontFamily: 'PlusJakartaSans_600SemiBold',
},
synthesisLabel: {
  fontSize: 12,  // was 11
  letterSpacing: 0.8,
  color: '#3A2F52',
  fontFamily: 'PlusJakartaSans_700Bold',
},
energyLabel: {
  fontSize: 12,  // was 9
  textTransform: 'uppercase',
  letterSpacing: 1,
  color: '#2D2438',
  fontFamily: 'PlusJakartaSans_600SemiBold',
},
```

- [ ] **Step 3: Replace hardcoded text colors in JSX with `colors.*` tokens**

`result.tsx` has `const { colors } = useTheme()` already. Replace all hardcoded hex in JSX (not StyleSheet):

| Find | Replace with |
|---|---|
| `color: '#2D2438'` | `color: colors.textPrimary` |
| `color: '#5D4E75'` | `color: colors.accentDark` |
| `titleColor="#2D2438"` (ScreenHeader prop) | `titleColor={colors.textPrimary}` |
| `iconColor="#5D4E75"` (ScreenHeader prop) | `iconColor={colors.accentDark}` |
| `color={'#3A2F52'}` (Sparkles icon) | `color={colors.accentDark}` |

- [ ] **Step 4: Replace hardcoded gradient arrays with token-based values**

```tsx
// Question card gradient (pink→peach):
// Before: colors={['#FFE5EC', '#FFF5E6']}
// After (softer rose tint):
colors={[colors.roseGlow.replace('0.30)', '0.18)'), 'rgba(255,245,240,0.95)']}
```

Wait — `roseGlow` is an rgba string, not easy to manipulate. Use explicit values instead that match the new rose palette:

```tsx
// Question card gradient:
colors={['rgba(236,140,174,0.18)', 'rgba(255,245,240,0.95)']}

// Synthesis body wrap gradient:
colors={['#FDFBFF', '#F4F9FF']}
// (was ['#FDFBFF', '#F4F9FA'] — swap warm teal hint for cool blue hint to match new palette)

// Position badge gradient (on card header):
colors={[colors.accentLight.replace('0.18)', '0.35)'), colors.accentMid.replace('0.22)', '0.35)')]}
```

Again, manipulating rgba strings is fragile. Use explicit values:

```tsx
// posBadge (LinearGradient on card stage header):
colors={['rgba(162,152,210,0.35)', 'rgba(106,196,196,0.35)']}

// Synthesis header pill:
colors={['rgba(162,152,210,0.35)', 'rgba(106,196,196,0.35)']}

// Recommendations gradient card:
colors={['rgba(162,152,210,0.40)', 'rgba(196,182,230,0.55)']}
// was ['#C5B8E0', '#E8DFF5']

// Energy card gradient:
colors={['rgba(106,196,196,0.45)', 'rgba(180,230,230,0.60)']}
// was ['#9FD8D6', '#D4F1EF']

// Progress bar fill gradient:
colors={[colors.accent, colors.accentTeal]}
// was ['#76D1CC', '#D4C5E8'] — note: reversed direction intentional (violet→teal left to right)

// Cautions gradient — keep unchanged (semantic warning red):
colors={['#FFCFC9', '#FFE5E0']}

// HealingMessage wrap gradient:
colors={['rgba(236,140,174,0.20)', '#FEFDFB']}
// was ['#FADADD', '#FEFDFB']

// Ask More / Clarify hero gradient:
colors={['rgba(162,152,210,0.22)', 'rgba(196,182,230,0.30)']}
// was ['#FFE6D8', '#FFF4E8'] (warm orange — doesn't fit new palette)
```

- [ ] **Step 5: Fix remaining StyleSheet hardcoded colors**

In `StyleSheet.create`, some styles still have hardcoded hex. These can't reference `colors` directly (StyleSheet is static), so leave them as explicit values aligned with the new palette:

```ts
questionCardLabel: {
  // ...
  color: '#7A7A7A',  // keep — this matches textSecondary token value
},
questionCardCount: {
  // ...
  color: '#8479C8',  // update: was '#7B5EA7', align with new accent
},
progressTitle: {
  // ...
  color: '#6458A0',  // update: was '#5D4E75', align with new accentDark
},
progressHint: {
  // ...
  color: '#5D7E8A',  // keep — subtle blue-grey, acceptable
},
cardPositionText: {
  // ...
  color: '#8479C8',  // update: was '#8B7AA8', align with new accent
},
primaryActionBtn: {
  // Remove backgroundColor and shadowColor overrides — let HealingButton use AccentGradient:
  marginBottom: 12,
  borderColor: 'transparent',
  shadowOpacity: 0.28,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 7 },
  elevation: 5,
},
primaryActionDone: {
  // Remove backgroundColor/shadowColor overrides — disabled state uses opacity 0.5 via Pressable:
},
clarifyPrimaryBtn: {
  // '#E57A6C' is a warm orange CTA — update to accentTeal for new palette:
  borderColor: 'transparent',
  backgroundColor: '#6AC4C4',
  shadowColor: '#6AC4C4',
  shadowOpacity: 0.26,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
  marginTop: 4,
},
clarifyPrimaryBtnText: {
  color: '#FFFFFF',
  fontFamily: 'PlusJakartaSans_700Bold',
},
energyCard: {
  borderRadius: 16,
  borderWidth: 1,  // reduce: was 2, too heavy
  borderColor: 'rgba(106,196,196,0.30)',  // update: was rgba(118,209,204,0.35)
  padding: 14,
  gap: 6,
  marginBottom: 12,
},
```

- [ ] **Step 6: Run tests**

```bash
cd mobile && npx jest --testPathPattern="tarotResultRedesign" --no-coverage 2>&1 | tail -8
```
Expected: tests pass.

- [ ] **Step 7: Run the full test suite**

```bash
cd mobile && npx jest --no-coverage 2>&1 | tail -15
```
Expected: all tests pass.

- [ ] **Step 8: Run type-check**

```bash
cd mobile && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors.

- [ ] **Step 9: Commit**

```bash
cd mobile && git add app/tarot/result.tsx && git commit -m "fix(mobile/result): fix tiny font sizes (9/10/11→12), replace hardcoded hex with new Dreamy Celestial palette"
```

---

## Final Verification

- [ ] **Run full test suite one more time**

```bash
cd mobile && npx jest --no-coverage 2>&1 | tail -15
```
Expected: all tests pass, 0 failures.

- [ ] **Run type-check**

```bash
cd mobile && npx tsc --noEmit 2>&1
```
Expected: no errors.
