import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';

const SAMPLE_ARTICLE_ID = 'sample-healing-guide';

export default function ArticlesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={t('articles.title')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.stack}>
          <HealingCard style={s.card}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('articles.eyebrow')}</Text>
            <Text style={[s.title, { color: colors.textPrimary }]}>{t('articles.title')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.summary')}</Text>
          </HealingCard>

          <HealingCard
            variant="elevated"
            style={s.card}
            onPress={() => router.push(`/articles/${SAMPLE_ARTICLE_ID}`)}
            accessibilityLabel={t('articles.openFeatured')}
          >
            <Text style={[s.featureTitle, { color: colors.textPrimary }]}>{t('articles.featuredTitle')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.featuredSummary')}</Text>
            <Text style={[s.linkLabel, { color: colors.accent }]}>{t('articles.openFeatured')}</Text>
          </HealingCard>
        </View>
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
  stack: {
    gap: 16,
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
  featureTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});