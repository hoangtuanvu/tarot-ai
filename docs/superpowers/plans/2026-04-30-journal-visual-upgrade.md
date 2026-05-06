# Journal Visual Upgrade (B1) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modernize the Journal tab with emotion-specific colors, fix the broken multi-field modal, replace success flash with a completion sheet, and add a today snapshot strip — all within the existing tap → modal → save flow.

**Architecture:** Single-file change to `mobile/app/(tabs)/journal.tsx` plus two i18n files. No new components, no backend changes, no API changes. Emotion color map is a `const` object in the file. Completion sheet reuses the same bottom-sheet modal pattern used in `gratitude.tsx`.

**Tech Stack:** React Native, expo-linear-gradient, react-native-safe-area-context, @tanstack/react-query, react-i18next, TypeScript

---

## Files

| Action | Path |
|--------|------|
| Modify | `mobile/app/(tabs)/journal.tsx` |
| Modify | `mobile/i18n/locales/en.ts` |
| Modify | `mobile/i18n/locales/vi.ts` |

---

## Task 1 — Add i18n keys (en + vi)

**Files:** `mobile/i18n/locales/en.ts`, `mobile/i18n/locales/vi.ts`

- [ ] In `en.ts` inside `journal: {}`, after `affirmation:` line, add:
  ```ts
  stepTwoPrompt: 'What could support you right now?',
  intentionPrompt: 'A tiny intention for today',
  todaySnapshotEmpty: "You haven't checked in yet today — every feeling is worth noting.",
  ```
- [ ] In `vi.ts` inside `journal: {}`, after `affirmation:` line, add:
  ```ts
  stepTwoPrompt: 'Điều gì có thể nâng đỡ bạn lúc này?',
  intentionPrompt: 'Một ý định nhỏ cho hôm nay',
  todaySnapshotEmpty: 'Bạn chưa check-in hôm nay — mọi cảm xúc đều xứng đáng được ghi lại.',
  ```
- [ ] Run `npx tsc --noEmit 2>&1 | grep "en.ts\|vi.ts"` — expect no errors
- [ ] Commit: `feat(journal): add i18n keys for visual upgrade`

---

## Task 2 — Add emotion color map + imports

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] Add imports at top of file (after existing imports):
  ```tsx
  import { LinearGradient } from 'expo-linear-gradient';
  import { useSafeAreaInsets } from 'react-native-safe-area-context';
  ```
- [ ] After `JOURNAL_EMOTIONS` const, add emotion color map:
  ```tsx
  const EMOTION_COLORS: Record<string, string> = {
    peaceful:    '#8FB9BE',
    happy:       '#E8BE6A',
    sad:         '#8499C8',
    anxious:     '#E8A66A',
    angry:       '#E87A6A',
    fragile:     '#C4A0D8',
    overwhelmed: '#9479C8',
    stressed:    '#D48090',
    reflective:  '#8479C8',
    confused:    '#B0A080',
    strong:      '#6AC4C4',
    serene:      '#EC8CAE',
  };
  ```
- [ ] Add helper after the map:
  ```tsx
  function emotionColor(key: string): string {
    return EMOTION_COLORS[key] ?? '#8479C8';
  }
  ```
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 3 — Add completion sheet state + insets

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] Inside `JournalScreen()`, add after existing `useState` declarations:
  ```tsx
  const insets = useSafeAreaInsets();
  const [showCompletion, setShowCompletion] = useState(false);
  const [completedEmotion, setCompletedEmotion] = useState<JournalEmotion | null>(null);
  const [completedNote, setCompletedNote] = useState<string | undefined>(undefined);
  ```
- [ ] In `createMutation.onSuccess`, replace `setSaveSuccessFlash(true)` with:
  ```tsx
  setCompletedEmotion(selectedEmotion);
  setCompletedNote(composeStructuredNote());
  setShowCompletion(true);
  // auto-dismiss after 3s
  setTimeout(() => setShowCompletion(false), 3000);
  ```
  Keep `setSaveSuccessFlash(true)` deleted — remove the flash banner from JSX in Task 5.
- [ ] Remove the `saveSuccessFlash` state and its `useEffect` timeout (they become dead code)
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 4 — Today snapshot strip

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] In the JSX `ScrollView`, replace the header section with:
  ```tsx
  <View style={s.headerWrap}>
    <LoraText weight="500" style={[s.headerTitle, { color: colors.textPrimary }]}>
      {t('journal.title')}
    </LoraText>
    <Text style={[s.headerPrompt, { color: colors.textMuted }]}>{t('journal.prompt')}</Text>
  </View>

  {/* Today snapshot */}
  <View style={[s.snapshotCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
    {todayEntries.length === 0 ? (
      <Text style={[s.snapshotEmpty, { color: colors.textMuted }]}>
        {t('journal.todaySnapshotEmpty')}
      </Text>
    ) : (
      <View style={s.snapshotRow}>
        {todayEntries.slice(0, 5).map((entry) => {
          const ec = emotionColor(entry.emotion_label);
          return (
            <View key={entry.id} style={[s.snapshotPill, { backgroundColor: `${ec}18`, borderColor: `${ec}40` }]}>
              <Text style={s.snapshotPillEmoji}>{entry.emoji}</Text>
              <Text style={[s.snapshotPillLabel, { color: ec }]}>{t(`journal.emotions.${entry.emotion_label}`)}</Text>
            </View>
          );
        })}
        {todayEntries.length > 5 ? (
          <Text style={[s.snapshotMore, { color: colors.textMuted }]}>+{todayEntries.length - 5}</Text>
        ) : null}
      </View>
    )}
  </View>
  ```
- [ ] Compute `todayEntries` in the component (before JSX):
  ```tsx
  const todayEntries = useMemo(
    () => entries.filter((e) => toDateKey(e.timestamp) === todayKey),
    [entries, todayKey],
  );
  ```
- [ ] Remove the old `saveSuccessFlash` banner JSX (`{saveSuccessFlash ? ... : null}`)
- [ ] Add snapshot styles to `StyleSheet.create`:
  ```tsx
  snapshotCard: { borderRadius: 14, borderWidth: 1, padding: 12, paddingHorizontal: 16, minHeight: 48, justifyContent: 'center' },
  snapshotEmpty: { fontSize: 13, lineHeight: 18, fontFamily: 'PlusJakartaSans_500Medium' },
  snapshotRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  snapshotPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4 },
  snapshotPillEmoji: { fontSize: 14 },
  snapshotPillLabel: { fontSize: 12, fontFamily: 'PlusJakartaSans_500Medium' },
  snapshotMore: { fontSize: 12, fontFamily: 'PlusJakartaSans_500Medium' },
  ```
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 5 — Emotion tile colors

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] In the emotion grid map, pass inline `style` to `EmotionChip` to override tile colors:
  ```tsx
  const ec = emotionColor(emotion.key);
  const isSelected = selectedEmotion?.key === emotion.key;
  // ...existing AnimatedView...
  <EmotionChip
    emoji={emotion.emoji}
    label={label}
    selected={isSelected}
    variant="tile"
    onPress={() => { ... }}
    accessibilityLabel={label}
    style={[
      s.emotionTile,
      {
        backgroundColor: isSelected ? `${ec}22` : `${ec}12`,
        borderColor: isSelected ? `${ec}80` : `${ec}30`,
      },
    ]}
  />
  ```
  Note: `EmotionChip` spreads `style` last onto the inner View, so these overrides will apply.
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 6 — Modal: gradient header bar + all 3 fields + dynamic save button

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] In the reflection modal header, add a `LinearGradient` bar immediately before the `<View style={s.modalHeader}>`:
  ```tsx
  {selectedEmotion ? (
    <LinearGradient
      colors={[emotionColor(selectedEmotion.key), `${emotionColor(selectedEmotion.key)}66`]}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={s.modalGradientBar}
    />
  ) : null}
  <View style={[s.modalHeader, { borderBottomColor: colors.borderSubtle }]}>
    ...
  </View>
  ```
- [ ] Add style: `modalGradientBar: { height: 4, width: '100%' }`
- [ ] In the modal `ScrollView`, after the existing `stepOneText` `<TextInput>`, add:
  ```tsx
  <View style={[s.sectionDivider, { backgroundColor: colors.borderSubtle }]} />

  <View style={s.stepSection}>
    <Text style={[s.modalPrompt, { color: colors.textSecondary }]}>{t('journal.stepTwoPrompt')}</Text>
    <View style={[s.modalInputWrap, { backgroundColor: colors.inputBg, borderColor: colors.borderSubtle }]}>
      <TextInput
        style={[s.modalInput, s.modalInputSmall, { color: colors.textPrimary }]}
        value={stepTwoText}
        onChangeText={setStepTwoText}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
        placeholder={t('journal.stepTwoPlaceholder')}
        placeholderTextColor={colors.textPlaceholder}
        editable={!createMutation.isPending}
      />
    </View>
  </View>

  <View style={s.stepSection}>
    <Text style={[s.modalPrompt, { color: colors.textSecondary }]}>{t('journal.intentionPrompt')}</Text>
    <View style={[s.modalInputWrap, { backgroundColor: colors.inputBg, borderColor: colors.borderSubtle }]}>
      <TextInput
        style={[s.modalInput, s.modalInputSmall, { color: colors.textPrimary }]}
        value={tinyIntentionText}
        onChangeText={setTinyIntentionText}
        multiline
        numberOfLines={2}
        textAlignVertical="top"
        placeholder={t('journal.intentionPlaceholder')}
        placeholderTextColor={colors.textPlaceholder}
        editable={!createMutation.isPending}
      />
    </View>
  </View>
  ```
- [ ] Add style: `sectionDivider: { height: 1, marginVertical: 4 }`
- [ ] Update the **Save** `HealingButton` to use dynamic emotion color:
  ```tsx
  const ec = selectedEmotion ? emotionColor(selectedEmotion.key) : colors.accent;
  // ...
  <HealingButton
    title={t('journal.saveEntry')}
    variant="secondary"
    style={[s.modalButton, s.saveButton, {
      backgroundColor: `${ec}22`,
      borderColor: `${ec}60`,
    }]}
    textStyle={[s.saveButtonText, { color: ec }]}
    loading={createMutation.isPending}
    onPress={() => saveEntry(true)}
  />
  ```
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 7 — Timeline cards: left accent border + colored date dot

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] For each entry card in `groupedByDate.map`, pass dynamic `borderLeftColor`:
  ```tsx
  const primaryColor = emotionColor(entry.emotion_label);
  // ...
  <View key={entry.id} style={[
    s.entryCard,
    {
      borderLeftColor: primaryColor,
      borderTopColor: colors.borderSubtle,
      borderRightColor: colors.borderSubtle,
      borderBottomColor: colors.borderSubtle,
    }
  ]}>
  ```
- [ ] Update `entryCard` style — change from uniform `borderWidth: 1` to:
  ```tsx
  entryCard: {
    borderRadius: 16,
    borderLeftWidth: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    gap: 6,
  },
  ```
- [ ] For each date group, replace the `dateDot` `<View>` + `dateDotGlyph` `<Text>` with a colored solid circle using the first entry's emotion:
  ```tsx
  const dotColor = emotionColor(group.entries[0]?.emotion_label ?? 'reflective');
  // Replace dateDot + dateDotGlyph with:
  <View style={[s.dateDotSolid, {
    backgroundColor: isToday ? dotColor : `${dotColor}40`,
    borderColor: isToday ? dotColor : `${dotColor}60`,
  }]} />
  ```
- [ ] Add style: `dateDotSolid: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, marginLeft: 12, marginRight: 10 }`
  - Also remove the `dateDot`, `dateDotGlyph`, `dateDotToday`, `dateDotGlyphToday` styles (dead)
  - Adjust `dateRow` left offset if needed so the timeline line still aligns
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 8 — Completion bottom sheet

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] In the JSX, add a new `<Modal>` after the expanded-entry modal:
  ```tsx
  {/* ── Completion Sheet ── */}
  <Modal
    visible={showCompletion}
    transparent
    animationType="slide"
    statusBarTranslucent
    onRequestClose={() => setShowCompletion(false)}
  >
    <Pressable
      style={[s.completionBackdrop, { backgroundColor: 'rgba(0,0,0,0.45)' }]}
      onPress={() => setShowCompletion(false)}
    >
      <Pressable
        style={[s.completionSheet, {
          backgroundColor: colors.cardBg,
          paddingBottom: Math.max(insets.bottom, 24),
        }]}
        onPress={() => {}}
      >
        {completedEmotion ? (
          <LinearGradient
            colors={[emotionColor(completedEmotion.key), `${emotionColor(completedEmotion.key)}66`]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.completionBar}
          />
        ) : null}
        <View style={[s.completionHandle, { backgroundColor: colors.border }]} />
        <Text style={s.completionEmoji}>{completedEmotion?.emoji ?? '🌸'}</Text>
        <LoraText weight="500" style={[s.completionLabel, { color: colors.textPrimary }]}>
          {completedEmotion ? t(`journal.emotions.${completedEmotion.key}`) : ''}
        </LoraText>
        {completedNote ? (
          <Text numberOfLines={2} style={[s.completionNote, { color: colors.textMuted }]}>
            {completedNote}
          </Text>
        ) : null}
        <Text style={[s.completionAffirmation, { color: colors.textMuted }]}>
          {t('journal.saveSuccess')}
        </Text>
        <HealingButton
          title={t('common.close')}
          variant="ghost"
          style={s.completionCloseBtn}
          textStyle={{ color: colors.textMuted, fontSize: 14 }}
          onPress={() => setShowCompletion(false)}
        />
      </Pressable>
    </Pressable>
  </Modal>
  ```
- [ ] Add styles:
  ```tsx
  completionBackdrop: { flex: 1, justifyContent: 'flex-end' },
  completionSheet: {
    width: '100%', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingTop: 0,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 28,
    shadowOffset: { width: 0, height: -8 }, elevation: 14,
  },
  completionBar: { height: 5, width: '100%', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  completionHandle: { width: 40, height: 4, borderRadius: 2, marginTop: 12 },
  completionEmoji: { fontSize: 56, marginTop: 4 },
  completionLabel: { fontSize: 20, textAlign: 'center' },
  completionNote: { fontSize: 13, lineHeight: 20, textAlign: 'center', fontStyle: 'italic' },
  completionAffirmation: { fontSize: 12, textAlign: 'center', fontFamily: 'PlusJakartaSans_500Medium' },
  completionCloseBtn: { marginTop: 4, minHeight: 44 },
  ```
- [ ] Run `npx tsc --noEmit 2>&1 | grep "journal.tsx"` — expect no errors

---

## Task 9 — Cleanup dead styles + final TypeScript check

**Files:** `mobile/app/(tabs)/journal.tsx`

- [ ] Remove dead styles from `StyleSheet.create`:
  - `startReflectionButton`, `startReflectionButtonText`
  - `progressRow`, `progressSegment`, `progressSegmentActive`
  - `todayBadgeInline`
  - `dateDot`, `dateDotToday`, `dateDotGlyph`, `dateDotGlyphToday` (replaced by `dateDotSolid`)
  - Old `successFlashWrap`, `successFlashText` (replaced by completion sheet)
- [ ] Raise `isLongNote` threshold from 190 to 280 chars
- [ ] Run full `npx tsc --noEmit 2>&1 | head -30` — expect zero new errors
- [ ] Commit: `feat(journal): modern visual upgrade — emotion colors, timeline, completion sheet`

---

## Verification Checklist

- [ ] Tap peaceful → tile glows `#8FB9BE`, tap angry → tile glows `#E87A6A`
- [ ] Modal header shows gradient bar in emotion color
- [ ] All 3 fields visible in modal; saving composes structured note correctly
- [ ] Save button color matches emotion
- [ ] After save: completion sheet slides up with emoji + affirmation, auto-dismisses in 3s
- [ ] Timeline cards show left colored border per emotion
- [ ] Date dots are solid colored circles (not `◦` glyph)
- [ ] Today snapshot: empty state text when no entries, pills when entries exist
- [ ] EN and VI both work (spot-check stepTwoPrompt, intentionPrompt, todaySnapshotEmpty)
- [ ] No TypeScript errors in modified files
