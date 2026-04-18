import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, Pressable, Alert, Dimensions, Platform, Image } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import {
  ArrowRight,
  CheckCircle,
  MessageCircle,
  Shield,
  Sparkles,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';
import { Colors, Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useJourneyStore } from '../../store/journeyStore';
import { feedbackApi } from '../../services/api';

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
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const textPrimary = isDark ? colors.textPrimary : '#2F2548';
  const textMuted = isDark ? colors.textMuted : '#70778E';
  const accent = isDark ? colors.accent : '#8D44E6';
  const accentSubtle = isDark ? colors.accentSubtle : 'rgba(141, 68, 230, 0.08)';
  const borderSoft = isDark ? colors.border : '#E9E7F2';
  const user = useAuthStore((s) => s.user);
  const { completedSteps, markComplete, loadJourney } = useJourneyStore();

  useEffect(() => {
    if (isJestRuntime()) {
      return;
    }

    loadJourney();
  }, []);

  // Subtle pulse for brand halo
  const breatheAnim = useRef(new Animated.Value(1)).current;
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

  const journeyActions: JourneyAction[] = [
    {
      id: 'feel',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      route: '/(tabs)/journal',
      gradient: ['#F9F5F1', '#EDE8E3', '#E8E3E0'] as const,
      emoji: '💭',
    },
    {
      id: 'heal',
      title: t('home.journeyActions.reflect.title'),
      label: t('home.journeyActions.reflect.label'),
      route: '/(tabs)/tarot',
      gradient: ['#D4C5E8', '#B8E5E8'] as const,
      emoji: '🔮',
    },
    {
      id: 'reflect',
      title: t('home.journeyActions.gratitude.title'),
      label: t('home.journeyActions.gratitude.label'),
      route: '/(tabs)/gratitude',
      gradient: ['#F9F5F1', '#FFEAE2'] as const,
      emoji: '💝',
    },
  ];

  const handleActionPress = (action: (typeof journeyActions)[number]) => {
    markComplete(action.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(action.route);
  };

  const handleFeedbackPress = async () => {
    const { width, height } = Dimensions.get('window');

    try {
      await feedbackApi.submit({
        type: 'general',
        message: t('home.feedbackDefaultMessage'),
        context: {
          screen: 'home',
          action: 'quick_feedback_tap',
          timestamp: new Date().toISOString(),
          userAgent: `mobile/${Platform.OS}`,
          viewport: `${Math.round(width)}x${Math.round(height)}`,
        },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert(t('common.error'), t('home.feedbackSubmitError'));
    }
  };

  return (
    <GradientScreen colors={Gradients.home}>
      {/* Top-right purple blob */}
      <View style={{
        position: 'absolute', top: -30, right: -30,
        width: 180, height: 180, borderRadius: 90,
        backgroundColor: 'rgba(157,78,221,0.08)',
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

        <HealingCard variant="elevated" style={s.heroCard}>
          <View style={s.trustBadgePill}>
            <Text style={s.trustBadgeText}>✦ Companion tinh thần</Text>
          </View>

          <View style={s.badgePill}>
            <Sparkles size={14} color={accent} />
            <Text style={[s.badgeText, { color: textPrimary }]}>{t('home.introEyebrow')}</Text>
          </View>

          <View style={s.heroTop}>
            <Animated.View style={[s.brandHalo, { transform: [{ scale: breatheAnim }] }]}>
              <View style={s.brandHaloInner}>
                <Image source={BRAND_LOGO} style={s.brandLogo} resizeMode="contain" />
              </View>
            </Animated.View>

            <View style={s.heroCopy}>
              <LoraText weight="700" style={[s.brandTitle, { color: textPrimary }]}>Healinglinh.life</LoraText>
              <Text style={[s.brandTagline, { color: textMuted }]}>{t('home.brandTagline')}</Text>
              <LoraText style={[s.heroTitle, { color: textPrimary }]}>{t('home.introTitle')}</LoraText>
              <Text style={[s.heroBody, { color: textMuted }]}>{t('home.introBody')}</Text>
            </View>
          </View>

          <View style={s.previewCard}>
            <View style={s.previewHeader}>
              <Text style={[s.previewLabel, { color: textPrimary }]}>{t('home.previewTitle')}</Text>
              <Sparkles size={14} color={accent} />
            </View>
            <View style={s.previewIconsRow}>
              {journeyActions.map((action) => {
                return (
                  <View key={`preview-${action.id}`} style={s.previewIconBubble}>
                    <Text style={s.previewEmoji}>{action.emoji}</Text>
                  </View>
                );
              })}
            </View>
            <View style={[s.previewLine, { backgroundColor: accentSubtle }]} />
            <View style={[s.previewLineShort, { backgroundColor: accentSubtle }]} />
          </View>

          <HealingButton
            variant="primary"
            title={t('home.heroCta')}
            onPress={() => router.push('/(tabs)/tarot')}
            accessibilityLabel={t('home.heroCta')}
            leftSlot={<Sparkles size={18} color="#FFFFFF" />}
            style={s.heroCta}
          />

          <View style={s.heroMetaRow}>
            <View style={[s.metaPill, { borderColor: borderSoft }]}> 
              <CheckCircle size={14} color={colors.success} />
              <Text style={[s.metaText, { color: textMuted }]}>{t('home.heroMetaFree')}</Text>
            </View>
            <View style={[s.metaPill, { borderColor: borderSoft }]}> 
              <Shield size={14} color={accent} />
              <Text style={[s.metaText, { color: textMuted }]}>{t('home.heroMetaPrivate')}</Text>
            </View>
          </View>
        </HealingCard>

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
              <HealingCard
                key={action.id}
                variant="elevated"
                onPress={() => handleActionPress(action)}
                accessibilityLabel={action.title}
                style={s.actionCard}
              >
                <View style={s.actionRow}>
                  <View style={s.actionLead}>
                    <View style={[s.actionIconWrap, { backgroundColor: 'rgba(255,255,255,0.62)' }]}>
                      <Text style={s.actionEmoji}>{action.emoji}</Text>
                    </View>
                    <View style={s.textWrap}>
                      <Text style={[s.actionTitle, { color: Colors.textPrimary }]}>{action.title}</Text>
                      <Text style={[s.actionLabel, { color: textMuted }]}>{action.label}</Text>
                    </View>
                  </View>
                  {done ? (
                    <CheckCircle size={20} color="#10B981" />
                  ) : (
                    <ArrowRight size={20} color={Colors.accent} />
                  )}
                </View>
                {done && (
                  <Text style={[s.doneLabel, { color: '#10B981' }]}>{t('home.done')}</Text>
                )}
              </HealingCard>
            );
          })}
        </View>

        <View style={s.sectionRow}>
          <LoraText weight="600" style={[s.sectionTitle, { color: textPrimary }]}> 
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

        {/* Feedback card */}
        <HealingCard
          variant="elevated"
          accessibilityLabel={t('home.feedbackTitle')}
          onPress={handleFeedbackPress}
          style={s.feedbackCard}
        >
          <View style={s.feedbackRow}>
            <MessageCircle size={20} color={accent} />
            <View style={s.feedbackText}>
              <LoraText weight="600" style={[s.feedbackTitle, { color: textPrimary }]}> 
                {t('home.feedbackTitle')}
              </LoraText>
              <Text style={[s.feedbackSubtitle, { color: textMuted }]}> 
                {t('home.feedbackSubtitle')}
              </Text>
            </View>
            <ChevronRight size={16} color={textMuted} />
          </View>
        </HealingCard>

      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 16 },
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
    borderColor: 'rgba(157,78,221,0.25)',
    backgroundColor: 'rgba(157,78,221,0.06)',
    marginBottom: 8,
  },
  trustBadgeText: { fontSize: 11, color: Colors.accent, fontWeight: '600', letterSpacing: 1 },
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
    borderColor: 'rgba(141, 68, 230, 0.2)',
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(157,78,221,0.08)',
    shadowColor: Colors.accent,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  brandHaloInner: {
    borderRadius: 50,
    padding: 8,
    backgroundColor: 'rgba(157,78,221,0.08)',
  },
  brandLogo: { width: 60, height: 60, borderRadius: 30 },
  heroCopy: { flex: 1, gap: 2 },
  brandTitle: { fontSize: 24, lineHeight: 30 },
  brandTagline: { fontSize: 13, marginBottom: 6 },
  heroTitle: { fontSize: 20, lineHeight: 27 },
  heroBody: { fontSize: 14, lineHeight: 21 },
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
  sectionTitle: { fontSize: 20 },
  sectionSubtitle: { fontSize: 14, lineHeight: 20 },
  actionsWrap: { gap: 12 },
  actionCard: {
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderColor: 'rgba(157,78,221,0.12)',
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionLead: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  actionIconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actionEmoji: { fontSize: 24 },
  textWrap: { flex: 1 },
  actionTitle: { fontSize: 16, fontWeight: '600' },
  actionLabel: { fontSize: 13, marginTop: 2 },
  doneLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  feedbackCard: { marginTop: 4 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  feedbackText: { flex: 1, gap: 2 },
  feedbackTitle: { fontSize: 15 },
  feedbackSubtitle: { fontSize: 12, lineHeight: 18 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { fontSize: 13, fontWeight: '600' },
});
