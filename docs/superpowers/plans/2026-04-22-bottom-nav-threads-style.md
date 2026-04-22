# Bottom Navigation Threads-Style Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `mobile/app/(tabs)/_layout.tsx` to use Threads-style filled/outline icons with a Dreamy Celestial palette Tarot raised pill.

**Architecture:** Single-file change. Replace `TabIcon` (filled/outline, no wrapper View), update `TarotPillIcon` (AccentGradient + indicator line), polish tab bar shell styles. No new files, no new dependencies.

**Tech Stack:** React Native, Expo Router Tabs, expo-blur, expo-linear-gradient, lucide-react-native, AccentGradient token from `../../constants/theme`

---

### Task 1: Baseline type-check

**Files:**
- Test: `mobile/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Record baseline TypeScript errors**

Run:
```bash
cd mobile && npm run type-check 2>&1 | grep "_layout.tsx"
```
Expected: command runs. Note any pre-existing errors so you don't accidentally fix or break something unrelated.

---

### Task 2: Refactor `TabIcon` to Threads filled/outline

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`

This task replaces the icon renderer. Active tab gets a **filled** icon (fill = accent color, strokeWidth 1). Inactive gets an **outline** icon (fill = none, stroke = `colors.textMuted`, strokeWidth 1.6). Removes the outer `iconWrap` View and the `activeDot` dot entirely.

- [ ] **Step 1: Replace `TabIcon` function**

In `mobile/app/(tabs)/_layout.tsx`, replace the entire `TabIcon` function:

```tsx
function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return (
    <Icon
      size={24}
      color={focused ? colors.accent : colors.textMuted}
      strokeWidth={focused ? 1 : 1.6}
      fill={focused ? colors.accent : 'none'}
    />
  );
}
```

- [ ] **Step 2: Remove unused import — `Colors`**

The `Colors` named import from `../../constants/theme` is no longer needed (was used by removed styles). Remove it if present. Add `AccentGradient` import instead:

```tsx
import { AccentGradient } from '../../constants/theme';
```

Full updated import line:
```tsx
import { AccentGradient } from '../../constants/theme';
```

Remove:
```tsx
import { Colors } from '../../constants/theme';
```

- [ ] **Step 3: Remove `HEALING_GRADIENT` constant**

Delete this line near the top of the file:
```tsx
const HEALING_GRADIENT = ['#F5B38E', '#E47A9B'] as const;
```

- [ ] **Step 4: Run type-check**

```bash
cd mobile && npm run type-check 2>&1 | grep "_layout.tsx"
```
Expected: no new errors from `_layout.tsx`.

---

### Task 3: Update `TarotPillIcon` — AccentGradient + indicator line

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`

Replace the entire `TarotPillIcon` function. Key changes:
- `HEALING_GRADIENT` → `AccentGradient` (violet→teal)
- Inactive pill: `accentSubtle` bg + `border` color (was neutral)
- Active: add gradient indicator line (3px, positioned at top of bar)
- Pulse animation: unchanged (keep `roseGlow` aura for warmth per spec)

- [ ] **Step 1: Replace `TarotPillIcon` function**

```tsx
function TarotPillIcon({ focused }: { focused: boolean }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (focused) {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      pulseLoop.current.start();
      return () => {
        pulseLoop.current?.stop();
      };
    }
    pulseLoop.current?.stop();
    pulse.setValue(0);
    return undefined;
  }, [focused, pulse]);

  const auraScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  const auraOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.16, 0.34],
  });

  return (
    <View style={styles.tarotWrap}>
      {focused && (
        <>
          <Animated.View
            style={[
              styles.tarotAura,
              {
                backgroundColor: colors.roseGlow,
                opacity: auraOpacity,
                transform: [{ scale: auraScale }],
              },
            ]}
          />
          <LinearGradient
            colors={AccentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.tarotIndicator}
          />
        </>
      )}
      {focused ? (
        <LinearGradient
          colors={AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tarotPill}
        >
          <Sparkles color="#FFFFFF" size={20} strokeWidth={2.1} />
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.tarotPill,
            {
              backgroundColor: colors.accentSubtle,
              borderColor: 'rgba(162,152,210,0.22)',
            },
          ]}
        >
          <Sparkles color={colors.textMuted} size={20} strokeWidth={1.8} />
        </View>
      )}
    </View>
  );
}
```

- [ ] **Step 2: Run type-check**

```bash
cd mobile && npm run type-check 2>&1 | grep "_layout.tsx"
```
Expected: no new errors.

---

### Task 4: Update styles — pill dimensions, indicator line, bar shell

**Files:**
- Modify: `mobile/app/(tabs)/_layout.tsx`

Replace the entire `StyleSheet.create({...})` block at the bottom of the file with:

```tsx
const styles = StyleSheet.create({
  tarotWrap: {
    width: 62,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarotAura: {
    position: 'absolute',
    width: 62,
    height: 44,
    borderRadius: 22,
  },
  tarotIndicator: {
    position: 'absolute',
    top: 7,
    width: 28,
    height: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  tarotPill: {
    width: 52,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#8479C8',
    shadowOpacity: 0.32,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
});
```

Note: `iconWrap` and `activeDot` are intentionally removed (no longer used).

- [ ] **Step 2: Update `tabBarStyle` and `tabBarItemStyle` inside `TabsLayout`**

Inside the `<Tabs screenOptions={{...}}>` block, replace `tabBarStyle` and `tabBarItemStyle`:

```tsx
tabBarStyle: {
  backgroundColor: 'transparent',
  borderTopColor: colors.tabBarBorder,
  borderTopWidth: StyleSheet.hairlineWidth,
  height: Platform.OS === 'ios' ? 88 : 70,
  paddingTop: 11,
  paddingBottom: Platform.OS === 'ios' ? 24 : 14,
  position: 'absolute',
  shadowColor: colors.accent,
  shadowOpacity: isDark ? 0.18 : 0.10,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: -3 },
  elevation: 10,
},
tabBarItemStyle: { paddingTop: 0, paddingBottom: 0 },
```

- [ ] **Step 3: Run type-check**

```bash
cd mobile && npm run type-check 2>&1 | grep "_layout.tsx"
```
Expected: no errors from `_layout.tsx`.

---

### Task 5: Final verification and commit

**Files:**
- Test: `mobile/app/(tabs)/_layout.tsx`

- [ ] **Step 1: Full type-check pass**

```bash
cd mobile && npm run type-check
```
Expected: exit 0, or only pre-existing errors (none in `_layout.tsx`).

- [ ] **Step 2: Verify Tarot tab label still renders**

The `<Tabs.Screen name="tarot" options={{ title: t('tabs.tarot') ... }} />` still passes `title`. The label is hidden by `tabBarShowLabel: false`, but the `TarotPillIcon` renders its own small "Tarot" label via `t('tabs.tarot')` — confirm it's present. The `t('tabs.tarot')` call should be added to `TarotPillIcon` if it was missing.

Check: inside `TarotPillIcon`, the label uses a hardcoded string in the mockup. Update to use the translation. Add `useTranslation` call inside the component (already imported at module level):

```tsx
function TarotPillIcon({ focused }: { focused: boolean }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  // ... rest of the function unchanged ...
  // In the JSX, under both focused and inactive pill, add:
```

Add the label below the pill in both focused and inactive branches. Final JSX for the return:

```tsx
  return (
    <View style={styles.tarotWrap}>
      {focused && (
        <>
          <Animated.View
            style={[
              styles.tarotAura,
              {
                backgroundColor: colors.roseGlow,
                opacity: auraOpacity,
                transform: [{ scale: auraScale }],
              },
            ]}
          />
          <LinearGradient
            colors={AccentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.tarotIndicator}
          />
        </>
      )}
      {focused ? (
        <LinearGradient
          colors={AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tarotPill}
        >
          <Sparkles color="#FFFFFF" size={20} strokeWidth={2.1} />
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.tarotPill,
            {
              backgroundColor: colors.accentSubtle,
              borderColor: 'rgba(162,152,210,0.22)',
            },
          ]}
        >
          <Sparkles color={colors.textMuted} size={20} strokeWidth={1.8} />
        </View>
      )}
    </View>
  );
```

Note: the label ("Tarot") is omitted from the rendered pill itself — `tabBarShowLabel: false` controls the native label, and our pill is icon-only per spec. The `title` prop on `Tabs.Screen` is still needed for accessibility (screen reader tab name). No inline label needed inside the pill component.

- [ ] **Step 3: Commit**

```bash
cd mobile && git add app/\(tabs\)/_layout.tsx
git commit -m "feat(mobile/nav): Threads-style filled/outline icons + AccentGradient Tarot pill"
```

---

## Self-Review

**Spec coverage:**
- ✅ Active: filled icon, accent color — Task 2
- ✅ Inactive: outline, muted color — Task 2
- ✅ Tarot pill: AccentGradient (violet→teal) — Task 3
- ✅ Tarot inactive: accentSubtle bg, muted icon — Task 3
- ✅ Tarot active: gradient indicator line — Task 3 + Task 4 (styles)
- ✅ Pulse animation kept with roseGlow — Task 3
- ✅ Tab bar shell: height, border, shadow — Task 4
- ✅ BlurView iOS / flat Android — unchanged (already in existing code)
- ✅ Dark mode: uses `colors.*` tokens which resolve correctly per ThemeContext

**Placeholder scan:** No TBD/TODO found.

**Type consistency:** `AccentGradient` imported in Task 2 Step 2, used in Task 3 Step 1 and Task 4 Step 1. `StyleSheet.hairlineWidth` is valid (StyleSheet already imported). `colors.roseGlow` exists in both `Colors` and `DarkColors` in `theme.ts`.
