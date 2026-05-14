import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, Pressable, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import {
  ArrowRight,
  CheckCircle,
  Shield,
  Sparkles,
  type LucideIcon,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { AdBanner } from '../../components/AdBanner';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useJourneyStore } from '../../store/journeyStore';
import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL, insightsApi, streakApi, intelligenceApi } from '../../services/api';
import { analytics } from '../../services/analytics';
import type { DailyInsight, StreakData, DailyContextData } from '../../services/api';
import { getCardName } from '../../utils/cardNames';
import { translateKeyword } from '../../utils/cardKeywords';
import { FontSizes, Radius } from '../../constants/theme';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

function resolveCardImageUrl(imageUrl?: string | null): string | undefined {
  if (!imageUrl) return undefined;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl;
  if (imageUrl.startsWith('/')) return `${API_BASE_URL}${imageUrl}`;
  return `${API_BASE_URL}/${imageUrl}`;
}

function isJestRuntime(): boolean {
  const env = (process as unknown as { env?: Record<string, string | undefined> }).env;
  const runtime = globalThis as { jest?: unknown };
  return Boolean(runtime.jest || env?.JEST_WORKER_ID || env?.NODE_ENV === 'test');
}

const BRAND_LOGO = require('../../assets/icon.png');

type JourneyActionId = 'feel' | 'heal' | 'reflect';

interface JourneyAction {
  id: JourneyActionId;
  title: string;
  label: string;
  route: '/(tabs)/reflect' | '/(tabs)/tarot' | '/(tabs)/gratitude';
  gradient: readonly [string, string, ...string[]];
  emoji?: string;
  icon?: LucideIcon;
  iconTint?: string;
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const textPrimary = colors.textPrimary;
  const textMuted = colors.textMuted;
  const accent = colors.accent;
  const accentSubtle = colors.accentSubtle;
  const borderSoft = colors.border;
  const user = useAuthStore((s) => s.user);
  // Use individual zustand selectors instead of destructuring the whole store
  // value. Destructuring causes HomeScreen to re-render whenever ANY field of
  // the journey store changes (including unrelated ones like
  // `clearStreakMilestone`). Selectors keep us subscribed only to the slices
  // we actually read.
  const completedSteps = useJourneyStore((s) => s.completedSteps);
  const markComplete = useJourneyStore((s) => s.markComplete);
  const loadJourney = useJourneyStore((s) => s.loadJourney);
  const allCompleteTriggeredDate = useJourneyStore(
    (s) => s.allCompleteTriggeredDate,
  );
  const newlyEarnedBadges = useJourneyStore((s) => s.newlyEarnedBadges);
  const pendingStreakMilestone = useJourneyStore(
    (s) => s.pendingStreakMilestone,
  );
  const clearStreakMilestone = useJourneyStore((s) => s.clearStreakMilestone);

  const isVi = i18n.language.startsWith('vi');
  const today = new Date().toISOString().split('T')[0];
  const allDone = completedSteps.feel && completedSteps.heal && completedSteps.reflect;
  const showCompletionBanner = allDone && allCompleteTriggeredDate === today;
  const dayOfWeek = new Date().getDay();
  const showWeekly = dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6;

  const streakQuery = useQuery<StreakData>({
    queryKey: ['streak'],
    queryFn: streakApi.get,
    staleTime: 60_000,
  });

  const insightQuery = useQuery<DailyInsight>({
    queryKey: ['insights', 'today'],
    queryFn: insightsApi.getToday,
    staleTime: 300_000,
  });

  const dailyContextQuery = useQuery<DailyContextData>({
    queryKey: ['intelligence', 'daily-context'],
    queryFn: intelligenceApi.getDailyContext,
    staleTime: 300_000,
    retry: 1,
  });

  useEffect(() => {
    if (isJestRuntime()) {
      return;
    }

    loadJourney();
  }, []);

  // Subtle pulse for brand halo
  const breatheAnim = useRef(new Animated.Value(1)).current;
  const bannerAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (isJestRuntime()) {
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.15, duration: 1800, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ]),
    );
    pulse.start();

    return () => {
      pulse.stop();
    };
  }, []);

  useEffect(() => {
    if (isJestRuntime()) return;
    if (showCompletionBanner) {
      Animated.spring(bannerAnim, { toValue: 1, useNativeDriver: true, damping: 14 } as Parameters<typeof Animated.spring>[1]).start();
    }
  }, [showCompletionBanner]);

  // Memoise the journey-action list so its identity is stable across renders
  // unless `t` (i18n) or `isDark` changes. Without this, every state update
  // (queries, animations) recreates the array and forces every child
  // <Pressable> to think its `action` prop changed.
  const journeyActions: JourneyAction[] = useMemo(() => [
    {
      id: 'feel',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      route: '/(tabs)/reflect',
      gradient: (isDark ? ['#1C1814', '#1A1710', '#181512'] : ['#F9F5F1', '#EDE8E3', '#E8E3E0']) as readonly [string, string, ...string[]],
      emoji: '💭',
    },
    {
      id: 'heal',
      title: t('home.journeyActions.reflect.title'),
      label: t('home.journeyActions.reflect.label'),
      route: '/(tabs)/tarot',
      gradient: (isDark ? ['#1E1830', '#131E22'] : ['#D4C5E8', '#B8E5E8']) as readonly [string, string, ...string[]],
      emoji: '🔮',
    },
    {
      id: 'reflect',
      title: t('home.journeyActions.gratitude.title'),
      label: t('home.journeyActions.gratitude.label'),
      route: '/(tabs)/gratitude',
      gradient: (isDark ? ['#1C1410', '#1A100C'] : ['#F9F5F1', '#FFEAE2']) as readonly [string, string, ...string[]],
      emoji: '💝',
    },
  ], [t, isDark]);

  const handleActionPress = useCallback((action: JourneyAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    analytics.homeJourneyActionPressed(action.id, action.route);
    router.push(action.route);
  }, []);

  return (
    <GradientScreen colors={gradients.home}>
      {/* Top-right purple blob */}
      <View style={{
        position: 'absolute', top: -30, right: -30,
        width: 180, height: 180, borderRadius: 90,
        backgroundColor: 'rgba(15,15,15,0.06)',
      }} pointerEvents="none" />
      {/* Bottom-left teal blob */}
      <View style={{
        position: 'absolute', bottom: 100, left: -20,
        width: 140, height: 140, borderRadius: 70,
        backgroundColor: 'rgba(6,214,160,0.06)',
      }} pointerEvents="none" />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.greeting, { color: textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        <View style={s.headerBlock}>
          <LoraText weight="600" style={[s.headerTitle, { color: textPrimary }]}>
            {t('home.todayJourneyTitle')}
          </LoraText>
          <Text style={[s.sectionSubtitle, { color: textMuted }]}>
            {t('home.todayJourneySubtitle')}
          </Text>
        </View>

        <View style={s.actionsWrap}>
          {journeyActions.map((action) => {
            const done = completedSteps[action.id];
            return (
              <Pressable
                key={action.id}
                onPress={() => handleActionPress(action)}
                accessibilityRole="button"
                accessibilityLabel={action.title}
                style={({ pressed }) => pressed ? { opacity: 0.92, transform: [{ scale: 0.995 }] } : undefined}
              >
                <LinearGradient
                  colors={action.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[s.actionCard, { borderColor: isDark ? colors.border : 'rgba(255,255,255,0.4)' }]}
                >
                  <View style={s.actionRow}>
                    <View style={s.actionLead}>
                      <View style={[s.actionIconWrap, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.62)' }]}>
                        <Text style={s.actionEmoji}>{action.emoji}</Text>
                      </View>
                      <View style={s.textWrap}>
                        <Text style={[s.actionTitle, { color: colors.textPrimary }]}>{action.title}</Text>
                        <Text style={[s.actionLabel, { color: textMuted }]}>{action.label}</Text>
                      </View>
                    </View>
                    {done ? (
                      <View style={s.doneBadge}>
                        <Text style={[s.doneTick, { color: colors.textPrimary }]}>✓</Text>
                      </View>
                    ) : (
                      <ArrowRight size={18} color={colors.textSecondary} style={{ opacity: 0.5 }} />
                    )}
                  </View>
                  {done && (
                    <Text style={[s.doneLabel, { color: colors.textMuted }]}>{t('home.done')}</Text>
                  )}
                </LinearGradient>
              </Pressable>
            );
          })}
        </View>

        {/* ── Streak Milestone Banner ─────────────────────────────── */}
        {pendingStreakMilestone !== null && (
          <View>
            <LinearGradient
              colors={isDark ? ['#1C2030', '#151A28'] as const : ['rgba(255,255,255,0.95)', 'rgba(240,245,255,0.90)'] as const}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.milestoneCard, { borderColor: isDark ? 'rgba(162,152,210,0.22)' : 'rgba(132,121,200,0.18)' }]}
            >
              <Text style={{ fontSize: 18, fontWeight: '700', color: textPrimary, marginBottom: 6 }}>
                {t('bridge.streakMilestone.title', { count: pendingStreakMilestone })}
              </Text>
              <Text style={{ fontSize: 14, color: textMuted, marginBottom: 16, lineHeight: 20 }}>
                {t('bridge.streakMilestone.subtitle')}
              </Text>
              <Pressable
                onPress={() => {
                  clearStreakMilestone();
                  router.push('/articles');
                }}
                style={{ backgroundColor: accent, borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 10 }}
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>
                  {t('bridge.streakMilestone.cta')}
                </Text>
              </Pressable>
              <Pressable
                onPress={clearStreakMilestone}
                style={{ alignItems: 'center', padding: 8 }}
                accessibilityRole="button"
              >
                <Text style={{ fontSize: 13, color: textMuted }}>
                  {t('bridge.streakMilestone.dismiss')}
                </Text>
              </Pressable>
            </LinearGradient>
          </View>
        )}

        {/* ── Card of Day Widget ─────────────────────────────────── */}
        {insightQuery.data?.card_of_day ? (() => {
          const card = insightQuery.data.card_of_day!;
          const isReversed = insightQuery.data.card_of_day_reversed;
          const cardName = getCardName(card.name, i18n.language);
          const cardImageUri = resolveCardImageUrl(card.image_url);
          const keywords = (card.keywords ?? []).slice(0, 2);

          return (
            <Pressable
              onPress={() => router.push('/insights')}
              accessibilityRole="button"
              accessibilityLabel={t('insights.todayCard')}
              style={({ pressed }) => pressed ? { opacity: 0.94, transform: [{ scale: 0.99 }] } : undefined}
            >
              <LinearGradient
                colors={isDark
                  ? ['#1A1530', '#0F1522'] as const
                  : ['rgba(255,255,255,0.95)', 'rgba(245,240,255,0.90)'] as const}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[s.cardWidget, { borderColor: isDark ? 'rgba(164,158,224,0.22)' : 'rgba(132,121,200,0.18)' }]}
              >
                {/* Ambient glow blob */}
                <View style={[s.cardWidgetGlow, { backgroundColor: isDark ? 'rgba(164,158,224,0.10)' : 'rgba(132,121,200,0.07)' }]} pointerEvents="none" />

                {/* Top row: label + orientation badge */}
                <View style={s.cardWidgetTopRow}>
                  <Text style={[s.cardWidgetLabel, { color: accent }]}>
                    {t('insights.todayCard').toUpperCase()}
                  </Text>
                  <LinearGradient
                    colors={isReversed
                      ? (isDark ? ['#3A2840', '#2A1E38'] as const : ['#EDE0F5', '#E4D5F0'] as const)
                      : (isDark ? ['#1E3040', '#182838'] as const : ['#DCF0F5', '#CCE8F0'] as const)}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={s.cardWidgetBadge}
                  >
                    <Text style={[s.cardWidgetBadgeText, { color: isReversed ? '#A855F7' : '#0EA5E9' }]}>
                      {isReversed ? `↻ ${t('insights.reversed')}` : `↑ ${t('insights.upright')}`}
                    </Text>
                  </LinearGradient>
                </View>

                {/* Body: thumbnail + info */}
                <View style={s.cardWidgetBody}>
                  {/* Card image */}
                  {cardImageUri ? (
                    <View style={s.cardThumbShadow}>
                      <Image
                        source={{ uri: cardImageUri }}
                        style={[s.cardThumb, isReversed && { transform: [{ rotate: '180deg' }] }]}
                        resizeMode="cover"
                      />
                    </View>
                  ) : (
                    <View style={[s.cardThumbPlaceholder, { backgroundColor: isDark ? 'rgba(164,158,224,0.10)' : 'rgba(132,121,200,0.08)' }]}>
                      <Text style={{ fontSize: 28 }}>🃏</Text>
                    </View>
                  )}

                  {/* Info column */}
                  <View style={s.cardWidgetInfo}>
                    <LoraText weight="600" style={[s.cardWidgetName, { color: textPrimary }]}>
                      {cardName}
                    </LoraText>
                    {isVi && card.name !== cardName ? (
                      <Text style={[s.cardWidgetNameEn, { color: textMuted }]}>{card.name}</Text>
                    ) : null}

                    {keywords.length > 0 ? (
                      <View style={s.cardWidgetKeywords}>
                        {keywords.map((kw, i) => (
                          <View
                            key={i}
                            style={[s.cardWidgetKeywordChip, {
                              backgroundColor: isDark ? 'rgba(164,158,224,0.12)' : 'rgba(132,121,200,0.08)',
                              borderColor: isDark ? 'rgba(164,158,224,0.22)' : 'rgba(132,121,200,0.16)',
                            }]}
                          >
                            <Text style={[s.cardWidgetKeywordText, { color: colors.textSecondary }]}>
                              {translateKeyword(kw, i18n.language)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={s.cardWidgetCta}>
                      <Text style={[s.cardWidgetCtaText, { color: accent }]}>
                        {t('dailyCard.viewInsight')} →
                      </Text>
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          );
        })() : null}

        {/* ── Today's Energy (redesigned, after Card of Day) ─── */}
        {dailyContextQuery.data ? (() => {
          const dc = dailyContextQuery.data;
          const personalDayNum = dc.greeting_context?.personal_day_number;
          const energyMsg = isVi ? dc.today_energy_message_vi : dc.today_energy_message_en;
          if (!energyMsg) return null;
          const eyebrow = (dc.recommended_next_step === 'feel' && dc.streak_current === 0)
            ? t('home.todayEnergy.firstCardEyebrow')
            : t('home.todayEnergy.eyebrow');
          const nextStepAction = dc.recommended_next_step !== 'all_done'
            ? journeyActions.find(a => a.id === dc.recommended_next_step)
            : null;

          return (
            <LinearGradient
              colors={isDark
                ? ['#1A1530', '#0F1522'] as const
                : ['rgba(255,255,255,0.95)', 'rgba(245,240,255,0.90)'] as const}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.energyCard, { borderColor: isDark ? 'rgba(164,158,224,0.22)' : 'rgba(132,121,200,0.18)' }]}
            >
              {/* Ambient glow — mirrors cardWidgetGlow */}
              <View
                style={[s.energyCardGlow, { backgroundColor: isDark ? 'rgba(164,158,224,0.09)' : 'rgba(132,121,200,0.06)' }]}
                pointerEvents="none"
              />

              {/* Top row: eyebrow label + personal day badge */}
              <View style={s.energyCardTopRow}>
                <Text style={[s.cardWidgetLabel, { color: accent }]}>
                  {eyebrow.toUpperCase()}
                </Text>
                {personalDayNum ? (
                  <LinearGradient
                    colors={isDark
                      ? ['#1E1840', '#181228'] as const
                      : ['#EDE8F5', '#E4DDF0'] as const}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={s.cardWidgetBadge}
                  >
                    <Text style={[s.cardWidgetBadgeText, { color: accent }]}>
                      ✦ {personalDayNum}
                    </Text>
                  </LinearGradient>
                ) : null}
              </View>

              {/* Body: icon circle (left) + AI energy message (right) */}
              <View style={s.energyCardBody}>
                <View style={[s.energyIconCircle, { backgroundColor: isDark ? 'rgba(164,158,224,0.13)' : 'rgba(132,121,200,0.08)' }]}>
                  <Sparkles size={20} color={accent} strokeWidth={1.7} />
                </View>
                <Text style={[s.energyMsg, { color: textMuted }]}>{energyMsg}</Text>
              </View>

              {/* Footer: suggested next step or weekly synthesis link */}
              {nextStepAction ? (
                <Pressable
                  onPress={() => handleActionPress(nextStepAction)}
                  style={[s.energyFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)' }]}
                  accessibilityRole="button"
                >
                  <Text style={[s.energyFooterText, { color: accent }]}>
                    {nextStepAction.title} →
                  </Text>
                </Pressable>
              ) : showWeekly ? (
                <Pressable
                  onPress={() => router.push('/insights/weekly' as any)}
                  style={[s.energyFooter, { borderTopColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)' }]}
                  accessibilityRole="button"
                >
                  <Text style={[s.energyFooterText, { color: accent }]}>
                    {t('weeklySynthesis.viewThisWeek')} →
                  </Text>
                </Pressable>
              ) : null}
            </LinearGradient>
          );
        })() : null}

        <View style={s.sectionRow}>
          <LoraText weight="500" style={[s.sectionTitle, { color: textPrimary }]}>
            {t('home.healingReads')}
          </LoraText>
          <Pressable
            onPress={() => router.push('/articles')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('home.seeAll')}
          >
            <Text style={[s.seeAll, { color: accent }]}>{t('home.seeAll')}</Text>
          </Pressable>
        </View>

        <HealingArticlesStrip onPress={(id) => { router.push(`/articles/${id}`); analytics.homeArticleOpened(id); }} />
      </ScrollView>
      <AdBanner insideTabBar />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 112, gap: 16 },
  greeting: { fontSize: 14, marginBottom: 4, textAlign: 'center' },
  heroCard: { gap: 14, padding: 18 },
  trustBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(15,15,15,0.12)',
    backgroundColor: 'rgba(15,15,15,0.05)',
    marginBottom: 8,
  },
  trustBadgeText: { fontSize: 11, fontWeight: '600', letterSpacing: 1 },
  badgePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.84)',
    borderWidth: 1,
    borderColor: 'rgba(230,223,239,0.35)',
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,15,15,0.06)',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  brandHaloInner: {
    borderRadius: 50,
    padding: 8,
    backgroundColor: 'rgba(15,15,15,0.06)',
  },
  brandLogo: { width: 60, height: 60, borderRadius: 30 },
  heroCopy: { flex: 1, gap: 2 },
  brandTitle: { fontSize: 22, lineHeight: 28 },
  brandTagline: { fontSize: 13, marginBottom: 6 },
  heroTitle: { fontSize: 19, lineHeight: 26 },
  heroBody: { fontSize: 14, lineHeight: 22 },
  previewCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.74)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(232, 230, 241, 0.95)',
    padding: 12,
    gap: 10,
  },
  previewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  previewLabel: { fontSize: 13, fontWeight: '600' },
  previewIconsRow: { flexDirection: 'row', gap: 8 },
  previewIconBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  previewEmoji: { fontSize: 18 },
  previewLine: { height: 10, borderRadius: 999 },
  previewLineShort: { width: '62%', height: 10, borderRadius: 999 },
  heroCta: {
    borderRadius: 14,
  },
  heroMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metaPill: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: { fontSize: 12, fontWeight: '500' },
  headerBlock: { gap: 6, alignItems: 'center' },
  headerTitle: { fontSize: 28, lineHeight: 34, textAlign: 'center' },
  sectionTitle: { fontSize: 19, lineHeight: 26 },
  sectionSubtitle: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  actionsWrap: { gap: 12 },
  actionCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionLead: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  actionIconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actionEmoji: { fontSize: 24 },
  textWrap: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600' },
  actionLabel: { fontSize: 13, marginTop: 2 },
  doneBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(74,74,74,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTick: { fontSize: 13, color: '#4A4A4A', fontWeight: '500' },
  doneLabel: { fontSize: 12, color: '#999', fontStyle: 'italic', marginTop: 2, paddingLeft: 56 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { fontSize: 13, fontWeight: '600' },
  // Morning prompt
  morningPrompt: { fontSize: 13, lineHeight: 20, fontStyle: 'italic', textAlign: 'center' },
  // Streak row
  milestoneCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    overflow: 'hidden',
  },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, alignSelf: 'center' },
  streakEmoji: { fontSize: 16 },
  streakText: { fontSize: 13, fontWeight: '600' },
  // ── Card of Day widget (redesigned) ────────────────────────────────────
  cardWidget: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  cardWidgetGlow: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  cardWidgetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardWidgetLabel: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cardWidgetBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  cardWidgetBadgeText: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  cardWidgetBody: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'flex-start',
  },
  cardThumbShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 7,
    borderRadius: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#000', // required: iOS needs a solid background to compute shadow shape
  },
  cardThumb: {
    width: 74,
    height: 126,
    borderRadius: 10,
  },
  cardThumbPlaceholder: {
    width: 74,
    height: 126,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWidgetInfo: {
    flex: 1,
    gap: 5,
    paddingTop: 2,
  },
  cardWidgetName: {
    fontSize: FontSizes.titleSm,
    lineHeight: 24,
  },
  cardWidgetNameEn: {
    fontSize: FontSizes.bodySm,
    fontStyle: 'italic',
    marginTop: -2,
  },
  cardWidgetKeywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 4,
  },
  cardWidgetKeywordChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  cardWidgetKeywordText: {
    fontSize: FontSizes.caption,
    fontWeight: '500',
  },
  cardWidgetCta: {
    marginTop: 8,
  },
  cardWidgetCtaText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '700',
  },
  // Completion banner
  completionBanner: { borderRadius: 20, padding: 20, gap: 10 },
  bannerTitle: { fontSize: 17, fontWeight: '700' },
  bannerBody: { fontSize: 14, lineHeight: 22 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badgeChip: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  bannerCta: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  bannerCtaText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  // ── Today's Energy (redesigned) ────────────────────────────────────────
  energyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  energyCardGlow: {
    position: 'absolute',
    top: -40,
    left: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  energyCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  energyCardBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  energyIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  energyMsg: {
    flex: 1,
    fontSize: FontSizes.bodySm,
    lineHeight: 20,
    paddingTop: 10,
  },
  energyFooter: {
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 2,
  },
  energyFooterText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '700',
  },
});
