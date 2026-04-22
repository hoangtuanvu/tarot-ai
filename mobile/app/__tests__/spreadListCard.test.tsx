import React from 'react';
import { TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';
import { SpreadListCard } from '../../components/SpreadListCard';

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      cardBg: '#ffffff',
      border: '#e8e0d8',
      textPrimary: '#4a4a4a',
      textMuted: '#746a61',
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

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

const spread = {
  id: 'three_card',
  icon: '⚡',
  name: 'Three Cards',
  description: 'Past, Present, Future',
};

describe('SpreadListCard', () => {
  it('renders spread name and description', () => {
    const renderer = TestRenderer.create(
      <SpreadListCard spread={spread} onPress={jest.fn()} />,
    );
    const output = JSON.stringify(renderer.toJSON());
    expect(output).toContain('Three Cards');
    expect(output).toContain('Past, Present, Future');
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const renderer = TestRenderer.create(
      <SpreadListCard spread={spread} onPress={onPress} />,
    );
    const touchable = renderer.root.findByType(TouchableOpacity);
    touchable.props.onPress();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders optional badge when provided', () => {
    const renderer = TestRenderer.create(
      <SpreadListCard spread={{ ...spread, badge: 'For clarification' }} onPress={jest.fn()} />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('For clarification');
  });
});

import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('react-native-reanimated', () => ({
  ...require('react-native-reanimated/mock'),
  useSharedValue: () => ({ value: 0 }),
  useAnimatedStyle: () => ({}),
  withRepeat: jest.fn(),
  withTiming: jest.fn(),
}));

describe('TarotLoadingSpinner', () => {
  it('renders without crashing', () => {
    const renderer = TestRenderer.create(<TarotLoadingSpinner />);
    expect(renderer.toJSON()).not.toBeNull();
  });

  it('contains a loading label', () => {
    const renderer = TestRenderer.create(<TarotLoadingSpinner />);
    expect(JSON.stringify(renderer.toJSON())).toContain('tarot.loadingAnalyzing');
  });
});
