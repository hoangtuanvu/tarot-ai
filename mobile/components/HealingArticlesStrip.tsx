import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

type ArticlePreview = {
  id: 'daily-grounding' | 'gentle-boundaries' | 'releasing-overwhelm';
  eyebrowKey: string;
  titleKey: string;
  color: string;
};

const ARTICLE_PREVIEWS: ArticlePreview[] = [
  {
    id: 'daily-grounding',
    eyebrowKey: 'articles.placeholders.dailyGrounding.eyebrow',
    titleKey: 'articles.placeholders.dailyGrounding.title',
    color: '#C9E5E9',
  },
  {
    id: 'gentle-boundaries',
    eyebrowKey: 'articles.placeholders.gentleBoundaries.eyebrow',
    titleKey: 'articles.placeholders.gentleBoundaries.title',
    color: '#FBE7D5',
  },
  {
    id: 'releasing-overwhelm',
    eyebrowKey: 'articles.placeholders.releasingOverwhelm.eyebrow',
    titleKey: 'articles.placeholders.releasingOverwhelm.title',
    color: '#E6DFEF',
  },
];

interface HealingArticlesStripProps {
  onPress: (articleId: ArticlePreview['id']) => void;
}

export function HealingArticlesStrip({ onPress }: HealingArticlesStripProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View style={s.container} testID="articles-strip">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {ARTICLE_PREVIEWS.map((article) => (
          <TouchableOpacity
            key={article.id}
            style={[
              s.card,
              {
                backgroundColor: article.color,
                borderColor: colors.surfaceBorderSoft,
              },
            ]}
            onPress={() => onPress(article.id)}
            activeOpacity={0.85}
            testID="article-item"
          >
            <View style={[s.tagPill, { backgroundColor: colors.surfaceStrong }]}>
              <Text style={[s.tagText, { color: colors.textMuted }]} numberOfLines={1}>
                {t(article.eyebrowKey)}
              </Text>
            </View>
            <Text style={[s.title, { color: colors.textPrimary }]} numberOfLines={3}>
              {t(article.titleKey)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginHorizontal: -Spacing.xl,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  card: {
    width: 172,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  tagPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  tagText: {
    fontSize: FontSizes.caption,
    fontWeight: '600',
  },
  title: {
    fontSize: FontSizes.body,
    lineHeight: 20,
    fontWeight: '700',
  },
});