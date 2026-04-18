# Mobile App Redesign — Vibrant Light Direction

**Date:** 2026-04-18  
**Scope:** All screens — Design System, Tab Bar, Home, Tarot, Journal, Gratitude, Profile  
**Approach:** Design System + Screens (Approach B) — update tokens first, then redesign each screen. No logic changes.

---

## 1. Design Direction

**Vibrant Light** — mirrors the web landing page (`healinglinh.life`):
- Light base with a slight purple tint (`#F5F3FF`) instead of warm cream (`#F9F5F1`)
- Vibrant purple accent (`#9D4EDD`) instead of muted `#7B68A6`
- Glassmorphism cards (`rgba(255,255,255,0.72)` + backdrop blur) floating on gradient backgrounds
- Subtle gradient blobs (blur circles) on each screen background
- Lora serif for headings, Plus Jakarta Sans for body — unchanged
- Eyebrow labels in `✦ ALL CAPS SPACED ✦` style
- All CTAs use gradient button (`#9D4EDD → #7B2CBF`) with glow shadow

---

## 2. Design System Changes

### `mobile/constants/theme.ts`

| Token | Before | After |
|---|---|---|
| `bg` | `#F9F5F1` | `#F5F3FF` |
| `accent` | `#7B68A6` | `#9D4EDD` |
| `accentLight` | `rgba(123,104,166,0.14)` | `rgba(157,78,221,0.12)` |
| `accentMid` | `rgba(123,104,166,0.22)` | `rgba(157,78,221,0.22)` |
| `accentSubtle` | `rgba(123,104,166,0.06)` | `rgba(157,78,221,0.06)` |
| `textPrimary` | `#4A4A4A` | `#2D1B4E` |
| `cardBg` | `#FFFFFF` | `rgba(255,255,255,0.72)` |
| `tabBarBg` | `#FFFFFF` | `rgba(255,255,255,0.72)` (glass) |
| `tabBarBorder` | `#E8E0D8` | `rgba(157,78,221,0.18)` |
| `border` | `#E8E0D8` | `rgba(157,78,221,0.15)` |
| `surfaceSoft` | `rgba(255,255,255,0.68)` | `rgba(255,255,255,0.65)` |

Add new gradient tokens:

```ts
export const Gradients = {
  home:      ['#F5F3FF', '#EEF0FF', '#F0FDFA'],
  journal:   ['#F5F3FF', '#EEF0FF', '#F5FFFE'],
  tarot:     ['#1A0A2E', '#2D1B4E', '#0F3460'],   // dark mystical
  gratitude: ['#FFF5F8', '#FFEEF4', '#FFF0FA'],   // rose
  profile:   ['#F0EEFF', '#F5F3FF', '#EEF5FF'],
}
```

Add `accentGradient` colors:
```ts
accentGradient: ['#9D4EDD', '#7B2CBF'],
accentGlow: 'rgba(157,78,221,0.4)',
roseAccent: '#E54F80',
roseGlow: 'rgba(229,79,128,0.35)',
```

### `mobile/tailwind.config.js`

Add custom colors to mirror web tokens:

```js
theme: {
  extend: {
    colors: {
      accent:    '#9D4EDD',
      'accent-dark': '#7B2CBF',
      'bg-base':  '#F5F3FF',
      'text-deep': '#2D1B4E',
      rose:      '#E54F80',
    }
  }
}
```

---

## 3. Tab Bar — Glassmorphism

**File:** `mobile/app/(tabs)/_layout.tsx`

**Dependency:** Install `expo-blur` (`npx expo install expo-blur`) for native blur effect on iOS. Android falls back to semi-transparent bg.

Changes:
- Use `tabBarBackground` prop to render a `BlurView` (intensity 80, tint `'light'`) from `expo-blur` as the tab bar background
- `tabBarStyle.backgroundColor` → `'transparent'` (BlurView handles it)
- `tabBarStyle.borderColor` → `rgba(157,78,221,0.18)`
- Shadow: `shadowColor: '#9D4EDD'`, `shadowOpacity: 0.12`, `shadowRadius: 12`, `shadowOffset: {width:0, height:-2}` (iOS), `elevation: 8` (Android)
- Active tab (Tarot/Sparkles): render a `LinearGradient` pill container (`['#9D4EDD','#7B2CBF']`, `borderRadius: 18`, `width: 52`, `height: 36`) wrapping the icon
- Active pill shadow: `shadowColor: '#9D4EDD'`, `shadowOpacity: 0.45`, `shadowRadius: 10`
- Inactive icons: opacity 0.45, stroke color `#94a3b8`
- Active dot indicator: removed (pill replaces it)
- `tabBarActiveTintColor` → `#9D4EDD`

---

## 4. Home Screen

**File:** `mobile/app/(tabs)/home.tsx`

### Background
`GradientScreen` colors: `['#F5F3FF', '#EEF0FF', '#F0FDFA']`

Add 2 decorative blur blobs (absolute-positioned `View` with `borderRadius` and low opacity) — top-right purple, bottom-left teal.

### Hero Card
- `HealingCard` gets `backgroundColor: 'rgba(255,255,255,0.72)'`, `borderColor: 'rgba(157,78,221,0.18)'`
- Glass effect via semi-transparent bg — no blur needed on cards, the gradient background behind shows through
- Add trust badge pill above hero content: `✦ Companion tinh thần` with purple border
- Brand logo halo: `LinearGradient` `['rgba(157,78,221,0.15)','rgba(6,214,160,0.1)']`, shadow: `shadowColor:'#9D4EDD', shadowOpacity:0.2, shadowRadius:10`
- `brandTitle` color: `#2D1B4E`
- CTA button: `LinearGradient` `['#9D4EDD','#7B2CBF']`, shadow: `shadowColor:'#9D4EDD', shadowOpacity:0.4, shadowRadius:14, shadowOffset:{width:0,height:4}`
- Meta pills: `borderColor: rgba(157,78,221,0.15)`

### Journey Action Cards
- Background: `rgba(255,255,255,0.65)` + `borderColor: rgba(157,78,221,0.12)` for neutral cards
- Tarot card: gradient `rgba(157,78,221,0.12) → rgba(6,214,160,0.08)` with slightly stronger border
- Arrow icon color: `#9D4EDD`
- `textPrimary` → `#2D1B4E`

### Section headings
- Lora font, color `#2D1B4E`

---

## 5. Tarot Screen

**File:** `mobile/app/(tabs)/tarot.tsx`

### Background
`GradientScreen` colors: `['#1A0A2E', '#2D1B4E', '#0F3460']`

Add star dots — small absolute `View` circles (2–3px, white at low opacity) scattered across the top third.

### Hero Section
- Eyebrow label: `✦ T A R O T ✦`, color `#C77DFF`, letterSpacing 4
- Glyph emoji: add `textShadowColor: 'rgba(157,78,221,0.6)'`, `textShadowRadius: 12`
- Title color: `#F0E6FF`
- Subtitle color: `#9B8CC4`

### Question Card
- Background: `rgba(255,255,255,0.08)`, border: `rgba(199,125,255,0.25)`, blur effect
- Label color: `#C77DFF`
- Input background: `rgba(255,255,255,0.06)`, border: `rgba(199,125,255,0.2)`, text: `rgba(240,230,255,0.4)` (placeholder)

### Spread List Cards (`SpreadListCard`)
- Default: `rgba(255,255,255,0.07)` bg, `rgba(199,125,255,0.2)` border
- Featured (first/recommended): gradient `rgba(157,78,221,0.2) → rgba(6,214,160,0.1)`, stronger border
- Icon wrap: `rgba(157,78,221,0.25)` circle
- Name color: `#F0E6FF`, description: `#9B8CC4`
- Arrow: `#C77DFF`

### "Or choose" divider
- Color: `rgba(155,140,196,0.7)`, letterSpacing 1

---

## 6. Journal Screen

**File:** `mobile/app/(tabs)/journal.tsx`

### Background
`GradientScreen` colors: `['#F5F3FF', '#EEF0FF', '#F5FFFE']`  
Add top-right purple blob.

### Eyebrow
`✦ NHẬT KÝ ✦`, color `#9D4EDD`

### Emotion Chips (`EmotionChip`)
- Selected: gradient `#9D4EDD → #7B2CBF`, white text
- Unselected: `rgba(157,78,221,0.1)` bg, `rgba(157,78,221,0.2)` border, `#7B2CBF` text

### Note Input Card
- Glass card: `rgba(255,255,255,0.72)` bg, `rgba(157,78,221,0.15)` border
- Input bg: `rgba(157,78,221,0.04)`, border `rgba(157,78,221,0.12)`
- Label: `#9D4EDD`, uppercase
- Save button: gradient `#9D4EDD → #7B2CBF` + glow

### History Entries
- Glass card each: `rgba(255,255,255,0.65)` bg, `rgba(157,78,221,0.1)` border
- Emoji bubble: `rgba(157,78,221,0.12)` bg

---

## 7. Gratitude Screen

**File:** `mobile/app/(tabs)/gratitude.tsx`

### Background
`GradientScreen` colors: `['#FFF5F8', '#FFEEF4', '#FFF0FA']`  
Add top-right rose blob: `rgba(229,79,128,0.08)`.

### Accent color override
All accent references for this screen: `#E54F80` (rose) instead of purple.

### Eyebrow
`✦ BIẾT ƠN ✦`, color `#E54F80`

### Glyph
💝 with `textShadowColor: 'rgba(229,79,128,0.3)'`

### Input Card
- Glass: `rgba(255,255,255,0.78)`, border `rgba(229,79,128,0.18)`
- Input: `rgba(229,79,128,0.04)` bg, border `rgba(229,79,128,0.12)`
- Save button: `LinearGradient` `['#E54F80','#C4386A']`, shadow: `shadowColor:'#E54F80', shadowOpacity:0.35, shadowRadius:10`

### Streak Card
- Glass card with 🔥 emoji, bold streak number in `#2D1B4E`

### Past Entry Cards
- Italic quote text, `#2D1B4E`, `rgba(229,79,128,0.1)` border

---

## 8. Profile Screen

**File:** `mobile/app/(tabs)/profile.tsx`

### Background
`GradientScreen` colors: `['#F0EEFF', '#F5F3FF', '#EEF5FF']`

### Avatar Card
- Glass card: `rgba(255,255,255,0.75)`, border `rgba(157,78,221,0.15)`
- Avatar circle: gradient `rgba(157,78,221,0.2) → rgba(6,214,160,0.1)`, border `rgba(157,78,221,0.25)`
- Name: Lora serif, `#2D1B4E`

### Settings Rows
Group all rows inside one `HealingCard` with dividers between rows (instead of individual cards).  
Each row:
- Icon: rounded-square badge `28×28`, `borderRadius: 8`, `rgba(157,78,221,0.1)` bg, emoji or icon inside
- Label: `#2D1B4E`, medium weight
- Value: `#9D4EDD`, semibold
- Chevron: `#94a3b8`
- Divider: `rgba(157,78,221,0.08)`

### Sign Out
- Separate card with `rgba(239,68,68,0.05)` bg, red border, red text — no gradient

---

## 9. Shared Components to Update

### `HealingCard` (`mobile/components/HealingCard.tsx`)
- Default `borderColor` → `rgba(157,78,221,0.15)`
- Elevated variant shadow: `shadowColor: '#9D4EDD'`

### `HealingButton` (`mobile/components/HealingButton.tsx`)
- Primary variant: `LinearGradient` `['#9D4EDD','#7B2CBF']`, shadow: `shadowColor:'#9D4EDD', shadowOpacity:0.4, shadowRadius:14`
- Secondary variant: `rgba(157,78,221,0.1)` bg, `rgba(157,78,221,0.2)` border

### `SpreadListCard` (`mobile/components/SpreadListCard.tsx`)
- Adapt to accept dark/light mode via `useTheme()` — on Tarot screen (dark bg) render dark glass variant

### `ScreenHeader` / `SectionHeader`
- Title color: `#2D1B4E`

---

## 10. What Does NOT Change

- All business logic, API calls, state management
- i18n strings
- Navigation structure
- `LoraText`, `TarotLoadingSpinner`, `HealingArticlesStrip` (minor color token updates only)
- Dark mode tokens (`DarkColors`) — update separately if needed

---

## Success Criteria

1. `accent` color throughout app reads as vibrant `#9D4EDD`, not muted grey-purple
2. Tab bar is glassmorphic — floats visually above screen content
3. Tarot screen feels dark and mystical — not pastel
4. Home screen hero card has clear visual hierarchy with trust badge + gradient CTA
5. Journal and Gratitude have distinct accent colors (purple vs rose)
6. All screens pass existing tests
