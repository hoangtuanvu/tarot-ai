import React from 'react';
import { Pressable } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { HealingCard } from './HealingCard';

jest.mock('../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      textPrimary: '#111111',
      cardBg: '#ffffff',
      border: '#dddddd',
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

describe('HealingCard', () => {
  it('does not add a default accessibility label for pressable cards', () => {
    const tree = TestRenderer.create(
      <HealingCard onPress={() => undefined}>
        <></>
      </HealingCard>
    );

    expect(tree.root.findByType(Pressable).props.accessibilityLabel).toBeUndefined();
  });

  it('forwards an explicit accessibility label for pressable cards', () => {
    const tree = TestRenderer.create(
      <HealingCard onPress={() => undefined} accessibilityLabel="Open detail card">
        <></>
      </HealingCard>
    );

    expect(tree.root.findByType(Pressable).props.accessibilityLabel).toBe('Open detail card');
  });
});