# Mobile UI — Dreamy Celestial Design Refresh

**Date:** 2026-04-21
**Scope:** `mobile/` directory only — light & dark mode
**Approach:** Token-first (update `theme.ts` → sweep components → sweep screens)

## Goal

Shift the mobile app's visual identity from the current dark-purple aesthetic toward a softer "Dreamy Celestial" palette: periwinkle violet as primary accent, soft teal as secondary, muted rose for Gratitude. Fix scattered hardcoded hex values throughout screen files. Correct illegibly small font sizes. The app's comfortable, gentle character must be preserved and enhanced — not replaced.

---

## Part 1 — Color Tokens (`mobile/constants/theme.ts`)

### Light Mode (`Colors`)

| Token | Before | After |
|---|---|---|
| `accent` | `#8B7AA8` | `#8479C8` |
| `accentDark` | `#5D4E75` | `#6458A0` |
| `accentLight` | `rgba(230,223,239,0.25)` | `rgba(162,152,210,0.18)` |
| `accentMid` | `rgba(201,229,233,0.25)` | `rgba(106,196,196,0.22)` |
| `accentSubtle` | `rgba(230,223,239,0.12)` | `rgba(162,152,210,0.10)` |
| `accentGlow` | `rgba(139,122,168,0.24)` | `rgba(132,121,200,0.28)` |
| `roseAccent` | `#E54F80` | `#EC8CAE` |
| `roseDark` | `#C4386A` | `#D06A90` |
| `roseGlow` | `rgba(229,79,128,0.35)` | `rgba(236,140,174,0.30)` |

All other light tokens (`bg`, `cardBg`, `surfaceSoft`, text, border, tabBar, utility) remain unchanged.

### New tokens to add to `Colors` and `DarkColors`

```ts
accentTeal:        '#6AC4C4',
accentTealGlow:    'rgba(106,196,196,0.28)',
accentTealSubtle:  'rgba(106,196,196,0.12)',
```

These replace hardcoded teal values (`#76D1CC`, `#B8E5E8`, `#9FD8D6`) currently scattered across `result.tsx`.

### Dark Mode (`DarkColors`)

| Token | Before | After |
|---|---|---|
| `accent` | `#FFFFFF` | `#A49EE0` |
| `accentDark` | `#E0E0E0` | `#8A84C8` |
| `accentLight` | `rgba(255,255,255,0.10)` | `rgba(164,158,224,0.16)` |
| `accentMid` | `rgba(255,255,255,0.16)` | `rgba(106,196,196,0.20)` |
| `accentSubtle` | `rgba(255,255,255,0.06)` | `rgba(164,158,224,0.10)` |
| `accentGlow` | `rgba(255,255,255,0.20)` | `rgba(164,158,224,0.28)` |
| `roseAccent` | `#F06B96` | `#F0A0BE` |
| `roseDark` | `#E54F80` | `#D88AAA` |
| `roseGlow` | `rgba(240,107,150,0.35)` | `rgba(240,160,190,0.30)` |
| `accentTeal` | *(new)* | `#7AD4D4` |
| `accentTealGlow` | *(new)* | `rgba(122,212,212,0.28)` |
| `accentTealSubtle` | *(new)* | `rgba(122,212,212,0.12)` |

### Gradients

```ts
// AccentGradient — primary button gradient
export const AccentGradient = ['#8479C8', '#6AC4C4'] as const;
// Before: ['#7B5EA7', '#5C4A78']

// RoseGradient — Gratitude screen CTA
export const RoseGradient = ['#EC8CAE', '#D06A90'] as const;
// Before: ['#E54F80', '#C4386A']

// Screen gradients — only tarot and gratitude change
tarot:     ['#F5F0FF', '#EBF6FF'] as const,  // Before: ['#F9F5F1', '#E6DFEF']
gratitude: ['#FFF0F8', '#F5EDFF', '#EBF6FF'] as const,  // Before: ['#FFF5F8', '#FFEEF4', '#FFF0FA']
```

---

## Part 2 — Typography Fixes (T1 — minimal)

No changes to `FontSizes` in `theme.ts`. Fix only illegibly small sizes in screen files:

| File | Style key | Before | After |
|---|---|---|---|
| `app/tarot/result.tsx` | `questionCardLabel` | `fontSize: 10` | `fontSize: 12` |
| `app/tarot/result.tsx` | `energyLabel` | `fontSize: 9` | `fontSize: 12` |
| `app/tarot/result.tsx` | `synthesisLabel` | `fontSize: 11` | `fontSize: 12` |
| `app/(tabs)/tarot.tsx` | `eyebrow` | `fontSize: 11` | `fontSize: 12` |

Button label weight change in component:

| File | Change |
|---|---|
| `components/HealingButton.tsx` | `label` style: `fontWeight: '700'` → `'600'` |

---

## Part 3 — Component Fixes

### `HealingButton.tsx`
- Shadow color: `Colors.accent` → `colors.accent` (fix: currently uses static import, ignores dark mode)
- Label fontWeight: `'700'` → `'600'`

### `HealingCard.tsx`
- Border color: `Colors.border` → `colors.border` (fix: currently ignores dark mode)

### `EmotionChip.tsx`
- Tile unselected background: `backgroundColor: '#F9F5F1'` → `colors.bg`
- Tile selected border: `backgroundColor: '#F9F5F1'` in LinearGradient tile variant → `colors.bg`

### `SpreadListCard.tsx`
- Remove `previewHintBar` entirely (the block rendering the 💡 icon in a background strip). It occupies vertical space without conveying useful information. Keep `previewSlotsRow` (the card slot pills remain).

---

## Part 4 — Hardcoded Hex Cleanup

Replace all hardcoded hex values in screen files with theme tokens. Affected files: `app/tarot/result.tsx`, `app/(tabs)/tarot.tsx`.

| Hardcoded value | Replace with |
|---|---|
| `#2D2438` | `colors.textPrimary` |
| `#5D4E75` | `colors.accentDark` |
| `#5C4A78` | `colors.accentDark` |
| `#3A2F52` | `colors.accentDark` |
| `#6F5D7D` | `colors.textSecondary` |
| `#A89BB9` (placeholder) | `colors.textPlaceholder` |
| `#76D1CC`, `#B8E5E8`, `#9FD8D6` | `colors.accentTeal` / `colors.accentTealSubtle` |
| `#FADADD`, `#FFE5EC`, `#FFE5E0` | rose tints — use `colors.roseGlow` or `rgba(colors.roseAccent, 0.15)` pattern |
| `#C5B8E0`, `#E8DFF5` (recommendations gradient) | `[colors.accentLight adjusted, colors.accentSubtle adjusted]` |
| `#FFCFC9`, `#FFE5E0` (cautions gradient) | keep as-is — these are semantic warning colors, not brand colors |

Note: Hardcoded gradient arrays in `home.tsx` journey actions (`['#F9F5F1', '#EDE8E3', '#E8E3E0']` etc.) are intentional per-card decorative values and should not be tokenized.

---

## Implementation Order

1. **Update `theme.ts`** — all token changes, new tokens, gradient changes
2. **Update `HealingButton.tsx`** — shadow color + label weight
3. **Update `HealingCard.tsx`** — border color token
4. **Update `EmotionChip.tsx`** — tile bg color token
5. **Update `SpreadListCard.tsx`** — remove previewHintBar
6. **Update `app/(tabs)/tarot.tsx`** — font size fix + hardcoded hex cleanup
7. **Update `app/tarot/result.tsx`** — font size fixes + hardcoded hex cleanup

---

## Out of Scope

- `home.tsx` journey action card gradients (intentionally decorative, kept as-is)
- `app/(tabs)/journal.tsx`, `gratitude.tsx`, `profile.tsx` — no hardcoded hex issues found
- New animations or layout changes
- Navigation / tab bar changes
- New components
