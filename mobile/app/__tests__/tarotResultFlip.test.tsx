import React from 'react';
import TestRenderer from 'react-test-renderer';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockRevealCard = jest.fn();
const mockFinalize = jest.fn();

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
  HealingButton: ({ title, onPress }: { title: string; onPress?: () => void }) => {
    const React = require('react');
    const { TouchableOpacity, Text } = require('react-native');
    return React.createElement(
      TouchableOpacity,
      { onPress, testID: `healing-btn-${title}` },
      React.createElement(Text, null, title),
    );
  },
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => title,
}));

jest.mock('../../components/TarotLoadingSpinner', () => ({
  TarotLoadingSpinner: () => 'TarotLoadingSpinner',
}));

jest.mock('lucide-react-native', () => ({
  Sparkles: () => null,
  CheckCircle2: () => null,
  Share2: () => null,
  RotateCcw: () => null,
}));

jest.mock('../../constants/theme', () => ({
  Gradients: { tarot: [] },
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

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-router', () => ({
  router: {
    dismissAll: jest.fn(),
  },
  useLocalSearchParams: () => ({
    data: JSON.stringify({
      session_id: 'session-1',
      question: 'Will this work?',
      cards: [
        { id: 'card-1', title: 'The Star', position: 'Present', face_down: false, image_url: 'images/cards/rws/M_17_The_Star.jpg' },
        { id: 'card-2', title: 'The Moon', position: 'Challenge', face_down: true, image_url: 'images/cards/rws/M_18_The_Moon.jpg' },
      ],
    }),
  }),
}));

const mockSuggestClarifyQuestions = jest.fn(async (_payload?: any) => ({ questions: [] }));
const mockSuggestClarifySpreads = jest.fn(async (_payload?: any) => ({ spreads: [] }));

jest.mock('../../services/api', () => ({
  API_BASE_URL: 'http://localhost:6868',
  agentApi: {
    revealCard: (...args: any[]) => mockRevealCard(...args),
    finalize: (...args: any[]) => mockFinalize(...args),
    suggestClarifyQuestions: (payload: any) => mockSuggestClarifyQuestions(payload),
    suggestClarifySpreads: (payload: any) => mockSuggestClarifySpreads(payload),
    createClarification: jest.fn(),
  },
  readingsApi: {
    createShare: jest.fn(),
  },
}));

describe('Tarot result flip integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRevealCard.mockImplementation(async (_sessionId: any, cardId: any) => ({
      id: cardId,
      title: cardId === 'card-1' ? 'The Star' : 'The Moon',
      deck_card_id: cardId === 'card-1' ? 17 : 18,
      image_url: cardId === 'card-1' ? 'images/cards/rws/M_17_The_Star.jpg' : 'images/cards/rws/M_18_The_Moon.jpg',
      content: cardId === 'card-1' ? 'Hope and renewal.' : 'Uncertainty and intuition.',
      position: cardId === 'card-1' ? 'Present' : 'Challenge',
    }));
    mockFinalize.mockImplementation(async () => ({
      session_id: 'session-1',
      recommendations: ['Take one small step'],
      cautions: ['Avoid overthinking'],
      energy_alignment: 'Gentle and grounded',
      reading_id: 12,
    }));
  });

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

  it('does not finalize before all cards are flipped', async () => {
    const ResultScreen = require('../tarot/result').default;
    let renderer: any;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ResultScreen />);
    });

    expect(mockFinalize).not.toHaveBeenCalled();

    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    await TestRenderer.act(async () => {
      flipCards[0].props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockRevealCard).toHaveBeenCalledTimes(1);
    expect(mockFinalize).not.toHaveBeenCalled();
  });

  it('finalizes and shows guidance after all cards are flipped', async () => {
    const ResultScreen = require('../tarot/result').default;
    let renderer: any;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ResultScreen />);
    });

    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    await TestRenderer.act(async () => {
      flipCards[0].props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });
    await TestRenderer.act(async () => {
      flipCards[1].props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    const finalizeButtons = renderer.root.findAllByProps({ testID: 'healing-btn-tarot.finalizeReading' });
    await TestRenderer.act(async () => {
      finalizeButtons[0].props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockFinalize).toHaveBeenCalledTimes(1);
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('Take one small step');
    expect(output).toContain('Avoid overthinking');
    expect(output).toContain('Gentle and grounded');
  });

  it('shows a delayed auto-advance notice after a card is revealed', async () => {
    const ResultScreen = require('../tarot/result').default;
    let renderer: any;

    await TestRenderer.act(async () => {
      renderer = TestRenderer.create(<ResultScreen />);
    });

    const flipCards = renderer.root.findAllByProps({ testID: 'flip-card' });
    await TestRenderer.act(async () => {
      flipCards[0].props.onPress();
      await Promise.resolve();
      await Promise.resolve();
    });

    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('tarot.autoAdvanceNotice');
  });
});
