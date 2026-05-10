# Mobile–Web Alignment Design

**Date:** 2026-04-18  
**Approach:** Innovation-Led (C) — hero mobile experiences first, feature parity follows  
**Scope:** Full visual + feature alignment between `mobile/` (Expo/React Native) and `frontend/` (React/web)

---

## 1. Design Language

All changes flow from a unified design language applied across both phases.

### Typography
- **Headings & affirmations:** Lora (serif, italic) — loaded via `@expo-google-fonts/lora`
- **Body text:** Plus Jakarta Sans (system fallback acceptable initially)
- Applied to: affirmation cards, screen titles, tarot card meaning text, numerology insights

### Color Palette
Replace mobile's current `#7C3AED` (strong purple) accent with the web's healing palette:

| Token | Value | Use |
|---|---|---|
| Healing Cream | `#F9F5F1` | Screen backgrounds |
| Twilight Indigo | `#7B68A6` | Primary accent (replaces `#7C3AED`) |
| Lavender Mist | `#D4C5E8` | Tarot gradient, cards |
| Aqua Dream | `#B8E5E8` | Tarot gradient, calm states |
| Peach Glow | `#FBE7D5` | Home gradient, gratitude |
| Charcoal Soft | `#4A4A4A` | Primary text |
| Stone Gray | `#7A7A7A` | Secondary text / muted |

Update `mobile/constants/theme.ts`: change `accent` to `#7B68A6`, `accentLight/Mid/Subtle` to match, update `DarkColors.accent` to `#9B8CC4`.

### Animation Language

**Shared with web (implement via React Native Animated / Reanimated):**
- `fadeIn`: opacity 0→1 + translateY 12→0, 700ms ease-out
- `slideUp`: opacity 0→1 + translateY 16→0, 600ms ease-out, staggered per card
- `breathe`: scale 1→1.02→1 pulse, infinite, 3s cycle

**Mobile-only innovations:**
- `cardFlip3D`: rotateY 0→180° perspective transform on tarot card reveal (Reanimated)
- `springPop`: spring physics on card selection (Reanimated `withSpring`)
- `orbitIn`: satellite numbers animate in along arc paths (numerology)
- `counterRoll`: number increments visually from 0 to final value on first reveal
- Haptic feedback: `Haptics.impactAsync(Light)` on chip select, `Haptics.notificationAsync(Success)` on tarot reveal

---

## 2. Phase 1 — Hero Mobile Experiences

These three screens are built first and define the mobile identity.

### 2a. Tarot Screen Redesign

**Current state:** Static list of three spread options (HealingCard rows).

**Proposed:**

**Entry (spread selection):**
- Background: `Gradients.tarot` (`#D4C5E8` → `#B8E5E8`)
- Lora italic subtitle: *"What do you need to see today?"*
- Fan of 4 face-down cards rendered in a row with `rotate` transforms (-20°, -8°, +4°, +16°), each card styled with `#7B68A6` → `#9B8CC4` gradient, white border
- "Swipe to shuffle" gesture: `PanGestureHandler` reorders the fan with spring animation + `Haptics.selectionAsync()`
- Tap any card → navigates to reading screen with selected spread

**Reading screen (`/tarot/reading`):**
- Cards displayed face-down in a row
- Tap a card → 3D flip: `rotateY` 0→180° via Reanimated shared value, front face shows card image/emoji, back face shows meaning
- On flip completion: `Haptics.notificationAsync(NotificationFeedbackType.Success)` burst
- Card meaning text fades in below in Lora italic, 700ms
- "Swipe up" bottom sheet (via `@gorhom/bottom-sheet`) for full reading summary
- Share button in header → ShareDialog (port from web)

### 2b. Home Screen Redesign

**Current state:** Affirmation card + 3 journey action cards. No articles, no progress tracking.

**Proposed additions:**

**Affirmation Hero:**
- Keep existing `HealingCard` affirmation block
- Add `breathe` animation: `Animated.loop(Animated.sequence([...scale...]))` on the ✨ emoji
- Add soft radial glow behind card: `position:absolute` view with `#E6DFEF` radial opacity pulse

**Journey Action Cards — completion tracking:**
- No backend API for journey progress exists (web uses local `JourneyContext` + localStorage). Mobile: implement as a Zustand slice (`journeyStore`) persisted to AsyncStorage. Keys: `feel`, `heal`, `reflect` — reset at midnight.
- Completed actions show a `✓ done` badge (green pill, `#10B981`)
- Incomplete actions show `→` arrow
- On completion, `springPop` animation on the card + `Haptics.notificationAsync(NotificationFeedbackType.Success)`

**Articles Strip:**
- New `HealingArticlesStrip` component: horizontal `ScrollView`, `showsHorizontalScrollIndicator={false}`
- Data: same 6 articles as web (static array initially, same content)
- Each card: 110px wide, image placeholder (colored bg), title, tag, read time
- Tap → `router.push('/articles')` (stack screen at `mobile/app/articles/index.tsx`, already exists — not a tab, no nav changes needed)
- Section label: "Healing Reads" in small uppercase label style

**Feedback Card:**
- At bottom of scroll (above tab bar)
- `HealingCard` with MessageSquare icon, Lora title, subtitle, ChevronRight
- Opens in-app feedback form (link to existing feedback endpoint)

### 2c. Numerology Screen Redesign

**Current state:** Form input → profile numbers displayed as list rows + daily reading text.

**Proposed:**

**Orbital Number Display (replaces flat list):**
- Center circle (56px diameter): Life Path number in Lora bold, `#7B68A6` → `#9B8CC4` gradient, glow shadow
- Three satellite circles (24px): Destiny, Soul, Personality numbers, positioned at top-right, bottom-right, bottom-left
- On profile load: satellites animate in along 120° arc paths via Reanimated (`withDelay` + `withSpring`)
- Each number does a counter roll (0 → final) before settling
- Haptic tap on center circle → cycles through number meanings

**Tabs (port from web):**
- Tab 1 — **Today**: existing daily reading (day insight, journal prompt, tarot question)
- Tab 2 — **Cycles**: personal month + year insights (already in API response: `month_insight`, `year_insight`)
- Tab 3 — **Compatibility**: new — name + birth date input for a second person, calls same compatibility API as web

---

## 3. Phase 2 — Feature Parity

Screens that match web functionality closely, with Phase 1 design language applied.

### 3a. Journal Screen — 12 Emotions

**Current state:** 5 emotion chips (calm, grounded, strong, heavy, hopeful).

**Proposed:**
- Expand to 12 emotion chips matching web exactly:

| Emoji | ID | Color |
|---|---|---|
| 😇 | peaceful | `#FFD6E0` |
| 😍 | happy | `#D4C5E8` |
| 😔 | sad | `#A8B8D8` |
| 😰 | anxious | `#E8D4BA` |
| 😠 | angry | `#FFB8A8` |
| 🥺 | fragile | `#E8D4F0` |
| 🤯 | overwhelmed | `#D8C8E8` |
| 😖 | stressed | `#E89B8F` |
| 💭 | reflective | `#A8E6E3` |
| 🤔 | confused | `#D9C8B8` |
| 💪 | strong | `#7A9D7A` |
| 🌸 | serene | `#C8E6C9` |

- Each chip: pill shape, background = emotion color, label in Charcoal Soft
- Chip tap: `Haptics.selectionAsync()` + spring scale pop
- Prompt text in Lora italic: *"What's present in your heart today?"*
- After save: affirmation text appears below (fade in), then a Tarot CTA card nudge after 1.5s
- i18n keys: extend `mobile/i18n/locales/en.ts` and `vi.ts` with all 12 emotion labels

**Backend note:** API already accepts any `emoji` + `emotion_label` string — no backend changes needed for expanded emotions.

### 3b. Profile Screen — Tabbed with History + Insights

**Current state:** Simple settings list (Language, Theme, Notifications, Sign Out).

**Proposed structure — 3 tabs:**

**Tab 1 — History:**
- Unified activity feed: journal entries + tarot readings + gratitude entries, sorted by timestamp descending
- Each row: emoji, summary text, relative date, chevron → expand
- Tap to expand: shows full note / tarot reading / gratitude text in a bottom sheet
- Data: fetch from existing journal, tarot, and gratitude list APIs

**Tab 2 — Insights:**
- Streak counter: consecutive days with any activity (computed client-side from history)
- Achievement badges (3 initial): "7-day streak", "First Tarot", "Gratitude Starter" — unlocked based on history
- Mood trend: simple bar or line chart (`react-native-gifted-charts` or `victory-native`) showing emotion frequency over last 14 days

**Tab 3 — Settings:**
- Existing rows: Language, Theme, Notifications, Sign Out (unchanged)

**Header (all tabs):**
- Avatar circle (initials or Google photo), user name in Lora, streak count in Twilight Indigo
- Account menu consolidated here (Login/Logout/Backup actions move from floating to Profile tab)

---

## 4. Implementation Order

```
Phase 1
  1. Update theme tokens (accent color swap)
  2. Install + configure Lora font
  3. Home: breathing animation + completion tracking + articles strip + feedback card
  4. Tarot: card fan entry + 3D flip reading + bottom sheet + share
  5. Numerology: orbital display + tabs (Today/Cycles/Compatibility)

Phase 2
  6. Journal: 12 emotions + Lora prompt + post-save CTA
  7. Profile: tabbed layout + history feed + insights + badges
  8. i18n: fill all new EN/VI keys across both phases
```

---

## 5. Dependencies

| Package | Use | Already installed? |
|---|---|---|
| `@expo-google-fonts/lora` | Lora font | No — add |
| `react-native-reanimated` | 3D flip, spring, orbit | Yes — `~3.10.1` |
| `expo-haptics` | Haptic feedback | Yes (used in tab layout) |
| `@gorhom/bottom-sheet` | Tarot reading bottom sheet | No — add |
| `react-native-gifted-charts` or `victory-native` | Mood trend chart | No — add if Insights tab built |

---

## 6. Out of Scope

- Community feed / social features (web-only for now)
- Push notifications implementation
- Offline mode / sync conflict resolution
- Dark mode updates (design language changes apply to light mode first)
