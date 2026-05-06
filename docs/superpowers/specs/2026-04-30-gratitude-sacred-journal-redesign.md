# Gratitude "Sacred Journal" Redesign — Design Spec

**Date:** 2026-04-30  
**Approach:** Approach A — Sacred Journal  
**Languages:** English + Vietnamese (bilingual)

---

## Goal

Modernise the Gratitude tab into a premium "Sacred Journal" experience that blends glassmorphism, soft-luxury typography, and mystical glow — while preserving the existing flow users already know. Add streak counter, AI-sourced writing prompts, mood tags per entry, and shareable entry card.

---

## Design Language

| Token | Value |
|---|---|
| Rose accent | `#EC8CAE` (light) / `#F0A0BE` (dark) |
| Violet accent | `#8479C8` |
| Background gradient | `['#FFF0F8','#F5EDFF','#EBF6FF']` (light) / `['#1A0F18','#150F1A','#0F1A1A']` (dark) |
| Glassmorphism card | `rgba(255,255,255,0.55)` + `borderColor rgba(255,255,255,0.35)` + `BlurView` |
| Glow effect | `shadowColor roseGlow` with large radius |
| Font | Lora (headings), PlusJakartaSans (body/UI) |

---

## Feature Breakdown

### 1. Landing Screen

**Header:**
- Large Lora title "Gratitude Space" / "Không gian biết ơn"
- Streak banner row beneath header: 🔥 **N days** · ✨ total entries · streak week view (7 small circles)

**CTA Card (glassmorphism):**
- `BlurView` + semi-transparent fill over gradient
- Candle 🕯️ icon with rose glow shadow
- Title + description (unchanged copy)
- Two action buttons

**AI Prompt Chip (NEW):**
- Single prompt chip below CTA card, styled as pill with ✨ prefix
- Updates on mount from `/gratitude/prompts?language=<lang>` 
- Tapping it pre-fills the writing space

**History Section:**
- Section header "Gratitude timeline" with today count badge
- Timeline with mood color dot per entry (rose/violet/teal/amber/sage)
- Each entry card is tappable → detail bottom sheet
- "Streak: 7 days" week view above timeline (7 day pip row)

### 2. Breathing Pause Modal (enhanced)

- Keep existing flower animation
- Add layered radial glow rings (Animated value scaling 3 concentric circles)
- Soft ambient background shift (no new lib — use Animated + interpolateColor)

### 3. Writing Space Modal (enhanced)

**Mood Tag Row (NEW):**
- 5 mood tags displayed as horizontal pill chips at top of writing modal:
  - 🙏 Biết ơn / Grateful
  - 🌿 Bình yên / Peaceful  
  - ✨ Hạnh phúc / Joyful
  - 🌙 Suy tư / Reflective
  - 🌱 Hy vọng / Hopeful
- Selected mood chips with rose glow fill; unselected ghost style
- Selected mood is sent as `mood_tag` to API

**Text Area:**
- Enhanced with subtle rose-glow border when focused
- If user tapped a prompt chip on landing, text input pre-populated

**Character counter animated:**
- 0-50 chars: muted hint text
- 51-150 chars: gentle accent color
- 150+ chars: "Great depth" badge

### 4. Post-Save Affirmation → Shareable Card (NEW)

**Sequence after save:**
1. Affirmation overlay (existing, keep 🌿 text)  
2. Shareable card modal (NEW) — shown instead of or alongside TarotCTA
3. TarotCTA (existing)

**Shareable Card:**
- Beautiful full-width card with rose gradient background
- Entry emoji + gratitude text displayed prominently
- App branding: "Tarot AI · Biết Ơn" / "Tarot AI · Gratitude"
- Date + mood tag shown
- Two actions: **Share as text** (native Share API) · **Close**
- "Share as text" composes: emoji + text + mood + date + app tag formatted nicely

### 5. Timeline Entry Detail (NEW)

- Tap any entry card → Bottom sheet (using Modal with slide animation)
- Shows: emoji large, full text, note (if any), mood tag pill, timestamp
- Close button top-right

---

## Backend Additions

### `mood_tag` column

- `GratitudeEntry` model: `mood_tag = Column(String, nullable=True)`
- Migration: `add_mood_tag_to_gratitude_entries`
- Schema: `GratitudeEntryCreate.mood_tag: Optional[str] = None`
- Schema: `GratitudeEntryResponse.mood_tag: Optional[str]`

### `GET /gratitude/streak`

Returns:
```json
{
  "current_streak": 5,
  "longest_streak": 12,
  "total_entries": 47,
  "week_days": [true, true, false, true, true, true, true]
}
```

Logic:
- `week_days`: array of 7 booleans for Mon–Sun current week, whether user has ≥1 entry that day
- `current_streak`: count backward from today, consecutive calendar days with ≥1 entry
- `longest_streak`: maximum run of consecutive calendar days

### `GET /gratitude/prompts?language=en`

Returns:
```json
{
  "prompts": [
    "What small moment today brought you comfort?",
    "Who supported you recently?",
    "What are you learning to appreciate about yourself?"
  ]
}
```

Logic:
- Static pool of prompts per language (no LLM cost)
- Returns 3 random prompts from pool
- Pool organised by time-of-day (morning/afternoon/evening) based on server UTC hour

---

## i18n Keys

**New keys in both `en.ts` and `vi.ts`:**

```
gratitude.streak.current       "{{count}} day streak" / "{{count}} ngày liên tiếp"
gratitude.streak.longest       "Best: {{count}} days" / "Kỷ lục: {{count}} ngày"
gratitude.streak.total         "{{count}} total" / "{{count}} tổng cộng"
gratitude.streak.title         "Your streak" / "Chuỗi của bạn"
gratitude.moodTags.grateful    "Grateful" / "Biết ơn"
gratitude.moodTags.peaceful    "Peaceful" / "Bình yên"
gratitude.moodTags.joyful      "Joyful" / "Hạnh phúc"
gratitude.moodTags.reflective  "Reflective" / "Suy tư"
gratitude.moodTags.hopeful     "Hopeful" / "Hy vọng"
gratitude.writing.moodPrompt   "How are you feeling?" / "Bạn đang cảm thấy thế nào?"
gratitude.writing.aiPromptHint "✨ Suggested prompt" / "✨ Gợi ý hôm nay"
gratitude.share.title          "Share your gratitude" / "Chia sẻ khoảnh khắc biết ơn"
gratitude.share.shareText      "Share as text" / "Chia sẻ dạng văn bản"
gratitude.share.close          "Close" / "Đóng"
gratitude.share.cardTagline    "Tarot AI · Gratitude" / "Tarot AI · Biết Ơn"
```

---

## Constraints & Non-Goals

- No new npm dependencies (use existing: `expo-blur`, `expo-linear-gradient`, `react-native-reanimated`, `expo-haptics`, `lucide-react-native`)
- Share is text-only (no screenshot, avoids `react-native-view-shot`)
- AI prompts are static (no LLM cost) — rotate from a curated pool
- Breathing modal animation uses RN `Animated` (no Lottie)
- No structural refactor of existing routing or state management

---

## File Map

| File | Change |
|---|---|
| `backend/app/models/gratitude.py` | Add `mood_tag` column |
| `backend/app/schemas/gratitude.py` | Add `mood_tag` to Create + Response |
| `backend/app/api/v1/gratitude.py` | Add `streak` + `prompts` endpoints |
| `backend/alembic/versions/<hash>_add_mood_tag_to_gratitude.py` | New migration |
| `mobile/services/api.ts` | Add `streakApi`, `gratitudePromptsApi`; update `gratitudeApi.create` |
| `mobile/i18n/locales/en.ts` | New i18n keys |
| `mobile/i18n/locales/vi.ts` | New i18n keys (Vietnamese) |
| `mobile/app/(tabs)/gratitude.tsx` | Full redesign |
