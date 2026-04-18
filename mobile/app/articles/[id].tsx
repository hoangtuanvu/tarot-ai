import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';

export default function ArticleDetailScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const articleId = Array.isArray(id) ? id[0] : id ?? 'preview';

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={t('articles.detailTitle')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <HealingCard variant="elevated" style={s.card}>
          <Text style={[s.title, { color: colors.textPrimary }]}>{t('articles.detailTitle')}</Text>
          <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.detailSummary')}</Text>
          <Text style={[s.slug, { color: colors.textMuted }]}>{t('articles.slugLabel', { id: articleId })}</Text>
        </HealingCard>

        <TouchableOpacity
          style={[s.linkButton, { borderColor: colors.border, backgroundColor: colors.cardBg }]}
          onPress={() => router.replace('/articles')}
          activeOpacity={0.8}
        >
          <Text style={[s.linkLabel, { color: colors.accent }]}>{t('articles.backToList')}</Text>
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
  title: {
    fontSize: 24,
    fontWeight: '700',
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
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
});