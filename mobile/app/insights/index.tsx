import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { AdBanner } from '../../components/AdBanner';
import { LoraText } from '../../components/LoraText';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../../constants/theme';
import { API_BASE_URL, insightsApi, DailyInsight } from '../../services/api';
import { analytics } from '../../services/analytics';
import { getCardName } from '../../utils/cardNames';
import { translateKeyword } from '../../utils/cardKeywords';
import { useRewardedAd } from '../../hooks/useRewardedAd';
import { useAds } from '../../hooks/useAds';

const INSIGHTS_TODAY_KEY = ['insights', 'today'];

function resolveImageUrl(imageUrl?: string | null): string | undefined {
  if (!imageUrl) return undefined;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl;
  if (imageUrl.startsWith('/')) return `${API_BASE_URL}${imageUrl}`;
  return `${API_BASE_URL}/${imageUrl}`;
}

export default function InsightsScreen() {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const queryClient = useQueryClient();
  const isVi = i18n.language.startsWith('vi');

  const [tappedChips, setTappedChips] = useState<Set<number>>(new Set());

  const { showRewarded } = useAds();
  const [rewardGranted, setRewardGranted] = useState(false);

  const { isLoaded: rewardedIsLoaded, show: showRewardedAd } = useRewardedAd({
    onReward: () => {
      setRewardGranted(true);
      // When backend supports it, call an API here to grant +1 daily reading token
    },
  });

  const insightQuery = useQuery<DailyInsight>({
    queryKey: INSIGHTS_TODAY_KEY,
    queryFn: () => insightsApi.getToday(),
    retry: 1,
    // Always fetch fresh when this screen mounts — insight may have just been generated
    refetchOnMount: 'always',
    staleTime: 0,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => insightsApi.markRead(id),
    onSuccess: (data) => {
      queryClient.setQueryData(INSIGHTS_TODAY_KEY, data);
      router.replace('/(tabs)/home');
    },
    onError: () => {
      // Navigate home even if markRead fails — non-blocking
      router.replace('/(tabs)/home');
    },
  });

  const handleMarkRead = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (insightQuery.data) {
      analytics.insightMarkedRead(insightQuery.data.id);
      markReadMutation.mutate(insightQuery.data.id);
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handleChipTap = (index: number, label: string) => {
    Haptics.selectionAsync();
    analytics.insightChipTapped(index, label);
    setTappedChips((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  };

  const gradientColors = isDark
    ? (['#0D0D1A', '#120D1F', '#0F1A1A'] as const)
    : (['#F5F0FF', '#EDF0FF', '#EBF6FF'] as const);

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (insightQuery.isLoading) {
    return (
      <GradientScreen colors={gradientColors}>
        <ScreenHeader
          title={t('insights.todayCard')}
          titleColor={colors.textPrimary}
          iconColor={colors.accent}
        />
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.accent} />
          <LoraText style={[s.loadingText, { color: colors.textMuted }]}>
            {t('insights.loading')}
          </LoraText>
        </View>
      </GradientScreen>
    );
  }

  // ── Data ────────────────────────────────────────────────────────────────────
  const insight = insightQuery.data ?? null;
  const card = insight?.card_of_day ?? null;
  const cardImageUri = resolveImageUrl(card?.image_url);
  const isReversed = insight?.card_of_day_reversed ?? false;
  const cardDisplayName = card ? getCardName(card.name, i18n.language) : null;
  const morningPrompt = insight ? (isVi ? insight.morning_prompt_vi : insight.morning_prompt_en) : null;
  const content = insight ? (isVi ? insight.content_vi : insight.content_en) : null;
  const actions: string[] = insight
    ? (isVi ? insight.action_suggestions_vi : insight.action_suggestions_en) ?? []
    : [];

  return (
    <GradientScreen colors={gradientColors}>
      <ScreenHeader
        title={t('insights.todayCard')}
        titleColor={colors.textPrimary}
        iconColor={colors.accent}
      />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Card of Day Hero ────────────────────────────────────────── */}
        <View style={[s.cardHero, { backgroundColor: isDark ? 'rgba(28,28,28,0.90)' : 'rgba(255,255,255,0.88)', borderColor: colors.border }]}>
          {/* Ambient glow blob */}
          <View style={[s.glowBlob, { backgroundColor: isDark ? 'rgba(164,158,224,0.12)' : 'rgba(132,121,200,0.08)' }]} />

          <LoraText weight="600" style={[s.sectionLabel, { color: colors.textMuted }]}>
            {t('insights.todayCard').toUpperCase()}
          </LoraText>

          {card ? (
            <>
              {/* Card image with shadow */}
              <View style={s.cardImageContainer}>
                {cardImageUri ? (
                  <View style={s.cardShadowWrap}>
                    <Image
                      source={{ uri: cardImageUri }}
                      style={[s.cardImage, isReversed && s.cardImageReversed]}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <View style={[s.cardImagePlaceholder, { backgroundColor: colors.accentSubtle }]} />
                )}
              </View>

              {/* Card name — localised */}
              <LoraText weight="600" style={[s.cardName, { color: colors.textPrimary }]}>
                {cardDisplayName}
              </LoraText>
              {/* Show original English name as subtitle when in VI mode */}
              {isVi && card.name !== cardDisplayName ? (
                <Text style={[s.cardNameEn, { color: colors.textMuted }]}>{card.name}</Text>
              ) : null}

              {/* Orientation badge */}
              <View style={s.orientationRow}>
                <LinearGradient
                  colors={isReversed
                    ? (isDark ? ['#3A2840', '#2A1E38'] : ['#EDE0F5', '#E4D5F0'])
                    : (isDark ? ['#1E3040', '#182838'] : ['#DCF0F5', '#CCE8F0'])}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={s.orientationBadge}
                >
                  <Text style={[s.orientationDot, { color: isReversed ? '#C084FC' : '#38BDF8' }]}>
                    {isReversed ? '↻' : '↑'}
                  </Text>
                  <Text style={[s.orientationText, { color: isReversed ? '#A855F7' : '#0EA5E9' }]}>
                    {isReversed ? t('insights.reversed') : t('insights.upright')}
                  </Text>
                </LinearGradient>
              </View>

              {/* Keywords as subtle chips — translated to current language */}
              {card.keywords && card.keywords.length > 0 ? (
                <View style={s.keywordsRow}>
                  {card.keywords.map((kw, i) => (
                    <View key={i} style={[s.keywordChip, { backgroundColor: isDark ? 'rgba(164,158,224,0.12)' : 'rgba(132,121,200,0.08)', borderColor: isDark ? 'rgba(164,158,224,0.20)' : 'rgba(132,121,200,0.15)' }]}>
                      <Text style={[s.keywordChipText, { color: colors.textSecondary }]}>{translateKeyword(kw, i18n.language)}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <Text style={[s.emptyText, { color: colors.textMuted }]}>
              {t('insights.empty')}
            </Text>
          )}
        </View>

        {/* ── Morning Reflection ──────────────────────────────────────── */}
        {morningPrompt ? (
          <View style={[s.quoteCard, { backgroundColor: isDark ? 'rgba(28,28,28,0.90)' : 'rgba(255,255,255,0.88)', borderColor: isDark ? 'rgba(164,158,224,0.18)' : 'rgba(132,121,200,0.14)' }]}>
            <View style={[s.quoteBorder, { backgroundColor: colors.accent }]} />
            <View style={s.quoteInner}>
              <Text style={[s.quoteIcon, { color: colors.accent }]}>"</Text>
              <LoraText weight="400" style={[s.promptText, { color: colors.textPrimary }]}>
                {morningPrompt}
              </LoraText>
              <LoraText weight="600" style={[s.quoteSectionLabel, { color: colors.textMuted }]}>
                — {t('insights.morningPrompt')}
              </LoraText>
            </View>
          </View>
        ) : null}

        {/* ── Daily Brief + Action Chips ──────────────────────────────── */}
        {content ? (
          <View style={[s.section, { backgroundColor: isDark ? 'rgba(28,28,28,0.90)' : 'rgba(255,255,255,0.88)', borderColor: colors.border }]}>
            <View style={s.sectionHeaderRow}>
              <Text style={s.sectionIcon}>✨</Text>
              <LoraText weight="600" style={[s.sectionLabel, { color: colors.textMuted }]}>
                {t('insights.dailyBrief').toUpperCase()}
              </LoraText>
            </View>
            <Text style={[s.briefText, { color: colors.textPrimary }]}>{content}</Text>

            {actions.length > 0 ? (
              <>
                <View style={[s.actionsDivider, { backgroundColor: colors.border }]} />
                <LoraText weight="600" style={[s.actionsLabel, { color: colors.textMuted }]}>
                  {t('insights.actionSuggestions').toUpperCase()}
                </LoraText>
                <View style={s.chipsColumn}>
                  {actions.map((action, index) => {
                    const tapped = tappedChips.has(index);
                    return (
                      <Pressable
                        key={index}
                        style={[
                          s.chip,
                          {
                            backgroundColor: tapped
                              ? (isDark ? 'rgba(164,158,224,0.22)' : 'rgba(132,121,200,0.12)')
                              : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)'),
                            borderColor: tapped ? colors.accent : colors.border,
                          },
                        ]}
                        onPress={() => handleChipTap(index, action)}
                        accessibilityLabel={action}
                        accessibilityRole="button"
                      >
                        <View style={s.chipNumberWrap}>
                          <Text style={[s.chipNumber, { color: tapped ? colors.accent : colors.textMuted }]}>
                            {tapped ? '✓' : `${index + 1}`}
                          </Text>
                        </View>
                        <Text style={[s.chipText, { color: tapped ? colors.accent : colors.textPrimary }]}>
                          {action}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}
          </View>
        ) : (insightQuery.isError || !insight) ? (
          <View style={[s.section, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[s.emptyText, { color: colors.textMuted }]}>
              {t('insights.empty')}
            </Text>
            {/* Rewarded ad — Watch ad for extra reading */}
            {showRewarded && !rewardGranted && rewardedIsLoaded && (
              <Pressable
                onPress={showRewardedAd}
                accessibilityRole="button"
                accessibilityLabel={t('insights.watchAdForReading')}
                style={{
                  marginTop: 16,
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  borderRadius: 12,
                  backgroundColor: colors.accentSubtle,
                  borderWidth: 1,
                  borderColor: colors.accent,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: colors.accent, fontWeight: '600' as const, fontSize: 14 }}>
                  {t('insights.watchAdForReading')}
                </Text>
              </Pressable>
            )}
            {rewardGranted && (
              <Text style={{ color: colors.accent, marginTop: 12, textAlign: 'center', fontSize: 14 }}>
                {t('insights.rewardGranted')}
              </Text>
            )}
          </View>
        ) : null}

        {/* ── Explore More: Weekly + Patterns ──────────────────────── */}
        <View style={s.exploreSection}>
          <Text style={[s.exploreSectionLabel, { color: colors.textMuted }]}>
            {'✦  '}{t('insights.exploreMore').toUpperCase()}{'  ✦'}
          </Text>
          <View style={s.exploreRow}>
            {/* Weekly Synthesis */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/insights/weekly' as any);
              }}
              style={({ pressed }) => [s.exploreCard, { opacity: pressed ? 0.82 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={t('insights.weeklyLink')}
            >
              <LinearGradient
                colors={isDark
                  ? ['#1B1830', '#0F112A'] as const
                  : ['rgba(162,152,210,0.24)', 'rgba(106,196,196,0.14)'] as const}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[s.exploreCardInner, { borderColor: isDark ? 'rgba(162,152,210,0.28)' : 'rgba(132,121,200,0.22)' }]}
              >
                <Text style={s.exploreCardEmoji}>🗓</Text>
                <Text style={[s.exploreCardTitle, { color: colors.textPrimary }]}>
                  {t('insights.weeklyTitle')}
                </Text>
                <Text style={[s.exploreCardSub, { color: colors.textMuted }]}>
                  {t('insights.weeklySubtitle')}
                </Text>
                <Text style={[s.exploreCardCta, { color: colors.accent }]}>
                  {t('insights.weeklyLink')}
                </Text>
              </LinearGradient>
            </Pressable>

            {/* Patterns */}
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/insights/patterns' as any);
              }}
              style={({ pressed }) => [s.exploreCard, { opacity: pressed ? 0.82 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={t('insights.patternsLink')}
            >
              <LinearGradient
                colors={isDark
                  ? ['#1E1540', '#12102A'] as const
                  : ['rgba(132,121,200,0.24)', 'rgba(162,152,210,0.14)'] as const}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[s.exploreCardInner, { borderColor: isDark ? 'rgba(132,121,200,0.28)' : 'rgba(132,121,200,0.22)' }]}
              >
                <Text style={s.exploreCardEmoji}>📊</Text>
                <Text style={[s.exploreCardTitle, { color: colors.textPrimary }]}>
                  {t('insights.patternsTitle')}
                </Text>
                <Text style={[s.exploreCardSub, { color: colors.textMuted }]}>
                  {t('insights.patternsSubtitle')}
                </Text>
                <Text style={[s.exploreCardCta, { color: colors.accent }]}>
                  {t('insights.patternsLink')}
                </Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* ── Mark as Read CTA ────────────────────────────────────────── */}
        <View style={s.ctaContainer}>
          <HealingButton
            title={t('insights.markRead')}
            variant="primary"
            size="md"
            loading={markReadMutation.isPending}
            onPress={handleMarkRead}
          />
        </View>
      </ScrollView>
      <AdBanner />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: FontSizes.body,
    marginTop: Spacing.sm,
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl * 2,
    gap: Spacing.md,
  },

  // ── Card hero ────────────────────────────────────────────────────────────
  cardHero: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    gap: Spacing.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  glowBlob: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  sectionLabel: {
    fontSize: FontSizes.overline,
    letterSpacing: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionIcon: { fontSize: 14 },
  cardImageContainer: {
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  cardShadowWrap: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 10,
    borderRadius: Radius.md,
  },
  cardImage: {
    width: 160,
    height: 275,
    borderRadius: Radius.md,
  },
  cardImageReversed: {
    transform: [{ rotate: '180deg' }],
  },
  cardImagePlaceholder: {
    width: 160,
    height: 275,
    borderRadius: Radius.md,
    alignSelf: 'center',
  },
  cardName: {
    fontSize: FontSizes.titleLg,
    textAlign: 'center',
    lineHeight: 30,
  },
  cardNameEn: {
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: -4,
  },
  orientationRow: {
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  orientationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs + 2,
    borderRadius: Radius.pill,
  },
  orientationDot: {
    fontSize: 14,
    fontWeight: '700',
  },
  orientationText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  keywordsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  keywordChip: {
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  keywordChipText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
  },

  // ── Quote card (morning reflection) ──────────────────────────────────────
  quoteCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  quoteBorder: {
    width: 3,
    borderRadius: 3,
    marginVertical: Spacing.lg,
    marginLeft: Spacing.md,
  },
  quoteInner: {
    flex: 1,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  quoteIcon: {
    fontSize: 36,
    lineHeight: 36,
    fontWeight: '700',
    marginBottom: -8,
    opacity: 0.5,
  },
  quoteSectionLabel: {
    fontSize: FontSizes.overline,
    letterSpacing: 0.6,
    marginTop: Spacing.xs,
  },
  promptText: {
    fontSize: FontSizes.bodyLg,
    fontStyle: 'italic',
    lineHeight: 28,
  },

  // ── Section card (daily brief) ────────────────────────────────────────────
  section: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  actionsDivider: {
    height: 1,
    marginVertical: Spacing.xs,
  },
  briefText: {
    fontSize: FontSizes.body,
    lineHeight: 24,
  },
  actionsLabel: {
    fontSize: FontSizes.overline,
    letterSpacing: 1,
    marginTop: Spacing.xs,
  },

  // ── Action chips (column layout) ─────────────────────────────────────────
  chipsColumn: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  chipNumberWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(132,121,200,0.12)',
  },
  chipNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipText: {
    fontSize: FontSizes.body,
    flex: 1,
    lineHeight: 20,
  },
  emptyText: {
    fontSize: FontSizes.body,
    textAlign: 'center',
    lineHeight: 22,
    paddingVertical: Spacing.sm,
  },
  ctaContainer: {
    marginTop: Spacing.sm,
  },
  weeklyLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    marginTop: Spacing.sm,
  },
  weeklyLinkIcon: {
    fontSize: 16,
  },
  weeklyLinkText: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
  // ── Explore More cards ──────────────────────────────────────────────────
  exploreSection: {
    gap: Spacing.sm,
  },
  exploreSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
  },
  exploreRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  exploreCard: {
    flex: 1,
  },
  exploreCardInner: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 5,
  },
  exploreCardEmoji: {
    fontSize: 26,
    marginBottom: 2,
  },
  exploreCardTitle: {
    fontSize: FontSizes.body,
    fontWeight: '700',
    lineHeight: 22,
  },
  exploreCardSub: {
    fontSize: FontSizes.caption,
    lineHeight: 17,
  },
  exploreCardCta: {
    fontSize: FontSizes.caption,
    fontWeight: '600',
    marginTop: 6,
  },
  // legacy divider kept for reference
  divider: { height: 1, marginVertical: Spacing.xs },
});
