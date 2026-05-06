import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { EmotionChip } from '../../components/EmotionChip';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { journalApi } from '../../services/api';
import { useJourneyStore } from '../../store/journeyStore';

/**
 * Sanitize journal notes that were saved when the i18n keys for section labels
 * were missing. Such notes have the raw key path embedded as a prefix
 * (e.g. "journal.sections.situation: text").  We replace those prefixes with
 * the current language's translated labels so older entries display correctly.
 */
function sanitizeNoteDisplay(note: string, t: (k: string) => string): string {
  return note
    .replace(/journal\.sections?\.situation:\s*/g, `${t('journal.sections.situation')}: `)
    .replace(/journal\.sections?\.reflection:\s*/g, `${t('journal.sections.reflection')}: `)
    .replace(/journal\.sections?\.intention:\s*/g, `${t('journal.sections.intention')}: `);
}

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

const EMOTION_TO_QUESTION: Record<string, string> = {
  anxious:     "What is causing my anxiety and what can I release?",
  angry:       "What boundary or need is unheard right now?",
  overwhelmed: "What one step will lighten my load most today?",
  stressed:    "What energy do I need to ease this stress?",
  confused:    "What clarity is trying to emerge right now?",
  sad:         "What do I need to grieve, and what wants to heal?",
  fragile:     "What would help me feel more grounded and safe?",
  peaceful:    "How can I carry this peace through the rest of my day?",
  happy:       "How can I share or deepen this joy?",
  reflective:  "What insight is my soul trying to surface?",
  strong:      "How can I use this strength for what matters most?",
  serene:      "What is this stillness inviting me to notice?",
};

const EMOTION_TO_SPREAD: Record<string, string> = {
  anxious:     'clarity_three',
  angry:       'clarity_three',
  overwhelmed: 'action_three',
  stressed:    'action_three',
  confused:    'clarity_three',
  sad:         'single',
  fragile:     'single',
  peaceful:    'single',
  happy:       'single',
  reflective:  'three_card',
  strong:      'action_three',
  serene:      'single',
};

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

function emotionColor(key: string): string {
  return EMOTION_COLORS[key] ?? '#8479C8';
}

function getErrorMessage(_error: unknown, fallback: string): string {
  return fallback;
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
  return value.trim().length > 280;
}

export default function ReflectScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { prefillContext, sourceReadingId } = useLocalSearchParams<{
    prefillContext?: string;
    sourceReadingId?: string;
  }>();

  const [selectedEmotion, setSelectedEmotion] = useState<JournalEmotion | null>(null);
  const [isReflectionVisible, setIsReflectionVisible] = useState(false);
  const [bouncingEmotionKey, setBouncingEmotionKey] = useState<JournalEmotion['key'] | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showCompletion, setShowCompletion] = useState(false);
  const [completedEmotion, setCompletedEmotion] = useState<JournalEmotion | null>(null);
  const [completedNote, setCompletedNote] = useState<string | undefined>(undefined);
  const [expandedEntry, setExpandedEntry] = useState<JournalEntry | null>(null);
  const [showTarotBridge, setShowTarotBridge] = useState(false);
  const [bridgeEmotion, setBridgeEmotion] = useState<string | null>(null);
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

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
    }, [queryClient]),
  );

  const resetReflectionInputs = () => {
    setNoteText('');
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

    const hasDraft = noteText.trim().length > 0;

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
    const trimmed = noteText.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const deleteMutation = useMutation({
    mutationFn: (entryId: number) => journalApi.delete(entryId),
    onMutate: async (entryId: number) => {
      await queryClient.cancelQueries({ queryKey: JOURNAL_QUERY_KEY });
      const previous = queryClient.getQueryData<JournalListResponse>(JOURNAL_QUERY_KEY);
      queryClient.setQueryData<JournalListResponse>(JOURNAL_QUERY_KEY, (current) => {
        if (!current) return current;
        const filtered = current.entries.filter((e) => e.id !== entryId);
        const removedIsToday = current.entries.some(
          (e) => e.id === entryId && toDateKey(e.timestamp) === toDateKey(new Date().toISOString()),
        );
        return {
          ...current,
          entries: filtered,
          total: Math.max(0, current.total - 1),
          today_count: removedIsToday ? Math.max(0, current.today_count - 1) : current.today_count,
        };
      });
      return { previous };
    },
    onError: (_error, _entryId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(JOURNAL_QUERY_KEY, context.previous);
      }
      Alert.alert(t('common.error'), t('journal.deleteError'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
    },
  });

  const handleDeleteEntry = (entry: JournalEntry) => {
    Alert.alert(
      t('journal.deleteConfirmTitle'),
      t('journal.deleteConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => deleteMutation.mutate(entry.id),
        },
      ],
    );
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
      const savedNote = composeStructuredNote();
      const savedEmotion = selectedEmotion;
      setIsReflectionVisible(false);
      resetReflectionInputs();
      setSelectedEmotion(null);
      useJourneyStore.getState().markComplete('feel');
      setBridgeEmotion(savedEmotion?.key ?? null);
      setShowTarotBridge(true);

      setCompletedEmotion(savedEmotion);
      setCompletedNote(savedNote);
      setShowCompletion(true);
      setTimeout(() => setShowCompletion(false), 3000);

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
      queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(JOURNAL_QUERY_KEY, context.previous);
      }
    },
  });

  const entries = listQuery.data?.entries ?? [];
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
  const todayKey = toDateKey(new Date().toISOString());

  const todayEntries = useMemo(
    () => entries.filter((e) => toDateKey(e.timestamp) === todayKey),
    [entries, todayKey],
  );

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
                      style={[
                        s.emotionTile,
                        {
                          backgroundColor: selectedEmotion?.key === emotion.key
                            ? `${emotionColor(emotion.key)}22`
                            : `${emotionColor(emotion.key)}12`,
                          borderColor: selectedEmotion?.key === emotion.key
                            ? `${emotionColor(emotion.key)}80`
                            : `${emotionColor(emotion.key)}30`,
                        },
                      ]}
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
                        isToday ? {
                          backgroundColor: group.entries[0] ? emotionColor(group.entries[0].emotion_label) : (isDark ? 'rgba(122,209,204,0.20)' : '#C9E5E9'),
                          borderColor: group.entries[0] ? emotionColor(group.entries[0].emotion_label) : (isDark ? colors.accent : '#7A7A7A'),
                        } : null,
                      ]} />
                      <Text style={[s.dateTitle, { color: colors.textSecondary }, isToday ? { color: colors.textPrimary } : null]}>
                        {formatDateLabel(group.key, locale, i18n.language)}
                      </Text>
                    </View>

                    <View style={s.entriesList}>
                      {group.entries.map((entry) => (
                        <Pressable
                          key={entry.id}
                          onLongPress={() => handleDeleteEntry(entry)}
                          delayLongPress={500}
                          style={[s.entryCard, { backgroundColor: colors.cardBg, borderColor: colors.border, borderLeftWidth: 4, borderLeftColor: emotionColor(entry.emotion_label) }]}
                          accessibilityLabel={`${t(`journal.emotions.${entry.emotion_label}`)} — ${t('journal.deleteEntry')}`}
                          accessibilityHint={t('journal.deleteEntry')}
                        >
                          <View style={s.entryHeader}>
                            <Text style={[s.entryLabel, { color: colors.textSecondary }]}>
                              {entry.emoji} {t(`journal.emotions.${entry.emotion_label}`)}
                            </Text>
                            <Text style={[s.entryTime, { color: colors.textMuted }]}>{formatTime(entry.timestamp, locale)}</Text>
                          </View>
                          {entry.note ? (
                            <>
                              <Text numberOfLines={3} style={[s.entryNote, { color: colors.textMuted }]}>
                                {sanitizeNoteDisplay(entry.note, t)}
                              </Text>
                              {isLongNote(entry.note) ? (
                                <Pressable onPress={() => setExpandedEntry(entry)}>
                                  <Text style={[s.viewFullLink, { color: colors.textSecondary }]}>{t('journal.viewFull')}</Text>
                                </Pressable>
                              ) : null}
                            </>
                          ) : (
                            <Text style={[s.entryNote, { color: colors.textMuted }]}></Text>
                          )}
                        </Pressable>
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
          {selectedEmotion ? (
            <LinearGradient
              colors={[`${emotionColor(selectedEmotion.key)}40`, `${emotionColor(selectedEmotion.key)}00`]}
              style={s.modalGradientBar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            />
          ) : null}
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
                {!!prefillContext && (
                  <View style={{
                    backgroundColor: colors.accentSubtle,
                    borderRadius: 10,
                    padding: 12,
                    marginBottom: 12,
                  }}>
                    <Text style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: colors.accent, marginBottom: 4 }}>
                      {t('bridge.tarotToJournal.eyebrow')}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 18 }} numberOfLines={3}>
                      {prefillContext}
                    </Text>
                  </View>
                )}
                <View style={[s.modalInputWrap, { backgroundColor: colors.inputBg, borderColor: colors.borderSubtle }]}>
                  <TextInput
                    style={[s.modalInput, s.modalInputNote, { color: colors.textPrimary }]}
                    value={noteText}
                    onChangeText={setNoteText}
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                    placeholder={t('journal.notePlaceholder')}
                    placeholderTextColor={colors.textPlaceholder}
                    editable={!createMutation.isPending}
                    autoFocus
                  />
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
                      backgroundColor: selectedEmotion ? `${emotionColor(selectedEmotion.key)}30` : (isDark ? 'rgba(164,158,224,0.20)' : '#E6DFEF'),
                      borderColor: selectedEmotion ? `${emotionColor(selectedEmotion.key)}50` : (isDark ? 'rgba(164,158,224,0.30)' : '#E6DFEF'),
                    }]}
                    textStyle={[s.saveButtonText, { color: selectedEmotion ? emotionColor(selectedEmotion.key) : (isDark ? colors.accent : '#747474') }]}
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
            <Text style={[s.entryNote, { color: colors.textMuted }]}>{expandedEntry?.note ? sanitizeNoteDisplay(expandedEntry.note, t) : ''}</Text>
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

      {/* Journal→Tarot bridge modal */}
      <Modal
        visible={showTarotBridge}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTarotBridge(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{
            backgroundColor: colors.cardBg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: 40,
          }}>
            <Text style={{ fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 }}>
              {t('bridge.journalToTarot.title')}
            </Text>
            <Text style={{ fontSize: 14, color: colors.textMuted, marginBottom: 24, lineHeight: 20 }}>
              {t('bridge.journalToTarot.subtitle')}
            </Text>
            <Pressable
              onPress={() => {
                setShowTarotBridge(false);
                const question = bridgeEmotion ? (EMOTION_TO_QUESTION[bridgeEmotion] ?? '') : '';
                const spread = bridgeEmotion ? (EMOTION_TO_SPREAD[bridgeEmotion] ?? 'single') : 'single';
                router.push({
                  pathname: '/(tabs)/tarot' as const,
                  params: {
                    prefillQuestion: question,
                    suggestedSpread: spread,
                  },
                });
              }}
              style={{
                backgroundColor: colors.accent,
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>
                {t('bridge.journalToTarot.cta')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowTarotBridge(false)}
              style={{ alignItems: 'center', padding: 12 }}
            >
              <Text style={{ fontSize: 14, color: colors.textMuted }}>
                {t('bridge.journalToTarot.dismiss')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Completion sheet */}
      <Modal
        visible={showCompletion}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCompletion(false)}
      >
        <Pressable style={s.completionBackdrop} onPress={() => setShowCompletion(false)}>
          <Pressable style={[s.completionSheet, { backgroundColor: colors.cardBg, paddingBottom: insets.bottom + 24 }]} onPress={() => {}}>
            {completedEmotion ? (
              <LinearGradient
                colors={[`${emotionColor(completedEmotion.key)}50`, `${emotionColor(completedEmotion.key)}00`]}
                style={s.completionGradientBar}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              />
            ) : null}
            <View style={[s.completionHandle, { backgroundColor: colors.border }]} />
            <Text style={s.completionEmoji}>{completedEmotion?.emoji ?? '✨'}</Text>
            <LoraText weight="500" style={[s.completionLabel, { color: colors.textPrimary }]}>
              {completedEmotion ? t(`journal.emotions.${completedEmotion.key}`) : ''}
            </LoraText>
            {completedNote ? (
              <Text numberOfLines={3} style={[s.completionNote, { color: colors.textMuted }]}>{completedNote}</Text>
            ) : null}
            <Text style={[s.completionAffirmation, { color: colors.textSecondary }]}>{t('journal.affirmation')}</Text>
            <Pressable style={[s.completionClose, { borderColor: colors.border }]} onPress={() => setShowCompletion(false)}>
              <Text style={[s.completionCloseText, { color: colors.textMuted }]}>{t('common.close')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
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
  todayBadgeInline: {},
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
  startReflectionButton: {},
  startReflectionButtonText: {},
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
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  dateDotToday: {},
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
  progressRow: {},
  progressSegment: {},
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
  modalInputNote: {
    minHeight: 140,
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
  snapshotCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  snapshotEmpty: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  snapshotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  snapshotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  snapshotPillEmoji: {
    fontSize: 14,
  },
  snapshotPillLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  snapshotMore: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  modalGradientBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  stepPromptSpaced: {
    marginTop: 8,
  },
  completionBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  completionSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  completionGradientBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  completionHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 6,
  },
  completionEmoji: {
    fontSize: 52,
    textAlign: 'center',
  },
  completionLabel: {
    fontSize: 22,
    textAlign: 'center',
  },
  completionNote: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  completionAffirmation: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  completionClose: {
    marginTop: 8,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 99,
    borderWidth: 1,
  },
  completionCloseText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
});
