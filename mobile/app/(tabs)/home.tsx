import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';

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

  return (
    <GradientScreen colors={Gradients.home}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.greeting, { color: colors.textMuted }]}> 
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        <HealingCard variant="elevated" style={s.heroCard}>
          <Text style={[s.eyebrow, { color: colors.accent }]}>{t('home.introEyebrow')}</Text>
          <Text style={[s.heroTitle, { color: colors.textPrimary }]}>{t('home.introTitle')}</Text>
          <Text style={[s.heroBody, { color: colors.textSecondary }]}>{t('home.introBody')}</Text>
        </HealingCard>

        <HealingCard
          variant="elevated"
          style={s.dailyCard}
          onPress={() => router.push('/(tabs)/tarot')}
          accessibilityLabel={t('home.startReading')}
        >
          <View style={s.dailyCardHeader}>
            <View style={[s.iconWrap, { backgroundColor: colors.accentLight }]}>
              <Sparkles size={22} color={colors.accent} />
            </View>
            <SectionHeader title={t('home.dailyReading')} />
          </View>
          <Text style={[s.dailyCardSubtitle, { color: colors.textMuted }]}>{t('home.noReadingYet')}</Text>
          <HealingButton
            title={t('home.startReading')}
            onPress={() => router.push('/(tabs)/tarot')}
            leftSlot={<ArrowRight size={16} color="#FFFFFF" />}
          />
        </HealingCard>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100, gap: 18 },
  greeting: { fontSize: 15, marginBottom: 6 },
  heroCard: { gap: 10 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  heroTitle: { fontSize: 28, fontWeight: '700', lineHeight: 34 },
  heroBody: { fontSize: 15, lineHeight: 22 },
  dailyCard: {
    gap: 18,
  },
  dailyCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyCardSubtitle: { fontSize: 14, lineHeight: 21 },
});
