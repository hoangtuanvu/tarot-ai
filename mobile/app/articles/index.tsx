import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { listArticles } from '../../services/articlesPublicApi';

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
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [remoteArticles, setRemoteArticles] = useState<Array<{
    id: string;
    eyebrow: string;
    title: string;
    summary: string;
    coverImageUrl?: string;
    readTimeMinutes?: number;
    publishedAt?: string;
    isFeatured: boolean;
  }>>([]);

  const lang = useMemo(() => (i18n.language?.startsWith('en') ? 'en' : 'vi') as 'vi' | 'en', [i18n.language]);

  const mapFallbackArticles = useCallback(
    () =>
      PLACEHOLDER_ARTICLES.map((article) => ({
        id: article.id,
        eyebrow: t(article.eyebrowKey),
        title: t(article.titleKey),
        summary: t(article.summaryKey),
        isFeatured: false,
      })),
    [t],
  );

  const fetchArticles = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await listArticles({ lang, limit: 30 });
      const mapped = (data.items || []).map((item) => ({
        id: item.slug,
        eyebrow: item.category || 'general',
        title: item.title,
        summary: item.excerpt,
        coverImageUrl: item.cover_image_url,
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
  }, [lang]);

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

  const loadingCards = [0, 1, 2];
  const featuredArticles = remoteArticles.filter((article) => article.isFeatured);
  const visibleArticles = remoteArticles.length > 0 ? remoteArticles : mapFallbackArticles();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('articles.title')} />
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
              <Text style={[s.statusTitle, { color: colors.textPrimary }]}>{t('articles.emptyTitle')}</Text>
              <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.emptyBody')}</Text>
              <HealingButton title={t('articles.retryLoadList')} variant="outline" onPress={fetchArticles} />
            </HealingCard>
          ) : null}

          {featuredArticles.length > 0 ? (
            <Text style={[s.sectionLabel, { color: colors.textMuted }]}>{t('articles.featuredSection')}</Text>
          ) : null}

          {(status === 'error' ? visibleArticles : remoteArticles).map((article) => {
            const publishedAt = formatPublishedAt(article.publishedAt);
            const displayEyebrow = article.eyebrow === 'general' ? t('articles.uncategorized') : article.eyebrow;

            return (
              <HealingCard
                key={article.id}
                variant="elevated"
                style={s.card}
                onPress={() => router.push(`/articles/${article.id}`)}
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