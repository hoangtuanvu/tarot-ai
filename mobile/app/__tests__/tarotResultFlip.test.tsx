import React from 'react';
import TestRenderer from 'react-test-renderer';
import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiRemove: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  expoConfig: { extra: { apiBaseUrl: 'http://localhost:6868' } },
  manifest: undefined,
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({
    mutate: jest.fn(),
    isPending: false,
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textPrimary: '#4a4a4a',
      textSecondary: '#6a5f56',
      textMuted: '#746a61',
      accent: '#7B68A6',
    },
  }),
}));

jest.mock('../../components/GradientScreen', () => ({
  GradientScreen: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../../components/HealingButton', () => ({
  HealingButton: ({ title }: { title: string }) => title,
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => title,
}));

jest.mock('../../components/FlipCard', () => ({
  FlipCard: ({
    onFlipComplete,
    front,
    back,
  }: {
    onFlipComplete?: () => void;
    front?: React.ReactNode;
    back?: React.ReactNode;
  }) => {
    const React = require('react');
    const { TouchableOpacity, View } = require('react-native');
    return React.createElement(
      TouchableOpacity,
      { testID: 'flip-card', onPress: onFlipComplete },
      React.createElement(View, null, front),
      React.createElement(View, null, back)
    );
  },
}));

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));

jest.mock('expo-router', () => ({
  router: {
    dismissAll: jest.fn(),
  },
  useLocalSearchParams: () => ({
    data: JSON.stringify({
      reading_text: 'message',
      recommendations: ['Take one small step'],
      cautions: ['Avoid overthinking'],
      energy_alignment: 'Gentle and grounded',
      cards: [{ title: 'The Star', face_down: false, image_url: 'images/cards/rws/M_17_The_Star.jpg' }],
    }),
  }),
}));

describe('Tarot result flip integration', () => {
  it('renders flip card entries for reading cards', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);

    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    expect(flipCards.length).toBeGreaterThan(0);
  });

  it('renders agent card title when name is absent', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);

    expect(JSON.stringify(renderer.toJSON())).toContain('The Star');
  });

  it('renders recommendation, caution, and energy sections when present', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());

    expect(output).toContain('tarot.synthesisTitle');
    expect(output).toContain('tarot.recommendations');
    expect(output).toContain('tarot.cautions');
    expect(output).toContain('Take one small step');
    expect(output).toContain('Avoid overthinking');
    expect(output).toContain('Gentle and grounded');
  });
});
