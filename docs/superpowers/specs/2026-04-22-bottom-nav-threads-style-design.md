# Bottom Navigation Redesign — Threads-Style

## Context

The existing bottom navigation (5 tabs: Home, Journal, Tarot, Gratitude, Profile) uses a custom Aura Pill design with a warm peach/rose gradient (`#F5B38E → #E47A9B`) for the Tarot CTA pill. This gradient is inconsistent with the app's Dreamy Celestial palette (violet `#8479C8` → teal `#6AC4C4`). Regular tabs have no labels and use a small active dot indicator.

This spec replaces that design with a Threads-style filled/outline icon pattern and a refreshed Tarot raised pill using the correct palette.

## Goals

- Align bottom nav color palette with Dreamy Celestial theme (violet → teal).
- Use Threads-style active state: filled icon for active, outline/muted for inactive.
- Keep Tarot as the visual center of gravity via a raised pill CTA.
- No regression in navigation behavior, accessibility, or dark mode support.

## Non-Goals

- No changes to tab routes or navigation hierarchy.
- No label text added to regular tabs.
- No new animation libraries.
- No redesign of individual tab screens.

## Visual Design

### Regular Tabs (Home, Journal, Gratitude, Profile)

| State    | Icon style              | Stroke / Fill            |
|----------|------------------------|--------------------------|
| Active   | Filled                 | Fill `colors.accent` (`#8479C8` light / `#A49EE0` dark) |
| Inactive | Outline, strokeWidth 1.6 | Stroke `#CCCCCC` (light) / `#4A4A4A` (dark) |

No label. No dot. No background pill. Pure icon color change only.

### Tarot Center Pill

- **Size:** 52×40px, borderRadius 20
- **Raised:** `marginTop: -17` above the bar
- **Active state:**
  - LinearGradient `135deg`, `#8479C8 → #6AC4C4`
  - Shadow: `0 5px 18px rgba(132,121,200,0.48)`
  - Icon: Sparkles/Star, white stroke, strokeWidth 2.1
  - Label below: "Tarot", 7.5px, `colors.accent`
  - Gradient indicator line: 3px tall, border-radius 0 0 3 3, centered on top edge of bar
  - Soft pulse glow animation (Animated loop, low amplitude, slow cycle — keep from existing impl)
- **Inactive state:**
  - Background: `colors.accentSubtle` (`rgba(162,152,210,0.13)`)
  - Border: 1px `rgba(162,152,210,0.22)`
  - Shadow: `0 2px 8px rgba(132,121,200,0.12)`
  - Icon: Star outline, stroke `#BBBBBB`, strokeWidth 1.8
  - Label: "Tarot", 7.5px, `#BBBBBB`
  - No indicator line

### Tab Bar Shell

- Height: 70px (iOS: +safe-area bottom padding ~24px)
- Background: `BlurView` intensity 85 on iOS; `rgba(255,255,255,0.92)` on Android
- Dark mode: `rgba(15,15,15,0.94)`
- Top border: 0.5px, `rgba(230,223,239,0.50)` light / `rgba(255,255,255,0.10)` dark
- Shadow: `0 -3px 18px rgba(132,121,200,0.10)` light / `0 -3px 18px rgba(0,0,0,0.30)` dark

## Animation

Keep the existing pulse loop on the Tarot pill when focused:
- `Animated.Value` 0→1→0, duration 1500ms each, `Easing.inOut(Easing.quad)`
- Scale interpolation: `1 → 1.08`
- Opacity interpolation: `0.16 → 0.34`
- Applied to an absolute `Animated.View` behind the pill using `colors.roseGlow` (kept for warmth)

## Accessibility

- Touch targets remain ≥ 44×44 (pill is 52×40, wrapped in flex container with natural padding)
- `tabBarHideOnKeyboard: true` preserved
- Labels removed for regular tabs (icon-only), acceptable since Tarot is the only tab with a label and users learn 4-icon patterns quickly on mobile

## Files in Scope

- **Modify:** `mobile/app/(tabs)/_layout.tsx` — update `TabIcon`, `TarotPillIcon`, and tab bar style

## Acceptance Criteria

- Active regular tab shows filled icon in accent color; inactive shows outline muted icon
- Tarot pill uses `AccentGradient` (`#8479C8 → #6AC4C4`) — no peach/rose colors
- Tarot active state shows gradient indicator line on top edge of bar
- Tarot inactive state shows subtle muted pill
- Dark mode renders correctly with dark-appropriate colors
- No new TypeScript errors in `_layout.tsx`
- Existing routes and haptic feedback still function
