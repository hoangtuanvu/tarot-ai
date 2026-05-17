import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { GradientScreen } from '../../components/GradientScreen';
import { AdBanner } from '../../components/AdBanner';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { gratitudeApi, GratitudeStreakResponse, GratitudePromptsResponse } from '../../services/api';
import { analytics } from '../../services/analytics';
import { useJourneyStore } from '../../store/journeyStore';

type GratitudeEntry = {
  id: number;
  emoji: string;
  gratitude_text: string;
  note?: string | null;
  mood_tag?: string | null;
  timestamp: string;
};

type GratitudeListResponse = {
  entries: GratitudeEntry[];
  total: number;
  today_count: number;
};

type BreathingPhase = 'inhale' | 'exhale';

const GRATITUDE_QUERY_KEY = ['gratitudeEntries'];
const GRATITUDE_STREAK_KEY = ['gratitudeStreak'];
const GRATITUDE_PROMPTS_KEY = ['gratitudePrompts'];

const MOOD_TAGS = [
  { key: 'grateful', emoji: '🙏' },
  { key: 'peaceful', emoji: '🌿' },
  { key: 'joyful', emoji: '✨' },
  { key: 'reflective', emoji: '🌙' },
  { key: 'hopeful', emoji: '🌱' },
] as const;

type MoodKey = (typeof MOOD_TAGS)[number]['key'];

const MOOD_COLORS: Record<MoodKey, string> = {
  grateful: '#EC8CAE',
  peaceful: '#8FB9BE',
  joyful: '#E8BE6A',
  reflective: '#8479C8',
  hopeful: '#6AC4C4',
};

function getMoodEmoji(key: string): string {
  return MOOD_TAGS.find((m) => m.key === key)?.emoji ?? '🌸';
}

const EMOJI_KEYWORDS: Array<{ keyword: string; emoji: string }> = [
  { keyword: 'cà phê', emoji: '☕' },
  { keyword: 'coffee', emoji: '☕' },
  { keyword: 'gia đình', emoji: '👨‍👩‍👧‍👦' },
  { keyword: 'friend', emoji: '👥' },
  { keyword: 'bạn', emoji: '👥' },
  { keyword: 'nắng', emoji: '☀️' },
  { keyword: 'sun', emoji: '☀️' },
  { keyword: 'hoa', emoji: '🌸' },
  { keyword: 'tree', emoji: '🌿' },
  { keyword: 'sách', emoji: '📖' },
  { keyword: 'music', emoji: '🎵' },
  { keyword: 'cười', emoji: '😊' },
  { keyword: 'love', emoji: '💕' },
  { keyword: 'yêu', emoji: '💕' },
  { keyword: 'nhà', emoji: '🏡' },
  { keyword: 'sleep', emoji: '😴' },
];

function getErrorMessage(_error: unknown, fallback: string): string {
  return fallback;
}

function getDateKey(timestamp: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return timestamp;
  }

  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(timestamp: string, locale: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return '--:--';
  }
  return value.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateLabel(dateKey: string, locale: string, t: (key: string) => string): string {
  const now = new Date();
  const todayKey = getDateKey(now.toISOString());

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday.toISOString());

  if (dateKey === todayKey) {
    return t('gratitude.history.today');
  }
  if (dateKey === yesterdayKey) {
    return t('gratitude.history.yesterday');
  }

  const [year, month, day] = dateKey.split('-').map(Number);
  const value = new Date(year, (month || 1) - 1, day || 1);
  if (Number.isNaN(value.getTime())) {
    return dateKey;
  }

  return value.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function detectEmoji(text: string): string {
  const lowerText = text.toLowerCase();
  const found = EMOJI_KEYWORDS.find((item) => lowerText.includes(item.keyword));
  return found?.emoji ?? '🌸';
}

export default function GratitudeScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const queryClient = useQueryClient();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { prefillPrompt } = useLocalSearchParams<{ prefillPrompt?: string }>();

  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);

  const [showLanding, setShowLanding] = useState(true);
  const [showPauseMoment, setShowPauseMoment] = useState(false);
  const [showWritingSpace, setShowWritingSpace] = useState(false);
  const [showAffirmation, setShowAffirmation] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const [gratitudeText, setGratitudeText] = useState('');
  const [breathingPhase, setBreathingPhase] = useState<BreathingPhase>('inhale');
  const [selectedMood, setSelectedMood] = useState<MoodKey | null>(null);
  const [preFillPrompt, setPreFillPrompt] = useState<string | null>(null);
  const [savedEntry, setSavedEntry] = useState<{ emoji: string; gratitude_text: string; mood_tag?: string | null } | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [detailEntry, setDetailEntry] = useState<GratitudeEntry | null>(null);

  // Handle prefill from cosmos/other screens — skip landing and jump to writing space
  useFocusEffect(
    useCallback(() => {
      if (prefillPrompt?.trim()) {
        let decoded = prefillPrompt.trim();
        try { decoded = decodeURIComponent(decoded); } catch {}
        setPreFillPrompt(decoded);
        setGratitudeText(''); // clear any previous text so user starts fresh with the new question
        setShowLanding(false);
        setShowPauseMoment(false);
        setShowWritingSpace(true);
        setShowAffirmation(false);
        setShowCompletion(false);
      }
    }, [prefillPrompt]),
  );

  const breathingScale = useRef(new Animated.Value(1)).current;

  const listQuery = useQuery<GratitudeListResponse>({
    queryKey: GRATITUDE_QUERY_KEY,
    queryFn: () => gratitudeApi.list(),
  });

  const streakQuery = useQuery<GratitudeStreakResponse>({
    queryKey: GRATITUDE_STREAK_KEY,
    queryFn: () => gratitudeApi.getStreak(),
    retry: 1,
  });

  const promptsQuery = useQuery<GratitudePromptsResponse>({
    queryKey: [...GRATITUDE_PROMPTS_KEY, i18n.language],
    queryFn: () => gratitudeApi.getPrompts(i18n.language),
    staleTime: 5 * 60 * 1000,
  });

  // Pull today's cosmos gratitude question from the shared TanStack Query cache
  // (populated by the cosmos tab — no extra network request).
  const cosmosCache = queryClient.getQueryData<{ today_reading?: { day_journal_prompt?: string | null } } | null>(
    ['numerologyFull', i18n.language]
  );
  const cosmosGratitudePrompt: string | null = cosmosCache?.today_reading?.day_journal_prompt ?? null;

  const createMutation = useMutation({
    mutationFn: (payload: { emoji: string; gratitude_text: string; mood_tag?: string }) => gratitudeApi.create(payload),
    onSuccess: async (_data, variables) => {
      analytics.gratitudeRecorded(variables.gratitude_text.length, Boolean(variables.mood_tag));
      setSavedEntry({ emoji: variables.emoji, gratitude_text: variables.gratitude_text, mood_tag: variables.mood_tag });
      setGratitudeText('');
      setSelectedMood(null);
      setPreFillPrompt(null);
      await queryClient.invalidateQueries({ queryKey: GRATITUDE_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: GRATITUDE_STREAK_KEY });
      queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
      useJourneyStore.getState().markComplete('reflect');

      setShowWritingSpace(false);
      setShowAffirmation(true);

      setTimeout(() => {
        setShowAffirmation(false);
        setShowCompletion(true);
      }, 1600);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (entryId: number) => gratitudeApi.delete(entryId),
    onMutate: async (entryId: number) => {
      await queryClient.cancelQueries({ queryKey: GRATITUDE_QUERY_KEY });
      const previous = queryClient.getQueryData<GratitudeListResponse>(GRATITUDE_QUERY_KEY);
      queryClient.setQueryData<GratitudeListResponse>(GRATITUDE_QUERY_KEY, (current) => {
        if (!current) return current;
        const filtered = current.entries.filter((e) => e.id !== entryId);
        const removedIsToday = current.entries.some(
          (e) => e.id === entryId && getDateKey(e.timestamp) === getDateKey(new Date().toISOString()),
        );
        return {
          ...current,
          entries: filtered,
          total: Math.max(0, current.total - 1),
          today_count: removedIsToday ? Math.max(0, current.today_count - 1) : current.today_count,
        };
      });
      setDetailEntry(null);
      return { previous };
    },
    onError: (_error, _entryId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(GRATITUDE_QUERY_KEY, context.previous);
      }
      Alert.alert(t('common.error'), t('gratitude.deleteError'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: GRATITUDE_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: GRATITUDE_STREAK_KEY });
      queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
    },
  });

  const handleDeleteEntry = (entry: GratitudeEntry) => {
    Alert.alert(
      t('gratitude.deleteConfirmTitle'),
      t('gratitude.deleteConfirmMessage'),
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

  const openWritingSpace = () => {
    setShowPauseMoment(false);
    setShowLanding(false);
    setShowWritingSpace(true);
  };

  const handleStartDirect = () => {
    setBreathingPhase('inhale');
    openWritingSpace();
  };

  const handleStartWithPause = () => {
    setShowLanding(false);
    setShowPauseMoment(true);
    setBreathingPhase('inhale');
    breathingScale.setValue(1);

    const phases: BreathingPhase[] = ['inhale', 'exhale', 'inhale', 'exhale'];
    phases.forEach((phase, index) => {
      setTimeout(() => setBreathingPhase(phase), index * 3000);
    });

    Animated.sequence([
      Animated.timing(breathingScale, {
        toValue: 1.28,
        duration: 3000,
        useNativeDriver: true,
      }),
      Animated.timing(breathingScale, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      }),
      Animated.timing(breathingScale, {
        toValue: 1.28,
        duration: 3000,
        useNativeDriver: true,
      }),
      Animated.timing(breathingScale, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        openWritingSpace();
      }
    });
  };

  const handleCloseWriting = () => {
    setShowWritingSpace(false);
    setShowLanding(true);
    setGratitudeText('');
    setSelectedMood(null);
    setPreFillPrompt(null);
  };

  const handleSave = () => {
    const trimmed = gratitudeText.trim();
    if (!trimmed) {
      return;
    }

    createMutation.mutate({
      emoji: detectEmoji(trimmed),
      gratitude_text: trimmed,
      mood_tag: selectedMood ?? undefined,
    });
  };

  const handleShareText = async () => {
    if (!savedEntry) return;
    const moodLabel = savedEntry.mood_tag
      ? `${getMoodEmoji(savedEntry.mood_tag)} ${t(`gratitude.moodTags.${savedEntry.mood_tag}`)}`
      : '';
    const dateStr = new Date().toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' });
    const parts = [savedEntry.emoji, savedEntry.gratitude_text, moodLabel, dateStr, t('gratitude.share.cardTagline')];
    await Share.share({ message: parts.filter(Boolean).join('\n') });
  };

  const handleCompletionTarot = () => {
    setShowCompletion(false);
    setShowLanding(true);
    router.push('/(tabs)/tarot');
  };

  const handleCompletionHome = () => {
    setShowCompletion(false);
    setShowLanding(true);
  };


  const breathingScaleOuter = breathingScale.interpolate({ inputRange: [1, 1.28], outputRange: [1.18, 1.46] });
  const breathingScaleOutermost = breathingScale.interpolate({ inputRange: [1, 1.28], outputRange: [1.36, 1.64] });

  const streakData = streakQuery.data;
  const weekDays = streakData?.week_days ?? Array(7).fill(false);
  const currentStreak = streakData?.current_streak ?? 0;
  const totalEntries = streakData?.total_entries ?? 0;
  const todayCount = listQuery.data?.today_count ?? 0;
  const entries = listQuery.data?.entries ?? [];
  const writingCount = gratitudeText.length;
  const canSave = Boolean(gratitudeText.trim()) && !createMutation.isPending;

  const groupedByDate = useMemo(() => {
    return entries.reduce<Record<string, GratitudeEntry[]>>((acc, entry) => {
      const key = getDateKey(entry.timestamp);
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key]?.push(entry);
      return acc;
    }, {});
  }, [entries]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));
  }, [groupedByDate]);

  return (
    <GradientScreen colors={gradients.gratitude}>
      {/* Decorative glow orb */}
      <View style={s.glowOrb} pointerEvents="none" />

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {showLanding ? (
            <View style={s.landingWrap}>
              {/* ── Header ── */}
              <View style={s.headerWrap}>
                <LoraText weight="500" style={[s.headerTitle, { color: colors.textPrimary }]}>
                  {t('gratitude.header.title')}
                </LoraText>
                <Text style={[s.headerSubtitle, { color: colors.textMuted }]}>
                  {t('gratitude.header.subtitle')}
                </Text>
              </View>

              {/* ── Glassmorphism CTA Card ── */}
              <BlurView
                intensity={isDark ? 18 : 36}
                tint={isDark ? 'dark' : 'light'}
                style={[s.glassCard, { borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)' }]}
              >
                <View style={s.ctaIconWrap}>
                  <View style={[s.ctaIconGlow, { backgroundColor: isDark ? 'rgba(240,160,190,0.12)' : 'rgba(236,140,174,0.18)' }]} />
                  <Text style={s.ctaIcon}>🕯️</Text>
                </View>

                <View style={s.ctaTextWrap}>
                  <LoraText weight="500" style={[s.ctaTitle, { color: colors.textPrimary }]}>
                    {t('gratitude.cta.title')}
                  </LoraText>
                  <Text style={[s.ctaDescription, { color: colors.textMuted }]}>{t('gratitude.cta.description')}</Text>
                </View>

                <View style={s.ctaActions}>
                  <HealingButton
                    title={t('gratitude.cta.buttonWithPause')}
                    variant="secondary"
                    style={[s.primaryAction, {
                      backgroundColor: isDark ? 'rgba(240,160,190,0.20)' : 'rgba(236,140,174,0.18)',
                      borderColor: isDark ? 'rgba(240,160,190,0.30)' : 'rgba(236,140,174,0.40)',
                      shadowColor: colors.roseGlow,
                    }]}
                    textStyle={[s.primaryActionText, { color: isDark ? colors.roseAccent : colors.roseDark }]}
                    onPress={handleStartWithPause}
                  />
                  <HealingButton
                    title={t('gratitude.cta.buttonDirect')}
                    variant="outline"
                    style={[s.secondaryAction, { borderColor: colors.border }]}
                    textStyle={[s.secondaryActionText, { color: colors.textMuted }]}
                    onPress={handleStartDirect}
                  />
                </View>
              </BlurView>

              {/* ── Prompt Chip: cosmos question takes priority, else AI prompt ── */}
              {(cosmosGratitudePrompt || promptsQuery.data?.prompts[0]) ? (
                <Pressable
                  style={[s.promptChip, {
                    backgroundColor: isDark ? 'rgba(236,140,174,0.10)' : 'rgba(255,240,248,0.85)',
                    borderColor: isDark ? 'rgba(236,140,174,0.20)' : 'rgba(236,140,174,0.35)',
                  }]}
                  onPress={() => {
                    const prompt = cosmosGratitudePrompt ?? promptsQuery.data?.prompts[0] ?? null;
                    setPreFillPrompt(prompt);
                    setGratitudeText(''); // clear any previous text when switching prompts
                    handleStartDirect();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('gratitude.writing.aiPromptHint')}
                >
                  <Text style={[s.promptChipHint, { color: colors.roseDark }]}>
                    {t('gratitude.writing.aiPromptHint')}
                  </Text>
                  <Text style={[s.promptChipContent, { color: colors.textSecondary }]} numberOfLines={2}>
                    {cosmosGratitudePrompt ?? promptsQuery.data?.prompts[0]}
                  </Text>
                </Pressable>
              ) : null}

              {/* ── History Header ── */}
              <View style={s.historyHeader}>
                <View style={s.historyTitleWrap}>
                  <Text style={[s.historyTitle, { color: colors.textPrimary }]}>{t('gratitude.history.title')}</Text>
                </View>
                <View style={[s.todayBadge, { backgroundColor: isDark ? 'rgba(100,60,20,0.35)' : '#FBE7D5' }]}>
                  <Text style={[s.todayBadgeText, { color: colors.textMuted }]}>{t('gratitude.todayCount', { count: todayCount })}</Text>
                </View>
              </View>

              {/* ── Timeline ── */}
              <View style={[s.historyWrap, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                {listQuery.isLoading ? (
                  <View style={s.stateWrap}>
                    <ActivityIndicator size="small" color={colors.textMuted} />
                    <Text style={[s.stateText, { color: colors.textMuted }]}>{t('gratitude.loading')}</Text>
                  </View>
                ) : null}

                {listQuery.isError ? (
                  <View style={s.stateWrap}>
                    <Text style={[s.stateText, s.errorText, { color: colors.error }]}>
                      {getErrorMessage(listQuery.error, t('gratitude.error'))}
                    </Text>
                    <HealingButton title={t('common.retry')} variant="outline" onPress={() => listQuery.refetch()} />
                  </View>
                ) : null}

                {!listQuery.isLoading && !listQuery.isError && sortedDates.length === 0 ? (
                  <View style={s.stateWrap}>
                    <Text style={[s.stateText, { color: colors.textMuted }]}>{t('gratitude.emptyState')}</Text>
                  </View>
                ) : null}

                {!listQuery.isLoading && !listQuery.isError && sortedDates.length > 0 ? (
                  <View style={s.timelineWrap}>
                    <View style={[s.timelineLine, { backgroundColor: colors.border }]} />
                    {sortedDates.map((dateKey) => {
                      const dateEntries = groupedByDate[dateKey] ?? [];
                      const isToday = dateKey === getDateKey(new Date().toISOString());

                      return (
                        <View key={dateKey} style={s.dateSection}>
                          <View style={s.dateHeader}>
                            <View style={[s.dateMarker, isToday ? {
                              borderColor: isDark ? colors.roseAccent : colors.roseDark,
                              backgroundColor: isDark ? 'rgba(240,160,190,0.18)' : '#FFF0F8',
                            } : {
                              borderColor: isDark ? colors.border : '#E0D9D0',
                              backgroundColor: isDark ? colors.surfaceStrong : '#FFFFFF',
                            }]} />
                            <Text style={[s.dateLabel, { color: colors.textSecondary }]}>{formatDateLabel(dateKey, locale, t)}</Text>
                          </View>

                          <View style={s.dateEntries}>
                            {dateEntries
                              .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
                              .map((entry) => {
                                const moodColor = entry.mood_tag ? (MOOD_COLORS[entry.mood_tag as MoodKey] ?? colors.accent) : null;
                                return (
                                  <HealingCard
                                    key={entry.id}
                                    style={[s.entryCard, moodColor ? { borderLeftColor: moodColor, borderLeftWidth: 3 } : undefined]}
                                    onPress={() => setDetailEntry(entry)}
                                    accessibilityLabel={entry.gratitude_text}
                                  >
                                    <View style={s.entryHeader}>
                                      <Text style={s.entryEmoji}>{entry.emoji}</Text>
                                      <View style={s.entryContent}>
                                        <View style={s.entryMetaRow}>
                                          <Text style={[s.entryMetaLabel, { color: colors.textSecondary }]}>{t('gratitude.history.gratitudeLabel')}</Text>
                                          <Text style={[s.entryMetaTime, { color: colors.textMuted }]}>{formatTime(entry.timestamp, locale)}</Text>
                                        </View>
                                        <Text style={[s.entryText, { color: colors.textMuted }]}>{entry.gratitude_text}</Text>
                                        {entry.mood_tag && moodColor ? (
                                          <View style={[s.entryMoodPill, { backgroundColor: `${moodColor}20`, borderColor: `${moodColor}60` }]}>
                                            <Text style={[s.entryMoodText, { color: moodColor }]}>
                                              {getMoodEmoji(entry.mood_tag)} {t(`gratitude.moodTags.${entry.mood_tag}`)}
                                            </Text>
                                          </View>
                                        ) : null}
                                      </View>
                                    </View>
                                  </HealingCard>
                                );
                              })}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : null}
              </View>

              <Text style={[s.bottomAffirmation, { color: colors.textMuted }]}>{t('gratitude.history.affirmation')}</Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Breathing Pause Modal ── */}
      <Modal visible={showPauseMoment} transparent animationType="fade" statusBarTranslucent>
        <View style={[s.overlay, { backgroundColor: isDark ? 'rgba(15,15,15,0.96)' : 'rgba(249,245,241,0.96)' }]}>
          <View style={s.pauseCard}>
            <View style={s.pauseCircleWrap}>
              <Animated.View style={[s.pauseCircleOutermost, { transform: [{ scale: breathingScaleOutermost }], backgroundColor: isDark ? 'rgba(120,80,50,0.08)' : 'rgba(236,140,174,0.06)' }]} />
              <Animated.View style={[s.pauseCircleOuter, { transform: [{ scale: breathingScaleOuter }], backgroundColor: isDark ? 'rgba(120,80,50,0.14)' : 'rgba(236,140,174,0.12)' }]} />
              <Animated.View style={[s.pauseCircle, { transform: [{ scale: breathingScale }], backgroundColor: isDark ? 'rgba(120,80,50,0.30)' : 'rgba(255,240,248,0.90)', shadowColor: isDark ? 'transparent' : colors.roseGlow }]}>
                <Text style={s.pauseEmoji}>🌸</Text>
              </Animated.View>
            </View>

            <Text style={[s.pauseTitle, { color: colors.textPrimary }]}>
              {breathingPhase === 'inhale' ? t('gratitude.breathing.inhale') : t('gratitude.breathing.exhale')}
            </Text>
            <Text style={[s.pauseHint, { color: colors.textMuted }]}>{t('gratitude.breathing.hint')}</Text>

            <HealingButton
              title={t('gratitude.breathing.skip')}
              variant="outline"
              style={[s.pauseSkipButton, { borderColor: colors.border }]}
              textStyle={[s.pauseSkipText, { color: colors.textMuted }]}
              onPress={openWritingSpace}
            />
          </View>
        </View>
      </Modal>

      {/* ── Writing Space Modal ── */}
      <Modal visible={showWritingSpace} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleCloseWriting}>
        <KeyboardAvoidingView
          style={[s.writingRoot, { backgroundColor: colors.bg }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.writingHeader, { borderBottomColor: colors.borderSubtle }]}>
            <LoraText weight="500" style={[s.writingHeaderTitle, { color: colors.textPrimary }]}>
              🌸 {t('gratitude.writing.prompt')}
            </LoraText>
            <Pressable
              style={[s.writingCloseBtn, { backgroundColor: colors.cardBg }]}
              onPress={handleCloseWriting}
              hitSlop={12}
              disabled={createMutation.isPending}
              accessibilityRole="button"
              accessibilityLabel={t('gratitude.writing.close')}
            >
              <Text style={[s.writingCloseBtnText, { color: colors.textSecondary }]}>✕</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={s.modalInner} keyboardShouldPersistTaps="handled">
            {/* Mood tag row */}
            <View style={s.moodRow}>
              {(preFillPrompt ?? cosmosGratitudePrompt) ? (
                <Text style={[s.moodPromptLabel, { color: colors.goldAccent ?? colors.textMuted, fontSize: 13, textTransform: 'none', letterSpacing: 0, fontFamily: 'PlusJakartaSans_500Medium' }]}>
                  ✨ {preFillPrompt ?? cosmosGratitudePrompt}
                </Text>
              ) : (
                <Text style={[s.moodPromptLabel, { color: colors.textMuted }]}>
                  {t('gratitude.writing.moodPrompt')}
                </Text>
              )}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.moodScroll}>
                {MOOD_TAGS.map((m) => {
                  const isSelected = selectedMood === m.key;
                  const moodColor = MOOD_COLORS[m.key];
                  return (
                    <Pressable
                      key={m.key}
                      style={[s.moodChip,
                        isSelected
                          ? { backgroundColor: isDark ? `${moodColor}28` : `${moodColor}18`, borderColor: moodColor }
                          : { backgroundColor: 'transparent', borderColor: colors.border },
                      ]}
                      onPress={() => setSelectedMood(isSelected ? null : m.key)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={t(`gratitude.moodTags.${m.key}`)}
                    >
                      <Text style={s.moodEmoji}>{m.emoji}</Text>
                      <Text style={[s.moodLabel, { color: isSelected ? moodColor : colors.textMuted }]}>
                        {t(`gratitude.moodTags.${m.key}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={[s.textAreaCard, {
              backgroundColor: colors.inputBg,
              borderColor: isFocused ? colors.roseAccent : colors.borderSubtle,
              shadowColor: isFocused ? colors.roseGlow : '#000',
              shadowOpacity: isFocused ? 0.40 : 0.05,
              shadowRadius: isFocused ? 16 : 10,
            }]}>
              <TextInput
                value={gratitudeText}
                onChangeText={(value) => {
                  if (value.length <= 1000) {
                    setGratitudeText(value);
                  }
                }}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder={t('gratitude.gratitudePlaceholder')}
                placeholderTextColor={colors.textMuted}
                multiline
                autoFocus
                textAlignVertical="top"
                style={[s.textArea, { color: colors.textPrimary }]}
                editable={!createMutation.isPending}
              />

              <View style={s.modalFootRow}>
                {writingCount > 100 ? <Text style={[s.goodLengthText, { color: colors.accentTeal }]}>{t('gratitude.writing.goodLength')}</Text> : <View />}
                {writingCount > 0 ? (
                  <Pressable onPress={() => setGratitudeText('')} accessibilityRole="button">
                    <Text style={[s.clearText, { color: colors.roseAccent }]}>{t('gratitude.writing.clear')}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={s.modalActions}>
              <HealingButton
                title={t('gratitude.writing.close')}
                variant="outline"
                style={[s.modalSecondaryButton, { borderColor: colors.border }]}
                textStyle={[s.modalSecondaryText, { color: colors.textMuted }]}
                onPress={handleCloseWriting}
                disabled={createMutation.isPending}
              />
              <HealingButton
                title={createMutation.isPending ? t('gratitude.writing.saving') : t('gratitude.writing.save')}
                variant="secondary"
                style={[s.modalPrimaryButton, {
                  backgroundColor: isDark ? 'rgba(236,140,174,0.22)' : 'rgba(236,140,174,0.18)',
                  borderColor: isDark ? 'rgba(236,140,174,0.35)' : 'rgba(236,140,174,0.45)',
                  shadowColor: colors.roseGlow,
                  shadowOpacity: canSave ? 0.40 : 0,
                  shadowRadius: 12,
                }]}
                textStyle={[s.modalPrimaryText, { color: isDark ? colors.roseAccent : colors.roseDark }]}
                onPress={handleSave}
                disabled={!canSave}
              />
            </View>

            {createMutation.isError ? (
              <Text style={[s.modalErrorText, { color: colors.error }]}>{getErrorMessage(createMutation.error, t('gratitude.createError'))}</Text>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Affirmation Overlay ── */}
      <Modal visible={showAffirmation} transparent animationType="fade" statusBarTranslucent>
        <View style={[s.overlaySoft, { backgroundColor: isDark ? 'rgba(15,15,15,0.96)' : 'rgba(249,245,241,0.95)' }]}>
          <View style={s.affirmationBox}>
            <Text style={s.affirmationEmoji}>🌿</Text>
            <Text style={[s.affirmationText, { color: colors.textPrimary }]}>{t('gratitude.history.affirmation')}</Text>
          </View>
        </View>
      </Modal>

      {/* ── Completion Sheet (replaces share card + tarot CTA) ── */}
      <Modal
        visible={showCompletion}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={handleCompletionHome}
      >
        <Pressable
          style={[s.completionBackdrop, { backgroundColor: isDark ? 'rgba(0,0,0,0.70)' : 'rgba(0,0,0,0.40)' }]}
          onPress={handleCompletionHome}
        >
          <Pressable
            style={[
              s.completionSheet,
              { backgroundColor: colors.cardBg, paddingBottom: Math.max(insets.bottom, 24) },
            ]}
            onPress={() => {}}
          >
            {/* gradient top bar */}
            <LinearGradient
              colors={['#EC8CAE', '#C4A0D8', '#8479C8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.completionBar}
            />

            {/* drag handle */}
            <View style={[s.completionHandle, { backgroundColor: colors.border }]} />

            {/* affirmation line */}
            <Text style={[s.completionAffirmation, { color: colors.textMuted }]}>
              {t('gratitude.history.affirmation')}
            </Text>

            {/* saved entry card */}
            {savedEntry ? (
              <View style={[s.completionEntryCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.70)', borderColor: colors.borderSubtle }]}>
                <Text style={s.completionEmoji}>{savedEntry.emoji}</Text>
                <LoraText weight="500" style={[s.completionText, { color: colors.textPrimary }]}>
                  {savedEntry.gratitude_text}
                </LoraText>
                {savedEntry.mood_tag ? (
                  <View style={[s.completionMoodPill, {
                    backgroundColor: `${MOOD_COLORS[savedEntry.mood_tag as MoodKey] ?? colors.accent}18`,
                    borderColor: `${MOOD_COLORS[savedEntry.mood_tag as MoodKey] ?? colors.accent}55`,
                  }]}>
                    <Text style={[s.completionMoodText, { color: MOOD_COLORS[savedEntry.mood_tag as MoodKey] ?? colors.accent }]}>
                      {getMoodEmoji(savedEntry.mood_tag)} {t(`gratitude.moodTags.${savedEntry.mood_tag}`)}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* tarot question prompt */}
            <Text style={[s.completionQuestion, { color: colors.textSecondary }]}>
              {t('gratitude.tarotCta.question')}
            </Text>

            {/* action buttons — always above home indicator */}
            <View style={s.completionActions}>
              <HealingButton
                title={t('gratitude.tarotCta.reflect')}
                variant="secondary"
                style={[s.completionPrimaryBtn, {
                  backgroundColor: isDark ? 'rgba(236,140,174,0.22)' : 'rgba(236,140,174,0.16)',
                  borderColor: isDark ? 'rgba(236,140,174,0.40)' : 'rgba(236,140,174,0.45)',
                  shadowColor: colors.roseGlow,
                  shadowOpacity: 0.35,
                  shadowRadius: 14,
                  shadowOffset: { width: 0, height: 4 },
                }]}
                textStyle={{ color: isDark ? colors.roseAccent : colors.roseDark, fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15 }}
                onPress={handleCompletionTarot}
              />
              <HealingButton
                title={t('gratitude.share.shareText')}
                variant="outline"
                style={[s.completionShareBtn, { borderColor: colors.border }]}
                textStyle={{ color: colors.textMuted, fontSize: 14 }}
                onPress={handleShareText}
              />
              <HealingButton
                title={t('gratitude.tarotCta.home')}
                variant="ghost"
                style={s.completionHomeBtn}
                textStyle={{ color: colors.textMuted, fontSize: 14 }}
                onPress={handleCompletionHome}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Entry Detail Bottom Sheet ── */}
      <Modal visible={detailEntry !== null} transparent animationType="slide" onRequestClose={() => setDetailEntry(null)}>
        <Pressable style={s.detailBackdrop} onPress={() => setDetailEntry(null)}>
          <Pressable style={[s.detailSheet, { backgroundColor: colors.cardBg }]} onPress={() => {}}>
            <View style={[s.detailHandle, { backgroundColor: colors.border }]} />
            <Text style={s.detailEmoji}>{detailEntry?.emoji}</Text>
            <LoraText weight="500" style={[s.detailText, { color: colors.textPrimary }]}>
              {detailEntry?.gratitude_text}
            </LoraText>
            {detailEntry?.note ? (
              <Text style={[s.detailNote, { color: colors.textMuted }]}>{detailEntry.note}</Text>
            ) : null}
            {detailEntry?.mood_tag ? (
              <View style={[s.detailMoodPill, {
                borderColor: `${MOOD_COLORS[detailEntry.mood_tag as MoodKey] ?? colors.border}60`,
                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.8)',
              }]}>
                <Text style={[s.detailMoodText, { color: MOOD_COLORS[detailEntry.mood_tag as MoodKey] ?? colors.textSecondary }]}>
                  {getMoodEmoji(detailEntry.mood_tag)} {t(`gratitude.moodTags.${detailEntry.mood_tag}`)}
                </Text>
              </View>
            ) : null}
            <Text style={[s.detailTime, { color: colors.textMuted }]}>
              {detailEntry ? formatTime(detailEntry.timestamp, locale) : ''}
            </Text>
            {detailEntry ? (
              <Pressable
                style={[s.detailDeleteBtn, { borderColor: colors.error + '55' }]}
                onPress={() => handleDeleteEntry(detailEntry)}
                disabled={deleteMutation.isPending}
                accessibilityRole="button"
                accessibilityLabel={t('gratitude.deleteEntry')}
              >
                <Text style={[s.detailDeleteText, { color: colors.error }]}>
                  {deleteMutation.isPending ? '...' : t('gratitude.deleteEntry')}
                </Text>
              </Pressable>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
      <AdBanner insideTabBar />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 104 },

  // ── Decorative ──
  glowOrb: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(236,140,174,0.14)',
  },

  // ── Landing ──
  landingWrap: { gap: 18 },
  headerWrap: { alignItems: 'center', gap: 6 },
  headerTitle: { fontSize: 28, lineHeight: 34 },
  headerSubtitle: { fontSize: 14, lineHeight: 20, textAlign: 'center' },

  // ── Streak Banner ──
  streakBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  streakItem: { alignItems: 'center', gap: 2 },
  streakFlame: { fontSize: 18 },
  streakNumber: { fontSize: 22, fontFamily: 'Lora_500Medium', lineHeight: 28 },
  streakLabel: { fontSize: 11, fontFamily: 'PlusJakartaSans_500Medium', textAlign: 'center', maxWidth: 70 },
  streakDivider: { width: 1, height: 32 },
  weekPips: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  weekPip: { width: 9, height: 9, borderRadius: 5 },

  // ── Glassmorphism CTA Card ──
  glassCard: {
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 1,
    padding: 24,
    gap: 18,
    shadowColor: '#EC8CAE',
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  ctaIconWrap: { alignItems: 'center' },
  ctaIconGlow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  ctaIcon: { fontSize: 56 },
  ctaTextWrap: { alignItems: 'center', gap: 6 },
  ctaTitle: { fontSize: 19, lineHeight: 28, textAlign: 'center' },
  ctaDescription: { fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 280 },
  ctaActions: { gap: 10 },
  primaryAction: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryActionText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 15 },
  secondaryAction: { minHeight: 48, borderRadius: 14, backgroundColor: 'transparent', borderWidth: 1 },
  secondaryActionText: { fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14 },

  // ── AI Prompt Chip ──
  promptChip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 5,
  },
  promptChipHint: { fontSize: 11, fontFamily: 'PlusJakartaSans_600SemiBold', letterSpacing: 0.3 },
  promptChipContent: { fontSize: 14, lineHeight: 20, fontStyle: 'italic' },

  // ── History Header ──
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  historyTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyTitle: { fontSize: 15, fontFamily: 'PlusJakartaSans_600SemiBold' },
  todayBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  todayBadgeText: { fontSize: 12, fontFamily: 'PlusJakartaSans_500Medium' },
  historyWrap: { borderRadius: 20, padding: 14, borderWidth: 1 },

  // ── State ──
  stateWrap: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16 },
  stateText: { fontSize: 13, lineHeight: 20, textAlign: 'center' },
  errorText: {},

  // ── Timeline ──
  timelineWrap: { gap: 16, position: 'relative' },
  timelineLine: { position: 'absolute', left: 18, top: 8, bottom: 8, width: 2 },
  dateSection: { gap: 10 },
  dateHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dateMarker: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dateLabel: { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold' },
  dateEntries: { paddingLeft: 48, gap: 10 },

  // ── Entry Card ──
  entryCard: { gap: 0, overflow: 'hidden' },
  entryHeader: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  entryEmoji: { fontSize: 26, lineHeight: 30 },
  entryContent: { flex: 1, gap: 4 },
  entryMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  entryMetaLabel: { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium' },
  entryMetaTime: { fontSize: 12 },
  entryText: { fontSize: 13, lineHeight: 20 },
  entryMoodPill: { alignSelf: 'flex-start', borderRadius: 10, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3, marginTop: 2 },
  entryMoodText: { fontSize: 11, fontFamily: 'PlusJakartaSans_500Medium' },

  // ── Bottom affirmation ──
  bottomAffirmation: { textAlign: 'center', fontSize: 14, fontStyle: 'italic', marginTop: 2, marginBottom: 6 },

  // ── Overlays ──
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  overlaySoft: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },

  // ── Breathing Pause ──
  pauseCard: { width: '100%', maxWidth: 360, alignItems: 'center', gap: 12 },
  pauseCircleWrap: { height: 220, alignItems: 'center', justifyContent: 'center' },
  pauseCircleOutermost: { position: 'absolute', width: 190, height: 190, borderRadius: 95 },
  pauseCircleOuter: { position: 'absolute', width: 155, height: 155, borderRadius: 78 },
  pauseCircle: {
    width: 120, height: 120, borderRadius: 60,
    alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.45, shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 }, elevation: 3,
  },
  pauseEmoji: { fontSize: 56 },
  pauseTitle: { fontSize: 20, lineHeight: 28, textAlign: 'center', fontFamily: 'Lora_500Medium' },
  pauseHint: { fontSize: 13, lineHeight: 20, textAlign: 'center', fontStyle: 'italic', maxWidth: 280 },
  pauseSkipButton: { marginTop: 8, minWidth: 160, borderRadius: 12, borderWidth: 1 },
  pauseSkipText: { fontSize: 13 },

  // ── Writing Space ──
  writingRoot: { flex: 1 },
  writingHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  writingHeaderTitle: { flex: 1, fontSize: 18, lineHeight: 26 },
  writingCloseBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  writingCloseBtnText: { fontSize: 16, lineHeight: 20 },
  modalInner: { padding: 20, gap: 14 },
  modalHint: { textAlign: 'center', fontSize: 14, lineHeight: 20 },

  // Mood row
  moodRow: { gap: 6 },
  moodPromptLabel: { fontSize: 11, fontFamily: 'PlusJakartaSans_600SemiBold', letterSpacing: 0.5, textTransform: 'uppercase' },
  moodScroll: { gap: 8, paddingBottom: 2 },
  moodChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  moodEmoji: { fontSize: 14 },
  moodLabel: { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium' },

  textAreaCard: {
    borderRadius: 22, borderWidth: 1,
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  textArea: { minHeight: 140, maxHeight: 220, fontSize: 15, lineHeight: 24, padding: 0 },
  modalFootRow: {
    borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)',
    marginTop: 8, paddingTop: 8,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  goodLengthText: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold' },
  clearText: { fontSize: 12, textDecorationLine: 'underline', fontFamily: 'PlusJakartaSans_500Medium' },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalSecondaryButton: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1 },
  modalSecondaryText: { fontSize: 14 },
  modalPrimaryButton: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  modalPrimaryText: { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold' },
  modalErrorText: { marginTop: 2, fontSize: 13, lineHeight: 18, textAlign: 'center' },

  // ── Affirmation ──
  affirmationBox: { alignItems: 'center', gap: 10, paddingHorizontal: 30 },
  affirmationEmoji: { fontSize: 58 },
  affirmationText: { fontSize: 17, lineHeight: 24, textAlign: 'center', fontFamily: 'Lora_500Medium' },

  // ── Completion Sheet ──
  completionBackdrop: { flex: 1, justifyContent: 'flex-end' },
  completionSheet: {
    width: '100%',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 0,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 28, shadowOffset: { width: 0, height: -8 },
    elevation: 14,
    gap: 14,
  },
  completionBar: { height: 5, width: '100%', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  completionHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 12 },
  completionAffirmation: { textAlign: 'center', fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium', letterSpacing: 0.2 },
  completionEntryCard: {
    borderRadius: 16, borderWidth: 1, padding: 20, gap: 10, alignItems: 'center',
  },
  completionEmoji: { fontSize: 42 },
  completionText: { fontSize: 16, lineHeight: 26, textAlign: 'center', fontFamily: 'Lora_500Medium' },
  completionMoodPill: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4 },
  completionMoodText: { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium' },
  completionQuestion: { textAlign: 'center', fontSize: 14, lineHeight: 20, fontFamily: 'PlusJakartaSans_500Medium', opacity: 0.75 },
  completionActions: { gap: 10, paddingBottom: 8 },
  completionPrimaryBtn: { minHeight: 52, borderRadius: 14, borderWidth: 1 },
  completionShareBtn: { minHeight: 46, borderRadius: 14, borderWidth: 1 },
  completionHomeBtn: { minHeight: 44, borderRadius: 14 },

  // ── Entry Detail Bottom Sheet ──
  detailBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  detailSheet: {
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 24, paddingBottom: 40, gap: 10, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 10,
  },
  detailHandle: { width: 40, height: 4, borderRadius: 2, marginBottom: 8 },
  detailEmoji: { fontSize: 52 },
  detailText: { fontSize: 18, lineHeight: 28, textAlign: 'center', fontFamily: 'Lora_500Medium' },
  detailNote: { fontSize: 14, lineHeight: 20, textAlign: 'center', fontStyle: 'italic' },
  detailMoodPill: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
  detailMoodText: { fontSize: 14, fontFamily: 'PlusJakartaSans_500Medium' },
  detailTime: { fontSize: 12 },
  detailDeleteBtn: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'center',
  },
  detailDeleteText: { fontSize: 14, fontFamily: 'PlusJakartaSans_500Medium' },
});
