import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../../constants/ThemeContext';
import { GradientScreen } from '../../components/GradientScreen';
import { LoraText } from '../../components/LoraText';
import { intelligenceApi, WeeklySynthesisData, TopEmotion, ReadingCardSummary } from '../../services/api';

// ── Warm amber palette for the weekly "diary" feel ─────────────────────────
const WARM_ACCENT_START = 'rgba(232,190,106,0.72)'; // amber-gold
const WARM_ACCENT_END   = 'rgba(232,140,110,0.45)'; // soft amber-rose

// Emotion key → emoji
const EMOTION_EMOJI: Record<string, string> = {
  peaceful:    '😇',
  happy:       '😍',
  sad:         '😔',
  anxious:     '😰',
  angry:       '😠',
  fragile:     '🥺',
  overwhelmed: '🤯',
  stressed:    '😖',
  reflective:  '💭',
  confused:    '🤔',
  strong:      '💪',
  serene:      '🌸',
};

const EMOTION_COLOR: Record<string, string> = {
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
  return EMOTION_COLOR[key] ?? '#8479C8';
}

function formatDateShort(iso: string, locale: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export default function WeeklySynthesisScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const isVi = i18n.language.startsWith('vi');
  const locale = isVi ? 'vi-VN' : 'en-US';

  const { data, isLoading, isError } = useQuery<WeeklySynthesisData>({
    queryKey: ['intelligence', 'weekly-synthesis'],
    queryFn: intelligenceApi.getWeeklySynthesis,
    staleTime: 3_600_000,
    retry: 1,
  });

  const styles = makeStyles(colors, isDark);

  const Header = () => (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backButton}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={t('common.back', { defaultValue: 'Back' })}
      >
        <Text style={[styles.backIcon, { color: colors.accent }]}>‹</Text>
      </Pressable>
      <LoraText weight="500" style={[styles.title, { color: colors.accent }]}>
        {t('weeklySynthesis.title')}
      </LoraText>
      <View style={styles.backButton} />
    </View>
  );

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <GradientScreen colors={gradients.journal}>
        <View style={[styles.fullCentered, { paddingTop: insets.top }]}>
          <Text style={styles.loadingEmoji}>📖</Text>
          <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 16 }} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            {t('weeklySynthesis.loading')}
          </Text>
        </View>
      </GradientScreen>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <GradientScreen colors={gradients.journal}>
        <View style={{ paddingTop: insets.top, flex: 1 }}>
          <Header />
          <View style={[styles.fullCentered, { flex: 1 }]}>
            <Text style={styles.stateEmoji}>🌙</Text>
            <Text style={[styles.stateText, { color: colors.textMuted }]}>
              {t('weeklySynthesis.error')}
            </Text>
          </View>
        </View>
      </GradientScreen>
    );
  }

  // ── Empty ──────────────────────────────────────────────────────────────────
  if (!data) {
    return (
      <GradientScreen colors={gradients.journal}>
        <View style={{ paddingTop: insets.top, flex: 1 }}>
          <Header />
          <View style={[styles.fullCentered, { flex: 1, paddingHorizontal: 32 }]}>
            <Text style={styles.stateEmoji}>✨</Text>
            <LoraText weight="500" style={[styles.emptyTitle, { color: colors.textSecondary }]}>
              {isVi ? 'Hành trình đang bắt đầu' : 'Your journey is just beginning'}
            </LoraText>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              {t('weeklySynthesis.empty')}
            </Text>
          </View>
        </View>
      </GradientScreen>
    );
  }

  const narrative = isVi ? data.content_vi : data.content_en;
  const suggestions = isVi ? data.action_suggestions_vi : data.action_suggestions_en;
  const cards = data.reading_cards_week ?? [];

  // ── Main content ───────────────────────────────────────────────────────────
  return (
    <GradientScreen colors={gradients.journal}>
      <View style={{ paddingTop: insets.top, flex: 1 }}>
        <Header />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        >
          {/* ── Hero date badge — warm amber tint ─────────────────────── */}
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeIcon}>📖</Text>
            <Text style={[styles.heroBadgeText, { color: colors.textSecondary }]}>
              {formatDateShort(data.week_start, locale)}
              {' — '}
              {formatDateShort(data.week_end, locale)}
            </Text>
          </View>

          {/* ── NARRATIVE — dominant, warm, diary-first ─────────────────── */}
          {narrative ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('weeklySynthesis.narrative')}
              </Text>
              <View style={[styles.narrativeCardShadow, { backgroundColor: colors.cardBg }]}>
              <View style={[styles.narrativeCard, { borderColor: colors.borderSubtle }]}>
                {/* Warm amber accent bar — distinct from patterns' cool purple-teal */}
                <LinearGradient
                  colors={[WARM_ACCENT_START, WARM_ACCENT_END]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.narrativeAccentBar}
                />
                <Text style={styles.quoteGlyph}>{'"'}</Text>
                <LoraText weight="400" style={[styles.narrativeText, { color: colors.textPrimary }]}>
                  {narrative}
                </LoraText>
              </View>
              </View>
            </View>
          ) : null}

          {/* ── 🎴 Cards drawn this week ───────────────────────────────── */}
          {cards.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('weeklySynthesis.cardsThisWeek')}
              </Text>
              <View style={styles.cardsRow}>
                {cards.map((rc: ReadingCardSummary, idx: number) => (
                  <View
                    key={idx}
                    style={[
                      styles.cardChip,
                      {
                        backgroundColor: isDark ? 'rgba(232,190,106,0.10)' : 'rgba(232,190,106,0.12)',
                        borderColor: isDark ? 'rgba(232,190,106,0.30)' : 'rgba(232,190,106,0.40)',
                      },
                    ]}
                  >
                    <Text style={styles.cardChipIcon}>🎴</Text>
                    <Text style={[styles.cardChipName, { color: colors.textPrimary }]}>
                      {rc.card_name}
                    </Text>
                    <Text style={[styles.cardChipDir, { color: '#E8BE6A' }]}>
                      {rc.reversed
                        ? t('weeklySynthesis.reversed')
                        : t('weeklySynthesis.upright')}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* ── Top emotions ─────────────────────────────────────────────── */}
          {data.top_emotions.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('weeklySynthesis.topEmotions')}
              </Text>
              <View style={styles.chipsRow}>
                {data.top_emotions.map((item: TopEmotion) => {
                  const ec = emotionColor(item.emotion);
                  const emoji = EMOTION_EMOJI[item.emotion] ?? '💫';
                  const label = t(`journal.emotions.${item.emotion}`, { defaultValue: item.emotion });
                  return (
                    <View
                      key={item.emotion}
                      style={[
                        styles.emotionChip,
                        {
                          backgroundColor: `${ec}18`,
                          borderColor: `${ec}40`,
                        },
                      ]}
                    >
                      <Text style={styles.chipEmoji}>{emoji}</Text>
                      <Text style={[styles.chipLabel, { color: ec }]}>{label}</Text>
                      {item.count > 1 && (
                        <View style={[styles.chipCount, { backgroundColor: `${ec}30` }]}>
                          <Text style={[styles.chipCountText, { color: ec }]}>{item.count}</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── Suggestions ──────────────────────────────────────────────── */}
          {suggestions && suggestions.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('weeklySynthesis.suggestions')}
              </Text>
              <View style={[styles.suggestionsCardShadow, { backgroundColor: colors.cardBg }]}>
              <View style={[styles.suggestionsCard, { borderColor: colors.borderSubtle }]}>
                {suggestions.map((item: string, index: number) => (
                  <View
                    key={index}
                    style={[
                      styles.suggestionRow,
                      index < suggestions.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.suggestionOrb, { backgroundColor: 'rgba(232,190,106,0.18)' }]}>
                      <Text style={[styles.suggestionOrbText, { color: '#C8920A' }]}>
                        {index + 1}
                      </Text>
                    </View>
                    <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </GradientScreen>
  );
}

function makeStyles(
  colors: ReturnType<typeof import('../../constants/ThemeContext').useTheme>['colors'],
  isDark: boolean,
) {
  return StyleSheet.create({
    // ── Layout
    fullCentered: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 4,
    },

    // ── Header
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backIcon: {
      fontSize: 30,
      lineHeight: 34,
    },
    title: {
      fontSize: 20,
      flex: 1,
      textAlign: 'center',
    },

    // ── States
    loadingEmoji: {
      fontSize: 48,
      textAlign: 'center',
    },
    loadingText: {
      marginTop: 14,
      fontSize: 14,
      textAlign: 'center',
      lineHeight: 22,
    },
    stateEmoji: {
      fontSize: 52,
      textAlign: 'center',
      marginBottom: 16,
    },
    stateText: {
      fontSize: 14,
      lineHeight: 22,
      textAlign: 'center',
    },
    emptyTitle: {
      fontSize: 20,
      textAlign: 'center',
      marginBottom: 10,
    },
    emptySubtitle: {
      fontSize: 14,
      lineHeight: 22,
      textAlign: 'center',
    },

    // ── Hero date badge — warm amber tint
    heroBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 8,
      alignSelf: 'center',
      backgroundColor: isDark ? 'rgba(232,190,106,0.10)' : 'rgba(232,190,106,0.12)',
      borderRadius: 999,
      marginBottom: 24,
    },
    heroBadgeIcon: {
      fontSize: 14,
    },
    heroBadgeText: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_500Medium',
      letterSpacing: 0.2,
    },

    // ── Sections
    section: {
      marginBottom: 24,
    },
    sectionLabel: {
      fontSize: 11,
      fontFamily: 'PlusJakartaSans_600SemiBold',
      textTransform: 'uppercase',
      letterSpacing: 1.2,
      marginBottom: 10,
    },

    // ── Narrative card — shadow wrapper (no overflow) + inner clip
    narrativeCardShadow: {
      borderRadius: 20,
      shadowColor: '#E8BE6A',
      shadowOpacity: isDark ? 0.20 : 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    narrativeCard: {
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 22,
      overflow: 'hidden',
    },
    narrativeAccentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 4,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    quoteGlyph: {
      fontSize: 56,
      lineHeight: 48,
      fontFamily: 'Lora_700Bold',
      color: '#E8BE6A',
      marginBottom: 2,
      marginTop: 4,
    },
    narrativeText: {
      fontSize: 17,
      lineHeight: 29,
    },

    // ── Cards drawn this week
    cardsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    cardChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      borderWidth: 1,
    },
    cardChipIcon: {
      fontSize: 14,
    },
    cardChipName: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
    cardChipDir: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_600SemiBold',
    },

    // ── Emotion chips
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    emotionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
    },
    chipEmoji: {
      fontSize: 15,
    },
    chipLabel: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
    chipCount: {
      borderRadius: 999,
      paddingHorizontal: 6,
      paddingVertical: 1,
      marginLeft: 2,
    },
    chipCountText: {
      fontSize: 11,
      fontFamily: 'PlusJakartaSans_600SemiBold',
    },

    // ── Suggestions — shadow wrapper (no overflow) + inner clip
    suggestionsCardShadow: {
      borderRadius: 20,
      shadowColor: '#000',
      shadowOpacity: isDark ? 0.20 : 0.05,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    suggestionsCard: {
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      overflow: 'hidden',
    },
    suggestionRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    suggestionOrb: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: 1,
    },
    suggestionOrbText: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_700Bold',
    },
    suggestionText: {
      fontSize: 15,
      lineHeight: 23,
      flex: 1,
    },
  });
}
