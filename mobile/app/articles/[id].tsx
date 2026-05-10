import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { MarkdownText } from '../../components/MarkdownText';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { getArticleBySlug, type MobileArticleSummary } from '../../services/articlesPublicApi';
import { resolveAssetUrl } from '../../utils/resolveAssetUrl';
import { analytics } from '../../services/analytics';

const DETAIL_TRANSLATION_PREFIX: Record<string, string> = {
  'daily-grounding': 'articles.placeholders.dailyGrounding',
  'gentle-boundaries': 'articles.placeholders.gentleBoundaries',
  'releasing-overwhelm': 'articles.placeholders.releasingOverwhelm',
};

export default function ArticleDetailScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const articleId = Array.isArray(id) ? id[0] : id ?? 'preview';
  const translationPrefix = DETAIL_TRANSLATION_PREFIX[articleId];
  const lang = useMemo(() => (i18n.language?.startsWith('en') ? 'en' : 'vi') as 'vi' | 'en', [i18n.language]);
  const [article, setArticle] = useState<MobileArticleSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const fetchArticle = useCallback(async () => {
    setLoading(true);
    setHasError(false);
    try {
      const data = await getArticleBySlug(articleId, lang);
      setArticle(data);
      if (data) {
        analytics.articleViewed(articleId, data.title);
      }
    } catch {
      setArticle(null);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  }, [articleId, lang]);

  useEffect(() => {
    fetchArticle();
  }, [fetchArticle]);

  const title = article?.title || (translationPrefix
    ? t(`${translationPrefix}.title`)
    : t('articles.fallbackTitle'));
  const summary = article?.excerpt || (translationPrefix
    ? t(`${translationPrefix}.summary`)
    : t('articles.fallbackSummary'));
  const body = article?.content || (translationPrefix
    ? t(`${translationPrefix}.body`)
    : t('articles.fallbackBody'));

  const formattedDate = useMemo(() => {
    if (!article?.published_at) return null;
    const date = new Date(article.published_at);
    if (Number.isNaN(date.getTime())) return null;

    try {
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      return date.toISOString().slice(0, 10);
    }
  }, [article?.published_at, lang]);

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
        {loading ? (
          <HealingCard variant="elevated" style={s.card}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[s.summary, { color: colors.textPrimary }]}>{t('articles.loadingTitle')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.loadingBody')}</Text>
          </HealingCard>
        ) : null}

        {hasError && !translationPrefix ? (
          <HealingCard variant="elevated" style={s.card}>
            <Text style={[s.title, { color: colors.textPrimary }]}>{t('articles.detailLoadError')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('articles.detailLoadErrorBody')}</Text>
            <HealingButton title={t('articles.retryLoadDetail')} variant="outline" onPress={fetchArticle} />
          </HealingCard>
        ) : null}

        {!hasError || Boolean(translationPrefix) ? (
          <>
        <HealingCard variant="elevated" style={s.card}>
          {article?.cover_image_url ? (
            <Image
              source={{ uri: resolveAssetUrl(article.cover_image_url) }}
              style={s.coverImage}
              resizeMode="cover"
              accessibilityLabel={title}
            />
          ) : null}
          <Text style={[s.summary, { color: colors.textSecondary }]}>{summary}</Text>

          <View style={s.metaRow}>
            {typeof article?.read_time_minutes === 'number' ? (
              <Text style={[s.slug, { color: colors.textMuted }]}> 
                {t('articles.readTimeMinutes', { count: article.read_time_minutes })}
              </Text>
            ) : null}
            {formattedDate ? <Text style={[s.slug, { color: colors.textMuted }]}>{formattedDate}</Text> : null}
          </View>
        </HealingCard>

        <HealingCard style={s.card}>
          <MarkdownText
            content={body}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </HealingCard>
          </>
        ) : null}

        <View style={s.buttonRow}>
          <HealingButton title={t('articles.backToList')} variant="outline" onPress={onBack} />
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
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  slug: {
    fontSize: 14,
    fontWeight: '600',
  },
  coverImage: {
    width: '100%',
    height: 188,
    borderRadius: 14,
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