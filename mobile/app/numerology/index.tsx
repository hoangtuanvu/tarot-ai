import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';

export default function NumerologyScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={t('numerology.title')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <HealingCard variant="elevated" style={s.card}>
          <Text style={[s.eyebrow, { color: colors.accent }]}>{t('numerology.eyebrow')}</Text>
          <Text style={[s.title, { color: colors.textPrimary }]}>{t('numerology.title')}</Text>
          <Text style={[s.body, { color: colors.textSecondary }]}>{t('numerology.summary')}</Text>
        </HealingCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});