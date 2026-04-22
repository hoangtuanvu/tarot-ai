import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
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
import { useRouter } from 'expo-router';

import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { gratitudeApi } from '../../services/api';
import { useJourneyStore } from '../../store/journeyStore';

type GratitudeEntry = {
  id: number;
  emoji: string;
  gratitude_text: string;
  note?: string | null;
  timestamp: string;
};

type GratitudeListResponse = {
  entries: GratitudeEntry[];
  total: number;
  today_count: number;
};

type BreathingPhase = 'inhale' | 'exhale';

const GRATITUDE_QUERY_KEY = ['gratitudeEntries'];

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

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
  const message = (error as { message?: string })?.message;
  return detail || message || fallback;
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

  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);

  const [showLanding, setShowLanding] = useState(true);
  const [showPauseMoment, setShowPauseMoment] = useState(false);
  const [showWritingSpace, setShowWritingSpace] = useState(false);
  const [showAffirmation, setShowAffirmation] = useState(false);
  const [showTarotCta, setShowTarotCta] = useState(false);
  const [gratitudeText, setGratitudeText] = useState('');
  const [breathingPhase, setBreathingPhase] = useState<BreathingPhase>('inhale');

  const breathingScale = useRef(new Animated.Value(1)).current;

  const listQuery = useQuery<GratitudeListResponse>({
    queryKey: GRATITUDE_QUERY_KEY,
    queryFn: () => gratitudeApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: { emoji: string; gratitude_text: string }) => gratitudeApi.create(payload),
    onSuccess: async () => {
      setGratitudeText('');
      await queryClient.invalidateQueries({ queryKey: GRATITUDE_QUERY_KEY });
      useJourneyStore.getState().markComplete('reflect');

      setShowWritingSpace(false);
      setShowAffirmation(true);

      setTimeout(() => {
        setShowAffirmation(false);
        setShowTarotCta(true);
      }, 2000);
    },
  });

  const entries = listQuery.data?.entries ?? [];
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

  const todayCount = listQuery.data?.today_count ?? 0;
  const writingCount = gratitudeText.length;
  const canSave = Boolean(gratitudeText.trim()) && !createMutation.isPending;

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
  };

  const handleSave = () => {
    const trimmed = gratitudeText.trim();
    if (!trimmed) {
      return;
    }

    createMutation.mutate({
      emoji: detectEmoji(trimmed),
      gratitude_text: trimmed,
    });
  };

  const handleTarotAction = () => {
    setShowTarotCta(false);
    setShowLanding(true);
    router.push('/(tabs)/tarot');
  };

  const handleContinueAction = () => {
    setShowTarotCta(false);
    setShowLanding(true);
  };

  return (
    <GradientScreen colors={gradients.gratitude}>
      <View style={s.roseShape} pointerEvents="none" />

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {showLanding ? (
            <View style={s.landingWrap}>
              <View style={s.headerWrap}>
                <LoraText weight="500" style={[s.headerTitle, { color: colors.textPrimary }]}>
                  {t('gratitude.header.title')}
                </LoraText>
                <Text style={[s.headerSubtitle, { color: colors.textMuted }]}>
                  {t('gratitude.header.subtitle')}
                </Text>
              </View>

              <HealingCard variant="elevated" style={s.ctaCard}>
                <View style={s.ctaIconWrap}>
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
                      backgroundColor: isDark ? 'rgba(164,158,224,0.20)' : '#E6DFEF',
                      borderColor: isDark ? 'rgba(164,158,224,0.30)' : '#E6DFEF',
                      shadowColor: isDark ? 'transparent' : '#E6DFEF',
                    }]}
                    textStyle={[s.primaryActionText, { color: isDark ? colors.accent : '#747474' }]}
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
              </HealingCard>

              <View style={s.historyHeader}>
                <View style={s.historyTitleWrap}>
                  <Text style={[s.historyTitle, { color: colors.textPrimary }]}>{t('gratitude.history.title')}</Text>
                </View>
                <View style={[s.todayBadge, { backgroundColor: isDark ? 'rgba(100,60,20,0.35)' : '#FBE7D5' }]}>
                  <Text style={[s.todayBadgeText, { color: colors.textMuted }]}>{t('gratitude.todayCount', { count: todayCount })}</Text>
                </View>
              </View>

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
                          <View style={[s.dateMarker, isToday ? s.dateMarkerToday : null, isToday ? {
                              borderColor: isDark ? colors.accent : '#747474',
                              backgroundColor: isDark ? 'rgba(164,158,224,0.20)' : '#FBE7D5',
                            } : {
                              borderColor: isDark ? colors.border : '#E0D9D0',
                              backgroundColor: isDark ? colors.surfaceStrong : '#FFFFFF',
                            }]}>
                            </View>
                            <Text style={[s.dateLabel, { color: colors.textSecondary }]}>{formatDateLabel(dateKey, locale, t)}</Text>
                          </View>

                          <View style={s.dateEntries}>
                            {dateEntries
                              .sort((a, b) => getDateKey(b.timestamp).localeCompare(getDateKey(a.timestamp)))
                              .map((entry) => (
                                <HealingCard key={entry.id} style={s.entryCard}>
                                  <View style={s.entryHeader}>
                                    <Text style={s.entryEmoji}>{entry.emoji}</Text>
                                    <View style={s.entryContent}>
                                      <View style={s.entryMetaRow}>
                                        <Text style={[s.entryMetaLabel, { color: colors.textSecondary }]}>{t('gratitude.history.gratitudeLabel')}</Text>
                                        <Text style={[s.entryMetaTime, { color: colors.textMuted }]}>{formatTime(entry.timestamp, locale)}</Text>
                                      </View>
                                      <Text style={[s.entryText, { color: colors.textMuted }]}>{entry.gratitude_text}</Text>
                                      {entry.note ? <Text style={[s.entryNote, { color: colors.textMuted }]}>{entry.note}</Text> : null}
                                    </View>
                                  </View>
                                </HealingCard>
                              ))}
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

      <Modal visible={showPauseMoment} transparent animationType="fade" statusBarTranslucent>
        <View style={[s.overlay, { backgroundColor: isDark ? 'rgba(15,15,15,0.96)' : 'rgba(249,245,241,0.96)' }]}>
          <View style={s.pauseCard}>
            <View style={s.pauseCircleWrap}>
              <Animated.View style={[s.pauseCircle, { transform: [{ scale: breathingScale }], backgroundColor: isDark ? 'rgba(120,80,50,0.30)' : '#FBE7D5', shadowColor: isDark ? 'transparent' : '#E6DFEF' }]}>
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
            >
              <Text style={[s.writingCloseBtnText, { color: colors.textSecondary }]}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={s.modalInner} keyboardShouldPersistTaps="handled">
              <Text style={[s.modalHint, { color: colors.textMuted }]}>
                {writingCount > 0
                  ? t('gratitude.writing.characterCounter', { count: writingCount })
                  : t('gratitude.writing.characterHint')}
              </Text>

              <View style={[s.textAreaCard, { backgroundColor: colors.inputBg, borderColor: colors.borderSubtle }]}>
                <TextInput
                  value={gratitudeText}
                  onChangeText={(value) => {
                    if (value.length <= 1000) {
                      setGratitudeText(value);
                    }
                  }}
                  placeholder={t('gratitude.gratitudePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  autoFocus
                  textAlignVertical="top"
                  style={[s.textArea, { color: colors.textPrimary }]}
                  editable={!createMutation.isPending}
                />

                <View style={s.modalFootRow}>
                  {writingCount > 100 ? <Text style={[s.goodLengthText, { color: colors.accent }]}>{t('gratitude.writing.goodLength')}</Text> : <View />}
                  {writingCount > 0 ? (
                    <Pressable onPress={() => setGratitudeText('')}>
                      <Text style={[s.clearText, { color: colors.accent }]}>{t('gratitude.writing.clear')}</Text>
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
                    backgroundColor: isDark ? 'rgba(164,158,224,0.20)' : '#E6DFEF',
                    borderColor: isDark ? 'rgba(164,158,224,0.30)' : '#E6DFEF',
                  }]}
                  textStyle={[s.modalPrimaryText, { color: isDark ? colors.accent : '#747474' }]}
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

      <Modal visible={showAffirmation} transparent animationType="fade" statusBarTranslucent>
        <View style={[s.overlaySoft, { backgroundColor: isDark ? 'rgba(15,15,15,0.96)' : 'rgba(249,245,241,0.95)' }]}>
          <View style={s.affirmationBox}>
            <Text style={s.affirmationEmoji}>🌿</Text>
            <Text style={[s.affirmationText, { color: colors.textPrimary }]}>{t('gratitude.history.affirmation')}</Text>
          </View>
        </View>
      </Modal>

      <Modal visible={showTarotCta} transparent animationType="fade" statusBarTranslucent>
        <View style={[s.overlaySoft, { backgroundColor: isDark ? 'rgba(15,15,15,0.96)' : 'rgba(249,245,241,0.95)' }]}>
          <View style={[s.tarotCtaCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
            <Text style={s.tarotEmoji}>✨</Text>
            <Text style={[s.tarotQuestion, { color: colors.textPrimary }]}>{t('gratitude.tarotCta.question')}</Text>

            <HealingButton
              title={t('gratitude.tarotCta.reflect')}
              variant="secondary"
              style={[s.tarotPrimaryButton, {
                backgroundColor: isDark ? 'rgba(164,158,224,0.20)' : '#E6DFEF',
                borderColor: isDark ? 'rgba(164,158,224,0.30)' : '#E6DFEF',
              }]}
              textStyle={[s.tarotPrimaryText, { color: isDark ? colors.accent : '#747474' }]}
              onPress={handleTarotAction}
            />

            <HealingButton
              title={t('gratitude.tarotCta.home')}
              variant="outline"
              style={[s.tarotSecondaryButton, { borderColor: colors.border }]}
              textStyle={[s.tarotSecondaryText, { color: colors.textMuted }]}
              onPress={handleContinueAction}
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
  },
  roseShape: {
    position: 'absolute',
    top: -28,
    right: -24,
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: 'rgba(229, 79, 128, 0.08)',
  },
  landingWrap: {
    gap: 18,
  },
  headerWrap: {
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 28,
    lineHeight: 34,
  },
  headerSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  ctaCard: {
    gap: 18,
    paddingVertical: 24,
  },
  ctaIconWrap: {
    alignItems: 'center',
  },
  ctaIcon: {
    fontSize: 56,
  },
  ctaTextWrap: {
    alignItems: 'center',
    gap: 6,
  },
  ctaTitle: {
    fontSize: 19,
    lineHeight: 28,
    color: '#4A4A4A',
    textAlign: 'center',
  },
  ctaDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: '#999999',
    textAlign: 'center',
    maxWidth: 280,
  },
  ctaActions: {
    gap: 10,
  },
  primaryAction: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: '#E6DFEF',
    borderColor: '#E6DFEF',
    borderWidth: 1,
    shadowColor: '#E6DFEF',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  primaryActionText: {
    color: '#747474',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
  },
  secondaryAction: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: 'transparent',
    borderColor: 'rgba(122, 122, 122, 0.2)',
    borderWidth: 1,
  },
  secondaryActionText: {
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historyIcon: {
    fontSize: 16,
  },
  historyTitle: {
    fontSize: 15,
    color: '#4A4A4A',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  todayBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  todayBadgeText: {
    fontSize: 12,
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  historyWrap: {
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
  },
  stateWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  stateText: {
    color: '#7A7A7A',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  errorText: {
  },
  timelineWrap: {
    gap: 16,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    left: 18,
    top: 8,
    bottom: 8,
    width: 2,
  },
  dateSection: {
    gap: 10,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMarkerToday: {},
  dateMarkerIcon: {
    fontSize: 13,
    color: '#7A7A7A',
  },
  dateMarkerIconToday: {
    color: '#747474',
  },
  dateLabel: {
    color: '#747474',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  dateEntries: {
    paddingLeft: 48,
    gap: 10,
  },
  entryCard: {
    gap: 0,
  },
  entryHeader: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  entryEmoji: {
    fontSize: 28,
    lineHeight: 32,
  },
  entryContent: {
    flex: 1,
    gap: 4,
  },
  entryMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  entryMetaLabel: {
    color: '#747474',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  entryMetaTime: {
    color: '#7A7A7A',
    fontSize: 12,
  },
  entryText: {
    color: '#7A7A7A',
    fontSize: 13,
    lineHeight: 20,
  },
  entryNote: {
    color: '#999999',
    fontSize: 13,
    fontStyle: 'italic',
  },
  bottomAffirmation: {
    textAlign: 'center',
    color: '#7A7A7A',
    fontSize: 14,
    fontStyle: 'italic',
    marginTop: 2,
    marginBottom: 6,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  overlaySoft: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pauseCard: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 12,
  },
  pauseCircleWrap: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.45,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  pauseEmoji: {
    fontSize: 56,
  },
  pauseTitle: {
    color: '#747474',
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'center',
    fontFamily: 'Lora_500Medium',
  },
  pauseHint: {
    color: '#999999',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    fontStyle: 'italic',
    maxWidth: 280,
  },
  pauseSkipButton: {
    marginTop: 8,
    minWidth: 160,
    borderRadius: 12,
    borderColor: 'rgba(122, 122, 122, 0.25)',
    borderWidth: 1,
  },
  pauseSkipText: {
    color: '#7A7A7A',
    fontSize: 13,
  },
  writingRoot: {
    flex: 1,
  },
  writingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  writingHeaderTitle: {
    flex: 1,
    fontSize: 18,
    lineHeight: 26,
  },
  writingCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  writingCloseBtnText: {
    fontSize: 16,
    lineHeight: 20,
  },
  modalInner: {
    padding: 20,
    gap: 14,
  },
  modalHint: {
    color: '#999999',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
  textAreaCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  textArea: {
    minHeight: 140,
    maxHeight: 220,
    color: '#747474',
    fontSize: 15,
    lineHeight: 24,
    padding: 0,
  },
  modalFootRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    marginTop: 8,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  goodLengthText: {
    color: '#8FB9BE',
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  clearText: {
    color: '#A89BB9',
    fontSize: 12,
    textDecorationLine: 'underline',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalSecondaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderColor: 'rgba(122, 122, 122, 0.2)',
    borderWidth: 1,
  },
  modalSecondaryText: {
    color: '#7A7A7A',
    fontSize: 14,
  },
  modalPrimaryButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#E6DFEF',
    borderColor: '#E6DFEF',
    borderWidth: 1,
  },
  modalPrimaryText: {
    color: '#747474',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  modalErrorText: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  affirmationBox: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 30,
  },
  affirmationEmoji: {
    fontSize: 58,
  },
  affirmationText: {
    color: '#747474',
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    fontFamily: 'Lora_500Medium',
  },
  tarotCtaCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 22,
    gap: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  tarotEmoji: {
    fontSize: 48,
    textAlign: 'center',
  },
  tarotQuestion: {
    color: '#747474',
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  tarotPrimaryButton: {
    minHeight: 52,
    borderRadius: 12,
    marginTop: 6,
    backgroundColor: '#E6DFEF',
    borderColor: '#E6DFEF',
    borderWidth: 1,
  },
  tarotPrimaryText: {
    color: '#747474',
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  tarotSecondaryButton: {
    minHeight: 48,
    borderRadius: 12,
    borderColor: 'rgba(122, 122, 122, 0.2)',
    borderWidth: 1,
  },
  tarotSecondaryText: {
    color: '#7A7A7A',
    fontSize: 14,
  },
});
