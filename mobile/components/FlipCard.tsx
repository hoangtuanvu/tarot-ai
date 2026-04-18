import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface FlipCardProps {
  front: React.ReactNode;
  back: React.ReactNode;
  onFlipComplete?: () => void;
  style?: ViewStyle;
}

export function FlipCard({ front, back, onFlipComplete, style }: FlipCardProps) {
  const [flipped, setFlipped] = useState(false);
  const progress = useSharedValue(0);

  const frontStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.45, 0.55, 1], [1, 1, 0, 0]),
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(progress.value, [0, 1], [0, 90])}deg` },
    ],
  }));

  const backStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.45, 0.55, 1], [0, 0, 1, 1]),
    transform: [
      { perspective: 1000 },
      { rotateY: `${interpolate(progress.value, [0, 1], [-90, 0])}deg` },
    ],
    ...StyleSheet.absoluteFillObject,
  }));

  const handlePress = () => {
    if (flipped) {
      return;
    }

    progress.value = withTiming(1, { duration: 500 }, (finished) => {
      if (!finished) {
        return;
      }
      runOnJS(setFlipped)(true);
      if (onFlipComplete) {
        runOnJS(onFlipComplete)();
      }
    });
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.9}
      style={[s.container, style]}
      testID="flip-card"
    >
      <Animated.View style={[s.face, frontStyle]}>{front}</Animated.View>
      <Animated.View style={[s.face, backStyle]}>{back}</Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: {
    position: 'relative',
  },
  face: {
    width: '100%',
  },
});
