# Mobile Dark Mode Design (Full App)

Date: 2026-04-21
Scope: Full mobile app in /mobile
Status: Draft for user review

## 1. Goal

Implement consistent dark mode across the entire mobile app while preserving current language behavior (English and Vietnamese), navigation behavior, and feature logic.

## 2. Context and Current State

The app already has theme infrastructure:
- Theme provider and persistence in ThemeContext
- Light and dark palettes in constants/theme.ts
- User-facing mode toggle in Profile (Light, Dark, Auto)

Current gaps:
- Multiple screens and components still use hardcoded colors (hex and rgba)
- Dark mode is therefore partial and visually inconsistent
- Some gradients and decorative surfaces are not mapped to dark-safe tokens

## 3. Non-Goals

- No backend API behavior changes
- No information architecture changes
- No copy rewrite except missing translation keys needed for theme labels/help text
- No broad visual redesign unrelated to dark-mode consistency

## 4. Architecture Decisions

### 4.1 Single Source of Truth

Use theme tokens from:
- mobile/constants/theme.ts
- mobile/constants/ThemeContext.tsx

All app-level UI colors must resolve from useTheme().

### 4.2 Theme Modes

Supported modes remain unchanged:
- light: force light palette
- dark: force dark palette
- auto: follow OS scheme

Persistence key remains unchanged:
- theme_mode in AsyncStorage

### 4.3 Token Policy

- Do not introduce new hardcoded colors in screens/components.
- If a new visual color is required, add semantic tokens to both light and dark palettes.
- For gradients, provide explicit dark variants when needed rather than simple inversion.

## 5. Full-App Rollout Plan (Recommended Approach)

Approach selected: domain-based migration with checkpoints.

### Phase 1: Shared Building Blocks

Migrate shared components first so downstream screens inherit consistency:
- FlipCard
- HealingCard
- HealingButton
- ScreenHeader
- TarotLoadingSpinner
- TarotCardFan
- FeedbackModal

### Phase 2: Tarot Flow

Migrate and verify:
- app/tarot/reading.tsx
- app/tarot/result.tsx

### Phase 3: Core Tabs and Profile

Migrate and verify:
- app/(tabs)/home.tsx
- app/(tabs)/journal.tsx
- app/(tabs)/reflect.tsx
- app/(tabs)/gratitude.tsx
- app/(tabs)/profile.tsx
- app/(tabs)/_layout.tsx

### Phase 4: Articles and Numerology

Migrate and verify:
- app/articles/index.tsx
- app/articles/[id].tsx
- app/numerology/index.tsx

### Phase 5: Login and Remaining Surfaces

Migrate and verify:
- app/login.tsx
- any remaining screens/components identified by hardcoded color scan

## 6. Data Flow and Behavior

1. User changes theme mode from Profile.
2. ThemeContext updates mode and persists to AsyncStorage.
3. ThemeContext resolves isDark using mode and system scheme.
4. Components consume colors via useTheme() and rerender with correct palette.
5. On app relaunch, persisted mode restores same appearance.

## 7. i18n Requirements (EN + VI)

- Keep all existing theme-related keys and behavior.
- If new UI labels or helper text are added, update both files in the same change:
  - mobile/i18n/locales/en.ts
  - mobile/i18n/locales/vi.ts
- No partial localization allowed for new theme UX strings.

## 8. Quality and Accessibility Requirements

- Maintain readable contrast for text and controls in dark mode.
- Keep touch targets and interaction states unchanged or improved.
- Ensure loading, empty, and error states remain legible in both themes.
- Keep status bar style synchronized with resolved theme.

## 9. Testing Strategy (TDD-First)

For each phase:
1. Add or update focused tests first for expected dark-mode behavior.
2. Run tests and verify failing state is correct before implementation.
3. Implement minimal code changes to pass.
4. Re-run scoped tests and then broader mobile test coverage.

Priority test areas:
- theme mode switching (light/dark/auto)
- profile theme label and value rendering
- key shared components rendering with dark-mode colors
- tarot reading/result core views in dark mode

## 10. Acceptance Criteria

Dark mode work is considered complete when all conditions are true:

1. All major mobile flows render correctly in Light, Dark, and Auto modes.
2. No remaining hardcoded color values in runtime screens/components, except intentional constants in tests or static assets.
3. Profile theme switcher works and persists across app restart.
4. EN and VI locale files remain in parity for any new theme-related copy.
5. Scoped and full mobile verification commands pass with fresh output.

## 11. Risk Management

Primary risks:
- Hidden hardcoded colors in deep views
- contrast regressions on gradient overlays
- cross-platform rendering variance between iOS and Android

Mitigation:
- phase-based migration with verification checkpoints
- centralized token updates over ad hoc color patches
- manual smoke pass per phase in all three modes

## 12. Rollback Plan

- Roll back by phase-level commits if regressions appear.
- Keep storage schema unchanged to avoid migration rollback complexity.
- If severe issue occurs, temporarily force safe mode behavior in ThemeContext while fixing affected phase.

## 13. Implementation Handoff

After user review and approval of this design doc:
- create execution plan
- implement phase by phase with tests and verification evidence before completion claims
