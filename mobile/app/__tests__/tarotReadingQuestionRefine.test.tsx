import React from 'react';
import { TextInput } from 'react-native';
import TestRenderer from 'react-test-renderer';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockUseMutation = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === 'tarot.refineQuestionHint' && typeof options?.remaining === 'number') {
        return `${key}:${String(options.remaining)}`;
      }
      return key;
    },
  }),
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: (...args: any[]) => mockUseMutation(...args),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textPrimary: '#4a4a4a',
      textSecondary: '#6a5f56',
      textMuted: '#746a61',
      textPlaceholder: '#b0a3c2',
      border: '#e8e0d8',
      inputBg: '#f5f0eb',
      cardBg: '#ffffff',
      accent: '#7B68A6',
      accentLight: 'rgba(123, 104, 166, 0.14)',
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
  GradientScreen: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => title,
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../components/SectionHeader', () => ({
  SectionHeader: ({ title }: { title: string }) => title,
}));

jest.mock('../../components/HealingButton', () => ({
  HealingButton: ({ title }: { title: string }) => title,
}));

jest.mock('../../services/api', () => ({
  agentApi: {
    suggestSpreads: jest.fn(() => Promise.resolve({ spreads: [] })),
    query: jest.fn(() => Promise.resolve({ cards: [], session_id: 'sess-1' })),
  },
}));

jest.mock('../../constants/theme', () => ({
  Gradients: { tarot: [] },
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({
    question: 'How can I improve my relationship?',
    spread: 'three_card',
  }),
}));

describe('Reading question refinement', () => {
  beforeEach(() => {
    mockUseMutation.mockReset();
    mockUseMutation
      .mockReturnValueOnce({ mutate: jest.fn(), isPending: false })
      .mockReturnValueOnce({ mutate: jest.fn(), isPending: false });
  });

  it('shows editable question input with lightweight edit hint', () => {
    const ReadingScreen = require('../tarot/reading').default;
    const renderer = TestRenderer.create(<ReadingScreen />);

    const inputs = renderer.root.findAllByType(TextInput);
    expect(inputs.length).toBeGreaterThan(0);

    const questionInput = inputs[0];
    expect(questionInput.props.editable).not.toBe(false);
    expect(questionInput.props.maxLength).toBe(220);

    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.refineQuestionLabel');
    expect(output).toContain('tarot.refineQuestionHint');
  });

  it('shows loading feedback while spread suggestions are being generated', () => {
    mockUseMutation.mockReset();
    mockUseMutation
      .mockReturnValueOnce({ mutate: jest.fn(), isPending: true })
      .mockReturnValueOnce({ mutate: jest.fn(), isPending: false });

    const ReadingScreen = require('../tarot/reading').default;
    const renderer = TestRenderer.create(<ReadingScreen />);

    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.loadingAnalyzing');
  });
});
