# Mobile: Reflect Tab (merged) + Cosmos Tab (Numerology)
**Date:** 2026-05-06  
**Status:** Approved  

---

## 1. Overview

Two coordinated changes to the mobile app:

| Change | Summary |
|--------|---------|
| **Reflect Tab** | Merge the existing `Journal` and `Gratitude` tabs into a single unified `Reflect` tab with a Moon icon |
| **Cosmos Tab** | Port the web Numerology feature to mobile as a new `Cosmos` tab with a Sparkles icon |

**Resulting tab bar:**
```
Before:  Home | Journal | [Tarot] | Gratitude | Profile
After:   Home | Reflect  | [Tarot] | Cosmos    | Profile
```

All backend APIs already exist and are wired in `mobile/services/api.ts`. No backend changes required.

---

## 2. Reflect Tab — Merged Journal + Gratitude

### 2.1 Mental Model

One tab containing a **unified history feed** of both journal entries and gratitude entries.  
A single **`+` button** opens a **choice bottom sheet** to begin either practice.  
Both existing UX flows (journal multi-step, gratitude breathing pause) are preserved unchanged.

### 2.2 Navigation / Tab Config

- **Tab name:** `Reflect`  
- **Tab icon:** `Moon` from `lucide-react-native`  
- **File:** `mobile/app/(tabs)/reflect.tsx` (currently a placeholder with `href: null` → promoted to full tab)  
- **Tab position:** Replaces `journal` (left of Tarot center pill)  
- **Remove from tab bar:** `journal` and `gratitude` (both files kept as utility/flow components; their internal logic is imported, not deleted)

### 2.3 Screen: Main Feed

```
┌─────────────────────────────────────┐
│  🌙  Reflect              [+ New]   │  ← ScreenHeader with Moon icon
│  ─────────────────────────────────  │
│  🔥 12-day streak · 47 entries      │  ← Stats bar (streak from gratitudeApi.getStreak)
│                                     │
│  ── Today ─────────────────────     │  ← Date section header
│  ┌───────────────────────────────┐  │
│  │ 📓 Journal  · 😇 Peaceful    │  │  ← Entry card (Journal type)
│  │ "I needed to slow down…"     │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │ 🌱 Gratitude · hopeful       │  │  ← Entry card (Gratitude type)
│  │ "Morning coffee, sunlight…"  │  │
│  └───────────────────────────────┘  │
│                                     │
│  ── Yesterday ──────────────────    │
│  ┌───────────────────────────────┐  │
│  │ 📓 Journal  · 💭 Reflective  │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘
```

**Entry card anatomy:**
- Left pill: `📓 Journal` (indigo tint) or `🌱 Gratitude` (green tint)  
- Emotion/mood chip: emoji + label  
- Preview text (1 line truncated)  
- Tap → expand entry detail (bottom sheet or inline expand, same as current behavior)

**Stats bar:**  
- Combines gratitude streak + total entry count (journal + gratitude combined)  
- Uses `gratitudeApi.getStreak()` for streak; local count for totals  

### 2.4 Create Flow — Choice Sheet

Tapping `+ New` opens a **modal bottom sheet** with two choices:

```
┌─────────────────────────────────────┐
│  What kind of reflection?           │  ← Sheet title
│                                     │
│  ┌─────────────────────────────┐    │
│  │  📓  Journal                │    │
│  │  Express an emotion,        │    │
│  │  work through something     │    │
│  └─────────────────────────────┘    │
│                                     │
│  ┌─────────────────────────────┐    │
│  │  🌱  Gratitude              │    │
│  │  Acknowledge what's good,   │    │
│  │  start with a breath        │    │
│  └─────────────────────────────┘    │
│                                     │
│            [Cancel]                 │
└─────────────────────────────────────┘
```

- **Journal** → opens existing Journal multi-step flow (emotion picker → 3-step form)  
- **Gratitude** → opens existing Gratitude flow (breathing pause choice → gratitude writing)  
- Both flows push as modal screens or stay as internal state machines within reflect.tsx

### 2.5 Data Fetching

```typescript
// Merged feed
const { data: journalEntries }  = useQuery(['journal'],  () => journalApi.list())
const { data: gratitudeEntries } = useQuery(['gratitude'], () => gratitudeApi.list())

// Merge, sort by timestamp desc, group by date
const mergedFeed = sortAndGroup([
  ...journalEntries.map(e => ({ ...e, type: 'journal' })),
  ...gratitudeEntries.map(e => ({ ...e, type: 'gratitude' })),
])
```

### 2.6 Navigation Approach

**Key decision:** journal.tsx and gratitude.tsx are NOT refactored. They stay as-is, hidden from the tab bar (`href: null`), and remain navigable via `router.push()`.

```
reflect.tsx manages:
  - Unified history feed (query both APIs, merge, group by date)
  - + New button → shows choice bottom sheet (local state: showChoiceSheet)

Choice sheet selection:
  "Journal"    → router.push('/(tabs)/journal')
  "Gratitude"  → router.push('/(tabs)/gratitude')

Both existing screens navigate back naturally after completion.
reflect.tsx invalidates queries on `useFocusEffect`.
```

This approach: zero risk to existing flows, minimal code changes, maximum reuse.

### 2.7 i18n Keys Required

The project uses flat locale objects in `mobile/i18n/locales/en.ts` and `vi.ts`. Add to the top-level `tabs` object and add new `reflect` and `cosmos` top-level keys.

```typescript
// In tabs object (both en.ts and vi.ts):
reflect: 'Reflect',
cosmos: 'Cosmos',

// New top-level 'reflect' key:
reflect: {
  title: 'Reflect',
  stats: {
    streak: '{{count}}-day streak',
    entries: '{{count}} entries',
  },
  choiceSheet: {
    title: 'What kind of reflection?',
    journal: 'Journal',
    journalDesc: 'Express an emotion, work through something',
    gratitude: 'Gratitude',
    gratitudeDesc: 'Acknowledge what\'s good, start with a breath',
    cancel: 'Cancel',
  },
  feedEmpty: 'Nothing yet. Start your first reflection today.',
  entryTypeJournal: 'Journal',
  entryTypeGratitude: 'Gratitude',
}
```

---

## 3. Cosmos Tab — Numerology (Daily + Profile)

### 3.1 Tab Config

- **Tab name:** `Cosmos`  
- **Tab icon:** `Sparkles` from `lucide-react-native` (already imported in `_layout.tsx`)  
- **File:** `mobile/app/(tabs)/cosmos.tsx` (new file)  
- **Tab position:** Replaces `gratitude` (right of Tarot center pill)  

### 3.2 Onboarding State (no profile exists)

When `numerologyApi.getProfile()` returns 404/null:

```
┌─────────────────────────────────────┐
│                                     │
│      ✨  ✦  ·  ✦  ✨               │  ← constellation animation (Animated API)
│                                     │
│   Discover Your                     │
│   Cosmic Blueprint                  │  ← Lora serif, large
│                                     │
│   Your birth date and name hold     │
│   ancient numerical wisdom.         │  ← Body copy
│   Unlock your Life Path,            │
│   Destiny, Soul & Personality.      │
│                                     │
│  ┌─────────────────────────────┐    │
│  │  Full Name                  │    │  ← TextInput
│  └─────────────────────────────┘    │
│  ┌─────────────────────────────┐    │
│  │  Birth Date   DD/MM/YYYY   │    │  ← Date picker
│  └─────────────────────────────┘    │
│                                     │
│  [ Reveal My Numbers ]              │  ← HealingButton (gradient)
│                                     │
└─────────────────────────────────────┘
```

- On submit: `numerologyApi.createProfile({ full_name, birth_date })` → transition to main screen  
- Validation: name min 2 chars, letters + spaces + Vietnamese accents; birth date required  
- Error states: inline validation messages below fields  

### 3.3 Main Screen (scrollable, single page)

**Section A — Today's Energy (hero card)**

```
┌─────────────────────────────────────────┐
│  ✨ Cosmos                   [edit ✎]   │  ← ScreenHeader + edit profile icon
│  ─────────────────────────────────────  │
│                                         │
│  ┌─── TODAY'S ENERGY ─────────────────┐ │
│  │  Tuesday, May 6                    │ │  ← Date
│  │                                    │ │
│  │          7                         │ │  ← Personal Day Number (Lora, 72px)
│  │   Personal Day                     │ │
│  │                                    │ │
│  │  "A day for introspection and      │ │  ← day_insight (AI text)
│  │   quiet wisdom. Turn inward…"      │ │
│  │                                    │ │
│  │  ┌──────────────────────────────┐  │ │  ← Tappable chip → Reflect tab (journal flow)
│  │  │ 📓 Journal Prompt          → │  │ │    with day_journal_prompt pre-filled
│  │  └──────────────────────────────┘  │ │
│  │  ┌──────────────────────────────┐  │ │  ← Tappable chip → Tarot tab
│  │  │ 🃏 Tarot Question           → │  │ │    (day_tarot_question as context)
│  │  └──────────────────────────────┘  │ │
│  └────────────────────────────────────┘ │
```

**Section B — This Month (collapsible)**

```
│  ▾ THIS MONTH  · Personal 3            │  ← tap to expand/collapse
│  ┌───────────────────────────────────┐ │
│  │  "A time of creative expression…" │ │  ← month_insight
│  │                                   │ │
│  │  Journal prompts this month:      │ │
│  │  · "What brings you joy lately?"  │ │  ← month_journal_prompts[]
│  │  · "How are you expressing…"      │ │
│  └───────────────────────────────────┘ │
```

**Section C — This Year (collapsible)**

```
│  ▾ THIS YEAR   · Personal 11           │
│  ┌───────────────────────────────────┐ │
│  │  "A master year of intuition…"    │ │  ← year_insight
│  └───────────────────────────────────┘ │
```

**Section D — Your Core Numbers (2×2 grid)**

```
│  ─── YOUR CORE NUMBERS ─────────────   │
│  ┌────────────┐  ┌────────────┐        │
│  │ Life Path  │  │  Destiny   │        │
│  │     7      │  │     3      │        │  ← tap → bottom sheet with full meaning
│  │ Inner Wisdom│  │Expression  │        │
│  └────────────┘  └────────────┘        │
│  ┌────────────┐  ┌────────────┐        │
│  │    Soul    │  │Personality │        │
│  │     1      │  │     5      │        │
│  │ Initiator  │  │ Adventurer │        │
│  └────────────┘  └────────────┘        │
```

**Number detail bottom sheet (on tap):**
- Full title + subtitle (from `numerologyContent.ts` web util, ported to mobile)
- Core description paragraph  
- Strengths (5 items, chip list)  
- Challenges (3 items)  
- 3 affirmations  
- 3 journal prompts (tappable → Reflect tab with prompt pre-filled)

### 3.4 Loading States

- Skeleton cards for hero section while `getDailyReading()` loads  
- Profile loaded via `getFullAnalysis()` (single API call returns both)  
- Pull-to-refresh invalidates both `numerologyProfile` and `numerologyDailyReading` queries  

### 3.5 Edit Profile Flow

- Edit icon (pencil) in header → opens modal with name + birthdate pre-filled  
- On save: `createProfile()` (which is also the update endpoint)  
- Invalidates all numerology queries on success  

### 3.6 Cross-Tab Navigation

```typescript
// Journal prompt chip in Cosmos taps → navigate to Reflect tab,
// open journal flow with prompt pre-filled
router.push('/(tabs)/reflect?mode=journal&prompt=<encoded_prompt>')

// Tarot chip → navigate to Tarot tab
router.push('/(tabs)/tarot')
```

The `reflect.tsx` will read `searchParams.prompt` on mount and auto-open the journal flow if present.

### 3.7 i18n Keys Required

The project uses flat locale objects. The existing `numerology` key in `en.ts` / `vi.ts` is minimal and must be expanded. Also add `cosmos` to the `tabs` object.

```typescript
// In tabs object:
cosmos: 'Cosmos',

// Replace the existing sparse 'numerology' key with a full 'cosmos' key:
cosmos: {
  title: 'Cosmos',
  onboarding: {
    headline: 'Discover Your Cosmic Blueprint',
    body: 'Your birth date and name carry ancient numerical wisdom. Unlock your Life Path, Destiny, Soul & Personality.',
    namePlaceholder: 'Full Name',
    datePlaceholder: 'Birth Date',
    cta: 'Reveal My Numbers',
    nameError: 'Please enter your full name (letters and spaces only)',
    dateError: 'Please enter a valid birth date',
  },
  sections: {
    today: "Today's Energy",
    personalDay: 'Personal Day',
    thisMonth: 'This Month',
    personalMonth: 'Personal Month',
    thisYear: 'This Year',
    personalYear: 'Personal Year',
    coreNumbers: 'Your Core Numbers',
    lifePath: 'Life Path',
    destiny: 'Destiny',
    soul: 'Soul',
    personality: 'Personality',
  },
  chips: {
    journalPrompt: 'Journal Prompt',
    tarotQuestion: 'Tarot Question',
  },
  editProfile: 'Edit Profile',
  loading: 'Reading the cosmos…',
  loadError: 'Could not load your cosmic reading.',
  numberDetail: {
    strengths: 'Strengths',
    challenges: 'Challenges',
    affirmations: 'Affirmations',
    journalPrompts: 'Journal Prompts',
  },
}
```

> **Note:** The old `numerology` key remains in the file (used by existing code, if any) and can be removed in a follow-up cleanup pass.

### 3.8 Numerology Content (port from web)

Copy `frontend/src/utils/numerologyContent.ts` into `mobile/utils/numerologyContent.ts`.  
This provides all number meanings (1–9) with titles, descriptions, strengths, affirmations, etc.  
No API call needed — pure static content, same data the web uses.

---

## 4. Changes Summary

### Files to Create
| File | Purpose |
|------|---------|
| `mobile/app/(tabs)/cosmos.tsx` | Numerology main screen |
| `mobile/utils/numerologyContent.ts` | Ported number meanings (copy/adapt from `frontend/src/utils/numerologyContent.ts`) |

### Files to Modify
| File | Change |
|------|--------|
| `mobile/app/(tabs)/reflect.tsx` | Replace redirect stub with full Reflect hub screen |
| `mobile/app/(tabs)/_layout.tsx` | Promote `reflect` to visible tab (remove `href: null`); add `cosmos` tab; set `journal` and `gratitude` to `href: null` |
| `mobile/i18n/locales/en.ts` | Add `reflect`, `cosmos` top-level keys; add `reflect`/`cosmos` to `tabs` object |
| `mobile/i18n/locales/vi.ts` | Same as above in Vietnamese |

### Files to Keep Unchanged (hidden from tab bar, still routable)
| File | Status |
|------|--------|
| `mobile/app/(tabs)/journal.tsx` | Set to `href: null` in layout; still routable via `router.push('/(tabs)/journal')` |
| `mobile/app/(tabs)/gratitude.tsx` | Set to `href: null` in layout; still routable via `router.push('/(tabs)/gratitude')` |

---

## 5. Visual Design System

| Element | Spec |
|---------|------|
| **Reflect — entry type pill** | Journal: `rgba(99,102,241,0.15)` bg, `#6366F1` text / Gratitude: `rgba(34,197,94,0.15)` bg, `#22C55E` text |
| **Cosmos — hero card** | Deep purple gradient `['#1a1035', '#2d1b69']`, subtle star pattern using `·` characters |
| **Cosmos — number display** | Lora serif, 72px weight 700, color `colors.accent` |
| **Core number cards** | 2×2 grid, each `HealingCard` component with number in large Lora, subtitle below |
| **Collapsible sections** | Animated height with `LayoutAnimation` or `Animated.Value`, chevron rotates 180° |

---

## 6. Testing Plan

### Unit Tests
- `numerologyContent.ts` — verify all 9 numbers have required fields
- `reflect.tsx` — merged feed renders both entry types correctly  
- `cosmos.tsx` — onboarding shows when no profile; main screen shows when profile exists

### Integration Tests
- Profile creation flow (Cosmos onboarding → main screen transition)
- Reflect choice sheet → both flows complete → entries appear in feed
- Cross-tab deeplink: Cosmos journal prompt chip → opens Reflect with prompt pre-filled

### Manual QA Checklist
- [ ] Tab bar shows Moon (Reflect) and Sparkles (Cosmos) correctly on iOS + Android
- [ ] Journal entries from old tab visible in new Reflect feed
- [ ] Gratitude entries from old tab visible in new Reflect feed
- [ ] Cosmos onboarding form validates name and birthdate properly
- [ ] Daily reading loads and displays AI insights
- [ ] Month/Year sections collapse and expand smoothly
- [ ] Core number taps open bottom sheet with full content
- [ ] Edit profile flow saves and refreshes data
- [ ] Pull-to-refresh works on Cosmos screen
- [ ] Dark mode correct across both new screens
- [ ] Vietnamese language strings displayed throughout

---

## 7. Out of Scope (v1)

- Compatibility reading (web feature, not included in this mobile v1)
- Numerology share links (web feature)
- Push notifications tied to numerology daily reading
- Reflect tab search/filter
