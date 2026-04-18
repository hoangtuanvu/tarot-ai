# Mobile Redesign — Vibrant Light Direction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign all mobile app screens to match the Vibrant Light direction of the web frontend — vibrant purple accent `#9D4EDD`, glassmorphism cards, dark mystical Tarot screen, richer gradients across all screens.

**Architecture:** Token-first — update `theme.ts` and `tailwind.config.js` first so downstream components inherit the new palette automatically; then update shared components (HealingCard, HealingButton, EmotionChip, SpreadListCard, tab bar); finally redesign each screen. No logic changes — UI only.

**Tech Stack:** React Native, Expo Router, expo-linear-gradient (already installed), expo-blur (to install), NativeWind/Tailwind, TypeScript, Jest + react-test-renderer

---

## Files Modified / Created

| File | Action |
|---|---|
| `mobile/constants/theme.ts` | Update color tokens + gradient definitions |
| `mobile/tailwind.config.js` | Add custom color tokens |
| `mobile/components/HealingCard.tsx` | Update default border/shadow to purple tokens |
| `mobile/components/HealingButton.tsx` | Gradient primary button via LinearGradient |
| `mobile/components/EmotionChip.tsx` | Gradient selected state via LinearGradient |
| `mobile/components/SpreadListCard.tsx` | Dark variant via `dark` prop from theme |
| `mobile/app/(tabs)/_layout.tsx` | Glassmorphism tab bar with BlurView + gradient pill |
| `mobile/app/(tabs)/home.tsx` | Full redesign — glass hero, vibrant CTA, blobs |
| `mobile/app/(tabs)/tarot.tsx` | Dark mystical redesign — dark gradient bg, stars, glow |
| `mobile/app/(tabs)/journal.tsx` | Purple glass redesign — gradient chips, glass card |
| `mobile/app/(tabs)/gratitude.tsx` | Rose accent redesign — pink gradient bg and CTA |
| `mobile/app/(tabs)/profile.tsx` | Glass avatar card, grouped settings card |

---

## Task 1: Install expo-blur + Update Theme Tokens

**Files:**
- Modify: `mobile/constants/theme.ts`
- Modify: `mobile/tailwind.config.js`

- [ ] **Step 1: Install expo-blur**

```bash
cd mobile && npx expo install expo-blur
```

Expected: `expo-blur` added to `package.json` dependencies.

- [ ] **Step 2: Update `mobile/constants/theme.ts` — Colors**

Replace the `Colors` object:

```typescript
import { Platform } from 'react-native';

export const Colors = {
  // Backgrounds
  bg: '#F5F3FF',
  cardBg: 'rgba(255,255,255,0.72)',
  inputBg: 'rgba(157,78,221,0.04)',
  subtleBg: '#F0EEFF',

  // Text
  textPrimary: '#2D1B4E',
  textSecondary: '#4A3B6B',
  textTertiary: '#6B5A7E',
  textMuted: '#64748B',
  textPlaceholder: 'rgba(45,27,78,0.35)',

  // Accent — vibrant purple
  accent: '#9D4EDD',
  accentDark: '#7B2CBF',
  accentLight: 'rgba(157,78,221,0.12)',
  accentMid: 'rgba(157,78,221,0.22)',
  accentSubtle: 'rgba(157,78,221,0.06)',
  accentGlow: 'rgba(157,78,221,0.4)',
  gold: '#D4A853',
  goldLight: 'rgba(212, 168, 83, 0.14)',

  // Rose accent (Gratitude screen)
  roseAccent: '#E54F80',
  roseDark: '#C4386A',
  roseGlow: 'rgba(229,79,128,0.35)',

  // Semantic
  error: '#EF4444',
  errorBg: 'rgba(239, 68, 68, 0.06)',
  errorText: '#B91C1C',
  success: '#10B981',
  successBg: 'rgba(16, 185, 129, 0.1)',
  warning: '#F59E0B',
  warningBg: 'rgba(245, 158, 11, 0.1)',

  // Borders
  border: 'rgba(157,78,221,0.15)',
  borderMed: 'rgba(157,78,221,0.25)',

  // Tab bar
  tabBarBg: 'rgba(255,255,255,0.72)',
  tabBarBorder: 'rgba(157,78,221,0.18)',

  // Badge
  badgeRed: '#EF4444',

  // Modal
  modalBg: '#FFFFFF',
  overlay: 'rgba(45, 27, 78, 0.5)',

  // Surface layering
  surfaceSoft: 'rgba(255,255,255,0.65)',
  surfaceStrong: 'rgba(255,255,255,0.88)',
  surfaceBorderSoft: 'rgba(157,78,221,0.18)',
  surfaceInteractive: 'rgba(255,255,255,0.72)',
};
```

- [ ] **Step 3: Update `mobile/constants/theme.ts` — Gradients**

Replace the `Gradients` export:

```typescript
export const Gradients = {
  home:      ['#F5F3FF', '#EEF0FF', '#F0FDFA'] as const,
  journal:   ['#F5F3FF', '#EEF0FF', '#F5FFFE'] as const,
  tarot:     ['#1A0A2E', '#2D1B4E', '#0F3460'] as const,
  gratitude: ['#FFF5F8', '#FFEEF4', '#FFF0FA'] as const,
  profile:   ['#F0EEFF', '#F5F3FF', '#EEF5FF'] as const,
} as const;
```

- [ ] **Step 4: Add `accentGradient` array constant**

After the `Gradients` export, add:

```typescript
export const AccentGradient = ['#9D4EDD', '#7B2CBF'] as const;
export const RoseGradient = ['#E54F80', '#C4386A'] as const;
```

- [ ] **Step 5: Update `mobile/tailwind.config.js`**

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        accent:       '#9D4EDD',
        'accent-dark': '#7B2CBF',
        'bg-base':    '#F5F3FF',
        'text-deep':  '#2D1B4E',
        rose:         '#E54F80',
        'rose-dark':  '#C4386A',
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 6: Run type-check to confirm no errors**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 7: Commit**

```bash
cd mobile && git add constants/theme.ts tailwind.config.js package.json package-lock.json
git commit -m "feat(mobile): install expo-blur and update design tokens to Vibrant Light"
```

---

## Task 2: Update HealingCard

**Files:**
- Modify: `mobile/components/HealingCard.tsx`

- [ ] **Step 1: Update card default styles in `HealingCard.tsx`**

In the card style computation, change the `borderColor` fallback and elevated shadow color:

```typescript
// Replace the cardStyle array inside HealingCard function:
const cardStyle = [
  s.card,
  {
    backgroundColor: colors.cardBg,
    borderColor: colors.border,
  },
  variant === 'elevated'
    ? {
        shadowColor: colors.accent,
        ...Shadows.medium,
      }
    : undefined,
  style,
  contentStyle,
];
```

- [ ] **Step 2: Run existing tests**

```bash
cd mobile && npm test -- --testPathPattern=HealingCard --watchAll=false
```

Expected: all pass (accessibility tests unchanged).

- [ ] **Step 3: Commit**

```bash
git add mobile/components/HealingCard.tsx
git commit -m "feat(mobile): update HealingCard to purple border/shadow tokens"
```

---

## Task 3: Update HealingButton — Gradient Primary

**Files:**
- Modify: `mobile/components/HealingButton.tsx`

- [ ] **Step 1: Update `HealingButton.tsx` to use LinearGradient for primary variant**

```typescript
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../constants/ThemeContext';
import { AccentGradient } from '../constants/theme';
import { FontSizes, Radius, Spacing } from '../constants/theme';

type HealingButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type HealingButtonSize = 'sm' | 'md' | 'lg';

interface HealingButtonProps {
  title: string;
  variant?: HealingButtonVariant;
  size?: HealingButtonSize;
  loading?: boolean;
  disabled?: boolean;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  leftSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  pressableProps?: Omit<PressableProps, 'style' | 'onPress' | 'disabled'>;
}

export function HealingButton({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  leftSlot,
  style,
  textStyle,
  pressableProps,
}: HealingButtonProps) {
  const { colors } = useTheme();
  const isInteractive = typeof onPress === 'function';
  const isDisabled = disabled || loading || !isInteractive;

  const palette = {
    primary: {
      borderColor: 'transparent',
      textColor: '#FFFFFF',
    },
    secondary: {
      backgroundColor: colors.accentLight,
      borderColor: colors.accentMid,
      textColor: colors.accent,
    },
    outline: {
      backgroundColor: 'transparent' as const,
      borderColor: colors.accent,
      textColor: colors.accent,
    },
    ghost: {
      backgroundColor: 'transparent' as const,
      borderColor: 'transparent' as const,
      textColor: colors.textSecondary,
    },
  }[variant];

  const sizeStyles = {
    sm:  { minHeight: 44, paddingHorizontal: Spacing.lg,  labelSize: FontSizes.body },
    md:  { minHeight: 48, paddingHorizontal: Spacing.xl,  labelSize: FontSizes.bodyLg },
    lg:  { minHeight: 54, paddingHorizontal: Spacing.xxl, labelSize: FontSizes.titleSm },
  }[size];

  const inner = loading ? (
    <ActivityIndicator color={palette.textColor} />
  ) : (
    <View style={s.contentRow}>
      {leftSlot}
      <Text style={[s.label, { color: palette.textColor, fontSize: sizeStyles.labelSize }, textStyle]}>
        {title}
      </Text>
    </View>
  );

  if (variant === 'primary') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole={isInteractive ? 'button' : undefined}
        accessibilityState={{ disabled: isDisabled }}
        accessibilityLabel={accessibilityLabel ?? title}
        style={({ pressed }) => [
          pressed && !isDisabled ? s.pressed : undefined,
          { opacity: isDisabled ? 0.5 : 1 },
          style,
        ]}
        {...pressableProps}
      >
        <LinearGradient
          colors={AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            s.button,
            {
              minHeight: sizeStyles.minHeight,
              paddingHorizontal: sizeStyles.paddingHorizontal,
              shadowColor: '#9D4EDD',
              shadowOpacity: 0.4,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            },
          ]}
        >
          {inner}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isInteractive ? 'button' : undefined}
      accessibilityState={{ disabled: isDisabled }}
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: (palette as any).backgroundColor,
          borderColor: palette.borderColor,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          minHeight: sizeStyles.minHeight,
          paddingHorizontal: sizeStyles.paddingHorizontal,
        },
        pressed && !isDisabled ? s.pressed : undefined,
        style,
      ]}
      {...pressableProps}
    >
      {inner}
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontWeight: '700',
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
});
```

- [ ] **Step 2: Run existing tests**

```bash
cd mobile && npm test -- --testPathPattern=InteractivePrimitives --watchAll=false
```

Expected: all pass.

- [ ] **Step 3: Commit**

```bash
git add mobile/components/HealingButton.tsx
git commit -m "feat(mobile): gradient primary button for HealingButton"
```

---

## Task 4: Update EmotionChip — Gradient Selected State

**Files:**
- Modify: `mobile/components/EmotionChip.tsx`

- [ ] **Step 1: Update `EmotionChip.tsx` to use LinearGradient for selected state**

```typescript
import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../constants/ThemeContext';
import { AccentGradient } from '../constants/theme';
import { FontSizes, Radius, Spacing } from '../constants/theme';

interface EmotionChipProps {
  emoji: string;
  label: string;
  selected?: boolean;
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function EmotionChip({
  emoji,
  label,
  selected = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
}: EmotionChipProps) {
  const { colors } = useTheme();
  const isInteractive = typeof onPress === 'function';
  const isDisabled = disabled || !isInteractive;

  const chipBase = [s.chip, style] as const;

  const pressableStyle = ({ pressed }: { pressed: boolean }) => [
    { opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1 },
  ];

  const pressableProps = {
    onPress,
    disabled: isDisabled,
    accessibilityRole: isInteractive ? ('button' as const) : undefined,
    accessibilityState: { disabled: isDisabled, selected },
    accessibilityLabel: accessibilityLabel ?? label,
  };

  if (selected) {
    return (
      <Pressable {...pressableProps} style={pressableStyle}>
        <LinearGradient
          colors={AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={chipBase}
        >
          <Text style={s.emoji}>{emoji}</Text>
          <Text style={[s.label, { color: '#FFFFFF' }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      {...pressableProps}
      style={({ pressed }) => [
        s.chip,
        {
          backgroundColor: colors.accentLight,
          borderColor: colors.accentMid,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={s.emoji}>{emoji}</Text>
      <Text style={[s.label, { color: colors.accentDark }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  emoji: {
    fontSize: FontSizes.body,
  },
  label: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
});
```

- [ ] **Step 2: Run existing tests**

```bash
cd mobile && npm test -- --testPathPattern=InteractivePrimitives --watchAll=false
```

Expected: all pass. The accessibility contract is unchanged — `accessibilityState.selected` still reflects the `selected` prop.

- [ ] **Step 3: Commit**

```bash
git add mobile/components/EmotionChip.tsx
git commit -m "feat(mobile): gradient selected state for EmotionChip"
```

---

## Task 5: Update SpreadListCard — Dark Variant for Tarot Screen

**Files:**
- Modify: `mobile/components/SpreadListCard.tsx`

- [ ] **Step 1: Update `SpreadListCard.tsx` to render dark-glass variant when theme is dark or explicit `dark` prop is set**

The Tarot screen uses a dark background. We pass `darkVariant` prop to render dark glass styling instead of light glass.

```typescript
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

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
  darkVariant?: boolean;
}

export function SpreadListCard({ spread, onPress, darkVariant = false }: SpreadListCardProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  const bg = darkVariant ? 'rgba(255,255,255,0.07)' : colors.surfaceInteractive;
  const borderColor = darkVariant ? 'rgba(199,125,255,0.2)' : colors.surfaceBorderSoft;
  const nameColor = darkVariant ? '#F0E6FF' : colors.textPrimary;
  const descColor = darkVariant ? '#9B8CC4' : colors.textMuted;
  const badgeColor = darkVariant ? '#C77DFF' : colors.accent;
  const iconBg = darkVariant ? 'rgba(157,78,221,0.25)' : colors.accentLight;
  const arrowColor = darkVariant ? '#C77DFF' : colors.accent;

  return (
    <TouchableOpacity
      style={[s.row, { backgroundColor: bg, borderColor }]}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      <View style={[s.iconWrap, { backgroundColor: iconBg }]}>
        <Text style={s.icon}>{spread.icon}</Text>
      </View>
      <View style={s.textWrap}>
        <Text style={[s.name, { color: nameColor }]}>{spread.name}</Text>
        <Text style={[s.desc, { color: descColor }]}>{spread.description}</Text>
        {spread.badge ? (
          <Text style={[s.badge, { color: badgeColor }]}>{spread.badge}</Text>
        ) : null}
      </View>
      <ChevronRight size={16} color={arrowColor} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: { fontSize: FontSizes.titleSm },
  textWrap: { flex: 1, gap: Spacing.xxs },
  name: { fontSize: FontSizes.body, fontWeight: '700', lineHeight: 20 },
  desc: { fontSize: FontSizes.overline, lineHeight: 18 },
  badge: { fontSize: FontSizes.caption, fontWeight: '600', marginTop: Spacing.xxs, opacity: 0.84 },
});
```

- [ ] **Step 2: Run tests**

```bash
cd mobile && npm test -- --testPathPattern=spreadListCard --watchAll=false
```

Expected: all pass.

- [ ] **Step 3: Commit**

```bash
git add mobile/components/SpreadListCard.tsx
git commit -m "feat(mobile): add darkVariant prop to SpreadListCard for Tarot screen"
```

---

## Task 6: Glassmorphism Tab Bar

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Rewrite `_layout.tsx` with BlurView tab bar background and gradient active pill**

```typescript
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../constants/ThemeContext';
import { AccentGradient } from '../../constants/theme';
import { BookOpen, Heart, Home, Sparkles, User, type LucideIcon } from 'lucide-react-native';

function TabIcon({ Icon, focused, isCenter = false }: { Icon: LucideIcon; focused: boolean; isCenter?: boolean }) {
  const { colors } = useTheme();

  if (focused && isCenter) {
    return (
      <LinearGradient
        colors={AccentGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.activePill}
      >
        <Icon size={20} color="#FFFFFF" strokeWidth={2.2} />
      </LinearGradient>
    );
  }

  return (
    <View style={styles.iconWrap}>
      <Icon
        size={24}
        color={focused ? colors.accent : '#94a3b8'}
        strokeWidth={focused ? 2.2 : 1.6}
        opacity={focused ? 1 : 0.45}
      />
    </View>
  );
}

function TabBarBackground() {
  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={80}
        tint="light"
        style={[StyleSheet.absoluteFill, styles.blurBorder]}
      />
    );
  }
  return <View style={[StyleSheet.absoluteFill, styles.androidBg]} />;
}

function EnhancedTabButton({ children, onPress, ...rest }: any) {
  const handlePress = (e: any) => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      Haptics.selectionAsync();
    }
    onPress?.(e);
  };
  return (
    <TouchableOpacity {...rest} onPress={handlePress} activeOpacity={0.7}>
      {children}
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: '#94a3b8',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: -2 },
        tabBarBackground: () => <TabBarBackground />,
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 1,
          borderColor: 'rgba(157,78,221,0.18)',
          height: Platform.OS === 'ios' ? 82 : 72,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          position: 'absolute',
          shadowColor: '#9D4EDD',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.12,
          shadowRadius: 12,
          elevation: 8,
        },
        tabBarItemStyle: { paddingTop: 4 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Home} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: t('tabs.journal'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={BookOpen} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="tarot"
        options={{
          title: t('tabs.tarot'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Sparkles} focused={focused} isCenter />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="gratitude"
        options={{
          title: t('tabs.gratitude'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Heart} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={User} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen name="reflect" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
  },
  activePill: {
    width: 52,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#9D4EDD',
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  blurBorder: {
    borderTopWidth: 1,
    borderColor: 'rgba(157,78,221,0.18)',
  },
  androidBg: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopWidth: 1,
    borderColor: 'rgba(157,78,221,0.18)',
  },
});
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add mobile/app/\(tabs\)/_layout.tsx
git commit -m "feat(mobile): glassmorphism tab bar with gradient Tarot pill"
```

---

## Task 7: Home Screen Redesign

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`

- [ ] **Step 1: Replace gradient, add blobs, update hero card**

Replace the entire `home.tsx` content:

```typescript
import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, Pressable, Alert, Dimensions, Platform, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import {
  ArrowRight,
  CheckCircle,
  MessageCircle,
  Shield,
  Sparkles,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
import { AccentGradient, Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useJourneyStore } from '../../store/journeyStore';
import { feedbackApi } from '../../services/api';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function isJestRuntime(): boolean {
  const env = (process as unknown as { env?: Record<string, string | undefined> }).env;
  const runtime = globalThis as { jest?: unknown };
  return Boolean(runtime.jest || env?.JEST_WORKER_ID || env?.NODE_ENV === 'test');
}

const BRAND_LOGO = require('../../assets/icon.png');

type JourneyActionId = 'feel' | 'heal' | 'reflect';

interface JourneyAction {
  id: JourneyActionId;
  title: string;
  label: string;
  route: '/(tabs)/journal' | '/(tabs)/tarot' | '/(tabs)/gratitude';
  gradient: readonly [string, string, ...string[]];
  emoji?: string;
  icon?: LucideIcon;
  iconTint?: string;
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);
  const { completedSteps, markComplete, loadJourney } = useJourneyStore();

  useEffect(() => {
    if (isJestRuntime()) return;
    loadJourney();
  }, []);

  const breatheAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (isJestRuntime()) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.15, duration: 1800, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const journeyActions: JourneyAction[] = [
    {
      id: 'feel',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      route: '/(tabs)/journal',
      gradient: ['rgba(255,255,255,0.65)', 'rgba(255,255,255,0.65)'] as const,
      emoji: '💭',
    },
    {
      id: 'heal',
      title: t('home.journeyActions.reflect.title'),
      label: t('home.journeyActions.reflect.label'),
      route: '/(tabs)/tarot',
      gradient: ['rgba(157,78,221,0.12)', 'rgba(6,214,160,0.08)'] as const,
      emoji: '🔮',
    },
    {
      id: 'reflect',
      title: t('home.journeyActions.gratitude.title'),
      label: t('home.journeyActions.gratitude.label'),
      route: '/(tabs)/gratitude',
      gradient: ['rgba(255,245,248,0.8)', 'rgba(255,238,244,0.8)'] as const,
      emoji: '💝',
    },
  ];

  const handleActionPress = (action: (typeof journeyActions)[number]) => {
    markComplete(action.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(action.route);
  };

  const handleFeedbackPress = async () => {
    const { width, height } = Dimensions.get('window');
    try {
      await feedbackApi.submit({
        type: 'general',
        message: t('home.feedbackDefaultMessage'),
        context: {
          screen: 'home',
          action: 'quick_feedback_tap',
          timestamp: new Date().toISOString(),
          userAgent: `mobile/${Platform.OS}`,
          viewport: `${Math.round(width)}x${Math.round(height)}`,
        },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert(t('common.error'), t('home.feedbackSubmitError'));
    }
  };

  return (
    <GradientScreen colors={Gradients.home}>
      {/* Decorative blobs */}
      <View style={s.blobTopRight} pointerEvents="none" />
      <View style={s.blobBottomLeft} pointerEvents="none" />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.greeting, { color: colors.textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        {/* Hero Card */}
        <HealingCard variant="elevated" style={s.heroCard}>
          {/* Trust badge */}
          <View style={s.badgePill}>
            <Sparkles size={12} color={colors.accent} />
            <Text style={[s.badgeText, { color: colors.accent }]}>{t('home.introEyebrow')}</Text>
          </View>

          <View style={s.heroTop}>
            <Animated.View style={[s.brandHalo, { transform: [{ scale: breatheAnim }] }]}>
              <LinearGradient
                colors={['rgba(157,78,221,0.15)', 'rgba(6,214,160,0.1)']}
                style={s.brandHaloGradient}
              >
                <Image source={BRAND_LOGO} style={s.brandLogo} resizeMode="contain" />
              </LinearGradient>
            </Animated.View>

            <View style={s.heroCopy}>
              <LoraText weight="700" style={[s.brandTitle, { color: colors.textPrimary }]}>
                Healinglinh.life
              </LoraText>
              <Text style={[s.brandTagline, { color: colors.textMuted }]}>{t('home.brandTagline')}</Text>
              <LoraText style={[s.heroTitle, { color: colors.textPrimary }]}>{t('home.introTitle')}</LoraText>
              <Text style={[s.heroBody, { color: colors.textMuted }]}>{t('home.introBody')}</Text>
            </View>
          </View>

          {/* CTA */}
          <Pressable
            onPress={() => router.push('/(tabs)/tarot')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('home.heroCta')}
            style={({ pressed }) => [pressed ? s.heroCtaPressed : undefined]}
          >
            <LinearGradient
              colors={AccentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.heroCta}
            >
              <Sparkles size={18} color="#FFFFFF" />
              <Text style={s.heroCtaText}>{t('home.heroCta')}</Text>
              <ArrowRight size={17} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>

          {/* Meta pills */}
          <View style={s.heroMetaRow}>
            <View style={[s.metaPill, { borderColor: colors.border }]}>
              <CheckCircle size={13} color={colors.success} />
              <Text style={[s.metaText, { color: colors.textMuted }]}>{t('home.heroMetaFree')}</Text>
            </View>
            <View style={[s.metaPill, { borderColor: colors.border }]}>
              <Shield size={13} color={colors.accent} />
              <Text style={[s.metaText, { color: colors.textMuted }]}>{t('home.heroMetaPrivate')}</Text>
            </View>
          </View>
        </HealingCard>

        {/* Section heading */}
        <View style={s.headerBlock}>
          <LoraText weight="600" style={[s.sectionTitle, { color: colors.textPrimary }]}>
            {t('home.todayJourneyTitle')}
          </LoraText>
          <Text style={[s.sectionSubtitle, { color: colors.textMuted }]}>
            {t('home.todayJourneySubtitle')}
          </Text>
        </View>

        {/* Journey actions */}
        <View style={s.actionsWrap}>
          {journeyActions.map((action) => {
            const done = completedSteps[action.id];
            return (
              <Pressable
                key={action.id}
                onPress={() => handleActionPress(action)}
                accessibilityLabel={action.title}
                style={({ pressed }) => [pressed ? s.pressed : undefined]}
              >
                <LinearGradient
                  colors={action.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[s.actionCard, { borderColor: colors.border }]}
                >
                  <View style={s.actionRow}>
                    <View style={s.actionLead}>
                      <View style={s.actionIconWrap}>
                        <Text style={s.actionEmoji}>{action.emoji}</Text>
                      </View>
                      <View style={s.textWrap}>
                        <Text style={[s.actionTitle, { color: colors.textPrimary }]}>{action.title}</Text>
                        <Text style={[s.actionLabel, { color: colors.textMuted }]}>{action.label}</Text>
                      </View>
                    </View>
                    {done ? (
                      <CheckCircle size={20} color="#10B981" />
                    ) : (
                      <ArrowRight size={20} color={colors.accent} />
                    )}
                  </View>
                  {done && (
                    <Text style={[s.doneLabel, { color: '#10B981' }]}>{t('home.done')}</Text>
                  )}
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>

        {/* Healing reads */}
        <View style={s.sectionRow}>
          <LoraText weight="600" style={[s.sectionTitle, { color: colors.textPrimary }]}>
            {t('home.healingReads')}
          </LoraText>
          <Pressable onPress={() => router.push('/articles')} hitSlop={10} accessibilityRole="button">
            <Text style={[s.seeAll, { color: colors.accent }]}>{t('home.seeAll')}</Text>
          </Pressable>
        </View>

        <HealingArticlesStrip onPress={(id) => router.push(`/articles/${id}`)} />

        {/* Feedback */}
        <HealingCard variant="elevated" accessibilityLabel={t('home.feedbackTitle')} onPress={handleFeedbackPress} style={s.feedbackCard}>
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
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 16 },
  // Decorative blobs
  blobTopRight: {
    position: 'absolute', top: -30, right: -20,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(157,78,221,0.08)',
    // blur simulated via large border radius + low opacity
  },
  blobBottomLeft: {
    position: 'absolute', bottom: 120, left: -20,
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(6,214,160,0.06)',
  },
  greeting: { fontSize: 14, marginBottom: 4 },
  heroCard: { gap: 14, padding: 18 },
  badgePill: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: 'rgba(157,78,221,0.08)',
    borderWidth: 1, borderColor: 'rgba(157,78,221,0.2)',
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandHalo: { width: 76, height: 76, borderRadius: 38 },
  brandHaloGradient: {
    width: 76, height: 76, borderRadius: 38,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.82)',
    shadowColor: '#9D4EDD', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  brandLogo: { width: 68, height: 68, borderRadius: 34 },
  heroCopy: { flex: 1, gap: 2 },
  brandTitle: { fontSize: 22, lineHeight: 28 },
  brandTagline: { fontSize: 12, marginBottom: 4 },
  heroTitle: { fontSize: 18, lineHeight: 25 },
  heroBody: { fontSize: 13, lineHeight: 20 },
  heroCta: {
    minHeight: 48, borderRadius: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14,
    shadowColor: '#9D4EDD', shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  heroCtaPressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  heroCtaText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  heroMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metaPill: {
    minHeight: 34, borderRadius: 999, borderWidth: 1,
    paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 5,
  },
  metaText: { fontSize: 11, fontWeight: '500' },
  headerBlock: { gap: 4 },
  sectionTitle: { fontSize: 20 },
  sectionSubtitle: { fontSize: 14, lineHeight: 20 },
  actionsWrap: { gap: 12 },
  actionCard: {
    borderRadius: 14, borderWidth: 1, padding: 14,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionLead: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  actionIconWrap: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  actionEmoji: { fontSize: 24 },
  textWrap: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600' },
  actionLabel: { fontSize: 13, marginTop: 2 },
  doneLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { fontSize: 13, fontWeight: '600' },
  feedbackCard: { marginTop: 4 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  feedbackText: { flex: 1, gap: 2 },
  feedbackTitle: { fontSize: 15 },
  feedbackSubtitle: { fontSize: 12, lineHeight: 18 },
});
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add mobile/app/\(tabs\)/home.tsx
git commit -m "feat(mobile): redesign Home screen — Vibrant Light, glass hero, gradient CTA"
```

---

## Task 8: Tarot Screen Redesign

**Files:**
- Modify: `mobile/app/(tabs)/tarot.tsx`

- [ ] **Step 1: Replace tarot.tsx with dark mystical design**

```typescript
import React from 'react';
import { Animated, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { SpreadListCard, type Spread } from '../../components/SpreadListCard';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';

function isJestRuntime(): boolean {
  const env = (process as unknown as { env?: Record<string, string | undefined> }).env;
  const runtime = globalThis as { jest?: unknown };
  return Boolean(runtime.jest || env?.JEST_WORKER_ID || env?.NODE_ENV === 'test');
}

const SPREADS: Spread[] = [
  { id: 'single',        icon: '🌙', name: 'tarot.single',       description: 'tarot.singleDesc' },
  { id: 'three_card',    icon: '⚡', name: 'tarot.threeCard',     description: 'tarot.threeCardDesc' },
  { id: 'five_card',     icon: '🌟', name: 'tarot.fiveCard',      description: 'tarot.fiveCardDesc' },
  { id: 'clarity_three', icon: '💫', name: 'tarot.clarityThree',  description: 'tarot.clarityThreeDesc', badge: 'tarot.clarificationSpreadLabel' },
  { id: 'action_three',  icon: '🎯', name: 'tarot.actionThree',   description: 'tarot.actionThreeDesc' },
];

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const breatheAnim = React.useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    if (isJestRuntime()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const [question, setQuestion] = React.useState('');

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
      {/* Star dots */}
      <View style={s.star1} pointerEvents="none" />
      <View style={s.star2} pointerEvents="none" />
      <View style={s.star3} pointerEvents="none" />
      <View style={s.star4} pointerEvents="none" />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <Text style={s.eyebrow}>✦ T A R O T ✦</Text>
          <Animated.Text style={[s.glyph, { transform: [{ scale: breatheAnim }] }]}>
            🔮
          </Animated.Text>
          <LoraText weight="600" style={s.title}>
            {t('tarot.title')}
          </LoraText>
          <Text style={s.subtitle}>
            {t('tarot.readingIntro')}
          </Text>
        </View>

        {/* Question input — dark glass */}
        <View style={s.questionCard}>
          <Text style={s.questionLabel}>{t('tarot.askQuestion')}</Text>
          <TextInput
            style={s.input}
            placeholder={t('tarot.questionPlaceholderLanding')}
            placeholderTextColor="rgba(240,230,255,0.35)"
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
          <HealingButton
            title={t('tarot.suggestSpreadsBtn')}
            variant="primary"
            onPress={handleSuggestPress}
            disabled={!question.trim()}
          />
        </View>

        {/* Divider */}
        <Text style={s.orLabel}>{t('tarot.orChooseSpread')}</Text>

        {/* Spreads list */}
        <View style={s.spreadList}>
          {SPREADS.map((spread) => (
            <SpreadListCard
              key={spread.id}
              darkVariant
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
  // Stars
  star1: { position: 'absolute', top: 18, left: '22%', width: 3, height: 3, borderRadius: 1.5, backgroundColor: 'rgba(255,255,255,0.55)' },
  star2: { position: 'absolute', top: 32, left: '62%', width: 2, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.4)' },
  star3: { position: 'absolute', top: 20, right: '14%', width: 2, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.5)' },
  star4: { position: 'absolute', top: 50, left: '8%',  width: 2, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  // Hero
  hero: { alignItems: 'center', gap: 8, paddingBottom: 4 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 4, color: '#C77DFF', textTransform: 'uppercase' },
  glyph: {
    fontSize: 48,
    textShadowColor: 'rgba(157,78,221,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  title: { fontSize: 22, textAlign: 'center', color: '#F0E6FF' },
  subtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 16, color: '#9B8CC4' },
  // Question card
  questionCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(199,125,255,0.25)',
    padding: 14,
    gap: 10,
  },
  questionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: '#C77DFF', textTransform: 'uppercase' },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(199,125,255,0.2)',
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    lineHeight: 20,
    color: '#F0E6FF',
  },
  orLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center', letterSpacing: 1, color: 'rgba(155,140,196,0.7)' },
  spreadList: { gap: 10 },
});
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add mobile/app/\(tabs\)/tarot.tsx
git commit -m "feat(mobile): dark mystical Tarot screen redesign"
```

---

## Task 9: Journal Screen Redesign

**Files:**
- Modify: `mobile/app/(tabs)/journal.tsx`

- [ ] **Step 1: Update gradient, eyebrow, card styles in journal.tsx**

Find and replace the `return` block JSX inside `JournalScreen`. The logic (query, mutation, state) stays unchanged. Only the JSX/styles change.

Replace the entire `return (` block and the `const s = StyleSheet.create({...})` at the bottom of the file with:

```typescript
  return (
    <GradientScreen colors={Gradients.journal}>
      {/* Purple blob */}
      <View style={s.blobTopRight} pointerEvents="none" />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.kav}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={s.eyebrow}>✦ NHẬT KÝ ✦</Text>
          <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
            {t('journal.title')}
          </LoraText>

          {/* Emotion chips */}
          <View style={s.chipsWrap}>
            {JOURNAL_EMOTIONS.map((opt) => (
              <EmotionChip
                key={opt.key}
                emoji={opt.emoji}
                label={t(opt.labelKey)}
                selected={selectedEmotionKey === opt.key}
                onPress={() => {
                  setSelectedEmotionKey(opt.key);
                  setSelectedEmoji(opt.emoji);
                }}
              />
            ))}
          </View>

          {/* Input card */}
          <HealingCard variant="elevated" style={s.inputCard}>
            <Text style={[s.inputLabel, { color: colors.accent }]}>{t('journal.noteLabel')}</Text>
            <TextInput
              style={[s.input, { color: colors.textPrimary }]}
              placeholder={t('journal.notePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <HealingButton
              title={t('journal.saveButton')}
              onPress={() => {
                if (!selectedEmotionKey) return;
                createMutation.mutate({
                  emoji: selectedEmoji,
                  emotion_label: selectedEmotionKey,
                  note: note.trim() || undefined,
                });
              }}
              loading={createMutation.isPending}
              disabled={createMutation.isPending}
            />
            {createMutation.isError && (
              <Text style={[s.errorText, { color: colors.error }]}>
                {getErrorMessage(createMutation.error, t('journal.saveError'))}
              </Text>
            )}
          </HealingCard>

          {/* History */}
          {listQuery.isLoading && <ActivityIndicator color={colors.accent} />}
          {listQuery.data?.entries && listQuery.data.entries.length > 0 && (
            <>
              <LoraText weight="600" style={[s.historyTitle, { color: colors.textPrimary }]}>
                {t('journal.historyTitle')}
              </LoraText>
              {listQuery.data.entries.map((entry) => (
                <HealingCard key={entry.id} style={s.entryCard}>
                  <View style={s.entryRow}>
                    <View style={[s.emojiWrap, { backgroundColor: colors.accentLight }]}>
                      <Text style={s.entryEmoji}>{entry.emoji}</Text>
                    </View>
                    <View style={s.entryMeta}>
                      <Text style={[s.entryLabel, { color: colors.textPrimary }]}>
                        {localizeEmotionLabel(entry.emotion_label, t)}
                      </Text>
                      <Text style={[s.entryDate, { color: colors.textMuted }]}>
                        {formatDate(entry.timestamp, i18n.language)}
                      </Text>
                    </View>
                  </View>
                  {entry.note ? (
                    <Text style={[s.entryNote, { color: colors.textSecondary }]}>{entry.note}</Text>
                  ) : null}
                </HealingCard>
              ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  kav: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 14 },
  blobTopRight: {
    position: 'absolute', top: -20, right: -10,
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(157,78,221,0.07)',
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 3, color: '#9D4EDD', textTransform: 'uppercase', textAlign: 'center' },
  title: { fontSize: 22, textAlign: 'center', marginBottom: 4 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inputCard: { gap: 10 },
  inputLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  input: {
    backgroundColor: 'rgba(157,78,221,0.04)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(157,78,221,0.12)',
    padding: 12,
    fontSize: 14,
    minHeight: 90,
    lineHeight: 20,
  },
  errorText: { fontSize: 12 },
  historyTitle: { fontSize: 18, marginTop: 4 },
  entryCard: { gap: 6 },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emojiWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  entryEmoji: { fontSize: 20 },
  entryMeta: { flex: 1 },
  entryLabel: { fontSize: 14, fontWeight: '600' },
  entryDate: { fontSize: 12, marginTop: 1 },
  entryNote: { fontSize: 13, lineHeight: 19, fontStyle: 'italic' },
});
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add mobile/app/\(tabs\)/journal.tsx
git commit -m "feat(mobile): Journal screen redesign — purple glass, gradient chips"
```

---

## Task 10: Gratitude Screen Redesign

**Files:**
- Modify: `mobile/app/(tabs)/gratitude.tsx`

- [ ] **Step 1: Update gradient and visual styles in gratitude.tsx**

The logic (query, mutation, state) stays unchanged. Replace the `return (` block and `const s = StyleSheet.create` at the bottom with:

```typescript
  const roseAccent = colors.roseAccent;
  const roseDark = colors.roseDark;

  return (
    <GradientScreen colors={Gradients.gratitude}>
      {/* Rose blob */}
      <View style={s.blobTopRight} pointerEvents="none" />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.kav}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[s.eyebrow, { color: roseAccent }]}>✦ BIẾT ƠN ✦</Text>

          {/* Hero glyph */}
          <View style={s.heroCenter}>
            <Text style={s.glyph}>💝</Text>
            <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
              {t('gratitude.title')}
            </LoraText>
          </View>

          {/* Emoji row */}
          <View style={s.emojiRow}>
            {GRATITUDE_EMOJIS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => setSelectedEmoji(emoji)}
                style={[
                  s.emojiBtn,
                  selectedEmoji === emoji && { backgroundColor: 'rgba(229,79,128,0.15)', borderColor: 'rgba(229,79,128,0.4)' },
                ]}
              >
                <Text style={s.emojiText}>{emoji}</Text>
              </Pressable>
            ))}
          </View>

          {/* Input card */}
          <HealingCard variant="elevated" style={[s.inputCard, { borderColor: 'rgba(229,79,128,0.18)' }]}>
            <TextInput
              style={[s.mainInput, { color: colors.textPrimary }]}
              placeholder={t('gratitude.mainPlaceholder')}
              placeholderTextColor="rgba(45,27,78,0.35)"
              value={gratitudeText}
              onChangeText={setGratitudeText}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <TextInput
              style={[s.noteInput, { color: colors.textSecondary }]}
              placeholder={t('gratitude.notePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              value={note}
              onChangeText={setNote}
            />
            <Pressable
              onPress={() => {
                if (!gratitudeText.trim()) return;
                createMutation.mutate({
                  emoji: selectedEmoji,
                  gratitude_text: gratitudeText.trim(),
                  note: note.trim() || undefined,
                });
              }}
              disabled={createMutation.isPending || !gratitudeText.trim()}
              style={({ pressed }) => [pressed ? { opacity: 0.85 } : undefined]}
            >
              <LinearGradient
                colors={[roseAccent, roseDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[s.saveBtn, (createMutation.isPending || !gratitudeText.trim()) && { opacity: 0.5 }]}
              >
                <Text style={s.saveBtnText}>{t('gratitude.saveButton')}</Text>
              </LinearGradient>
            </Pressable>
            {createMutation.isError && (
              <Text style={[s.errorText, { color: colors.error }]}>
                {getErrorMessage(createMutation.error, t('gratitude.saveError'))}
              </Text>
            )}
          </HealingCard>

          {/* History */}
          {listQuery.isLoading && <ActivityIndicator color={roseAccent} />}
          {listQuery.data?.entries && listQuery.data.entries.length > 0 && (
            <>
              <LoraText weight="600" style={[s.historyTitle, { color: colors.textPrimary }]}>
                {t('gratitude.historyTitle')}
              </LoraText>
              {listQuery.data.entries.map((entry) => (
                <HealingCard key={entry.id} style={[s.entryCard, { borderColor: 'rgba(229,79,128,0.1)' }]}>
                  <View style={s.entryRow}>
                    <Text style={s.entryEmoji}>{entry.emoji}</Text>
                    <Text style={[s.entryDate, { color: colors.textMuted }]}>
                      {formatDate(entry.timestamp, i18n.language)}
                    </Text>
                  </View>
                  <Text style={[s.entryText, { color: colors.textPrimary }]}>{entry.gratitude_text}</Text>
                  {entry.note ? (
                    <Text style={[s.entryNote, { color: colors.textMuted }]}>{entry.note}</Text>
                  ) : null}
                </HealingCard>
              ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  kav: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 14 },
  blobTopRight: {
    position: 'absolute', top: -15, right: -10,
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: 'rgba(229,79,128,0.08)',
  },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center' },
  heroCenter: { alignItems: 'center', gap: 8 },
  glyph: {
    fontSize: 44,
    textShadowColor: 'rgba(229,79,128,0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  title: { fontSize: 22, textAlign: 'center' },
  emojiRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  emojiBtn: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderWidth: 1, borderColor: 'rgba(229,79,128,0.15)',
  },
  emojiText: { fontSize: 22 },
  inputCard: { gap: 10 },
  mainInput: {
    backgroundColor: 'rgba(229,79,128,0.04)',
    borderRadius: 10, borderWidth: 1,
    borderColor: 'rgba(229,79,128,0.12)',
    padding: 12, fontSize: 15, minHeight: 80, lineHeight: 22,
  },
  noteInput: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 10, borderWidth: 1,
    borderColor: 'rgba(229,79,128,0.1)',
    padding: 12, fontSize: 13,
  },
  saveBtn: {
    minHeight: 48, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E54F80', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  errorText: { fontSize: 12 },
  historyTitle: { fontSize: 18 },
  entryCard: { gap: 6 },
  entryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  entryEmoji: { fontSize: 22 },
  entryDate: { fontSize: 12 },
  entryText: { fontSize: 14, lineHeight: 21, fontStyle: 'italic' },
  entryNote: { fontSize: 12, lineHeight: 18 },
});
```

Also add at the top of the file (after existing imports):
```typescript
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable } from 'react-native';
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add mobile/app/\(tabs\)/gratitude.tsx
git commit -m "feat(mobile): Gratitude screen redesign — rose accent, gradient save button"
```

---

## Task 11: Profile Screen Redesign

**Files:**
- Modify: `mobile/app/(tabs)/profile.tsx`

- [ ] **Step 1: Replace return block and styles in profile.tsx**

The logic (auth, settings) stays unchanged. Replace `return (` and `const s = StyleSheet.create` with:

```typescript
  return (
    <GradientScreen colors={Gradients.profile}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.accent }]}>{t('profile.accountEyebrow')}</Text>
        <LoraText weight="600" style={[s.pageTitle, { color: colors.textPrimary }]}>
          {t('profile.title')}
        </LoraText>

        {/* Avatar card */}
        <HealingCard variant="elevated" style={s.userCard}>
          <LinearGradient
            colors={['rgba(157,78,221,0.2)', 'rgba(6,214,160,0.1)']}
            style={s.avatarCircle}
          >
            <User size={24} color={colors.accent} />
          </LinearGradient>
          <View style={s.userMeta}>
            <LoraText weight="600" style={[s.userName, { color: colors.textPrimary }]}>
              {user?.name || user?.email?.split('@')[0]}
            </LoraText>
            <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
        </HealingCard>

        {/* Settings card */}
        <Text style={[s.sectionLabel, { color: colors.textMuted }]}>{t('profile.settings')}</Text>
        <HealingCard style={s.settingsCard}>
          <SettingsRow icon={Globe}  label={t('profile.language')}      value={language.toUpperCase()} onPress={handleLanguageToggle} colors={colors} />
          <View style={[s.divider, { backgroundColor: 'rgba(157,78,221,0.08)' }]} />
          <SettingsRow icon={Palette} label={t('profile.theme')}        value={themeLabel}              onPress={handleThemeCycle}     colors={colors} />
          <View style={[s.divider, { backgroundColor: 'rgba(157,78,221,0.08)' }]} />
          <SettingsRow icon={Bell}   label={t('profile.notifications')}                                                                colors={colors} />
          <View style={[s.divider, { backgroundColor: 'rgba(157,78,221,0.08)' }]} />
          <SettingsRow icon={MessageSquare} label={t('profile.feedback')}                                                              colors={colors} />
        </HealingCard>

        {/* Sign out */}
        <TouchableOpacity
          onPress={handleSignOut}
          activeOpacity={0.75}
          style={[s.signOutRow, { backgroundColor: 'rgba(239,68,68,0.05)', borderColor: 'rgba(239,68,68,0.18)' }]}
        >
          <LogOut size={18} color={colors.error} />
          <Text style={[s.signOutText, { color: colors.error }]}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 14 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' },
  pageTitle: { fontSize: 26 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarCircle: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(157,78,221,0.25)',
  },
  userMeta: { flex: 1 },
  userName: { fontSize: 17 },
  userEmail: { fontSize: 13, marginTop: 2 },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: -4 },
  settingsCard: { padding: 0, gap: 0 },
  divider: { height: 1, marginHorizontal: 16 },
  signOutRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    padding: 14, borderRadius: 14, borderWidth: 1,
  },
  signOutText: { fontSize: 14, fontWeight: '600' },
});
```

Update `SettingsRow` to accept `colors` and use icon badge + proper divider styling:

```typescript
function SettingsRow({
  icon: Icon,
  label,
  value,
  onPress,
  colors,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
  colors: typeof import('../../constants/theme').Colors;
}) {
  return (
    <TouchableOpacity style={s2.row} onPress={onPress} activeOpacity={0.7}>
      <View style={[s2.iconBadge, { backgroundColor: colors.accentLight }]}>
        <Icon size={16} color={colors.accent} />
      </View>
      <Text style={[s2.label, { color: colors.textPrimary }]}>{label}</Text>
      <View style={s2.rowRight}>
        {value && <Text style={[s2.value, { color: colors.accent }]}>{value}</Text>}
        <ChevronRight size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

const s2 = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 13 },
  iconBadge: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 14, fontWeight: '500' },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  value: { fontSize: 13, fontWeight: '600' },
});
```

Also add `LinearGradient` import at top:
```typescript
import { LinearGradient } from 'expo-linear-gradient';
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Run all tests**

```bash
cd mobile && npm test -- --watchAll=false
```

Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add mobile/app/\(tabs\)/profile.tsx
git commit -m "feat(mobile): Profile screen redesign — glass avatar, grouped settings card"
```

---

## Task 12: Final Verification

- [ ] **Step 1: Run full test suite**

```bash
cd mobile && npm test -- --watchAll=false
```

Expected: all tests pass.

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check
```

Expected: no errors.

- [ ] **Step 3: Run lint**

```bash
cd mobile && npm run lint
```

Expected: no errors or only pre-existing warnings.

- [ ] **Step 4: Final commit if needed**

If there are any stray uncommitted files:

```bash
git add -p
git commit -m "chore(mobile): final cleanup for Vibrant Light redesign"
```
