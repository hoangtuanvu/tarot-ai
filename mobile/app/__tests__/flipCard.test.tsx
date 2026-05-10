import React from 'react';
import { Text } from 'react-native';
import TestRenderer from 'react-test-renderer';

import { FlipCard } from '../../components/FlipCard';

jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');
  return {
    ...Reanimated,
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: (updater: () => object) => updater(),
    withTiming: (toValue: number, _config: object, callback?: (finished: boolean) => void) => {
      callback?.(true);
      return toValue;
    },
    interpolate: (_value: number, _input: number[], output: number[]) => output[0],
    runOnJS: (fn: (...args: unknown[]) => void) => fn,
  };
});

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

describe('FlipCard', () => {
  it('calls onFlipComplete when pressed', () => {
    const onFlipComplete = jest.fn();

    const renderer = TestRenderer.create(
      <FlipCard
        front={<Text>Front</Text>}
        back={<Text>Back</Text>}
        onFlipComplete={onFlipComplete}
      />,
    );

    const target = renderer.root.findByProps({ testID: 'flip-card' });
    target.props.onPress();

    expect(onFlipComplete).toHaveBeenCalledTimes(1);
  });
});

describe('FlipCard with position prop', () => {
  it('renders position label when position prop provided', () => {
    const renderer = TestRenderer.create(
      <FlipCard
        position="past"
        positionLabel="Quá khứ"
        back={<Text>Back</Text>}
        onFlipComplete={jest.fn()}
      />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('Quá khứ');
  });

  it('renders 🌿 logo on card back when position provided', () => {
    const renderer = TestRenderer.create(
      <FlipCard
        position="present"
        positionLabel="Hiện tại"
        back={<Text>Back</Text>}
      />,
    );
    expect(JSON.stringify(renderer.toJSON())).toContain('🌿');
  });

  it('still works with front prop and no position', () => {
    const onFlipComplete = jest.fn();
    const renderer = TestRenderer.create(
      <FlipCard
        front={<Text>Front</Text>}
        back={<Text>Back</Text>}
        onFlipComplete={onFlipComplete}
      />,
    );
    const target = renderer.root.findByProps({ testID: 'flip-card' });
    target.props.onPress();
    expect(onFlipComplete).toHaveBeenCalledTimes(1);
  });
});
