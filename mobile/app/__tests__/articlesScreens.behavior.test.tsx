import React from 'react';
import TestRenderer from 'react-test-renderer';

import type { MobileArticleListResponse, MobileArticleSummary } from '../../services/articlesPublicApi';

const mockListArticles = jest.fn<Promise<MobileArticleListResponse>, []>();
const mockGetArticleBySlug = jest.fn<Promise<MobileArticleSummary>, []>();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === 'articles.slugLabel' && options?.id) {
        return `Article id: ${String(options.id)}`;
      }
      return key;
    },
    i18n: {
      language: 'en',
    },
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      bg: '#f9f5f1',
      cardBg: '#ffffff',
      border: '#e8e0d8',
      textPrimary: '#4a4a4a',
      textSecondary: '#6a5f56',
      textMuted: '#746a61',
      accent: '#7c3aed',
      accentLight: 'rgba(124, 58, 237, 0.14)',
      surfaceBorderSoft: 'rgba(74,74,74,0.08)',
      surfaceStrong: 'rgba(255,255,255,0.92)',
    },
    gradients: {
      home: ['#F9F5F1', '#FBE7D5'],
      journal: ['#F9F5F1', '#EDE8E3'],
      tarot: ['#F5F0FF', '#EBF6FF'],
      gratitude: ['#FFF0F8', '#F5EDFF', '#EBF6FF'],
      profile: ['#F9F5F1', '#EDE8E3'],
    },
  }),
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => <>{title}</>,
}));

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    LinearGradient: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: () => ({ id: 'missing-article' }),
}));

jest.mock('../../services/articlesPublicApi', () => ({
  listArticles: (...args: unknown[]) =>
    (mockListArticles as (...a: unknown[]) => unknown)(...args),
  getArticleBySlug: (...args: unknown[]) =>
    (mockGetArticleBySlug as (...a: unknown[]) => unknown)(...args),
}));

describe('articles screens behavior', () => {
  beforeEach(() => {
    mockListArticles.mockReset();
    mockGetArticleBySlug.mockReset();
  });

  it('shows empty state when articles API returns no records', async () => {
    mockListArticles.mockResolvedValue({
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
    });

    const ArticlesScreen = require('../articles/index').default;
    let renderer: TestRenderer.ReactTestRenderer;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ArticlesScreen />);
      await Promise.resolve();
      await Promise.resolve();
    });

    const output = JSON.stringify(renderer!.toJSON());
    expect(output).toContain('articles.emptyTitle');
    expect(output).toContain('articles.emptyBody');
  });

  it('shows retry state when article detail API fails', async () => {
    mockGetArticleBySlug.mockRejectedValue(new Error('network down'));

    const ArticleDetailScreen = require('../articles/[id]').default;
    let renderer: TestRenderer.ReactTestRenderer;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ArticleDetailScreen />);
      await Promise.resolve();
      await Promise.resolve();
    });

    const output = JSON.stringify(renderer!.toJSON());
    expect(output).toContain('articles.detailLoadError');
    expect(output).toContain('articles.retryLoadDetail');
  });

  it('renders markdown content without raw heading markers', async () => {
    mockGetArticleBySlug.mockResolvedValue({
      id: 1,
      slug: 'missing-article',
      category: 'healing',
      cover_image_url: undefined,
      title: 'Markdown title',
      excerpt: 'Markdown excerpt',
      content: '## Healing Heading\n\n- Item one\n- Item two\n\n> Calm quote',
      read_time_minutes: 7,
      is_featured: false,
      published_at: '2026-04-19T00:00:00Z',
      created_at: '2026-04-19T00:00:00Z',
      updated_at: '2026-04-19T00:00:00Z',
    });

    const ArticleDetailScreen = require('../articles/[id]').default;
    let renderer: TestRenderer.ReactTestRenderer;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ArticleDetailScreen />);
      await Promise.resolve();
      await Promise.resolve();
    });

    const output = JSON.stringify(renderer!.toJSON());
    expect(output).toContain('Healing Heading');
    expect(output).not.toContain('## Healing Heading');
  });
});
