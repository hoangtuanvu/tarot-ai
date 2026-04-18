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
