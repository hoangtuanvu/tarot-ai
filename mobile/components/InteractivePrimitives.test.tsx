import React from 'react';
import { Pressable } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { EmotionChip } from './EmotionChip';
import { HealingButton } from './HealingButton';
import { SectionHeader } from './SectionHeader';

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('../constants/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      bg: '#F9F5F1',
      accent: '#5c6ac4',
      accentLight: '#dbe3ff',
      textPrimary: '#111111',
      textSecondary: '#555555',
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

describe('interactive primitive accessibility', () => {
  it('does not expose HealingButton as actionable when onPress is omitted', () => {
    const tree = TestRenderer.create(<HealingButton title="Continue" />);

    expect(tree.root.findByType(Pressable).props.accessibilityRole).toBeUndefined();
    expect(tree.root.findByType(Pressable).props.disabled).toBe(true);
    expect(tree.root.findByType(Pressable).props.accessibilityState).toEqual({ disabled: true });
  });

  it('keeps HealingButton actionable when onPress is provided', () => {
    const tree = TestRenderer.create(
      <HealingButton title="Continue" onPress={() => undefined} />
    );

    expect(tree.root.findByType(Pressable).props.accessibilityRole).toBe('button');
    expect(tree.root.findByType(Pressable).props.disabled).toBe(false);
    expect(tree.root.findByType(Pressable).props.accessibilityState).toEqual({ disabled: false });
  });

  it('does not expose EmotionChip as actionable when onPress is omitted', () => {
    const tree = TestRenderer.create(<EmotionChip emoji="🙂" label="Calm" selected />);

    expect(tree.root.findByType(Pressable).props.accessibilityRole).toBeUndefined();
    expect(tree.root.findByType(Pressable).props.disabled).toBe(true);
    expect(tree.root.findByType(Pressable).props.accessibilityState).toEqual({
      disabled: true,
      selected: true,
    });
  });

  it('keeps EmotionChip actionable when onPress is provided', () => {
    const tree = TestRenderer.create(
      <EmotionChip emoji="🙂" label="Calm" onPress={() => undefined} />
    );

    expect(tree.root.findByType(Pressable).props.accessibilityRole).toBe('button');
    expect(tree.root.findByType(Pressable).props.disabled).toBe(false);
    expect(tree.root.findByType(Pressable).props.accessibilityState).toEqual({
      disabled: false,
      selected: false,
    });
  });

  it('does not expose SectionHeader action as actionable when handler is missing', () => {
    const tree = TestRenderer.create(
      <SectionHeader title="Daily Reading" actionLabel="See All" />
    );

    expect(() => tree.root.findByType(Pressable)).toThrow();
  });

  it('keeps SectionHeader action actionable when handler is provided', () => {
    const tree = TestRenderer.create(
      <SectionHeader
        title="Daily Reading"
        actionLabel="See All"
        onActionPress={() => undefined}
      />
    );

    expect(tree.root.findByType(Pressable).props.accessibilityRole).toBe('button');
    expect(tree.root.findByType(Pressable).props.accessibilityState).toEqual({ disabled: false });
  });
});