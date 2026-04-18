import React from 'react';
import TestRenderer from 'react-test-renderer';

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
    },
  }),
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => <>{title}</>,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');

    return <View>{children}</View>;
  },
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useLocalSearchParams: () => ({ id: 'sample-healing-guide' }),
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(() => ({
    data: null,
    isLoading: false,
    isError: false,
    error: null,
    refetch: jest.fn(),
  })),
  useMutation: jest.fn(() => ({
    mutate: jest.fn(),
    isPending: false,
    isError: false,
    error: null,
  })),
  useQueryClient: jest.fn(() => ({
    invalidateQueries: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('../../services/api', () => ({
  numerologyApi: {
    getProfile: jest.fn(),
    createProfile: jest.fn(),
    getDailyReading: jest.fn(),
  },
}));

describe('registered route placeholders', () => {
  it('loads every stack route backed by a placeholder screen', () => {
    const NumerologyScreen = require('../numerology/index').default;
    const ArticlesScreen = require('../articles/index').default;
    const ArticleDetailScreen = require('../articles/[id]').default;

    expect(() => TestRenderer.create(<NumerologyScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<ArticlesScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<ArticleDetailScreen />)).not.toThrow();
  });
});