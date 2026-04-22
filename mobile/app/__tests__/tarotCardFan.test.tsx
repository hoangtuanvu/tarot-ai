import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { TarotCardFan } from '../../components/TarotCardFan';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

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
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
}));

describe('TarotCardFan', () => {
  it('calls onSelectSpread when a spread is selected', () => {
    const onSelectSpread = jest.fn();
    const renderer = TestRenderer.create(<TarotCardFan onSelectSpread={onSelectSpread} />);

    const touchables = renderer.root.findAllByType(TouchableOpacity);
    expect(touchables.length).toBeGreaterThan(1);

    touchables[1]?.props?.onPress?.();

    expect(onSelectSpread).toHaveBeenCalledTimes(1);
  });

  it('renders the fan container', () => {
    const renderer = TestRenderer.create(<TarotCardFan onSelectSpread={jest.fn()} />);
    expect(renderer.root.findByProps({ testID: 'tarot-card-fan' })).toBeTruthy();
    expect(renderer.root.findAllByType(View).length).toBeGreaterThan(0);
  });
});
