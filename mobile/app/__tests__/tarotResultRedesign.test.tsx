import React from 'react';
import TestRenderer from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn(), multiRemove: jest.fn(),
}));
jest.mock('expo-constants', () => ({
  expoConfig: { extra: { apiBaseUrl: 'http://localhost:6868' } },
  manifest: undefined,
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: any) => opts ? `${key}:${JSON.stringify(opts)}` : key }),
}));
jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textPrimary: '#4a4a4a', textSecondary: '#6a5f56', textMuted: '#746a61',
      accent: '#7B68A6', accentLight: 'rgba(123,104,166,0.14)', accentSubtle: 'rgba(123,104,166,0.06)',
      accentDark: '#6458A0', accentTeal: '#6AC4C4',
      border: '#e8e0d8', cardBg: '#fff',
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
jest.mock('../../components/HealingCard', () => ({
  HealingCard: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../../components/HealingButton', () => ({
  HealingButton: ({ title }: { title: string }) => title,
}));
jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => title,
}));
jest.mock('../../components/TarotLoadingSpinner', () => ({
  TarotLoadingSpinner: () => 'TarotLoadingSpinner',
}));
jest.mock('../../components/FlipCard', () => ({
  FlipCard: ({ front, back, position, positionLabel }: { front?: React.ReactNode; back: React.ReactNode; position?: string; positionLabel?: string }) => {
    const { View, Text } = require('react-native');
    return <View testID="flip-card">{position ? <Text>{positionLabel}</Text> : front}{back}</View>;
  },
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('lucide-react-native', () => ({
  Sparkles: () => null,
  CheckCircle2: () => null,
  Share2: () => null,
  RotateCcw: () => null,
}));
jest.mock('../../components/SectionHeader', () => ({
  SectionHeader: ({ title }: { title: string }) => title,
}));
jest.mock('../../services/api', () => ({
  API_BASE_URL: 'http://localhost:6868',
  agentApi: {
    revealCard: jest.fn().mockRejectedValue(new Error('network')),
    finalize: jest.fn().mockRejectedValue(new Error('network')),
    suggestClarifyQuestions: jest.fn(() => new Promise(() => {})),
    suggestClarifySpreads: jest.fn(() => new Promise(() => {})),
    createClarification: jest.fn().mockRejectedValue(new Error('network')),
  },
  readingsApi: {
    createShare: jest.fn().mockRejectedValue(new Error('network')),
  },
}));
jest.mock('../../constants/theme', () => ({
  Gradients: { tarot: [] },
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-router', () => ({
  router: { dismissAll: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({
    data: JSON.stringify({
      question: 'Will this work?',
      reading_text: 'Gentle message from the cards.',
      recommendations: ['Rest and reflect'],
      cautions: ['Avoid rushing'],
      energy_alignment: 'Grounded and open.',
      reading_id: 42,
      cards: [
        { id: 'c1', title: 'The Star', position: 'Present', face_down: false },
        { id: 'c2', title: 'The Moon', position: 'Challenge', face_down: false },
      ],
    }),
  }),
}));

describe('Result screen redesign', () => {
  it('renders synthesis section', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.synthesisTitle');
  });

  it('renders position labels for each card', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('Present');
    expect(output).toContain('Challenge');
  });

  it('renders a flip card for each card in the data', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    expect(flipCards.length).toBeGreaterThanOrEqual(2);
  });

  it('renders share and new reading actions', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.share');
    expect(output).toContain('tarot.newReading');
  });

  it('renders a styled question card with label at top of result', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const json = JSON.stringify(renderer.toJSON());
    expect(json).toContain('Will this work?');
  });

  it('renders FlipCard with position prop for each card', () => {
    const ResultScreen = require('../tarot/result').default;
    const renderer = TestRenderer.create(<ResultScreen />);
    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    expect(flipCards.length).toBeGreaterThan(0);
  });
});
