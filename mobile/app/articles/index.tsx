import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';

const PLACEHOLDER_ARTICLES = [
  {
    id: 'daily-grounding',
    eyebrowKey: 'articles.placeholders.dailyGrounding.eyebrow',
    titleKey: 'articles.placeholders.dailyGrounding.title',
    summaryKey: 'articles.placeholders.dailyGrounding.summary',
  },
  {
    id: 'gentle-boundaries',
    eyebrowKey: 'articles.placeholders.gentleBoundaries.eyebrow',
    titleKey: 'articles.placeholders.gentleBoundaries.title',
    summaryKey: 'articles.placeholders.gentleBoundaries.summary',
  },
  {
    id: 'releasing-overwhelm',
    eyebrowKey: 'articles.placeholders.releasingOverwhelm.eyebrow',
    titleKey: 'articles.placeholders.releasingOverwhelm.title',
    summaryKey: 'articles.placeholders.releasingOverwhelm.summary',
  },
] as const;

export default function ArticlesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={t('articles.title')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.stack}>
          <HealingCard variant="elevated" style={s.card}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('articles.eyebrow')}</Text>
            <Text style={[s.title, { color: colors.textPrimary }]}>{t('articles.title')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.summary')}</Text>
          </HealingCard>

          {PLACEHOLDER_ARTICLES.map((article) => (
            <HealingCard
              key={article.id}
              variant="elevated"
              style={s.card}
              onPress={() => router.push(`/articles/${article.id}`)}
              accessibilityLabel={t('articles.openArticle', { title: t(article.titleKey) })}
            >
              <Text style={[s.itemEyebrow, { color: colors.accent }]}>{t(article.eyebrowKey)}</Text>
              <Text style={[s.featureTitle, { color: colors.textPrimary }]}>{t(article.titleKey)}</Text>
              <Text style={[s.body, { color: colors.textSecondary }]}>{t(article.summaryKey)}</Text>
              <HealingButton
                title={t('articles.openArticleCta')}
                variant="outline"
                onPress={() => router.push(`/articles/${article.id}`)}
              />
            </HealingCard>
          ))}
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
  itemEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});