# Mobile Journal Reflection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the mobile Journal tab to a two-step guided reflection flow that improves emotional depth while keeping current API compatibility.

**Architecture:** Keep existing Journal screen as the single container for list + entry creation. Replace one-step modal note input with a two-step reflection sheet state machine in the same file, and extend i18n keys for prompts and feedback. Validate behavior through focused React test updates before and after implementation.

**Tech Stack:** React Native, Expo Router, TypeScript, React Query, react-i18next, Jest + react-test-renderer.

---

### Task 1: Add failing tests for guided reflection flow

**Files:**
- Modify: `mobile/app/__tests__/journalNumerology.behavior.test.tsx`

- [ ] **Step 1: Add tests for 2-step flow and note composition**
- [ ] **Step 2: Run targeted journal test to verify failures**
Run: `cd mobile && npm test -- app/__tests__/journalNumerology.behavior.test.tsx --runInBand`
Expected: FAIL due to missing new strings/flow behavior.

- [ ] **Step 3: Commit test-only change**
Run:
`git add mobile/app/__tests__/journalNumerology.behavior.test.tsx`
`git commit -m "test(journal): cover guided reflection flow"`

### Task 2: Implement Journal guided reflection UI/UX

**Files:**
- Modify: `mobile/app/(tabs)/journal.tsx`

- [ ] **Step 1: Add state model for reflection steps and safe close/discard behavior**
- [ ] **Step 2: Replace single-step modal with 2-step reflection sheet**
- [ ] **Step 3: Add selected emotion feedback and primary CTA on main screen**
- [ ] **Step 4: Compose structured note payload from optional inputs**
- [ ] **Step 5: Improve timeline preview/no-note experience and success feedback**
- [ ] **Step 6: Run targeted test and iterate until green**
Run: `cd mobile && npm test -- app/__tests__/journalNumerology.behavior.test.tsx --runInBand`
Expected: PASS.

- [ ] **Step 7: Commit implementation change**
Run:
`git add mobile/app/(tabs)/journal.tsx`
`git commit -m "feat(journal): add two-step guided reflection flow"`

### Task 3: Add localized copy for new reflection interactions

**Files:**
- Modify: `mobile/i18n/locales/vi.ts`
- Modify: `mobile/i18n/locales/en.ts`

- [ ] **Step 1: Add new journal keys for CTA, step labels, prompts, and messages**
- [ ] **Step 2: Ensure fallback-safe prompt map keys exist in both locales**
- [ ] **Step 3: Run tests for regressions**
Run: `cd mobile && npm test -- app/__tests__/journalNumerology.behavior.test.tsx --runInBand`
Expected: PASS.

- [ ] **Step 4: Commit i18n updates**
Run:
`git add mobile/i18n/locales/vi.ts mobile/i18n/locales/en.ts`
`git commit -m "feat(i18n): add guided journal reflection copy"`

### Task 4: Verify and quality gate

**Files:**
- Modify (if needed): `mobile/app/(tabs)/journal.tsx`
- Modify (if needed): `mobile/app/__tests__/journalNumerology.behavior.test.tsx`

- [ ] **Step 1: Run focused quality checks**
Run: `cd mobile && npm run type-check`
Expected: no new type errors introduced by Journal changes.

- [ ] **Step 2: Run targeted journal tests again**
Run: `cd mobile && npm test -- app/__tests__/journalNumerology.behavior.test.tsx --runInBand`
Expected: PASS.

- [ ] **Step 3: Optional polish commit if fixes needed**
Run:
`git add <changed files>`
`git commit -m "chore(journal): finalize reflection ux polish"`
