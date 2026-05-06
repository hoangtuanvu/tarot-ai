# Bottom Navigation Aura Pill Design

## Context
Current bottom navigation in mobile uses Expo Router Tabs with five tabs: Home, Journal, Tarot, Gratitude, Profile. The user requested a redesign that feels more emotional/healing with gradient and soft motion, and selected a layout where Tarot is the central CTA.

## Goals
- Make Tarot the visual center of gravity while preserving clear 5-tab navigation.
- Introduce a healing visual language through warm gradient, soft glow, and gentle state transitions.
- Keep interaction accessible: labels visible, touch targets large enough, predictable tab behavior.
- Keep implementation low-risk by extending the existing tabs layout instead of custom navigator rewrite.

## Non-Goals
- No changes to tab routes or navigation hierarchy.
- No redesign of individual tab screens.
- No dependency on new animation libraries.

## Visual Direction: Aura Pill
- Bottom bar remains translucent with blur on iOS and soft translucent surface on Android.
- Tarot tab becomes a centered pill CTA with warm gradient (peach to rose), larger than other tabs.
- Tarot active state includes soft aura glow and stronger icon contrast.
- Non-Tarot tabs stay clean and minimal, using subtle icon + label state differences.

## Component and State Design
### Non-Tarot Tabs
- Icon container remains compact.
- Focused state: slightly stronger icon stroke, brighter icon color, micro active dot under icon.
- Inactive state: muted icon and label.

### Tarot Tab
- Pill size target: approximately 60x42 with rounded radius ~21.
- Focused state:
  - warm gradient background
  - stronger drop shadow/glow
  - icon color switches to white
  - optional tiny sparkle indicator under icon
- Inactive state:
  - same pill silhouette with neutral soft background
  - muted icon color and lower elevation

## Motion and Feedback
- Keep haptic feedback on tab press (already present).
- Add gentle focused glow pulse for Tarot using React Native Animated with low amplitude and slow cycle.
- Keep transition timing soft and short to avoid distraction.
- Respect reduced-motion settings in implementation by avoiding aggressive movement and using subtle opacity/scale only.

## Accessibility and UX Constraints
- Keep tab labels visible (no icon-only nav).
- Keep touch target >= 44x44.
- Preserve tabBarHideOnKeyboard behavior.
- Ensure contrast remains readable on light and dark theme variants.

## Platform Behavior
- iOS: BlurView tab background with light/dark tint depending on theme.
- Android: flat translucent background fallback with tuned shadow/elevation.

## Files in Scope
- Modify: mobile/app/(tabs)/_layout.tsx

## Acceptance Criteria
- Tarot tab is visually dominant compared with other tabs.
- Bottom bar has healing-style gradient emphasis and soft feel.
- Existing routes and tab interactions still function normally.
- No regressions in type-check for modified code.
