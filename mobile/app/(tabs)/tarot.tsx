import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Sparkles, Star, Sun } from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';

const SPREADS = [
  { key: 'single', icon: Star, route: '/tarot/reading?spread=single' },
  { key: 'threeCard', icon: Sparkles, route: '/tarot/reading?spread=three_card' },
  { key: 'daily', icon: Sun, route: '/tarot/reading?spread=daily' },
] as const;

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.accent }]}>{t('tarot.spreadEyebrow')}</Text>
        <SectionHeader title={t('tarot.title')} style={s.header} />
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('tarot.chooseSpread')}</Text>

        {SPREADS.map(({ key, icon: Icon, route }) => (
          <HealingCard
            key={key}
            variant="elevated"
            style={s.spreadCard}
            onPress={() => router.push(route as any)}
            accessibilityLabel={t(`tarot.${key}`)}
          >
            <View style={[s.iconWrap, { backgroundColor: colors.accentLight }]}>
              <Icon size={28} color={colors.accent} strokeWidth={1.5} />
            </View>
            <View style={s.spreadInfo}>
              <Text style={[s.spreadTitle, { color: colors.textPrimary }]}>
                {t(`tarot.${key}`)}
              </Text>
              <Text style={[s.spreadDesc, { color: colors.textMuted }]}>
                {t(`tarot.${key}Desc`)}
              </Text>
            </View>
          </HealingCard>
        ))}
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 10 },
  header: { marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 24 },
  spreadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 16,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spreadInfo: { flex: 1 },
  spreadTitle: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  spreadDesc: { fontSize: 13, lineHeight: 19 },
});
