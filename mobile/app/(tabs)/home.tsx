import React, { useEffect, useRef } from 'react';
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
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useJourneyStore } from '../../store/journeyStore';
import { useQuery } from '@tanstack/react-query';
import { insightsApi, streakApi } from '../../services/api';
import type { DailyInsight, StreakData } from '../../services/api';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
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
  route: '/(tabs)/journal' | '/(tabs)/tarot' | '/(tabs)/gratitude';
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
  const { completedSteps, markComplete, loadJourney, allCompleteTriggeredDate, newlyEarnedBadges } = useJourneyStore();

  const isVi = i18n.language.startsWith('vi');
  const today = new Date().toISOString().split('T')[0];
  const allDone = completedSteps.feel && completedSteps.heal && completedSteps.reflect;
  const showCompletionBanner = allDone && allCompleteTriggeredDate === today;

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

  const journeyActions: JourneyAction[] = [
    {
      id: 'feel',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      route: '/(tabs)/journal',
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
  ];

  const handleActionPress = (action: (typeof journeyActions)[number]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(action.route);
  };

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

        {/* Morning prompt subtitle */}
        {insightQuery.data?.morning_prompt_vi ? (
          <Pressable onPress={() => router.push('/insights')} accessibilityRole="button">
            <LoraText style={[s.morningPrompt, { color: textMuted }]}>
              {isVi ? insightQuery.data.morning_prompt_vi : insightQuery.data.morning_prompt_en}
            </LoraText>
          </Pressable>
        ) : null}

        {/* Streak row */}
        {streakQuery.data && streakQuery.data.current_streak > 0 ? (
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            style={[s.streakRow, { backgroundColor: accentSubtle }]}
            accessibilityRole="button"
            accessibilityLabel={t('streak.title')}
          >
            <Text style={s.streakEmoji}>🔥</Text>
            <Text style={[s.streakText, { color: textPrimary }]}>
              {streakQuery.data.current_streak} {t('streak.days')}
            </Text>
          </Pressable>
        ) : null}

        <View style={s.headerBlock}>
          <LoraText weight="600" style={[s.sectionTitle, { color: textPrimary }]}>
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

        {/* Daily card mini */}
        {insightQuery.data?.card_of_day ? (
          <Pressable
            onPress={() => router.push('/insights')}
            accessibilityRole="button"
            accessibilityLabel={t('insights.todayCard')}
          >
            <View style={[s.dailyCardMini, { borderColor: borderSoft, backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.72)' }]}>
              <Text style={[s.dailyCardLabel, { color: accent }]}>{t('insights.todayCard')}</Text>
              <Text style={[s.dailyCardName, { color: textPrimary }]}>{insightQuery.data.card_of_day.name}</Text>
              <Text style={[s.dailyCardOrientation, { color: textMuted }]}>
                {insightQuery.data.card_of_day_reversed ? t('insights.reversed') : t('insights.upright')}
              </Text>
              <Text style={[s.dailyCardCta, { color: accent }]}>{t('dailyCard.viewInsight')} →</Text>
            </View>
          </Pressable>
        ) : null}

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

        <HealingArticlesStrip onPress={(id) => router.push(`/articles/${id}`)} />

        {/* Completion banner */}
        {showCompletionBanner ? (
          <Animated.View
            style={[s.completionBanner, {
              backgroundColor: accentSubtle,
              opacity: bannerAnim,
              transform: [{ scale: bannerAnim }],
            }]}
          >
            <Text style={[s.bannerTitle, { color: textPrimary }]}>{t('insights.unlockedTitle')}</Text>
            <Text style={[s.bannerBody, { color: textMuted }]}>{t('insights.unlockedBody')}</Text>
            {newlyEarnedBadges.length > 0 && (
              <View style={s.badgeRow}>
                {newlyEarnedBadges.map((b) => (
                  <Text
                    key={b.badge_type}
                    style={[s.badgeChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)', color: accent }]}
                  >
                    {isVi ? b.label_vi : b.label_en}
                  </Text>
                ))}
              </View>
            )}
            <Pressable
              onPress={() => router.push('/insights')}
              style={[s.bannerCta, { backgroundColor: accent }]}
              accessibilityRole="button"
            >
              <Text style={s.bannerCtaText}>{t('insights.generateDaily')}</Text>
            </Pressable>
          </Animated.View>
        ) : null}

      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 112, gap: 16 },
  greeting: { fontSize: 14, marginBottom: 4 },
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
  headerBlock: { gap: 4 },
  sectionTitle: { fontSize: 19, lineHeight: 26 },
  sectionSubtitle: { fontSize: 14, lineHeight: 22 },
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
  morningPrompt: { fontSize: 13, lineHeight: 20, fontStyle: 'italic' },
  // Streak row
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, alignSelf: 'flex-start' },
  streakEmoji: { fontSize: 16 },
  streakText: { fontSize: 13, fontWeight: '600' },
  // Daily card mini
  dailyCardMini: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  dailyCardLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  dailyCardName: { fontSize: 16, fontWeight: '600' },
  dailyCardOrientation: { fontSize: 12 },
  dailyCardCta: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  // Completion banner
  completionBanner: { borderRadius: 20, padding: 20, gap: 10 },
  bannerTitle: { fontSize: 17, fontWeight: '700' },
  bannerBody: { fontSize: 14, lineHeight: 22 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badgeChip: { fontSize: 12, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  bannerCta: { borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  bannerCtaText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
