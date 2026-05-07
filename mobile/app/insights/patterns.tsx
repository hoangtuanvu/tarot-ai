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
import { intelligenceApi, PatternsData, TopEmotion, TopCard } from '../../services/api';

// Spread ID → i18n key
const SPREAD_KEY_MAP: Record<string, string> = {
  single:        'patterns.spreadNames.single',
  three_card:    'patterns.spreadNames.three_card',
  five_card:     'patterns.spreadNames.five_card',
  clarity_three: 'patterns.spreadNames.clarity_three',
  action_three:  'patterns.spreadNames.action_three',
};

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

/** Format 0-23 hour as "3 AM" / "11 PM" */
function formatHour(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

/** Rank medal colors for top cards: gold, silver, bronze */
const RANK_COLORS = ['#C9A227', '#A0A0B0', '#8B5E3C'];

export default function PatternsScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const isVi = i18n.language.startsWith('vi');

  const { data, isLoading, isError } = useQuery<PatternsData>({
    queryKey: ['intelligence', 'patterns'],
    queryFn: intelligenceApi.getPatterns,
    staleTime: 1_800_000, // 30 minutes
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
        {t('patterns.title')}
      </LoraText>
      <View style={styles.backButton} />
    </View>
  );

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <GradientScreen colors={gradients.journal}>
        <View style={[styles.fullCentered, { paddingTop: insets.top }]}>
          <Text style={styles.loadingEmoji}>🔮</Text>
          <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 16 }} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>
            {t('patterns.loading')}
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
              {t('patterns.error')}
            </Text>
          </View>
        </View>
      </GradientScreen>
    );
  }

  // ── New user ───────────────────────────────────────────────────────────────
  if (!data || data.is_new_user) {
    return (
      <GradientScreen colors={gradients.journal}>
        <View style={{ paddingTop: insets.top, flex: 1 }}>
          <Header />
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
          >
            <View style={[styles.newUserHero, {
              backgroundColor: isDark ? 'rgba(132,121,200,0.08)' : 'rgba(132,121,200,0.06)',
              borderColor: isDark ? 'rgba(132,121,200,0.20)' : 'rgba(132,121,200,0.14)',
            }]}>
              <Text style={styles.newUserEmoji}>✨</Text>
              <LoraText weight="500" style={[styles.newUserTitle, { color: colors.textPrimary }]}>
                {t('patterns.newUserTitle')}
              </LoraText>
              <Text style={[styles.newUserSubtitle, { color: colors.textMuted }]}>
                {t('patterns.newUserSubtitle')}
              </Text>
            </View>

            <View style={styles.section}>
              {[
                { key: 'newUserJournal',   route: '/(tabs)/reflect',   icon: '📝' },
                { key: 'newUserReading',   route: '/(tabs)/tarot',     icon: '🔮' },
                { key: 'newUserGratitude', route: '/(tabs)/gratitude', icon: '💝' },
              ].map(({ key, route, icon }) => (
                <Pressable
                  key={key}
                  onPress={() => router.push(route as any)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.newUserCta,
                    { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle, opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Text style={styles.newUserCtaIcon}>{icon}</Text>
                  <Text style={[styles.newUserCtaText, { color: colors.textPrimary }]}>
                    {t(`patterns.${key}`)}
                  </Text>
                  <Text style={[styles.newUserCtaArrow, { color: colors.accent }]}>{'›'}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      </GradientScreen>
    );
  }

  const spreadKey = data.most_used_spread ? SPREAD_KEY_MAP[data.most_used_spread] : null;
  const spreadName = spreadKey
    ? t(spreadKey, { defaultValue: data.most_used_spread ?? '' })
    : data.most_used_spread;

  const narrative = isVi ? data.narrative_vi : data.narrative_en;
  const keyInsights = isVi ? data.key_insights_vi : data.key_insights_en;

  const consistencyPct = Math.round(data.consistency_score * 100);
  const activeDays = Math.round(data.consistency_score * 30);
  const topCards = data.top_cards_30d ?? [];

  // ── Main content ───────────────────────────────────────────────────────────
  return (
    <GradientScreen colors={gradients.journal}>
      <View style={{ paddingTop: insets.top, flex: 1 }}>
        <Header />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        >
          {/* ── 2×2 Metric tiles — analytics dashboard feel ───────────── */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricsRow}>
            {/* Readings */}
            <View style={[styles.metricTile, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
              <LinearGradient
                colors={['rgba(132,121,200,0.18)', 'rgba(132,121,200,0.05)']}
                style={StyleSheet.absoluteFill}
              />
              <Text style={[styles.metricNumber, { color: colors.accent }]}>
                {data.total_readings_30d}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                {t('patterns.readings', { count: data.total_readings_30d })}
              </Text>
            </View>

            {/* Journals */}
            <View style={[styles.metricTile, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
              <LinearGradient
                colors={['rgba(106,196,196,0.18)', 'rgba(106,196,196,0.05)']}
                style={StyleSheet.absoluteFill}
              />
              <Text style={[styles.metricNumber, { color: '#6AC4C4' }]}>
                {data.total_journals_30d}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                {t('patterns.journals', { count: data.total_journals_30d })}
              </Text>
            </View>
            </View>

            <View style={styles.metricsRow}>
            {/* Consistency % */}
            <View style={[styles.metricTile, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
              <LinearGradient
                colors={['rgba(196,160,216,0.18)', 'rgba(196,160,216,0.05)']}
                style={StyleSheet.absoluteFill}
              />
              <Text style={[styles.metricNumber, { color: '#C4A0D8' }]}>
                {consistencyPct}%
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                {t('patterns.consistencyScore', { score: consistencyPct })}
              </Text>
            </View>

            {/* Active days */}
            <View style={[styles.metricTile, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
              <LinearGradient
                colors={['rgba(232,166,106,0.18)', 'rgba(232,166,106,0.05)']}
                style={StyleSheet.absoluteFill}
              />
              <Text style={[styles.metricNumber, { color: '#E8A66A' }]}>
                {activeDays}
              </Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
                {t('patterns.activeDays')}
              </Text>
            </View>
            </View>
          </View>

          {/* ── 🎴 Cards you often draw — ranked list ─────────────────── */}
          {topCards.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('patterns.topCards')}
              </Text>
              <View style={[styles.topCardsCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                {/* Cool purple-teal accent bar — distinct from weekly's warm amber */}
                <LinearGradient
                  colors={['rgba(132,121,200,0.55)', 'rgba(106,196,196,0.35)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.topCardsAccentBar}
                />
                {topCards.map((tc: TopCard, index: number) => {
                  const rankColor = RANK_COLORS[index] ?? colors.accent;
                  return (
                    <View
                      key={tc.card_name}
                      style={[
                        styles.topCardRow,
                        index < topCards.length - 1 && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.borderSubtle,
                        },
                      ]}
                    >
                      <View style={[styles.rankOrb, { backgroundColor: `${rankColor}22`, borderColor: `${rankColor}55` }]}>
                        <Text style={[styles.rankOrbText, { color: rankColor }]}>
                          {index + 1}
                        </Text>
                      </View>
                      <View style={styles.topCardInfo}>
                        <Text style={[styles.topCardName, { color: colors.textPrimary }]}>
                          {tc.card_name}
                        </Text>
                        <Text style={[styles.topCardMeta, { color: colors.textMuted }]}>
                          {t('patterns.topCardDrawn', { count: tc.times_drawn })}
                          {tc.reversed_count > 0
                            ? `  ${t('patterns.topCardReversed', { count: tc.reversed_count })}`
                            : ''}
                        </Text>
                      </View>
                      <Text style={styles.topCardEmoji}>{'🎴'}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* ── Emotion trend ─────────────────────────────────────────── */}
          {data.emotion_trend.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('patterns.emotionTrend')}
              </Text>
              <View style={styles.chipsRow}>
                {data.emotion_trend.map((item: TopEmotion) => {
                  const ec = emotionColor(item.emotion);
                  const emoji = EMOTION_EMOJI[item.emotion] ?? '💫';
                  const label = t(`journal.emotions.${item.emotion}`, { defaultValue: item.emotion });
                  return (
                    <View
                      key={item.emotion}
                      style={[
                        styles.emotionChip,
                        { backgroundColor: `${ec}18`, borderColor: `${ec}40` },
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

          {/* ── Peak activity hour ────────────────────────────────────── */}
          {data.peak_activity_hour !== null && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('patterns.peakHourLabel')}
              </Text>
              <View style={[styles.peakCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                <Text style={styles.peakClockIcon}>{'🕐'}</Text>
                <View style={styles.peakTextCol}>
                  <LoraText weight="500" style={[styles.peakTime, { color: colors.textPrimary }]}>
                    {formatHour(data.peak_activity_hour)}
                  </LoraText>
                  <Text style={[styles.peakSubtext, { color: colors.textMuted }]}>
                    {t('patterns.peakHour', { hour: formatHour(data.peak_activity_hour) })}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* ── Most used spread ─────────────────────────────────────── */}
          {spreadName ? (
            <View style={styles.section}>
              <View style={[styles.spreadCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                <LinearGradient
                  colors={['rgba(132,121,200,0.55)', 'rgba(106,196,196,0.35)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.spreadAccentBar}
                />
                <Text style={styles.spreadIcon}>{'🃏'}</Text>
                <View style={styles.spreadTextCol}>
                  <Text style={[styles.spreadCardLabel, { color: colors.textMuted }]}>
                    {t('patterns.favoriteSpread', { spread: '' }).replace(': ', '')}
                  </Text>
                  <LoraText weight="500" style={[styles.spreadName, { color: colors.textPrimary }]}>
                    {spreadName}
                  </LoraText>
                </View>
              </View>
            </View>
          ) : null}

          {/* ── AI Narrative (analytical, supporting role) ─────────────── */}
          {narrative ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('patterns.narrativeLabel')}
              </Text>
              <View style={[styles.narrativeCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                <LinearGradient
                  colors={['rgba(132,121,200,0.55)', 'rgba(106,196,196,0.35)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.narrativeAccentBar}
                />
                <Text style={[styles.quoteGlyph, { color: colors.accent }]}>{'"'}</Text>
                <LoraText weight="400" style={[styles.narrativeText, { color: colors.textPrimary }]}>
                  {narrative}
                </LoraText>
              </View>
            </View>
          ) : null}

          {/* ── Key insights ───────────────────────────────────────────── */}
          {keyInsights.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('patterns.keyInsightsLabel')}
              </Text>
              <View style={[styles.insightsCard, { backgroundColor: colors.cardBg, borderColor: colors.borderSubtle }]}>
                {keyInsights.map((insight, index) => (
                  <View
                    key={index}
                    style={[
                      styles.insightRow,
                      index < keyInsights.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.insightOrb, { backgroundColor: `${colors.accent}20` }]}>
                      <Text style={[styles.insightOrbText, { color: colors.accent }]}>
                        {index + 1}
                      </Text>
                    </View>
                    <Text style={[styles.insightText, { color: colors.textPrimary }]}>
                      {insight}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* ── Cross-feature links ───────────────────────────────────── */}
          <View style={[styles.section, styles.crossLinksSection]}>
            <Pressable
              onPress={() => router.push('/insights/weekly' as any)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.crossLink,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[styles.crossLinkIcon, { color: colors.accent }]}>{'📅'}</Text>
              <Text style={[styles.crossLinkText, { color: colors.accent }]}>
                {t('patterns.goWeekly')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/reflect' as any)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.crossLink,
                { borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[styles.crossLinkIcon, { color: colors.accent }]}>{'💭'}</Text>
              <Text style={[styles.crossLinkText, { color: colors.accent }]}>
                {t('patterns.goJournal')}
              </Text>
            </Pressable>
          </View>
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

    // ── New user state
    newUserHero: {
      alignItems: 'center',
      paddingVertical: 36,
      paddingHorizontal: 24,
      borderRadius: 20,
      borderWidth: 1,
      marginBottom: 28,
    },
    newUserEmoji: {
      fontSize: 52,
      marginBottom: 16,
      textAlign: 'center',
    },
    newUserTitle: {
      fontSize: 22,
      textAlign: 'center',
      marginBottom: 12,
    },
    newUserSubtitle: {
      fontSize: 14,
      lineHeight: 22,
      textAlign: 'center',
    },
    newUserCta: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 14,
      borderWidth: 1,
      paddingHorizontal: 16,
      paddingVertical: 16,
      marginBottom: 10,
    },
    newUserCtaIcon: {
      fontSize: 20,
      marginRight: 12,
    },
    newUserCtaText: {
      flex: 1,
      fontSize: 15,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
    newUserCtaArrow: {
      fontSize: 20,
      lineHeight: 24,
    },

    // ── 2×2 Metric tiles (dashboard feel)
    metricsGrid: {
      gap: 12,
      marginBottom: 28,
    },
    metricsRow: {
      flexDirection: 'row',
      gap: 12,
    },
    metricTile: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 1,
      paddingVertical: 20,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      minHeight: 110,
    },
    metricNumber: {
      fontSize: 32,
      fontFamily: 'PlusJakartaSans_500Medium',
      lineHeight: 38,
    },
    metricLabel: {
      fontSize: 11,
      marginTop: 4,
      textAlign: 'center',
      fontFamily: 'PlusJakartaSans_500Medium',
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

    // ── Top cards ranked list
    topCardsCard: {
      borderRadius: 16,
      borderWidth: 1,
      overflow: 'hidden',
    },
    topCardsAccentBar: {
      height: 3,
    },
    topCardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    rankOrb: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    rankOrbText: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_700Bold',
    },
    topCardInfo: {
      flex: 1,
    },
    topCardName: {
      fontSize: 14,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
    topCardMeta: {
      fontSize: 12,
      marginTop: 2,
    },
    topCardEmoji: {
      fontSize: 18,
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
      minWidth: 20,
      alignItems: 'center',
    },
    chipCountText: {
      fontSize: 11,
      fontFamily: 'PlusJakartaSans_500Medium',
    },

    // ── Peak hour card
    peakCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      borderRadius: 14,
      borderWidth: 1,
      paddingHorizontal: 18,
      paddingVertical: 16,
    },
    peakClockIcon: {
      fontSize: 32,
    },
    peakTextCol: {
      flex: 1,
    },
    peakTime: {
      fontSize: 22,
    },
    peakSubtext: {
      fontSize: 13,
      lineHeight: 20,
      marginTop: 2,
    },

    // ── Most used spread
    spreadCard: {
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 18,
      paddingVertical: 18,
    },
    spreadAccentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
    },
    spreadIcon: {
      fontSize: 28,
      marginTop: 3,
    },
    spreadTextCol: {
      flex: 1,
    },
    spreadCardLabel: {
      fontSize: 11,
      fontFamily: 'PlusJakartaSans_600SemiBold',
      textTransform: 'uppercase',
      letterSpacing: 1.1,
      marginBottom: 4,
    },
    spreadName: {
      fontSize: 18,
    },

    // ── AI Narrative card (cool purple-teal — distinct from weekly's warm amber)
    narrativeCard: {
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 22,
    },
    narrativeAccentBar: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 3,
    },
    quoteGlyph: {
      fontSize: 48,
      lineHeight: 44,
      fontFamily: 'LoraRoman_400Regular',
      marginBottom: 4,
    },
    narrativeText: {
      fontSize: 15,
      lineHeight: 24,
    },

    // ── Key insights card
    insightsCard: {
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
    },
    insightRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    insightOrb: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: 1,
    },
    insightOrbText: {
      fontSize: 13,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
    insightText: {
      flex: 1,
      fontSize: 14,
      lineHeight: 22,
    },

    // ── Cross-feature links
    crossLinksSection: {
      gap: 10,
    },
    crossLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 13,
    },
    crossLinkIcon: {
      fontSize: 16,
    },
    crossLinkText: {
      fontSize: 14,
      fontFamily: 'PlusJakartaSans_500Medium',
    },
  });
}
