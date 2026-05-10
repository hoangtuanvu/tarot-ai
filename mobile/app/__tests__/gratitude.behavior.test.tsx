import React from 'react';
import { Text, View } from 'react-native';
import TestRenderer from 'react-test-renderer';

const mockHealingButton = jest.fn(
  ({ title }: { title?: string }) => (
    <View testID="healing-button">{title ? <Text>{title}</Text> : null}</View>
  ),
);

const mockUseQuery = jest.fn();
const mockUseMutation = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === 'gratitude.todayCount') {
        return `TODAY_${String(options?.count ?? '')}`;
      }
      return key;
    },
    i18n: {
      language: 'vi',
    },
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      bg: '#f9f5f1',
      cardBg: '#ffffff',
      inputBg: '#f5f0eb',
      subtleBg: '#f8f4ef',
      border: '#e8e0d8',
      borderMed: '#d4c9be',
      textPrimary: '#4a4a4a',
      textSecondary: '#6a5f56',
      textMuted: '#746a61',
      textPlaceholder: '#b0a3c2',
      accent: '#7c3aed',
      accentLight: 'rgba(124, 58, 237, 0.14)',
      error: '#ef4444',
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

jest.mock('../../components/GradientScreen', () => ({
  GradientScreen: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('../../components/HealingButton', () => ({
  HealingButton: (props: { title?: string }) => mockHealingButton(props),
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, null, children);
  },
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
  useQueryClient: () => ({
    invalidateQueries: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('../../services/api', () => ({
  gratitudeApi: {
    list: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

describe('gratitude page behavior', () => {
  beforeEach(() => {
    mockHealingButton.mockClear();
    mockUseQuery.mockReset();
    mockUseMutation.mockReset();
  });

  it('renders web-like landing actions for gratitude flow', () => {
    mockUseQuery.mockReturnValue({
      data: { entries: [], total: 0, today_count: 0 },
      isLoading: false,
      isError: false,
      error: null,
      refetch: jest.fn(),
    });
    mockUseMutation.mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    const GratitudeScreen = require('../(tabs)/gratitude').default;
    TestRenderer.create(<GratitudeScreen />);

    const buttonTitles = mockHealingButton.mock.calls.map((call) => call?.[0]?.title);
    expect(buttonTitles).toContain('gratitude.cta.buttonWithPause');
    expect(buttonTitles).toContain('gratitude.cta.buttonDirect');
  });
});
