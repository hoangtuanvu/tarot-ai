import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import TestRenderer from 'react-test-renderer';
import { Colors } from '../../constants/theme';
import { LoraText } from '../../components/LoraText';
import { useJourneyStore } from '../../store/journeyStore';

const mockGradientScreen = jest.fn(
  ({ children }: { children: React.ReactNode }) => <View testID="gradient-screen">{children}</View>
);
const mockHealingCard = jest.fn(
  ({
    children,
    onPress,
    accessibilityLabel,
  }: {
    children: React.ReactNode;
    onPress?: () => void;
    accessibilityLabel?: string;
  }) => (
    <View testID="healing-card" accessibilityState={{ disabled: !onPress }}>
      {children}
    </View>
  )
);
const mockHealingButton = jest.fn(
  ({
    title,
    children,
    onPress,
    accessibilityLabel,
  }: {
    title?: string;
    children?: React.ReactNode;
    onPress?: () => void;
    accessibilityLabel?: string;
  }) => (
    <View testID="healing-button" accessibilityState={{ disabled: !onPress }}>
      {title ? <Text>{title}</Text> : null}
      {children}
    </View>
  )
);
const mockSectionHeader = jest.fn(
  ({ title }: { title: string }) => (
    <View testID="section-header">
      <Text>{title}</Text>
    </View>
  )
);

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === 'home.greeting' && options?.timeOfDay) {
        return `Good ${String(options.timeOfDay)}`;
      }

      return key;
    },
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    mode: 'light',
    isDark: false,
    setMode: jest.fn(),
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
      accent: '#7B68A6',
      accentLight: 'rgba(123, 104, 166, 0.14)',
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
  GradientScreen: (props: { children: React.ReactNode }) => mockGradientScreen(props),
}));

jest.mock('../../components/HealingCard', () => ({
  HealingCard: (props: { children: React.ReactNode }) => mockHealingCard(props),
}));

jest.mock('../../components/HealingButton', () => ({
  HealingButton: (props: { title?: string; children?: React.ReactNode }) => mockHealingButton(props),
}));

jest.mock('../../components/SectionHeader', () => ({
  SectionHeader: (props: { title: string }) => mockSectionHeader(props),
}));

jest.mock('../../components/ScreenHeader', () => ({
  ScreenHeader: ({ title }: { title: string }) => {
    const React = require('react');
    const { Text, View } = require('react-native');

    return React.createElement(
      View,
      { testID: 'screen-header' },
      React.createElement(Text, null, title)
    );
  },
}));

jest.mock('../../components/FlipCard', () => ({
  FlipCard: ({ front }: { front: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');

    return React.createElement(View, { testID: 'flip-card' }, front);
  },
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => {
    const React = require('react');
    const { View } = require('react-native');

    return React.createElement(View, null, children);
  },
}));

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    dismissAll: jest.fn(),
    back: jest.fn(),
  },
  useLocalSearchParams: () => ({
    spread: 'single',
    data: JSON.stringify({
      cards: [{ name: 'The Star', reversed: false, content: 'Hope and clarity' }],
      reading_text: 'A gentle reminder to trust your path.',
    }),
  }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
  multiSet: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({
    mutate: jest.fn(),
    isPending: false,
  }),
}));

jest.mock('../../services/api', () => ({
  agentApi: {
    query: jest.fn(),
  },
  feedbackApi: {
    submit: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success' },
}));

jest.mock('../../store/authStore', () => ({
  useAuthStore: ((selector?: (state: any) => unknown) => {
    const state = {
      user: { name: 'Avery', email: 'avery@example.com' },
      loginWithGoogle: jest.fn(),
      loginWithApple: jest.fn(),
      loginAsDev: jest.fn(),
      logout: jest.fn(),
      isLoading: false,
    };

    return typeof selector === 'function' ? selector(state) : state;
  }) as any,
}));

jest.mock('../../store/settingsStore', () => ({
  useSettingsStore: () => ({
    language: 'en',
    setLanguage: jest.fn(),
  }),
}));

describe('theme tokens', () => {
  it('uses Celestial Teal as accent (matches app icon gradient)', () => {
    expect(Colors.accent).toBe('#3D8B8B');
    expect(Colors.accent).not.toBe('#8479C8');
  });
});

describe('LoraText', () => {
  it('renders children with Lora font family applied', () => {
    const renderer = TestRenderer.create(<LoraText>Healing</LoraText>);
    const text = renderer.root.findByType(Text);
    expect(text.props.children).toBe('Healing');
    // fontFamily is applied via style prop
    const flatStyle = StyleSheet.flatten(text.props.style);
    expect(flatStyle?.fontFamily).toBe('Lora_400Regular');
  });
});

describe('core mobile screens design primitives', () => {
  beforeEach(() => {
    mockGradientScreen.mockClear();
    mockHealingCard.mockClear();
    mockHealingButton.mockClear();
    mockSectionHeader.mockClear();
  });

  it('renders the redesigned core screens with shared primitives', () => {
    const LoginScreen = require('../login').default;
    const HomeScreen = require('../(tabs)/home').default;
    const TarotScreen = require('../(tabs)/tarot').default;
    const ReadingScreen = require('../tarot/reading').default;
    const ResultScreen = require('../tarot/result').default;
    const ProfileScreen = require('../(tabs)/profile').default;

    expect(() => TestRenderer.create(<LoginScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<HomeScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<TarotScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<ReadingScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<ResultScreen />)).not.toThrow();
    expect(() => TestRenderer.create(<ProfileScreen />)).not.toThrow();

    expect(mockGradientScreen).toHaveBeenCalledTimes(6);
    expect(mockHealingCard).toHaveBeenCalled();
    expect(mockHealingButton).toHaveBeenCalled();
    expect(mockSectionHeader).toHaveBeenCalled();

    const homeJourneyReflectCardCall = mockHealingCard.mock.calls.find(
      (call) => call?.[0]?.accessibilityLabel === 'home.journeyActions.reflect.title'
    );
    expect(homeJourneyReflectCardCall).toBeDefined();
    expect(homeJourneyReflectCardCall?.[0]?.onPress).toBeDefined();
  });

  it('submits backend-valid payload when feedback card is tapped', async () => {
    const HomeScreen = require('../(tabs)/home').default;
    const { feedbackApi } = require('../../services/api');

    TestRenderer.create(<HomeScreen />);

    const feedbackCardCall = mockHealingCard.mock.calls.find(
      (call) => call?.[0]?.accessibilityLabel === 'home.feedbackTitle'
    );

    expect(feedbackCardCall).toBeDefined();
    expect(feedbackCardCall?.[0]?.onPress).toBeDefined();

    await feedbackCardCall?.[0]?.onPress?.();

    expect(feedbackApi.submit).toHaveBeenCalledTimes(1);
    expect(feedbackApi.submit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'general',
        message: expect.any(String),
        context: expect.objectContaining({
          screen: 'home',
          action: 'quick_feedback_tap',
          timestamp: expect.any(String),
          userAgent: expect.any(String),
        }),
      })
    );

    const payload = (feedbackApi.submit as jest.Mock).mock.calls[0]?.[0];
    expect(payload.message.length).toBeGreaterThanOrEqual(10);
  });
});

describe('journeyStore', () => {
  beforeEach(() => {
    useJourneyStore.setState({
      completedSteps: { feel: false, heal: false, reflect: false },
      lastResetDate: new Date().toISOString().split('T')[0],
    });
  });

  it('starts with all steps incomplete', () => {
    const { completedSteps } = useJourneyStore.getState();
    expect(completedSteps.feel).toBe(false);
    expect(completedSteps.heal).toBe(false);
    expect(completedSteps.reflect).toBe(false);
  });

  it('marks a step complete', async () => {
    await useJourneyStore.getState().markComplete('feel');
    expect(useJourneyStore.getState().completedSteps.feel).toBe(true);
    expect(useJourneyStore.getState().completedSteps.heal).toBe(false);
  });
});
