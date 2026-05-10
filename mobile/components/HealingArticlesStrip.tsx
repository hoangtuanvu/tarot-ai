import React, { useMemo } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { resolveAssetUrl } from '../utils/resolveAssetUrl';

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
  isFeatured: boolean;
  isNew: boolean;
};

export function HealingArticlesStrip({ onPress }: HealingArticlesStripProps) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();

  const lang = (i18n.language?.startsWith('en') ? 'en' : 'vi') as 'vi' | 'en';

  // React Query handles caching, deduplication, and language-scoped cache
  // automatically. Previously this used `useState + useEffect` which refetched
  // on every mount/language change and caused a visible flicker.
  const articlesQuery = useQuery<RemotePreview[]>({
    queryKey: ['articles-strip', lang],
    queryFn: async () => {
      const data = await listArticles({ lang, limit: 12 });
      const now = Date.now();
      const NEW_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

      const mapped = (data.items || []).map((item, index) => {
        const publishedMs = item.published_at
          ? new Date(item.published_at).getTime()
          : 0;
        return {
          id: item.slug,
          title: item.title,
          eyebrow: item.category,
          color: ['#C9E5E9', '#FBE7D5', '#E6DFEF', '#D4F0E0', '#F0E4D4'][index % 5],
          imageUrl:
            resolveAssetUrl(item.cover_image_url) ||
            `https://picsum.photos/seed/${item.slug}/320/200`,
          isFeatured: item.is_featured,
          isNew: publishedMs > 0 && now - publishedMs < NEW_THRESHOLD_MS,
        };
      });

      // Featured articles first, then newest
      return [
        ...mapped.filter((a) => a.isFeatured),
        ...mapped.filter((a) => !a.isFeatured),
      ];
    },
    // Articles are public content that updates rarely; 5-min freshness avoids
    // refetches on tab focus while still picking up new posts within minutes.
    staleTime: 5 * 60 * 1000,
    // Cache for 30 minutes across mounts so navigating away and back doesn't
    // hit the network again.
    gcTime: 30 * 60 * 1000,
    retry: 1,
  });

  const remoteItems = articlesQuery.data ?? [];
  const isLoading = articlesQuery.isLoading;

  const visibleItems = useMemo(
    () =>
      remoteItems.length > 0
        ? remoteItems
        : ARTICLE_PREVIEWS.map((article) => ({
            id: article.id,
            title: t(article.titleKey),
            eyebrow: t(article.eyebrowKey),
            color: article.color,
            imageUrl: article.imageUrl,
            isFeatured: false,
            isNew: false,
          })),
    [remoteItems, t],
  );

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
            <View style={s.thumbnailWrap}>
              <Image
                source={{ uri: article.imageUrl }}
                style={s.thumbnail}
                resizeMode="cover"
                accessibilityLabel={article.title}
                testID="article-thumbnail"
              />
              {article.isNew ? (
                <View style={s.newBadge}>
                  <Text style={s.newBadgeText}>MỚI</Text>
                </View>
              ) : null}
              {article.isFeatured && !article.isNew ? (
                <View style={[s.newBadge, s.featuredBadge]}>
                  <Text style={s.newBadgeText}>★</Text>
                </View>
              ) : null}
            </View>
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
  thumbnailWrap: {
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: 92,
    borderRadius: Radius.md,
  },
  newBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  featuredBadge: {
    backgroundColor: '#D97706',
  },
  newBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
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