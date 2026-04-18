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