# Bottom Navigation Aura Pill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the mobile bottom navigation to a healing Aura Pill style with Tarot as the central CTA.

**Architecture:** Keep Expo Router Tabs and extend only visual/tab-button rendering in the existing tabs layout. Introduce focused Tarot pill rendering and subtle glow animation in isolated components inside the layout file.

**Tech Stack:** React Native, Expo Router Tabs, expo-blur, expo-linear-gradient, expo-haptics, lucide-react-native

---

### Task 1: Baseline Test Pass for Existing Tab Layout

**Files:**
- Test: mobile/app/(tabs)/_layout.tsx

- [ ] **Step 1: Run mobile type-check before changes**

Run: `cd mobile && npm run type-check`
Expected: Command runs and reports current baseline state (may contain pre-existing errors).

- [ ] **Step 2: Record baseline errors touching tab layout (if any)**

Run: `cd mobile && npm run type-check 2>&1 | rg "app/\(tabs\)/_layout.tsx|error TS"`
Expected: Capture whether `_layout.tsx` currently contributes errors.

### Task 2: Implement Aura Pill Tab UI

**Files:**
- Modify: mobile/app/(tabs)/_layout.tsx

- [ ] **Step 1: Add focused tab icon primitives**

Implement two focused renderers in `_layout.tsx`:
- a standard icon renderer with subtle active indicator
- a Tarot pill renderer with warm gradient and elevated focused style

- [ ] **Step 2: Add soft pulse animation for focused Tarot state**

Use `Animated.Value` and looped timing only when Tarot is focused.
Expected: Subtle scale/opacity pulse with low amplitude.

- [ ] **Step 3: Update tab bar shell style**

Tune `tabBarStyle`, `tabBarLabelStyle`, and background tint based on theme for a healing, soft surface.

### Task 3: Verify and Stabilize

**Files:**
- Test: mobile/app/(tabs)/_layout.tsx

- [ ] **Step 1: Run type-check after changes**

Run: `cd mobile && npm run type-check`
Expected: No new type-check errors from `_layout.tsx`.

- [ ] **Step 2: If there are new `_layout.tsx` errors, patch and re-run**

Run: `cd mobile && npm run type-check 2>&1 | rg "app/\(tabs\)/_layout.tsx|error TS"`
Expected: `_layout.tsx`-related issues resolved.

- [ ] **Step 3: Sanity-check runtime behavior in Expo**

Run: `cd mobile && npx expo start --clear`
Expected: Tabs render, Tarot appears as centered pill CTA, navigation still works.
