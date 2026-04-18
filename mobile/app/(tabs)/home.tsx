import React, { useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { ArrowRight, CheckCircle, MessageCircle, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { Gradients } from '../../constants/theme';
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

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const { completedSteps, markComplete, loadJourney } = useJourneyStore();

  useEffect(() => {
    loadJourney();
  }, []);

  // Breathing animation on the affirmation ✨ emoji
  const breatheAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.15, duration: 1800, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const journeyActions = [
    {
      id: 'feel' as const,
      emoji: '💭',
      title: t('home.journeyActions.feel.title'),
      label: t('home.journeyActions.feel.label'),
      route: '/(tabs)/journal' as const,
      gradient: ['#F9F5F1', '#EDE8E3', '#E8E3E0'] as const,
    },
    {
      id: 'heal' as const,
      emoji: '🔮',
      title: t('home.journeyActions.reflect.title'),
      label: t('home.journeyActions.reflect.label'),
      route: '/(tabs)/tarot' as const,
      gradient: ['#D4C5E8', '#B8E5E8'] as const,
    },
    {
      id: 'reflect' as const,
      emoji: '💝',
      title: t('home.journeyActions.gratitude.title'),
      label: t('home.journeyActions.gratitude.label'),
      route: '/(tabs)/gratitude' as const,
      gradient: ['#F9F5F1', '#FFEAE2'] as const,
    },
  ];

  const handleActionPress = (action: (typeof journeyActions)[number]) => {
    markComplete(action.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(action.route);
  };

  return (
    <GradientScreen colors={Gradients.home}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Greeting */}
        <Text style={[s.greeting, { color: colors.textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        {/* Affirmation card with breathing ✨ */}
        <HealingCard variant="elevated" style={s.affirmationCard}>
          <Animated.Text
            style={[s.affirmationEmoji, { transform: [{ scale: breatheAnim }] }]}
          >
            ✨
          </Animated.Text>
          <LoraText style={[s.affirmationText, { color: colors.textPrimary }]}>
            {t('home.affirmation')}
          </LoraText>
        </HealingCard>

        {/* Section header */}
        <View style={s.headerBlock}>
          <LoraText weight="600" style={[s.sectionTitle, { color: colors.textPrimary }]}>
            {t('home.todayJourneyTitle')}
          </LoraText>
          <Text style={[s.sectionSubtitle, { color: colors.textMuted }]}>
            {t('home.todayJourneySubtitle')}
          </Text>
        </View>

        {/* Journey action cards with completion badges */}
        <View style={s.actionsWrap}>
          {journeyActions.map((action) => {
            const done = completedSteps[action.id];
            return (
              <HealingCard
                key={action.id}
                variant="elevated"
                onPress={() => handleActionPress(action)}
                accessibilityLabel={action.title}
                style={[s.actionCard, { backgroundColor: action.gradient[0] }]}
              >
                <View style={s.actionRow}>
                  <View style={s.actionLead}>
                    <View style={[s.emojiWrap, { backgroundColor: 'rgba(255,255,255,0.55)' }]}>
                      <Text style={s.emojiText}>{action.emoji}</Text>
                    </View>
                    <View style={s.textWrap}>
                      <Text style={[s.actionTitle, { color: colors.textPrimary }]}>{action.title}</Text>
                      <Text style={[s.actionLabel, { color: colors.textMuted }]}>{action.label}</Text>
                    </View>
                  </View>
                  {done ? (
                    <CheckCircle size={20} color="#10B981" />
                  ) : (
                    <ArrowRight size={20} color={colors.textMuted} />
                  )}
                </View>
                {done && (
                  <Text style={[s.doneLabel, { color: '#10B981' }]}>{t('home.done')}</Text>
                )}
              </HealingCard>
            );
          })}
        </View>

        {/* Feedback card */}
        <HealingCard
          variant="elevated"
          onPress={() => feedbackApi.submit({ type: 'general', message: '', context: { screen: 'home' } })}
          style={s.feedbackCard}
        >
          <View style={s.feedbackRow}>
            <MessageCircle size={20} color={colors.accent} />
            <View style={s.feedbackText}>
              <LoraText weight="600" style={[s.feedbackTitle, { color: colors.textPrimary }]}>
                {t('home.feedbackTitle')}
              </LoraText>
              <Text style={[s.feedbackSubtitle, { color: colors.textMuted }]}>
                {t('home.feedbackSubtitle')}
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </View>
        </HealingCard>

      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120, gap: 16 },
  greeting: { fontSize: 14, marginBottom: 4 },
  affirmationCard: { alignItems: 'center', gap: 8, padding: 24 },
  affirmationEmoji: { fontSize: 28 },
  affirmationText: { fontSize: 16, lineHeight: 26, textAlign: 'center', color: '#4A4A4A' },
  headerBlock: { gap: 4 },
  sectionTitle: { fontSize: 20 },
  sectionSubtitle: { fontSize: 14, lineHeight: 20 },
  actionsWrap: { gap: 12 },
  actionCard: { borderColor: 'rgba(255,255,255,0.45)' },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionLead: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  emojiWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emojiText: { fontSize: 22 },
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
