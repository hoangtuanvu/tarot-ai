import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { listArticles, listArticleCategories } from '../../services/articlesPublicApi';
import { analytics } from '../../services/analytics';
import { resolveAssetUrl } from '../../utils/resolveAssetUrl';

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

type ArticleItem = {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  coverImageUrl?: string;
  readTimeMinutes?: number;
  publishedAt?: string;
  isFeatured: boolean;
};

export default function ArticlesScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [remoteArticles, setRemoteArticles] = useState<ArticleItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const lang = useMemo(() => (i18n.language?.startsWith('en') ? 'en' : 'vi') as 'vi' | 'en', [i18n.language]);

  const mapFallbackArticles = useCallback(
    (): ArticleItem[] =>
      PLACEHOLDER_ARTICLES.map((article) => ({
        id: article.id,
        eyebrow: t(article.eyebrowKey),
        title: t(article.titleKey),
        summary: t(article.summaryKey),
        isFeatured: false,
        coverImageUrl: undefined,
        readTimeMinutes: undefined,
        publishedAt: undefined,
      })),
    [t],
  );

  const fetchCategories = useCallback(async () => {
    try {
      const data = await listArticleCategories();
      setCategories(data);
    } catch {
      setCategories([]);
    }
  }, []);

  const fetchArticles = useCallback(async () => {
    setStatus('loading');
    setRemoteArticles([]); // clear stale content so old articles don't show during reload
    try {
      const data = await listArticles({
        lang,
        limit: 30,
        category: selectedCategory ?? undefined,
      });
      const mapped = (data.items || []).map((item) => ({
        id: item.slug,
        eyebrow: item.category || 'general',
        title: item.title,
        summary: item.excerpt,
        coverImageUrl: resolveAssetUrl(item.cover_image_url),
        readTimeMinutes: item.read_time_minutes,
        publishedAt: item.published_at,
        isFeatured: item.is_featured,
      }));
      setRemoteArticles(mapped);
      setStatus('success');
    } catch {
      setRemoteArticles([]);
      setStatus('error');
    }
  }, [lang, selectedCategory]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const formatPublishedAt = (iso?: string) => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    try {
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      return date.toISOString().slice(0, 10);
    }
  };

  const getCategoryLabel = (key: string) => {
    const mapped = t(`articles.categories.${key}`, { defaultValue: '' });
    return mapped || key;
  };

  const loadingCards = [0, 1, 2];
  const featuredArticles = remoteArticles.filter((article) => article.isFeatured);
  const visibleArticles = remoteArticles.length > 0 ? remoteArticles : mapFallbackArticles();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('articles.title')} />

      {/* ── Category filter chips ─────────────────────────── */}
      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[s.chipScroll, { borderBottomColor: colors.accentSubtle }]}
          contentContainerStyle={s.chipRow}
        >
          <Pressable
            key="all"
            style={[
              s.chip,
              {
                backgroundColor: selectedCategory === null ? colors.accent : colors.accentSubtle,
                borderColor: selectedCategory === null ? colors.accent : colors.accentLight,
              },
            ]}
            onPress={() => { setSelectedCategory(null); analytics.articleCategoryFiltered(null); }}
            accessibilityRole="button"
            accessibilityState={{ selected: selectedCategory === null }}
          >
            <Text
              style={[
                s.chipText,
                { color: selectedCategory === null ? '#fff' : colors.textSecondary },
              ]}
            >
              {t('articles.filterAll')}
            </Text>
          </Pressable>

          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                style={[
                  s.chip,
                  {
                    backgroundColor: isActive ? colors.accent : colors.accentSubtle,
                    borderColor: isActive ? colors.accent : colors.accentLight,
                  },
                ]}
                onPress={() => { setSelectedCategory(isActive ? null : cat); analytics.articleCategoryFiltered(isActive ? null : cat); }}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
              >
                <Text style={[s.chipText, { color: isActive ? '#fff' : colors.textSecondary }]}>
                  {getCategoryLabel(cat)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.stack}>
          {status === 'loading' ? (
            <>
              <HealingCard variant="elevated" style={s.statusCard}>
                <ActivityIndicator color={colors.accent} />
                <Text style={[s.statusTitle, { color: colors.textPrimary }]}>{t('articles.loadingTitle')}</Text>
                <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.loadingBody')}</Text>
              </HealingCard>

              {loadingCards.map((card) => (
                <HealingCard key={`loading-${card}`} variant="elevated" style={s.card}>
                  <View style={[s.skeletonTag, { backgroundColor: colors.accentLight }]} />
                  <View style={[s.skeletonTitle, { backgroundColor: colors.accentLight }]} />
                  <View style={[s.skeletonBody, { backgroundColor: colors.accentSubtle }]} />
                  <View style={[s.skeletonBodyShort, { backgroundColor: colors.accentSubtle }]} />
                </HealingCard>
              ))}
            </>
          ) : null}

          {status === 'error' ? (
            <HealingCard variant="elevated" style={s.statusCard}>
              <Text style={[s.statusTitle, { color: colors.textPrimary }]}>{t('articles.loadErrorTitle')}</Text>
              <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.loadErrorBody')}</Text>
              <HealingButton title={t('articles.retryLoadList')} variant="outline" onPress={fetchArticles} />
            </HealingCard>
          ) : null}

          {status === 'success' && remoteArticles.length === 0 ? (
            <HealingCard variant="elevated" style={s.statusCard}>
              <Text style={[s.statusTitle, { color: colors.textPrimary }]}>
                {selectedCategory
                  ? t('articles.emptyCategoryTitle', { defaultValue: t('articles.emptyTitle') })
                  : t('articles.emptyTitle')}
              </Text>
              <Text style={[s.body, { color: colors.textSecondary }]}>
                {selectedCategory
                  ? t('articles.emptyCategoryBody', {
                    category: getCategoryLabel(selectedCategory),
                    defaultValue: t('articles.emptyBody'),
                  })
                  : t('articles.emptyBody')}
              </Text>
              {selectedCategory ? (
                <HealingButton
                  title={t('articles.filterAll')}
                  variant="outline"
                  onPress={() => setSelectedCategory(null)}
                />
              ) : (
                <HealingButton title={t('articles.retryLoadList')} variant="outline" onPress={fetchArticles} />
              )}
            </HealingCard>
          ) : null}

          {featuredArticles.length > 0 ? (
            <Text style={[s.sectionLabel, { color: colors.textMuted }]}>{t('articles.featuredSection')}</Text>
          ) : null}

          {(status === 'error' ? visibleArticles : remoteArticles).map((article) => {
            const publishedAt = formatPublishedAt(article.publishedAt);
            const displayEyebrow =
              article.eyebrow === 'general'
                ? t('articles.uncategorized')
                : getCategoryLabel(article.eyebrow);

            return (
              <HealingCard
                key={article.id}
                variant="elevated"
                style={s.card}
                onPress={() => { router.push(`/articles/${article.id}`); analytics.articleViewed(article.id, article.title); }}
                accessibilityLabel={t('articles.openArticle', { title: article.title })}
              >
                {article.coverImageUrl ? (
                  <Image
                    source={{ uri: article.coverImageUrl }}
                    style={s.coverImage}
                    resizeMode="cover"
                    accessibilityLabel={article.title}
                  />
                ) : null}

                <Text style={[s.itemEyebrow, { color: colors.accent }]}>{displayEyebrow}</Text>
                <Text style={[s.featureTitle, { color: colors.textPrimary }]}>{article.title}</Text>
                <Text style={[s.body, { color: colors.textSecondary }]} numberOfLines={3}>
                  {article.summary}
                </Text>

                <View style={s.metaRow}>
                  {typeof article.readTimeMinutes === 'number' ? (
                    <Text style={[s.metaText, { color: colors.textMuted }]}>
                      {t('articles.readTimeMinutes', { count: article.readTimeMinutes })}
                    </Text>
                  ) : null}
                  {publishedAt ? <Text style={[s.metaText, { color: colors.textMuted }]}>{publishedAt}</Text> : null}
                </View>
              </HealingCard>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  chipScroll: {
    flexShrink: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  stack: {
    gap: 16,
  },
  card: {
    gap: 12,
  },
  statusCard: {
    gap: 10,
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
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  coverImage: {
    width: '100%',
    height: 164,
    borderRadius: 14,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  skeletonTag: {
    width: 110,
    height: 18,
    borderRadius: 999,
  },
  skeletonTitle: {
    width: '88%',
    height: 24,
    borderRadius: 8,
  },
  skeletonBody: {
    width: '100%',
    height: 14,
    borderRadius: 8,
  },
  skeletonBodyShort: {
    width: '72%',
    height: 14,
    borderRadius: 8,
  },
});