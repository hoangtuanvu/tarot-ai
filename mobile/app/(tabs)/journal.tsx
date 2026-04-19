import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { EmotionChip } from '../../components/EmotionChip';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
import { journalApi } from '../../services/api';

type JournalEntry = {
  id: number;
  emoji: string;
  emotion_label: string;
  note?: string | null;
  timestamp: string;
};

type JournalListResponse = {
  entries: JournalEntry[];
  total: number;
  today_count: number;
};

type ReflectionStep = 1 | 2;

const JOURNAL_QUERY_KEY = ['journalEntries'];

const JOURNAL_EMOTIONS = [
  { key: 'peaceful', emoji: '😇' },
  { key: 'happy', emoji: '😍' },
  { key: 'sad', emoji: '😔' },
  { key: 'anxious', emoji: '😰' },
  { key: 'angry', emoji: '😠' },
  { key: 'fragile', emoji: '🥺' },
  { key: 'overwhelmed', emoji: '🤯' },
  { key: 'stressed', emoji: '😖' },
  { key: 'reflective', emoji: '💭' },
  { key: 'confused', emoji: '🤔' },
  { key: 'strong', emoji: '💪' },
  { key: 'serene', emoji: '🌸' },
] as const;

type JournalEmotion = (typeof JOURNAL_EMOTIONS)[number];

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
  const message = (error as { message?: string })?.message;
  return detail || message || fallback;
}

function toDateKey(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return timestamp;
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey: string, locale: string, language: string): string {
  const today = toDateKey(new Date().toISOString());
  if (dateKey === today) {
    return language === 'vi' ? 'Hôm nay' : 'Today';
  }

  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateKey;
  }

  return parsed.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(timestamp: string, locale: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return timestamp;
  }

  return value.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isLongNote(value: string): boolean {
  return value.trim().length > 190;
}

export default function JournalScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  const [selectedEmotion, setSelectedEmotion] = useState<JournalEmotion | null>(null);
  const [isReflectionVisible, setIsReflectionVisible] = useState(false);
  const [reflectionStep, setReflectionStep] = useState<ReflectionStep>(1);
  const [stepOneText, setStepOneText] = useState('');
  const [stepTwoText, setStepTwoText] = useState('');
  const [tinyIntentionText, setTinyIntentionText] = useState('');
  const [saveSuccessFlash, setSaveSuccessFlash] = useState(false);
  const [expandedEntry, setExpandedEntry] = useState<JournalEntry | null>(null);

  const listQuery = useQuery<JournalListResponse>({
    queryKey: JOURNAL_QUERY_KEY,
    queryFn: () => journalApi.list(),
  });

  const resetReflectionInputs = () => {
    setReflectionStep(1);
    setStepOneText('');
    setStepTwoText('');
    setTinyIntentionText('');
  };

  const closeReflection = (forceClose = false) => {
    if (createMutation.isPending) {
      return;
    }

    const hasDraft =
      stepOneText.trim().length > 0 || stepTwoText.trim().length > 0 || tinyIntentionText.trim().length > 0;

    if (!forceClose && hasDraft) {
      Alert.alert(t('journal.discardTitle'), t('journal.discardMessage'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('journal.discardConfirm'),
          style: 'destructive',
          onPress: () => {
            setIsReflectionVisible(false);
            resetReflectionInputs();
          },
        },
      ]);
      return;
    }

    setIsReflectionVisible(false);
    resetReflectionInputs();
  };

  const composeStructuredNote = (): string | undefined => {
    const chunks: string[] = [];

    if (stepOneText.trim().length > 0) {
      chunks.push(`${t('journal.sections.situation')}: ${stepOneText.trim()}`);
    }

    if (stepTwoText.trim().length > 0) {
      chunks.push(`${t('journal.sections.reflection')}: ${stepTwoText.trim()}`);
    }

    if (tinyIntentionText.trim().length > 0) {
      chunks.push(`${t('journal.sections.intention')}: ${tinyIntentionText.trim()}`);
    }

    if (chunks.length === 0) {
      return undefined;
    }

    return chunks.join('\n\n');
  };

  const createMutation = useMutation({
    mutationFn: (payload: { emoji: string; emotion_label: string; note?: string }) => journalApi.create(payload),
    onSuccess: async () => {
      setSaveSuccessFlash(true);
      setIsReflectionVisible(false);
      resetReflectionInputs();
      setSelectedEmotion(null);
      await queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
    },
  });

  useEffect(() => {
    if (!saveSuccessFlash) {
      return;
    }

    const timeout = setTimeout(() => {
      setSaveSuccessFlash(false);
    }, 1800);

    return () => clearTimeout(timeout);
  }, [saveSuccessFlash]);

  const entries = listQuery.data?.entries ?? [];
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
  const todayKey = toDateKey(new Date().toISOString());

  const groupedByDate = useMemo(() => {
    const groups: Record<string, JournalEntry[]> = {};

    for (const entry of entries) {
      const key = toDateKey(entry.timestamp);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(entry);
    }

    return Object.keys(groups)
      .sort((a, b) => (a < b ? 1 : -1))
      .map((key) => ({
        key,
        entries: groups[key].slice().sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
      }));
  }, [entries]);

  const reflectionPrompt =
    selectedEmotion != null
      ? t(`journal.reflectionPrompts.${selectedEmotion.key}`, {
          defaultValue: t('journal.reflectionPromptFallback'),
        })
      : t('journal.reflectionPromptFallback');

  const saveEntry = (shouldSaveNote: boolean) => {
    if (!selectedEmotion) {
      return;
    }

    createMutation.mutate({
      emoji: selectedEmotion.emoji,
      emotion_label: selectedEmotion.key,
      note: shouldSaveNote ? composeStructuredNote() : undefined,
    });
  };

  return (
    <GradientScreen colors={Gradients.journal}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={s.headerWrap}>
            <LoraText weight="500" style={s.headerTitle}>
              {t('journal.title')}
            </LoraText>
            <Text style={[s.headerPrompt, { color: colors.textMuted }]}>{t('journal.prompt')}</Text>
            {!listQuery.isLoading ? (
              <Text style={s.todayBadgeInline}>{t('journal.todayCount', { count: listQuery.data?.today_count ?? 0 })}</Text>
            ) : null}
          </View>

          {saveSuccessFlash ? (
            <View style={s.successFlashWrap}>
              <Text style={s.successFlashText}>{t('journal.saveSuccess')}</Text>
            </View>
          ) : null}

          <HealingCard variant="elevated" style={s.emotionCard}>
            <View style={s.grid}>
              {JOURNAL_EMOTIONS.map((emotion) => {
                const label = t(`journal.emotions.${emotion.key}`);
                return (
                  <View key={emotion.key} style={s.gridItem}>
                    <EmotionChip
                      emoji={emotion.emoji}
                      label={label}
                      selected={selectedEmotion?.key === emotion.key}
                      variant="tile"
                      onPress={() => {
                        if (isReflectionVisible) {
                          closeReflection(true);
                        }
                        setSelectedEmotion(emotion);
                      }}
                      accessibilityLabel={label}
                      style={s.emotionTile}
                    />
                  </View>
                );
              })}
            </View>

            {selectedEmotion ? (
              <Text style={[s.selectedEmotionText, { color: colors.textSecondary }]}>
                {t('journal.selectedEmotion', { emotion: t(`journal.emotions.${selectedEmotion.key}`) })}
              </Text>
            ) : null}

            <HealingButton
              title={t('journal.startReflection')}
              variant="secondary"
              style={s.startReflectionButton}
              textStyle={s.startReflectionButtonText}
              onPress={() => {
                if (!selectedEmotion) {
                  return;
                }
                setReflectionStep(1);
                setIsReflectionVisible(true);
              }}
              disabled={!selectedEmotion}
            />
          </HealingCard>

          <View style={s.timelineHeader}>
            <Text style={[s.historyTitle, { color: colors.textPrimary }]}>{t('journal.recentEntries')}</Text>
            {!listQuery.isLoading ? (
              <Text style={s.todayBadge}>{t('journal.todayCount', { count: listQuery.data?.today_count ?? 0 })}</Text>
            ) : null}
          </View>

          {listQuery.isLoading ? (
            <View style={s.stateWrap}>
              <ActivityIndicator size="small" color="#747474" />
              <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.loading')}</Text>
            </View>
          ) : null}

          {listQuery.isError ? (
            <View style={s.stateWrap}>
              <Text style={[s.errorText, { color: colors.error }]}>{getErrorMessage(listQuery.error, t('journal.error'))}</Text>
              <HealingButton title={t('common.retry')} variant="outline" onPress={() => listQuery.refetch()} />
            </View>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && groupedByDate.length === 0 ? (
            <View style={s.stateWrap}>
              <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.emptyState')}</Text>
            </View>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && groupedByDate.length > 0 ? (
            <View style={s.timelineWrap}>
              <View style={s.timelineLine} />
              {groupedByDate.map((group) => {
                const isToday = group.key === todayKey;
                return (
                  <View key={group.key} style={s.dateBlock}>
                    <View style={s.dateRow}>
                      <View style={[s.dateDot, isToday ? s.dateDotToday : undefined]}>
                        <Text style={[s.dateDotGlyph, isToday ? s.dateDotGlyphToday : undefined]}>◦</Text>
                      </View>
                      <Text style={[s.dateTitle, isToday ? s.dateTitleToday : undefined]}>
                        {formatDateLabel(group.key, locale, i18n.language)}
                      </Text>
                    </View>

                    <View style={s.entriesList}>
                      {group.entries.map((entry) => (
                        <View key={entry.id} style={s.entryCard}>
                          <View style={s.entryHeader}>
                            <Text style={s.entryLabel}>
                              {entry.emoji} {t(`journal.emotions.${entry.emotion_label}`)}
                            </Text>
                            <Text style={[s.entryTime, { color: colors.textMuted }]}>{formatTime(entry.timestamp, locale)}</Text>
                          </View>
                          {entry.note ? (
                            <>
                              <Text numberOfLines={3} style={[s.entryNote, { color: '#7A7A7A' }]}>
                                {entry.note}
                              </Text>
                              {isLongNote(entry.note) ? (
                                <Pressable onPress={() => setExpandedEntry(entry)}>
                                  <Text style={s.viewFullLink}>{t('journal.viewFull')}</Text>
                                </Pressable>
                              ) : null}
                            </>
                          ) : (
                            <Text style={[s.entryNote, { color: colors.textMuted }]}>{t('journal.noNote')}</Text>
                          )}
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}

          <Text style={[s.affirmation, { color: colors.textMuted }]}>{t('journal.affirmation')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={isReflectionVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          closeReflection();
        }}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.sheetHandle} />
            <View style={s.modalTopRow}>
              <Text style={s.modalStepTitle}>{t('journal.stepLabel', { step: reflectionStep, total: 2 })}</Text>
              <Pressable onPress={() => closeReflection()} hitSlop={8} style={s.closeButton}>
                <Text style={s.closeLabel}>{t('common.close')}</Text>
              </Pressable>
            </View>

            <View style={s.progressRow}>
              <View style={[s.progressSegment, reflectionStep >= 1 ? s.progressSegmentActive : undefined]} />
              <View style={[s.progressSegment, reflectionStep >= 2 ? s.progressSegmentActive : undefined]} />
            </View>

            <ScrollView style={s.modalScroll} contentContainerStyle={s.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={s.modalEmotionBlock}>
                <Text style={s.modalEmoji}>{selectedEmotion?.emoji}</Text>
                <LoraText weight="500" style={s.modalTitle}>
                  {selectedEmotion ? t(`journal.emotions.${selectedEmotion.key}`) : ''}
                </LoraText>
              </View>

              {reflectionStep === 1 ? (
                <View style={s.stepSection}>
                  <Text style={s.modalPrompt}>{t('journal.stepOnePrompt')}</Text>
                  <View style={s.fieldGroup}>
                    <Text style={s.fieldLabel}>{t('journal.sections.situation')}</Text>
                    <View style={s.modalInputWrap}>
                      <TextInput
                        style={s.modalInput}
                        value={stepOneText}
                        onChangeText={setStepOneText}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        placeholder={t('journal.stepOnePlaceholder')}
                        placeholderTextColor={colors.textPlaceholder}
                        editable={!createMutation.isPending}
                      />
                    </View>
                  </View>

                  <View style={s.modalActions}>
                    <HealingButton
                      title={t('journal.skipStep')}
                      variant="outline"
                      style={[s.modalButton, s.skipButton]}
                      textStyle={s.skipButtonText}
                      onPress={() => setReflectionStep(2)}
                      disabled={createMutation.isPending}
                    />
                    <HealingButton
                      title={t('journal.continue')}
                      variant="secondary"
                      style={[s.modalButton, s.saveButton]}
                      textStyle={s.saveButtonText}
                      onPress={() => setReflectionStep(2)}
                      disabled={createMutation.isPending}
                    />
                  </View>
                </View>
              ) : (
                <View style={s.stepSection}>
                  <Text style={s.modalPrompt}>{reflectionPrompt}</Text>
                  <View style={s.fieldGroup}>
                    <Text style={s.fieldLabel}>{t('journal.sections.reflection')}</Text>
                    <View style={s.modalInputWrap}>
                      <TextInput
                        style={s.modalInput}
                        value={stepTwoText}
                        onChangeText={setStepTwoText}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        placeholder={t('journal.stepTwoPlaceholder')}
                        placeholderTextColor={colors.textPlaceholder}
                        editable={!createMutation.isPending}
                      />
                    </View>
                  </View>

                  <View style={s.fieldGroup}>
                    <Text style={s.fieldLabel}>{t('journal.sections.intention')}</Text>
                    <View style={s.modalInputWrap}>
                      <TextInput
                        style={[s.modalInput, s.modalInputSmall]}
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

                  {createMutation.isError ? (
                    <Text style={[s.errorText, { color: colors.error }]}>{getErrorMessage(createMutation.error, t('journal.createError'))}</Text>
                  ) : null}

                  <View style={s.modalActions}>
                    <HealingButton
                      title={t('journal.skipEntry')}
                      variant="outline"
                      style={[s.modalButton, s.skipButton]}
                      textStyle={s.skipButtonText}
                      onPress={() => saveEntry(false)}
                      disabled={createMutation.isPending}
                    />
                    <HealingButton
                      title={t('journal.saveEntry')}
                      variant="secondary"
                      style={[s.modalButton, s.saveButton]}
                      textStyle={s.saveButtonText}
                      loading={createMutation.isPending}
                      onPress={() => saveEntry(true)}
                    />
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(expandedEntry)}
        transparent
        animationType="fade"
        onRequestClose={() => setExpandedEntry(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <LoraText weight="500" style={s.modalTitle}>
              {t('journal.fullEntryTitle')}
            </LoraText>
            <ScrollView style={s.fullEntryScroll}>
              <Text style={[s.entryNote, { color: '#7A7A7A' }]}>{expandedEntry?.note ?? ''}</Text>
            </ScrollView>
            <HealingButton
              title={t('common.close')}
              variant="outline"
              onPress={() => setExpandedEntry(null)}
            />
          </View>
        </View>
      </Modal>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 104,
    gap: 16,
  },
  headerWrap: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 28,
    lineHeight: 34,
    color: '#747474',
  },
  headerPrompt: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  todayBadgeInline: {
    fontSize: 12,
    color: '#7A7A7A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FBE7D5',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  successFlashWrap: {
    borderRadius: 14,
    backgroundColor: 'rgba(210, 238, 226, 0.7)',
    borderColor: 'rgba(102, 153, 136, 0.3)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  successFlashText: {
    color: '#527A6E',
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
  },
  emotionCard: {
    borderRadius: 24,
    borderColor: 'rgba(255,255,255,0.6)',
    backgroundColor: '#FEFDFB',
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    gap: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridItem: {
    width: '31.5%',
  },
  emotionTile: {
    width: '100%',
  },
  selectedEmotionText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 2,
  },
  startReflectionButton: {
    marginTop: 4,
    borderRadius: 12,
  },
  startReflectionButtonText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#747474',
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  historyTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  todayBadge: {
    fontSize: 12,
    color: '#7A7A7A',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FBE7D5',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  stateWrap: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  stateText: {
    fontSize: 13,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  timelineWrap: {
    position: 'relative',
    gap: 16,
    paddingBottom: 2,
  },
  timelineLine: {
    position: 'absolute',
    left: 19,
    top: 10,
    bottom: 0,
    width: 2,
    backgroundColor: '#E0D9D0',
  },
  dateBlock: {
    gap: 10,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2.5,
    borderColor: '#E0D9D0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDotToday: {
    backgroundColor: '#C9E5E9',
    borderColor: '#7A7A7A',
  },
  dateDotGlyph: {
    fontSize: 22,
    lineHeight: 22,
    color: '#7A7A7A',
  },
  dateDotGlyphToday: {
    color: '#747474',
  },
  dateTitle: {
    fontSize: 14,
    color: '#747474',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  dateTitleToday: {
    color: '#4A4A4A',
  },
  entriesList: {
    marginLeft: 50,
    gap: 10,
  },
  entryCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(233, 223, 210, 0.5)',
    backgroundColor: '#F9F5F1',
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    gap: 6,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryLabel: {
    flex: 1,
    color: '#747474',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  entryTime: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  entryNote: {
    fontSize: 13,
    lineHeight: 20,
  },
  viewFullLink: {
    color: '#7A7A7A',
    textDecorationLine: 'underline',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  affirmation: {
    textAlign: 'center',
    fontSize: 13,
    paddingTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(42, 35, 55, 0.42)',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 52,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(122,122,122,0.35)',
    marginBottom: 12,
  },
  modalCard: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '86%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#FEFDFB',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 6,
    gap: 10,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalStepTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    color: '#7A7A7A',
  },
  closeButton: {
    minHeight: 44,
    minWidth: 56,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  closeLabel: {
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  progressSegment: {
    flex: 1,
    height: 6,
    borderRadius: 99,
    backgroundColor: '#ECE5DE',
  },
  progressSegmentActive: {
    backgroundColor: '#DDBDDE',
  },
  modalScroll: {
    maxHeight: 560,
  },
  modalScrollContent: {
    gap: 14,
    paddingBottom: 6,
  },
  modalEmotionBlock: {
    gap: 2,
  },
  modalEmoji: {
    fontSize: 46,
    textAlign: 'center',
  },
  modalTitle: {
    fontSize: 24,
    lineHeight: 30,
    color: '#747474',
    textAlign: 'center',
  },
  modalPrompt: {
    color: '#747474',
    lineHeight: 22,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  stepSection: {
    gap: 10,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    color: '#5E5966',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  modalInputWrap: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F9F5F1',
    borderWidth: 1,
    borderColor: 'rgba(122,122,122,0.12)',
  },
  modalInput: {
    minHeight: 96,
    color: '#747474',
    fontSize: 14,
    lineHeight: 22,
  },
  modalInputSmall: {
    minHeight: 64,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
  },
  skipButton: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(122, 122, 122, 0.2)',
    borderWidth: 1,
  },
  skipButtonText: {
    color: '#7A7A7A',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  saveButton: {
    backgroundColor: '#E6DFEF',
    borderColor: '#E6DFEF',
    borderWidth: 1,
    shadowColor: '#E6DFEF',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  saveButtonText: {
    color: '#747474',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  fullEntryScroll: {
    maxHeight: 280,
  },
});
