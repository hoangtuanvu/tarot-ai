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
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../components/GradientScreen';
import { LoraText } from '../components/LoraText';
import { HealingButton } from '../components/HealingButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';
import { API_BASE_URL, insightsApi, DailyInsight } from '../services/api';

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
      markReadMutation.mutate(insightQuery.data.id);
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handleChipTap = (index: number) => {
    Haptics.selectionAsync();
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
        {/* ── Card of Day ─────────────────────────────────────────────── */}
        <View style={[s.section, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <LoraText weight="600" style={[s.sectionLabel, { color: colors.textMuted }]}>
            {t('insights.todayCard').toUpperCase()}
          </LoraText>

          {card ? (
            <>
              <View style={s.cardImageContainer}>
                {cardImageUri ? (
                  <Image
                    source={{ uri: cardImageUri }}
                    style={[s.cardImage, isReversed && s.cardImageReversed]}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={[s.cardImagePlaceholder, { backgroundColor: colors.accentSubtle }]} />
                )}
              </View>

              <LoraText weight="600" style={[s.cardName, { color: colors.textPrimary }]}>
                {card.name}
              </LoraText>

              <View style={[s.orientationBadge, { backgroundColor: colors.accentLight }]}>
                <Text style={[s.orientationText, { color: colors.accent }]}>
                  {isReversed ? t('insights.reversed') : t('insights.upright')}
                </Text>
              </View>

              {card.keywords && card.keywords.length > 0 ? (
                <Text style={[s.keywords, { color: colors.textMuted }]}>
                  {card.keywords.join(' · ')}
                </Text>
              ) : null}
            </>
          ) : (
            <Text style={[s.emptyText, { color: colors.textMuted }]}>
              {t('insights.empty')}
            </Text>
          )}
        </View>

        {/* ── Morning Prompt ──────────────────────────────────────────── */}
        {morningPrompt ? (
          <View style={[s.section, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <LoraText weight="600" style={[s.sectionLabel, { color: colors.textMuted }]}>
              {t('insights.morningPrompt').toUpperCase()}
            </LoraText>
            <View style={[s.divider, { backgroundColor: colors.border }]} />
            <LoraText weight="400" style={[s.promptText, { color: colors.textPrimary }]}>
              {morningPrompt}
            </LoraText>
          </View>
        ) : null}

        {/* ── Daily Brief + Action Chips ──────────────────────────────── */}
        {content ? (
          <View style={[s.section, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <LoraText weight="600" style={[s.sectionLabel, { color: colors.textMuted }]}>
              {t('insights.dailyBrief').toUpperCase()}
            </LoraText>
            <Text style={[s.briefText, { color: colors.textPrimary }]}>{content}</Text>

            {actions.length > 0 ? (
              <>
                <LoraText weight="600" style={[s.actionsLabel, { color: colors.textMuted }]}>
                  {t('insights.actionSuggestions').toUpperCase()}
                </LoraText>
                <View style={s.chipsRow}>
                  {actions.map((action, index) => {
                    const tapped = tappedChips.has(index);
                    return (
                      <Pressable
                        key={index}
                        style={[
                          s.chip,
                          {
                            backgroundColor: tapped ? colors.accentLight : colors.accentSubtle,
                            borderColor: tapped ? colors.accent : colors.border,
                          },
                        ]}
                        onPress={() => handleChipTap(index)}
                        accessibilityLabel={action}
                        accessibilityRole="button"
                      >
                        <Text style={[s.chipText, { color: tapped ? colors.accent : colors.textSecondary }]}>
                          {tapped ? '✓ ' : ''}{action}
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
          </View>
        ) : null}

        {/* ── Mark as Read CTA ────────────────────────────────────────── */}
        <View style={s.ctaContainer}>
          <HealingButton
            title={t('insights.markRead')}
            variant="primary"
            size="lg"
            loading={markReadMutation.isPending}
            onPress={handleMarkRead}
          />
        </View>
      </ScrollView>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl * 2,
    gap: Spacing.md,
  },
  section: {
    borderRadius: Radius.md,
    padding: Spacing.xl,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  sectionLabel: {
    fontSize: FontSizes.overline,
    letterSpacing: 0.8,
  },
  divider: {
    height: 1,
    marginVertical: Spacing.xs,
  },
  cardImageContainer: {
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  cardImage: {
    width: 140,
    height: 240,
    borderRadius: Radius.sm,
  },
  cardImageReversed: {
    transform: [{ rotate: '180deg' }],
  },
  cardImagePlaceholder: {
    width: 140,
    height: 240,
    borderRadius: Radius.sm,
    alignSelf: 'center',
    marginVertical: Spacing.md,
  },
  cardName: {
    fontSize: FontSizes.titleSm,
    textAlign: 'center',
  },
  orientationBadge: {
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xxs,
    borderRadius: Radius.pill,
  },
  orientationText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '600',
  },
  keywords: {
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: Spacing.xs,
  },
  promptText: {
    fontSize: FontSizes.bodyLg,
    fontStyle: 'italic',
    lineHeight: 26,
  },
  briefText: {
    fontSize: FontSizes.body,
    lineHeight: 22,
  },
  actionsLabel: {
    fontSize: FontSizes.overline,
    letterSpacing: 0.8,
    marginTop: Spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: FontSizes.bodySm,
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
});
