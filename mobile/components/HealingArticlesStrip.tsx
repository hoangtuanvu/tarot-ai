import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';
import { listArticles } from '../services/articlesPublicApi';

type ArticlePreview = {
  id: 'daily-grounding' | 'gentle-boundaries' | 'releasing-overwhelm';
  eyebrowKey: string;
  titleKey: string;
  color: string;
  imageUrl: string;
};

const ARTICLE_PREVIEWS: ArticlePreview[] = [
  {
    id: 'daily-grounding',
    eyebrowKey: 'articles.placeholders.dailyGrounding.eyebrow',
    titleKey: 'articles.placeholders.dailyGrounding.title',
    color: '#C9E5E9',
    imageUrl: 'https://picsum.photos/seed/daily-grounding/320/200',
  },
  {
    id: 'gentle-boundaries',
    eyebrowKey: 'articles.placeholders.gentleBoundaries.eyebrow',
    titleKey: 'articles.placeholders.gentleBoundaries.title',
    color: '#FBE7D5',
    imageUrl: 'https://picsum.photos/seed/gentle-boundaries/320/200',
  },
  {
    id: 'releasing-overwhelm',
    eyebrowKey: 'articles.placeholders.releasingOverwhelm.eyebrow',
    titleKey: 'articles.placeholders.releasingOverwhelm.title',
    color: '#E6DFEF',
    imageUrl: 'https://picsum.photos/seed/releasing-overwhelm/320/200',
  },
];

interface HealingArticlesStripProps {
  onPress: (articleId: string) => void;
}

type RemotePreview = {
  id: string;
  title: string;
  eyebrow: string;
  color: string;
  imageUrl: string;
};

export function HealingArticlesStrip({ onPress }: HealingArticlesStripProps) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const [remoteItems, setRemoteItems] = useState<RemotePreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      setIsLoading(true);
      try {
        const lang = (i18n.language?.startsWith('en') ? 'en' : 'vi') as 'vi' | 'en';
        const featuredData = await listArticles({ lang, featured: true, limit: 10 });
        const candidates = featuredData.items.length > 0
          ? featuredData.items
          : (await listArticles({ lang, limit: 10 })).items;

        const mapped = (candidates || []).slice(0, 10).map((item, index) => ({
          id: item.slug,
          title: item.title,
          eyebrow: item.category,
          color: ['#C9E5E9', '#FBE7D5', '#E6DFEF'][index % 3],
          imageUrl: item.cover_image_url || `https://picsum.photos/seed/${item.slug}/320/200`,
        }));
        if (mapped.length > 0) {
          setRemoteItems(mapped);
        }
      } catch {
        // Keep fallback placeholders when API is unavailable.
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeatured();
  }, [i18n.language]);

  const visibleItems = remoteItems.length > 0
    ? remoteItems
    : ARTICLE_PREVIEWS.map((article) => ({
      id: article.id,
      title: t(article.titleKey),
      eyebrow: t(article.eyebrowKey),
      color: article.color,
      imageUrl: article.imageUrl,
    }));

  return (
    <View style={s.container} testID="articles-strip">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {visibleItems.map((article) => (
          <TouchableOpacity
            key={article.id}
            style={[
              s.card,
              {
                backgroundColor: isDark ? colors.cardBg : article.color,
                borderColor: isDark ? colors.border : colors.surfaceBorderSoft,
              },
            ]}
            onPress={() => onPress(article.id)}
            activeOpacity={0.85}
            testID="article-item"
          >
            <Image
              source={{ uri: article.imageUrl }}
              style={s.thumbnail}
              resizeMode="cover"
              accessibilityLabel={article.title}
              testID="article-thumbnail"
            />
            <View style={[s.tagPill, { backgroundColor: colors.surfaceStrong }]}>
              <Text style={[s.tagText, { color: colors.textMuted }]} numberOfLines={1}>
                {article.eyebrow}
              </Text>
            </View>
            <Text style={[s.title, { color: colors.textPrimary }]} numberOfLines={3}>
              {article.title}
            </Text>
          </TouchableOpacity>
        ))}

        {isLoading ? (
          <View style={[s.loadingCard, { borderColor: colors.surfaceBorderSoft, backgroundColor: colors.surfaceStrong }]}>
            <Text style={[s.loadingText, { color: colors.textMuted }]}>{t('articles.loadingTitle')}</Text>
          </View>
        ) : null}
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
  thumbnail: {
    width: '100%',
    height: 92,
    borderRadius: Radius.md,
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
  loadingCard: {
    width: 172,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '600',
  },
});