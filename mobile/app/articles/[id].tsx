import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';

const DETAIL_TRANSLATION_PREFIX: Record<string, string> = {
  'daily-grounding': 'articles.placeholders.dailyGrounding',
  'gentle-boundaries': 'articles.placeholders.gentleBoundaries',
  'releasing-overwhelm': 'articles.placeholders.releasingOverwhelm',
};

export default function ArticleDetailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const articleId = Array.isArray(id) ? id[0] : id ?? 'preview';
  const translationPrefix = DETAIL_TRANSLATION_PREFIX[articleId];

  const title = translationPrefix
    ? t(`${translationPrefix}.title`)
    : t('articles.fallbackTitle');
  const summary = translationPrefix
    ? t(`${translationPrefix}.summary`)
    : t('articles.fallbackSummary');
  const body = translationPrefix
    ? t(`${translationPrefix}.body`)
    : t('articles.fallbackBody');

  const onBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/articles');
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={title} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <HealingCard variant="elevated" style={s.card}>
          <Text style={[s.eyebrow, { color: colors.accent }]}>{t('articles.detailEyebrow')}</Text>
          <Text style={[s.title, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={[s.summary, { color: colors.textSecondary }]}>{summary}</Text>
          <Text style={[s.slug, { color: colors.textMuted }]}>{t('articles.slugLabel', { id: articleId })}</Text>
        </HealingCard>

        <HealingCard style={s.card}>
          <Text style={[s.body, { color: colors.textSecondary }]}>{body}</Text>
        </HealingCard>

        <View style={s.buttonRow}>
          <HealingButton title={t('articles.backToList')} variant="outline" onPress={onBack} />
        </View>

        <TouchableOpacity
          style={[s.linkButton, { borderColor: colors.border, backgroundColor: colors.cardBg }]}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <Text style={[s.linkLabel, { color: colors.accent }]}>{t('articles.readMoreSoon')}</Text>
        </TouchableOpacity>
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
    gap: 16,
  },
  card: {
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  summary: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  slug: {
    fontSize: 14,
    fontWeight: '600',
  },
  linkButton: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonRow: {
    marginTop: 4,
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});