import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Alert,
  Easing,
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
import { journalApi } from '../../services/api';
import { useJourneyStore } from '../../store/journeyStore';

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
  const { colors, gradients, isDark } = useTheme();
  const queryClient = useQueryClient();

  const [selectedEmotion, setSelectedEmotion] = useState<JournalEmotion | null>(null);
  const [isReflectionVisible, setIsReflectionVisible] = useState(false);
  const [bouncingEmotionKey, setBouncingEmotionKey] = useState<JournalEmotion['key'] | null>(null);
  const [stepOneText, setStepOneText] = useState('');
  const [stepTwoText, setStepTwoText] = useState('');
  const [tinyIntentionText, setTinyIntentionText] = useState('');
  const [saveSuccessFlash, setSaveSuccessFlash] = useState(false);
  const [expandedEntry, setExpandedEntry] = useState<JournalEntry | null>(null);
  const animatedApi = (Animated as unknown as {
    Value?: new (value: number) => Animated.Value;
    View?: typeof View;
    Text?: typeof Text;
    timing?: typeof Animated.timing;
    sequence?: typeof Animated.sequence;
  }) ?? {};
  const isAnimatedAvailable = Boolean(
    animatedApi.Value && animatedApi.timing && animatedApi.sequence,
  );
  const bounceValue = useMemo(
    () => (animatedApi.Value ? new animatedApi.Value(0) : null),
    [animatedApi.Value],
  );
  const AnimatedView = animatedApi.View ?? View;
  const AnimatedText = animatedApi.Text ?? Text;

  const listQuery = useQuery<JournalListResponse>({
    queryKey: JOURNAL_QUERY_KEY,
    queryFn: () => journalApi.list(),
  });

  const resetReflectionInputs = () => {
    setStepOneText('');
    setStepTwoText('');
    setTinyIntentionText('');
  };

  const openReflectionForEmotion = (emotion: JournalEmotion) => {
    resetReflectionInputs();
    setSelectedEmotion(emotion);
    setIsReflectionVisible(true);
  };

  const animateEmotionTap = (emotion: JournalEmotion) => {
    openReflectionForEmotion(emotion);

    if (!isAnimatedAvailable || !bounceValue || !animatedApi.timing || !animatedApi.sequence) {
      return;
    }

    bounceValue.stopAnimation();
    bounceValue.setValue(0);
    setBouncingEmotionKey(emotion.key);

    animatedApi.sequence([
      animatedApi.timing(bounceValue, {
        toValue: 1,
        duration: 170,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      animatedApi.timing(bounceValue, {
        toValue: 0,
        duration: 170,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setBouncingEmotionKey(null);
    });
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
    onMutate: async (payload: { emoji: string; emotion_label: string; note?: string }) => {
      await queryClient.cancelQueries({ queryKey: JOURNAL_QUERY_KEY });

      const previous = queryClient.getQueryData<JournalListResponse>(JOURNAL_QUERY_KEY);
      const optimisticId = -Date.now();
      const optimisticEntry: JournalEntry = {
        id: optimisticId,
        emoji: payload.emoji,
        emotion_label: payload.emotion_label,
        note: payload.note ?? null,
        timestamp: new Date().toISOString(),
      };

      queryClient.setQueryData<JournalListResponse>(JOURNAL_QUERY_KEY, (current) => {
        const base = current ?? { entries: [], total: 0, today_count: 0 };
        return {
          ...base,
          entries: [optimisticEntry, ...base.entries],
          total: base.total + 1,
          today_count: base.today_count + 1,
        };
      });

      return { previous, optimisticId };
    },
    onSuccess: async (createdEntry: JournalEntry, _payload, context) => {
      setSaveSuccessFlash(true);
      setIsReflectionVisible(false);
      resetReflectionInputs();
      setSelectedEmotion(null);
      useJourneyStore.getState().markComplete('feel');

      queryClient.setQueryData<JournalListResponse>(JOURNAL_QUERY_KEY, (current) => {
        if (!current) {
          return {
            entries: [createdEntry],
            total: 1,
            today_count: 1,
          };
        }

        const withoutOptimistic = current.entries.filter((entry) => entry.id !== context?.optimisticId);
        const alreadyInserted = withoutOptimistic.some((entry) => entry.id === createdEntry.id);

        return {
          ...current,
          entries: alreadyInserted ? withoutOptimistic : [createdEntry, ...withoutOptimistic],
        };
      });

      await queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(JOURNAL_QUERY_KEY, context.previous);
      }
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
    <GradientScreen colors={gradients.journal}>
      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={s.headerWrap}>
            <LoraText weight="500" style={[s.headerTitle, { color: colors.textPrimary }]}>
              {t('journal.title')}
            </LoraText>
            <Text style={[s.headerPrompt, { color: colors.textMuted }]}>{t('journal.prompt')}</Text>
          </View>

          {saveSuccessFlash ? (
            <View style={[s.successFlashWrap, { backgroundColor: isDark ? 'rgba(50,90,70,0.35)' : 'rgba(210,238,226,0.7)', borderColor: 'rgba(102,153,136,0.3)' }]}>
              <Text style={[s.successFlashText, { color: isDark ? '#6FBD9E' : '#527A6E' }]}>{t('journal.saveSuccess')}</Text>
            </View>
          ) : null}

          <HealingCard variant="elevated" style={s.emotionCard}>
            <View style={s.grid}>
              {JOURNAL_EMOTIONS.map((emotion) => {
                const label = t(`journal.emotions.${emotion.key}`);
                const isBouncing = bouncingEmotionKey === emotion.key;
                const animatedStyle = isBouncing && bounceValue
                  ? {
                    transform: [
                      {
                        scale: bounceValue.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.08],
                        }),
                      },
                      {
                        translateY: bounceValue.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, -8],
                        }),
                      },
                    ],
                  }
                  : undefined;

                return (
                  <AnimatedView key={emotion.key} style={[s.gridItem, animatedStyle]}>
                    <EmotionChip
                      emoji={emotion.emoji}
                      label={label}
                      selected={selectedEmotion?.key === emotion.key}
                      variant="tile"
                      onPress={() => {
                        if (createMutation.isPending) {
                          return;
                        }
                        animateEmotionTap(emotion);
                      }}
                      accessibilityLabel={label}
                      style={s.emotionTile}
                    />
                  </AnimatedView>
                );
              })}
            </View>

            {selectedEmotion ? (
              <Text style={[s.selectedEmotionText, { color: colors.textSecondary }]}>
                {t('journal.selectedEmotion', { emotion: t(`journal.emotions.${selectedEmotion.key}`) })}
              </Text>
            ) : null}

          </HealingCard>

          <View style={s.timelineHeader}>
            <Text style={[s.historyTitle, { color: colors.textPrimary }]}>{t('journal.recentEntries')}</Text>
            {!listQuery.isLoading ? (
              <Text style={[s.todayBadge, { backgroundColor: isDark ? 'rgba(100,60,20,0.35)' : '#FBE7D5', color: colors.textMuted }]}>{t('journal.todayCount', { count: listQuery.data?.today_count ?? 0 })}</Text>
            ) : null}
          </View>

          {listQuery.isLoading ? (
            <View style={[s.stateWrap, { backgroundColor: isDark ? colors.cardBg : 'rgba(255,255,255,0.6)' }]}>
              <ActivityIndicator size="small" color={colors.textMuted} />
              <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.loading')}</Text>
            </View>
          ) : null}

          {listQuery.isError ? (
            <View style={[s.stateWrap, { backgroundColor: isDark ? colors.cardBg : 'rgba(255,255,255,0.6)' }]}>
              <Text style={[s.errorText, { color: colors.error }]}>{getErrorMessage(listQuery.error, t('journal.error'))}</Text>
              <HealingButton title={t('common.retry')} variant="outline" onPress={() => listQuery.refetch()} />
            </View>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && groupedByDate.length === 0 ? (
            <View style={[s.stateWrap, { backgroundColor: isDark ? colors.cardBg : 'rgba(255,255,255,0.6)' }]}>
              <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.emptyState')}</Text>
            </View>
          ) : null}

          {!listQuery.isLoading && !listQuery.isError && groupedByDate.length > 0 ? (
            <View style={s.timelineWrap}>
              <View style={[s.timelineLine, { backgroundColor: colors.border }]} />
              {groupedByDate.map((group) => {
                const isToday = group.key === todayKey;
                return (
                  <View key={group.key} style={s.dateBlock}>
                    <View style={s.dateRow}>
                      <View style={[
                        s.dateDot,
                        { borderColor: isDark ? colors.border : '#E0D9D0', backgroundColor: isDark ? colors.surfaceStrong : '#FFFFFF' },
                        isToday ? { backgroundColor: isDark ? 'rgba(122,209,204,0.20)' : '#C9E5E9', borderColor: isDark ? colors.accent : '#7A7A7A' } : null,
                      ]}>
                        <Text style={[s.dateDotGlyph, { color: isDark ? colors.textMuted : '#7A7A7A' }, isToday ? { color: isDark ? colors.accent : '#747474' } : null]}>◦</Text>
                      </View>
                      <Text style={[s.dateTitle, { color: colors.textSecondary }, isToday ? { color: colors.textPrimary } : null]}>
                        {formatDateLabel(group.key, locale, i18n.language)}
                      </Text>
                    </View>

                    <View style={s.entriesList}>
                      {group.entries.map((entry) => (
                        <View key={entry.id} style={[s.entryCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                          <View style={s.entryHeader}>
                            <Text style={[s.entryLabel, { color: colors.textSecondary }]}>
                              {entry.emoji} {t(`journal.emotions.${entry.emotion_label}`)}
                            </Text>
                            <Text style={[s.entryTime, { color: colors.textMuted }]}>{formatTime(entry.timestamp, locale)}</Text>
                          </View>
                          {entry.note ? (
                            <>
                              <Text numberOfLines={3} style={[s.entryNote, { color: colors.textMuted }]}>
                                {entry.note}
                              </Text>
                              {isLongNote(entry.note) ? (
                                <Pressable onPress={() => setExpandedEntry(entry)}>
                                  <Text style={[s.viewFullLink, { color: colors.textSecondary }]}>{t('journal.viewFull')}</Text>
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
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          closeReflection();
        }}
      >
        <KeyboardAvoidingView
          style={[s.modalRoot, { backgroundColor: colors.bg }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalHeader, { borderBottomColor: colors.borderSubtle }]}>
            <LoraText weight="500" style={[s.modalHeaderTitle, { color: colors.textPrimary }]}>
              {selectedEmotion ? `${selectedEmotion.emoji} ${t(`journal.emotions.${selectedEmotion.key}`)}` : ''}
            </LoraText>
            <Pressable style={[s.closeButton, { backgroundColor: colors.cardBg }]} onPress={() => closeReflection()} hitSlop={12}>
              <Text style={[s.closeLabel, { color: colors.textSecondary }]}>✕</Text>
            </Pressable>
          </View>
          <ScrollView style={s.modalScroll} contentContainerStyle={s.modalScrollContent} showsVerticalScrollIndicator={false}>
              <View style={s.modalEmotionBlock}>
                <AnimatedText
                  style={[
                    s.modalEmoji,
                    bouncingEmotionKey === selectedEmotion?.key && bounceValue
                      ? {
                        transform: [
                          {
                            scale: bounceValue.interpolate({
                              inputRange: [0, 1],
                              outputRange: [1, 1.1],
                            }),
                          },
                          {
                            translateY: bounceValue.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, -8],
                            }),
                          },
                        ],
                      }
                      : undefined,
                  ]}
                >
                  {selectedEmotion?.emoji}
                </AnimatedText>
                <Text style={[s.modalPrompt, { color: colors.textSecondary }]}>{reflectionPrompt}</Text>
              </View>

              <View style={s.stepSection}>
                <Text style={[s.modalPrompt, { color: colors.textSecondary }]}>{t('journal.stepOnePrompt')}</Text>
                <View style={s.fieldGroup}>
                  <View style={[s.modalInputWrap, { backgroundColor: colors.inputBg, borderColor: colors.borderSubtle }]}>
                    <TextInput
                      style={[s.modalInput, { color: colors.textPrimary }]}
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

                {createMutation.isError ? (
                  <Text style={[s.errorText, { color: colors.error }]}>{getErrorMessage(createMutation.error, t('journal.createError'))}</Text>
                ) : null}

                <View style={s.modalActions}>
                  <HealingButton
                    title={t('journal.skipEntry')}
                    variant="outline"
                    style={[s.modalButton, s.skipButton, { borderColor: colors.border }]}
                    textStyle={[s.skipButtonText, { color: colors.textMuted }]}
                    onPress={() => saveEntry(false)}
                    disabled={createMutation.isPending}
                  />
                  <HealingButton
                    title={t('journal.saveEntry')}
                    variant="secondary"
                    style={[s.modalButton, s.saveButton, {
                      backgroundColor: isDark ? 'rgba(164,158,224,0.20)' : '#E6DFEF',
                      borderColor: isDark ? 'rgba(164,158,224,0.30)' : '#E6DFEF',
                      shadowColor: isDark ? 'transparent' : '#E6DFEF',
                    }]}
                    textStyle={[s.saveButtonText, { color: isDark ? colors.accent : '#747474' }]}
                    loading={createMutation.isPending}
                    onPress={() => saveEntry(true)}
                  />
                </View>
              </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={Boolean(expandedEntry)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setExpandedEntry(null)}
      >
        <View style={[s.modalRoot, { backgroundColor: colors.bg }]}>
          <View style={[s.modalHeader, { borderBottomColor: colors.borderSubtle }]}>
            <LoraText weight="500" style={[s.modalHeaderTitle, { color: colors.textPrimary }]}>
              {t('journal.fullEntryTitle')}
            </LoraText>
            <Pressable style={[s.closeButton, { backgroundColor: colors.cardBg }]} onPress={() => setExpandedEntry(null)} hitSlop={12}>
              <Text style={[s.closeLabel, { color: colors.textSecondary }]}>✕</Text>
            </Pressable>
          </View>
          <ScrollView style={s.fullEntryScroll} contentContainerStyle={{ padding: 20 }}>
            <Text style={[s.entryNote, { color: colors.textMuted }]}>{expandedEntry?.note ?? ''}</Text>
          </ScrollView>
          <View style={[s.modalFooter, { borderTopColor: colors.borderSubtle }]}>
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
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  successFlashText: {
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
  },
  emotionCard: {
    borderRadius: 24,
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
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  stateWrap: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDotToday: {},
  dateDotGlyph: {
    fontSize: 22,
    lineHeight: 22,
  },
  dateDotGlyphToday: {},
  dateTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  dateTitleToday: {},
  entriesList: {
    marginLeft: 50,
    gap: 10,
  },
  entryCard: {
    borderRadius: 16,
    borderWidth: 1,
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
    textDecorationLine: 'underline',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  affirmation: {
    textAlign: 'center',
    fontSize: 13,
    paddingTop: 8,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 20 : 16,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalHeaderTitle: {
    fontSize: 18,
    flex: 1,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeLabel: {
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_500Medium',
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
  },
  progressSegmentActive: {},
  modalScroll: {
    flex: 1,
    paddingHorizontal: 20,
  },
  modalScrollContent: {
    gap: 14,
    paddingVertical: 16,
    paddingBottom: 24,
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
    textAlign: 'center',
  },
  modalPrompt: {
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
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    letterSpacing: 0.2,
  },
  modalInputWrap: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  modalInput: {
    minHeight: 96,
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
    borderWidth: 1,
  },
  skipButtonText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  saveButton: {
    borderWidth: 1,
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  saveButtonText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  fullEntryScroll: {
    maxHeight: 280,
  },
});
