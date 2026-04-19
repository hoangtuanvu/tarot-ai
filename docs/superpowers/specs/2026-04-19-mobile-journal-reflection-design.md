# Mobile Journal Reflection Design

Date: 2026-04-19
Status: Proposed and validated in brainstorming
Scope: Improve UI/UX/CX of mobile Journal page for deeper reflection

## 1. Context and Goal

Current Journal flow supports emotion check-in and optional note, but the reflection depth is limited.
The goal is to move from quick logging to guided reflection while preserving a calm, low-pressure experience.

Primary UX outcomes:
- Help users name and understand emotional context, not only store emoji state.
- Introduce a short guided reflection loop that stays lightweight.
- Keep continuity with existing timeline behavior and API contract.

## 2. Chosen Direction

Chosen approach: Guided Reflection Flow (recommended option from design exploration).

Why this direction:
- Increases note quality and emotional clarity.
- Preserves current screen familiarity (emotion grid + timeline).
- Adds meaningful guidance without heavy friction.

## 3. Information Architecture and Flow

### 3.1 Main Journal screen
- Keep current structure: header, emotion grid, recent timeline.
- Upgrade header tone to reflective safe-space language.
- Add clear primary CTA after emotion selection: "Bắt đầu phản tư".
- Keep recent entries timeline visible for continuity and motivation.

### 3.2 Guided reflection sheet
When user selects emotion and taps CTA, open a two-step reflection sheet.

Step 1: What is happening?
- Prompt: "Điều gì đang khiến bạn cảm thấy như vậy?"
- Multiline input, optional.
- Actions: Continue, Skip this step.

Step 2: Gentle reflection
- Emotion-specific prompt mapped by emotion key.
- Optional short field: "Ý định nhỏ cho hôm nay".
- Actions: Save journal entry, Save without note.

### 3.3 Success loop
After successful save:
- Show short success feedback (1-2s).
- Close sheet and reset entry states.
- Invalidate journal query and refresh list.
- Keep user on Journal screen, with new entry visible in today group.
- Show soft affirmation aligned with healing tone.

## 4. UI Component Specification

### 4.1 Header and progress signal
- Title: "Nhật ký cảm xúc".
- Subtitle: reflective and non-judgmental.
- Lightweight today counter chip near subtitle.

### 4.2 Emotion grid
- Keep 3-column grid to preserve user habit.
- Stronger selected state:
  - Thicker border.
  - Slightly emphasized background.
  - Small check indicator.
- Show selected emotion text below grid.
- Primary CTA is disabled until emotion is selected.

### 4.3 Timeline cards
- Keep grouped-by-date timeline.
- Entry card structure:
  - Row 1: emoji + localized emotion + time.
  - Row 2: note preview (up to 3 lines).
- No-note copy is supportive, not empty/harsh.
- For long notes, expose a "view full" interaction.

### 4.4 Reflection sheet behavior
- Full-height bottom sheet style modal for better writing ergonomics.
- In-sheet header shows step progress (1/2, 2/2) and close action.
- Keyboard-safe layout with internal scrolling.
- Buttons and touch targets follow mobile accessibility minimum sizing.

## 5. Content and Tone (CX)

Voice principles:
- Calm, supportive, non-judgmental.
- Avoid pressure language.
- Keep copy short and emotionally safe.

Microcopy categories to update:
- Header and prompts.
- Empty, loading, and error states.
- Save success feedback and affirmations.
- No-note fallback text.

## 6. Data and Logic Strategy

### 6.1 API compatibility
No backend contract changes.
Continue using existing payload:
- emoji
- emotion_label
- note

### 6.2 Structured note composition
Because API accepts one note string, compose note from optional segments:
- Situation text (step 1)
- Reflection text (step 2)
- Tiny intention text (step 2 optional)

Only include non-empty parts; never persist empty labels.

### 6.3 New local state model
- selectedEmotion
- reflectionStep (1 | 2)
- stepOneText
- stepTwoText
- tinyIntentionText
- isSheetVisible
- saveSuccessFlash

### 6.4 Guards and integrity
- Cannot start reflection without selected emotion.
- Allow save even when text fields are empty (low-pressure design).
- Block double submit while mutation is pending.
- Keep typed content if save fails; user can retry directly.

## 7. Edge Cases

- Emotion changed mid-flow with unsaved inputs: confirm before replacing content.
- Close sheet with unsaved data: confirm discard.
- Long note rendering: preview in timeline, full text expansion when needed.
- Network failure during create: preserve user input and offer retry.
- Date labeling: maintain local date key logic to avoid today-label mismatch.

## 8. Accessibility and Quality Requirements

- All primary interactions meet minimum touch size.
- Icon-only controls include accessibility labels.
- Focus order in sheet is predictable.
- Selected state is not color-only (shape/border/icon cues included).
- Error and feedback placement is close to action context.

## 9. Testing Strategy

### 9.1 Component and behavior tests
- Select emotion -> open step 1.
- Skip step 1 -> step 2 -> save.
- Fill all text fields -> mutation payload note composed correctly.
- Pending state disables submit controls.
- Create error does not wipe entered text.

### 9.2 Timeline verification
- Newly saved item appears in today section.
- Long notes show preview behavior and full-view action.
- No-note entries render supportive fallback copy.

### 9.3 i18n and prompt mapping
- Emotion prompt mapping exists for all supported keys.
- Fallback prompt exists when mapping key is missing.

## 10. Delivery Scope

In scope:
- Update Journal screen UX and reflection modal behavior.
- Update i18n strings needed for new prompts and states.
- Extend/adjust journal-related tests.

Out of scope:
- Backend API changes.
- New dependencies.
- Cross-screen redesign outside Journal.

## 11. Rollout Notes

- Keep current query keys and React Query flow to limit risk.
- Maintain visual language of existing healing screens.
- Prioritize resilience and emotional safety over feature volume.
