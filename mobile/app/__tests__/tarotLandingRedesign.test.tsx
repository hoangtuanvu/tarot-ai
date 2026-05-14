import React from 'react';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      cardBg: '#ffffff',
      border: '#e8e0d8',
      textPrimary: '#4a4a4a',
      textMuted: '#746a61',
      textSecondary: '#6a5f56',
      textPlaceholder: '#b0a3c2',
      accent: '#7B68A6',
      accentLight: 'rgba(123, 104, 166, 0.14)',
      inputBg: '#f5f0eb',
      accentDark: '#6458A0',
      accentSubtle: 'rgba(162,152,210,0.10)',
      bg: '#F9F5F1',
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

jest.mock('../../components/HealingButton', () => ({
  HealingButton: ({ title, onPress }: { title: string; onPress?: () => void }) => {
    const { TouchableOpacity, Text } = require('react-native');
    return (
      <TouchableOpacity onPress={onPress}>
        <Text>{title}</Text>
      </TouchableOpacity>
    );
  },
}));

jest.mock('../../components/SpreadListCard', () => ({
  SpreadListCard: ({ spread, onPress }: { spread: { name: string }; onPress: () => void }) => {
    const { TouchableOpacity, Text } = require('react-native');
    return (
      <TouchableOpacity onPress={onPress}>
        <Text>{spread.name}</Text>
      </TouchableOpacity>
    );
  },
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light' },
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: jest.fn(), isPending: false }),
}));

jest.mock('expo-constants', () => ({
  expoConfig: { extra: { apiBaseUrl: 'http://localhost:6868' } },
  manifest: undefined,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('TarotLanding redesign', () => {
  let renderer: ReturnType<typeof TestRenderer.create> | undefined;

  afterEach(() => {
    if (renderer) {
      TestRenderer.act(() => {
        renderer?.unmount();
      });
      renderer = undefined;
    }
  });

  it('renders 5 spread options', () => {
    const TarotScreen = require('../(tabs)/tarot').default;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(<TarotScreen />);
    });
    const output = JSON.stringify(renderer!.toJSON());
    // Check for each spread name key
    expect(output).toContain('tarot.single');
    expect(output).toContain('tarot.threeCard');
    expect(output).toContain('tarot.fiveCard');
    expect(output).toContain('tarot.clarityThree');
    expect(output).toContain('tarot.actionThree');
  });

  it('renders question input', () => {
    const TarotScreen = require('../(tabs)/tarot').default;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(<TarotScreen />);
    });
    const inputs = renderer!.root.findAllByType(TextInput);
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('navigates to reading with spread when spread is tapped', () => {
    const { router } = require('expo-router');
    const TarotScreen = require('../(tabs)/tarot').default;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(<TarotScreen />);
    });
    const touchables = renderer!.root.findAllByType(TouchableOpacity);
    const spreadTouchable = touchables.find((node: any) => {
      const labels = node.findAllByType(Text).map((textNode: any) => String(textNode.props.children));
      return labels.includes('tarot.single');
    });
    spreadTouchable?.props?.onPress?.();
    expect(router.push).toHaveBeenCalled();
  });
});
