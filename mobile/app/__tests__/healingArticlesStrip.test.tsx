import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textMuted: '#746a61',
      textPrimary: '#4a4a4a',
    },
  }),
}));

describe('HealingArticlesStrip', () => {
  it('renders article cards and calls onPress with the selected article id', () => {
    const onPress = jest.fn();
    const renderer = TestRenderer.create(<HealingArticlesStrip onPress={onPress} />);

    const articleButtons = renderer.root.findAllByType(TouchableOpacity);
    expect(articleButtons.length).toBeGreaterThan(0);

    articleButtons[0]?.props?.onPress?.();

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(typeof onPress.mock.calls[0]?.[0]).toBe('string');
  });

  it('shows article metadata text', () => {
    const renderer = TestRenderer.create(<HealingArticlesStrip onPress={jest.fn()} />);
    const texts = renderer.root
      .findAllByType(Text)
      .map((node: { props: { children: unknown } }) => node.props.children)
      .flat();

    expect(texts.length).toBeGreaterThan(0);
  });
});
