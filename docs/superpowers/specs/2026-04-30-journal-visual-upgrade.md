# Journal Visual Upgrade — Design Spec (B1)

**Date:** 2026-04-30  
**Scope:** `mobile/app/(tabs)/journal.tsx` + i18n keys (en.ts, vi.ts)  
**Approach:** B1 — Visual upgrade + flow fix, single scrolling modal, no new screens

---

## Goals

Make the Journal screen feel modern, emotionally alive, and cohesive with the rest of the app — particularly matching the language of the Gratitude Sacred Journal redesign — while keeping the existing tap-emotion → modal → save flow intact.

---

## 1. Emotion Color System

Each of the 12 emotions gets a dedicated accent color. These colors propagate through: tile background, timeline card left border, modal gradient bar, save button.

| Key | Emoji | Color |
|-----|-------|-------|
| peaceful | 😇 | `#8FB9BE` |
| happy | 😍 | `#E8BE6A` |
| sad | 😔 | `#8499C8` |
| anxious | 😰 | `#E8A66A` |
| angry | 😠 | `#E87A6A` |
| fragile | 🥺 | `#C4A0D8` |
| overwhelmed | 🤯 | `#9479C8` |
| stressed | 😖 | `#D48090` |
| reflective | 💭 | `#8479C8` |
| confused | 🤔 | `#B0A080` |
| strong | 💪 | `#6AC4A0` |
| serene | 🌸 | `#EC8CAE` |

**Unselected tile:** `backgroundColor: ${color}12`, `borderColor: ${color}30`  
**Selected tile:** `backgroundColor: ${color}22`, `borderColor: ${color}80`, scale 1.03 spring  
The `EmotionChip` already supports the `tile` variant — we override its styling via inline `style` prop.

---

## 2. Today Snapshot Strip

Displayed directly beneath the header, above the emotion grid. Always visible.

- **No entries today:** Soft card with text `t('journal.todaySnapshotEmpty')` + subtle divination hint
- **Has entries today:** Horizontal scroll of emotion pills (emoji + label + color dot), plus `t('journal.todayCount', {count})` at right

Style: `borderRadius: 14`, `borderWidth: 1`, `borderColor: colors.borderSubtle`, `backgroundColor: glassmorphism (cardBg)`, `padding: 12 16`

---

## 3. Modal — Show All 3 Fields (B1: Single Scroll)

**Current bug:** `stepTwoText` and `tinyIntentionText` state is maintained but the fields are never rendered. Only `stepOneText` input appears.

**Fix:** Render all 3 inputs sequentially in the existing ScrollView under `modalScrollContent`:

1. **Field 1** — `stepOneText` with `t('journal.stepOnePrompt')` label  
2. **Divider line** — `colors.borderSubtle`  
3. **Field 2** — `stepTwoText` with `t('journal.stepTwoPrompt')` label (new i18n key, currently only placeholder exists)  
4. **Field 3** — `tinyIntentionText` with `t('journal.intentionPrompt')` label (new i18n key)

**Gradient top bar in modal header:** 4px `LinearGradient` using emotion color `[emotionColor, emotionColor + '88']` — matches gratitude completion bar style.

**Save button color:** Dynamic per emotion — `backgroundColor: ${emotionColor}22`, `borderColor: ${emotionColor}60`, `color: emotionColor` for text.

**New i18n keys needed:**
- `journal.stepTwoPrompt` EN: `"What could support you right now?"` VI: `"Điều gì có thể nâng đỡ bạn lúc này?"`
- `journal.intentionPrompt` EN: `"A tiny intention for today"` VI: `"Một ý định nhỏ cho hôm nay"`

---

## 4. Timeline Cards — Left Accent Border

Replace the plain `borderWidth: 1` card with:
- `borderLeftWidth: 4`, `borderLeftColor: emotionColor(entry.emotion_label)`
- `borderTopWidth: 0.5`, `borderRightWidth: 0.5`, `borderBottomWidth: 0.5`, all `colors.borderSubtle`
- `borderRadius: 16` kept

Timeline date dot: replace `◦` glyph with a small solid circle `View` (8×8, `borderRadius: 4`) colored with the primary emotion of that day's first entry.

---

## 5. Completion Sheet (replaces success flash)

After successful save, instead of the `saveSuccessFlash` banner, show a **bottom sheet Modal** for ~2.5 seconds (or dismissed by tap/swipe):

**Content:**
- 4px gradient top bar in emotion color
- Handle bar
- Large emoji (64px) centered
- `LoraText` emotion label
- Preview of note (2 lines, muted) if present
- `t('journal.saveSuccess')` affirmation text in small italic
- One ghost button: `t('common.close')`
- `useSafeAreaInsets()` for paddingBottom

**Auto-dismiss:** `setTimeout(3000)` → `setShowCompletion(false)`. Cleared on unmount.

**State rename:** `saveSuccessFlash` → keep existing but add `showCompletion: boolean` state. Remove flash banner from JSX.

---

## 6. i18n Changes

### en.ts — add inside `journal: {}`:
```
stepTwoPrompt: 'What could support you right now?',
intentionPrompt: 'A tiny intention for today',
todaySnapshotEmpty: 'You haven\'t checked in yet today — every feeling is worth noting.',
```

### vi.ts — add inside `journal: {}`:
```
stepTwoPrompt: 'Điều gì có thể nâng đỡ bạn lúc này?',
intentionPrompt: 'Một ý định nhỏ cho hôm nay',
todaySnapshotEmpty: 'Bạn chưa check-in hôm nay — mọi cảm xúc đều xứng đáng được ghi lại.',
```

---

## 7. Removed / Cleaned Up

- Remove `startReflectionButton`, `startReflectionButtonText` styles (dead, referenced in stylesheet but no JSX)
- Remove `isLongNote` threshold from 190 chars — keep the function but raise to 280 to match new textarea height
- Remove `progressRow`, `progressSegment`, `progressSegmentActive` styles (dead)
- Keep `stepTwo` and `intention` field state — they now render and serialize via `composeStructuredNote()`

---

## 8. No Backend Changes

All data is already structured correctly. The `note` field already stores the composed multi-section text. No API, migration, or schema changes needed.

---

## Constraints

- TypeScript strict mode — no `any` escapes
- Both `en.ts` and `vi.ts` must stay in sync
- `useSafeAreaInsets` already installed (`react-native-safe-area-context@4.10.5`)
- `LinearGradient` from `expo-linear-gradient` already imported in gratitude — import in journal too
- `EmotionChip` tile variant used as-is; color overrides via inline `style` prop (already supported)
- Animated library guard code already in journal (the `animatedApi` pattern) — keep it

---

## Success Criteria

1. Tap any emotion → tile lights up in that emotion's color
2. Reflection modal shows all 3 fields scrollably with emotion-colored header bar and save button
3. After save → completion sheet slides up with emotion emoji and affirmation, auto-dismisses
4. Timeline cards show left colored border matching the entry's emotion
5. Today snapshot strip shows correct state (empty vs entries)
6. Both EN and VI strings render correctly with no missing-key fallbacks
7. `npx tsc --noEmit` passes with zero new errors in `journal.tsx`
