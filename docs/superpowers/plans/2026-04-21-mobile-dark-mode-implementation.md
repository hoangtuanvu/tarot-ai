# Mobile Dark Mode Full-App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver consistent dark mode across the full mobile app while preserving EN/VI language behavior and existing feature logic.

**Architecture:** Keep ThemeContext + theme tokens as single source of truth. Migrate hardcoded colors to semantic tokens in domain phases, starting from shared components then feature screens. Validate each phase with targeted tests before broader verification.

**Tech Stack:** Expo Router, React Native, TypeScript, Jest (jest-expo), i18next, Zustand.

---

## File Map (Primary)

- Modify: mobile/constants/theme.ts
- Modify: mobile/components/FlipCard.tsx
- Modify: mobile/components/TarotLoadingSpinner.tsx
- Modify: mobile/components/TarotCardFan.tsx
- Modify: mobile/components/HealingCard.tsx
- Modify: mobile/components/HealingButton.tsx
- Modify: mobile/components/FeedbackModal.tsx
- Modify: mobile/components/EmotionChip.tsx
- Modify: mobile/components/HealingArticlesStrip.tsx
- Modify: mobile/components/SpreadListCard.tsx
- Modify: mobile/app/tarot/reading.tsx
- Modify: mobile/app/tarot/result.tsx
- Modify: mobile/app/(tabs)/home.tsx
- Modify: mobile/app/(tabs)/journal.tsx
- Modify: mobile/app/(tabs)/reflect.tsx
- Modify: mobile/app/(tabs)/gratitude.tsx
- Modify: mobile/app/(tabs)/profile.tsx
- Modify: mobile/app/articles/index.tsx
- Modify: mobile/app/articles/[id].tsx
- Modify: mobile/app/numerology/index.tsx
- Modify: mobile/app/login.tsx
- Modify: mobile/i18n/locales/en.ts (only if new theme copy added)
- Modify: mobile/i18n/locales/vi.ts (only if new theme copy added)

## Task 1: Setup isolated workspace and baseline

**Files:**
- No code changes required in this task.

- [ ] **Step 1: Create isolated worktree branch**
Run: `git worktree add .worktrees/mobile-dark-mode -b feat/mobile-dark-mode`
Expected: new worktree created at `.worktrees/mobile-dark-mode`

- [ ] **Step 2: Install dependencies in mobile project**
Run: `cd .worktrees/mobile-dark-mode/mobile && npm install`
Expected: install completes without dependency errors

- [ ] **Step 3: Capture baseline test signal**
Run: `cd .worktrees/mobile-dark-mode/mobile && npm test -- --runInBand app/__tests__/coreScreensDesign.test.tsx`
Expected: command completes and output is captured as baseline

- [ ] **Step 4: Commit only if setup files changed**
Run: `git status --short`
Expected: no tracked file changes from setup-only task

## Task 2: Expand semantic tokens for dark-mode parity

**Files:**
- Modify: `mobile/constants/theme.ts`
- Test: `mobile/app/__tests__/coreScreensDesign.test.tsx`

- [ ] **Step 1: Write/update failing token test expectation**
Add assertions for any new tokens required by migrated components (e.g., overlays, chip backgrounds, success/danger subtle surfaces).

- [ ] **Step 2: Run token test to verify RED state**
Run: `cd mobile && npm test -- --runInBand app/__tests__/coreScreensDesign.test.tsx`
Expected: FAIL due to missing token(s)

- [ ] **Step 3: Implement minimal token additions in both palettes**
Add semantic tokens to `Colors` and `DarkColors` with matching key names and dark-safe values.

- [ ] **Step 4: Run token test to verify GREEN state**
Run: `cd mobile && npm test -- --runInBand app/__tests__/coreScreensDesign.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit token changes**
Run:
- `git add mobile/constants/theme.ts mobile/app/__tests__/coreScreensDesign.test.tsx`
- `git commit -m "feat(mobile): add dark mode semantic color tokens"`
Expected: one focused commit

## Task 3: Migrate shared components to theme tokens

**Files:**
- Modify: `mobile/components/FlipCard.tsx`
- Modify: `mobile/components/TarotLoadingSpinner.tsx`
- Modify: `mobile/components/TarotCardFan.tsx`
- Modify: `mobile/components/HealingCard.tsx`
- Modify: `mobile/components/HealingButton.tsx`
- Modify: `mobile/components/FeedbackModal.tsx`
- Modify: `mobile/components/EmotionChip.tsx`
- Modify: `mobile/components/HealingArticlesStrip.tsx`
- Modify: `mobile/components/SpreadListCard.tsx`
- Test: `mobile/components/InteractivePrimitives.test.tsx`
- Test: `mobile/components/HealingCard.test.tsx`
- Test: `mobile/app/__tests__/flipCard.test.tsx`
- Test: `mobile/app/__tests__/tarotCardFan.test.tsx`
- Test: `mobile/app/__tests__/spreadListCard.test.tsx`

- [ ] **Step 1: Update tests first for token-driven styles where needed**
Adjust expectations to use theme-driven behavior instead of fixed light-only values.

- [ ] **Step 2: Run component test subset and verify RED state**
Run:
- `cd mobile && npm test -- --runInBand components/HealingCard.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/flipCard.test.tsx`
Expected: at least one test fails for expected style behavior change

- [ ] **Step 3: Implement minimal component migrations**
For each file, replace hardcoded colors with `useTheme().colors` values or derived values from semantic tokens.

- [ ] **Step 4: Run component test subset and verify GREEN state**
Run:
- `cd mobile && npm test -- --runInBand components/HealingCard.test.tsx`
- `cd mobile && npm test -- --runInBand components/InteractivePrimitives.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/flipCard.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/tarotCardFan.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/spreadListCard.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit shared component migration**
Run:
- `git add mobile/components mobile/app/__tests__/flipCard.test.tsx mobile/app/__tests__/tarotCardFan.test.tsx mobile/app/__tests__/spreadListCard.test.tsx`
- `git commit -m "feat(mobile): migrate shared components to dark mode tokens"`
Expected: one focused commit

## Task 4: Migrate Tarot flow screens

**Files:**
- Modify: `mobile/app/tarot/reading.tsx`
- Modify: `mobile/app/tarot/result.tsx`
- Test: `mobile/app/__tests__/tarotReadingQuestionRefine.test.tsx`
- Test: `mobile/app/__tests__/tarotResultFlip.test.tsx`
- Test: `mobile/app/__tests__/tarotResultRedesign.test.tsx`

- [ ] **Step 1: Update tarot tests first for dark-safe rendering assumptions**
Add or adjust assertions so tests validate token-backed color usage paths.

- [ ] **Step 2: Run tarot test subset and verify RED state**
Run:
- `cd mobile && npm test -- --runInBand app/__tests__/tarotReadingQuestionRefine.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/tarotResultFlip.test.tsx`
Expected: FAIL where behavior expectation changed

- [ ] **Step 3: Implement minimal tarot screen migration**
Replace inline hex/rgba across reading/result with `colors` tokens and theme-aware gradients.

- [ ] **Step 4: Run tarot test subset and verify GREEN state**
Run:
- `cd mobile && npm test -- --runInBand app/__tests__/tarotReadingQuestionRefine.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/tarotResultFlip.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/tarotResultRedesign.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit tarot migration**
Run:
- `git add mobile/app/tarot mobile/app/__tests__/tarotReadingQuestionRefine.test.tsx mobile/app/__tests__/tarotResultFlip.test.tsx mobile/app/__tests__/tarotResultRedesign.test.tsx`
- `git commit -m "feat(mobile): migrate tarot flow to dark mode tokens"`
Expected: one focused commit

## Task 5: Migrate tabs, articles, numerology, login and i18n parity

**Files:**
- Modify: `mobile/app/(tabs)/home.tsx`
- Modify: `mobile/app/(tabs)/journal.tsx`
- Modify: `mobile/app/(tabs)/reflect.tsx`
- Modify: `mobile/app/(tabs)/gratitude.tsx`
- Modify: `mobile/app/(tabs)/profile.tsx`
- Modify: `mobile/app/articles/index.tsx`
- Modify: `mobile/app/articles/[id].tsx`
- Modify: `mobile/app/numerology/index.tsx`
- Modify: `mobile/app/login.tsx`
- Modify: `mobile/i18n/locales/en.ts` (if needed)
- Modify: `mobile/i18n/locales/vi.ts` (if needed)
- Test: `mobile/app/__tests__/articlesScreens.behavior.test.tsx`
- Test: `mobile/app/__tests__/journalNumerology.behavior.test.tsx`
- Test: `mobile/app/__tests__/gratitude.behavior.test.tsx`
- Test: `mobile/app/__tests__/coreScreensDesign.test.tsx`

- [ ] **Step 1: Update tests first for dark-mode expectations**
Adjust tests that hardcode legacy palette values to use current theme tokens.

- [ ] **Step 2: Run domain test subset and verify RED state**
Run:
- `cd mobile && npm test -- --runInBand app/__tests__/articlesScreens.behavior.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/journalNumerology.behavior.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/gratitude.behavior.test.tsx`
Expected: FAIL for expected style behavior drift

- [ ] **Step 3: Implement minimal screen migrations**
Replace hardcoded colors with theme tokens and preserve existing interactions.

- [ ] **Step 4: Verify i18n parity if strings changed**
Run: `cd mobile && npm run i18n:check`
Expected: parity check passes

- [ ] **Step 5: Run domain test subset and verify GREEN state**
Run:
- `cd mobile && npm test -- --runInBand app/__tests__/articlesScreens.behavior.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/journalNumerology.behavior.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/gratitude.behavior.test.tsx`
- `cd mobile && npm test -- --runInBand app/__tests__/coreScreensDesign.test.tsx`
Expected: PASS

- [ ] **Step 6: Commit screen migrations**
Run:
- `git add mobile/app mobile/i18n/locales/en.ts mobile/i18n/locales/vi.ts`
- `git commit -m "feat(mobile): complete dark mode migration for app screens"`
Expected: one focused commit

## Task 6: Final verification

**Files:**
- No file edits expected.

- [ ] **Step 1: Run lint and type-check**
Run:
- `cd mobile && npm run lint`
- `cd mobile && npm run type-check`
Expected: PASS

- [ ] **Step 2: Run full mobile tests**
Run: `cd mobile && npm test -- --runInBand`
Expected: PASS

- [ ] **Step 3: Hardcoded color safety sweep (runtime code only)**
Run:
- `rg "#([0-9a-fA-F]{3,8})|rgba\(" mobile/app mobile/components -g '!**/*.test.tsx'`
Expected: only intentional exceptions remain

- [ ] **Step 4: Create verification summary**
Capture command outputs, pass/fail counts, and any intentional exceptions.

- [ ] **Step 5: Commit verification-only adjustments (if any)**
Run commit only if code changed from verification fixes.
