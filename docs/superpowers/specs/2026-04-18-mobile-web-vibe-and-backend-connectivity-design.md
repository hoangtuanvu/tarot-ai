# Mobile Web-Vibe Redesign and Backend Connectivity Design

Date: 2026-04-18
Status: Approved for planning/implementation
Owner: GitHub Copilot + User

## 1. Goals

1. Redesign the mobile app so it matches the existing web frontend vibe (visual language, typography, gradients, emotional tone).
2. Expand mobile navigation from 4 tabs to 5 core tabs: Home, Journal, Tarot, Gratitude, Profile.
3. Add mobile screens for Journal and Gratitude as first-class tabs.
4. Add Numerology and Articles as stack/sub-screens (not tab items).
5. Perform a comprehensive backend-mobile connectivity verification and harden obvious failure paths.
6. Preserve all existing working auth flows (Google, Apple, Dev mode bypass).
7. Maintain EN/VI i18n parity for all user-facing copy.

## 2. Scope and Non-Goals

### In Scope

- Mobile visual redesign and UI system updates
- Mobile navigation and new screens (Journal, Gratitude, Numerology, Articles shell)
- Mobile API integration coverage checks against backend endpoints
- Mobile i18n updates in EN/VI
- Validation and testing for mobile and backend connectivity
- Documentation updates only if deployment/runtime steps are affected

### Out of Scope

- Backend feature additions that require new API contracts
- Web frontend visual changes
- Changing core authentication architecture
- New database schema unless implementation reveals a strict blocker

## 3. Design System for Mobile (Aligned to Web)

### 3.1 Colors and Theme Tokens

Adopt web-aligned baseline tokens for light theme:

- bg: #F9F5F1 (Healing Cream)
- textPrimary: #4A4A4A
- textSecondary: #7A7A7A
- textMuted: #A0A0A0
- accent remains purple-family but adjusted to match web tone where needed

Add gradient presets by screen:

- home: [#E9DFD2, #F9F5F1]
- journal: [#F9F5F1, #EDE8E3, #E8E3E0]
- tarot: [#D4C5E8, #B8E5E8]
- gratitude: [#F9F5F1, #FFEAE2]
- profile: [#E6DFEF, #F0EBF5]

Add emotion families (for chip UI and subtle accents):

- warm: peach/rose/coral
- cool: lavender/aqua/teal
- earth: mint/sage/sand

### 3.2 Typography

Match web brand fonts exactly:

- Primary/body/UI: Plus Jakarta Sans (400/500/600/700)
- Accent/spiritual display: Lora (400/500/600/700)

Usage:

- Headings and UI labels: Plus Jakarta Sans
- Select tarot-related emphasis (card titles, spiritual headings): Lora

### 3.3 Spacing/Radius/Shadow

- 8px spacing scale
- Card radius 24, controls radius 12-16
- Soft shadow profile to mimic web depth

## 4. Reusable Components

Create focused reusable components (no over-engineered full library):

1. GradientScreen
- Wraps each screen with route-specific gradient background.

2. HealingCard
- Unified card primitive with variants: default, elevated, glass-like.

3. HealingButton
- Variants: primary, secondary, outline, ghost; built-in loading/disabled states.

4. SectionHeader
- Consistent title + optional action link row.

5. EmotionChip
- Emoji + label selectable chip for Journal/Gratitude.

6. Enhanced BottomTab
- Keeps haptics; updates visual treatment to feel web-consistent.

## 5. Screen Architecture and UX

### 5.1 Tabs

Bottom tabs become:
- Home
- Journal
- Tarot
- Gratitude
- Profile

Reflect placeholder tab is removed.

### 5.2 Existing Screen Restyles

- Login: gradient atmosphere, updated typography, same auth logic.
- Home: redesigned cards and sections, quick actions, optional recent readings preview.
- Tarot list/reading/result: upgraded visual hierarchy, improved card styling, preserved flow.
- Profile: visual refresh + numerology entry point.

### 5.3 New Screens

- Journal tab (`journal.tsx`)
  - Create/list journal entries via existing journal endpoints.
- Gratitude tab (`gratitude.tsx`)
  - Create/list gratitude entries via existing gratitude endpoints.
- Numerology sub-screen (`/numerology/index.tsx`)
  - Display profile and daily reading with existing numerology APIs.
- Articles shell (`/articles/index.tsx`, `/articles/[id].tsx`)
  - Visual shell and placeholder content path for later integration.

## 6. Data Flow and Backend Connectivity

### 6.1 Confirmed API Contract Alignment

Mobile client already targets `/api/v1/tarot-ai` and has service groups for:
- auth
- readings
- agent
- cards/decks
- numerology/compatibility
- journal
- gratitude
- feedback
- notifications
- share

### 6.2 Connectivity Verification Plan

Comprehensive checks during implementation:

1. Environment/config:
- Verify mobile uses correct `EXPO_PUBLIC_API_BASE_URL` for local/prod.
- Verify interceptors send Bearer token + Accept-Language.

2. Auth lifecycle:
- Login paths (Google/Apple/Dev mode where available)
- Token persistence behavior
- 401 auto-clear behavior

3. Endpoint verification:
- Journal create/list
- Gratitude create/list
- Numerology profile/create + daily
- Tarot read flow still intact after UI changes

4. Error handling:
- Network down/offline messaging
- 4xx/5xx user feedback states
- Loading and disabled state coverage

## 7. i18n Requirements (EN/VI)

Every new label/string must be added in both:
- `mobile/i18n/locales/en.ts`
- `mobile/i18n/locales/vi.ts`

Validation requirement:
- Run parity script to ensure key completeness and parity before completion.

Translation conventions:
- Keep same key structure between locales.
- Avoid hardcoded UI strings in screen files.

## 8. Testing and Validation Strategy

### 8.1 Mobile validation

- Type check: `npx tsc --noEmit`
- Lint: `npm run lint` (if configured)
- i18n parity script
- Expo start sanity run (build starts cleanly)
- Manual happy-path checks on key flows

### 8.2 Backend connectivity checks

- Execute backend availability checks for endpoints used by new screens.
- If Python checks/scripts are needed, use backend virtual environment at `backend/venv`.
- Validate auth-protected calls with token and unauthenticated fallback behavior.

### 8.3 Web testing condition

No web UI code changes are planned in this scope. Therefore webapp visual testing is not mandatory for this change set. If any web file is touched, run web tests/build checks accordingly.

## 9. DB Migration and Deployment Impact

### 9.1 Database migration impact

Expected: No DB migration required.
Reason: This work consumes existing API routes/models and adds mobile UI only.

If implementation discovers missing backend fields/constraints that block required behavior, reassess and propose migration separately.

### 9.2 Deployment impact

Expected: Minimal.
Potential updates:
- Ensure mobile environment variable guidance is accurate in docs (API base URL and dev auth toggle usage).
- No backend deploy script change expected unless backend bugfix is required.

## 10. Risks and Mitigations

1. Risk: Visual mismatch despite token updates
- Mitigation: Centralized theme tokens + reusable components before broad screen edits.

2. Risk: EN/VI drift while adding screens
- Mitigation: Add strings in lockstep + parity validation before completion.

3. Risk: Endpoint behavior mismatch in real data states
- Mitigation: Comprehensive endpoint flow checks with error/empty/loading states.

4. Risk: Scope creep into backend redesign
- Mitigation: Keep backend changes only for blockers; document separately if needed.

## 11. Deliverables

1. Mobile theme/token update aligned to web style
2. New reusable UI primitives
3. 5-tab navigation with Journal + Gratitude
4. Numerology and Articles sub-screen shells
5. Updated EN/VI locales for all new copy
6. Backend-mobile connectivity verification results
7. Clear statement on DB migration/deployment impact in final report

## 12. Acceptance Criteria

1. Mobile visual language is noticeably aligned with web vibe (gradients, typography, card style).
2. Tabs are Home/Journal/Tarot/Gratitude/Profile.
3. Journal and Gratitude screens can create and list entries from backend.
4. Numerology screen can load profile/daily data using existing API.
5. All user-facing text has EN and VI keys with parity validation passing.
6. Type checks and runtime sanity checks pass.
7. No DB migration needed (or explicitly documented if discovered).
8. Deployment/documentation updates are provided if any runtime config changed.
