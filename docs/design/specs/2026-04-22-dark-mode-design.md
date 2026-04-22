# Dark Mode — Design Spec
_Date: 2026-04-22_

## Summary

Complete the in-progress dark mode implementation and replace the existing tap-to-cycle theme toggle with a bottom sheet picker. All screens and components must respond correctly to light, dark, and system-auto modes. No animated transition — instant switch, matching native iOS/Android behaviour.

---

## Scope

### In scope
- Fix all ~36 hardcoded `Colors.` leaks across 5 files so every pixel responds to theme changes
- Add `DarkGradients` to `theme.ts` and expose them through `ThemeContext`
- Build `AppearanceSheet` — a modal bottom sheet for selecting Light / Dark / Use System
- Update the profile settings row to open `AppearanceSheet` instead of cycling on tap

### Out of scope
- Animated theme transition
- First-run onboarding prompt
- Web frontend dark mode

---

## Architecture

The existing pattern is the source of truth and stays unchanged:

```
theme.ts              — Colors, DarkColors, Gradients, DarkGradients (new), Spacing, etc.
ThemeContext.tsx       — ThemeProvider, useTheme() hook
                         exposes: { mode, isDark, colors, gradients (new), setMode }
```

Consumers call `const { colors, gradients } = useTheme()` and reference tokens directly (`colors.accent`, `gradients.home`). No new abstractions.

---

## Section 1 — Dark Gradients (`theme.ts`)

Add `DarkGradients` mirroring the shape of `Gradients`. Values use deep dark backgrounds with subtle hue warmth to match the `DarkColors` palette:

```ts
export const DarkGradients = {
  home:      ['#0F0F0F', '#1A1530'] as const,  // deep dark + violet hint
  journal:   ['#0F0F0F', '#141414'] as const,
  tarot:     ['#0D0D1A', '#0F1A1A'] as const,  // violet → teal tint
  gratitude: ['#1A0F18', '#150F1A', '#0F1A1A'] as const,
  profile:   ['#0F0F0F', '#141414'] as const,
} as const;
```

---

## Section 2 — ThemeContext expansion

Add `gradients` to the context value type and resolution:

```ts
interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: typeof Colors;
  gradients: typeof Gradients;   // ← new
  setMode: (mode: ThemeMode) => void;
}

// inside ThemeProvider:
const gradients = isDark ? DarkGradients : Gradients;
```

`GradientScreen` itself is unchanged — it stays a dumb component that accepts a `colors` prop. Instead, every screen that currently passes `Gradients.X` is updated to destructure `gradients` from `useTheme()` and pass `gradients.X` instead. This makes all background gradients theme-aware without touching `GradientScreen`'s API.

Affected screens: `home.tsx`, `journal.tsx`, `tarot.tsx`, `gratitude.tsx`, `profile.tsx`, `login.tsx`, `tarot/result.tsx`, `tarot/random.tsx`, `tarot/reading.tsx`.

---

## Section 3 — Hardcoded `Colors.` leak fixes

**Pattern for each fix:** move static StyleSheet entries that reference `Colors.X` into inline dynamic style objects inside the component function, referencing `colors.X` from `useTheme()`.

### `mobile/app/(tabs)/home.tsx` (4 leaks)
| Location | Fix |
|---|---|
| `s.actionTitle` color | `{ color: colors.textPrimary }` inline |
| `ArrowRight` color prop | `colors.textSecondary` |
| `s.trustBadgeText` color | `{ color: colors.accent }` inline |
| `shadowColor` in card style | `colors.accent` |

### `mobile/app/(tabs)/gratitude.tsx` (2 leaks)
Both are `Colors.error` in static StyleSheet entries → move to inline `{ color: colors.error }`.

### `mobile/app/(tabs)/profile.tsx` (14 leaks)
Mix of static `StyleSheet.create` entries and a couple of inline `Colors.` references in JSX. Convert all to use `colors` from `useTheme()`. The component already calls `useTheme()` — just wire the remaining references.

### `mobile/components/HealingButton.tsx` (3 leaks)
Add `const { colors } = useTheme()` at the top of the component. Replace `Colors.accentLight`, `Colors.accentDark`, `Colors.accent` with `colors.*`.

### `mobile/components/EmotionChip.tsx` (3 leaks)
Same pattern — add `useTheme()`, replace `Colors.accentLight`, `Colors.accentMid`, `Colors.accentDark`.

---

## Section 4 — `AppearanceSheet` component

**File:** `mobile/components/AppearanceSheet.tsx`

A React Native `Modal` (transparent, slide-from-bottom) with:
- Drag handle bar at top
- Title: "Appearance"
- 3 selectable rows: **Light** (☀️), **Dark** (🌙), **Use System** (📱)
- Each row: icon badge + label + subtitle + active indicator circle
- Active row highlighted with `colors.accentLight` background and `colors.accent` border
- Backdrop tap closes the sheet
- Calls `setMode(...)` from `useTheme()` on row press, then closes

**Props:**
```ts
interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
}
```

The sheet is self-contained — it reads `mode` and calls `setMode` directly from `useTheme()`, so the caller only needs to manage `visible`.

---

## Section 5 — Profile screen update

- Add `const [appearanceVisible, setAppearanceVisible] = useState(false)` 
- Remove the `onPress` cycling function for the theme row
- Replace with `onPress={() => setAppearanceVisible(true)}`
- Add `<AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />` at the bottom of the screen JSX
- Keep the value label row (shows current mode name) so the current setting is visible without opening the sheet

---

## Files Changed

| File | Change |
|---|---|
| `mobile/constants/theme.ts` | Add `DarkGradients` |
| `mobile/constants/ThemeContext.tsx` | Add `gradients` to context |
| `mobile/components/AppearanceSheet.tsx` | **New file** |
| `mobile/components/HealingButton.tsx` | Fix 3 `Colors.` leaks |
| `mobile/components/EmotionChip.tsx` | Fix 3 `Colors.` leaks |
| `mobile/app/(tabs)/home.tsx` | Fix 4 `Colors.` leaks + use `gradients.home` |
| `mobile/app/(tabs)/journal.tsx` | Use `gradients.journal` |
| `mobile/app/(tabs)/tarot.tsx` | Use `gradients.tarot` |
| `mobile/app/(tabs)/gratitude.tsx` | Fix 2 `Colors.` leaks + use `gradients.gratitude` |
| `mobile/app/(tabs)/profile.tsx` | Fix 14 `Colors.` leaks + use `gradients.profile` + wire `AppearanceSheet` |
| `mobile/app/login.tsx` | Use `gradients.tarot` |
| `mobile/app/tarot/result.tsx` | Use `gradients.tarot` |
| `mobile/app/tarot/random.tsx` | Use `gradients.tarot` |
| `mobile/app/tarot/reading.tsx` | Use `gradients.tarot` |

---

## Success Criteria

- Every screen renders correctly with no light-colored artifacts in dark mode and no dark artifacts in light mode
- Tapping "Appearance" in profile opens the bottom sheet; selecting a mode updates the UI instantly
- "Use System" follows the device's dark/light setting in real time
- Selection persists across app restarts (AsyncStorage, already implemented)
