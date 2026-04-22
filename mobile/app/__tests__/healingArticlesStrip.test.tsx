import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { HealingArticlesStrip } from '../../components/HealingArticlesStrip';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      language: 'vi',
    },
  }),
}));

jest.mock('../../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textMuted: '#746a61',
      textPrimary: '#4a4a4a',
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

jest.mock('../../services/articlesPublicApi', () => ({
  listArticles: jest.fn(() => new Promise(() => {})),
  getArticleBySlug: jest.fn(() => new Promise(() => {})),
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

  it('renders thumbnails for article cards on home strip', () => {
    const renderer = TestRenderer.create(<HealingArticlesStrip onPress={jest.fn()} />);
    const thumbnails = renderer.root.findAllByProps({ testID: 'article-thumbnail' });

    expect(thumbnails.length).toBeGreaterThan(0);
  });
});
