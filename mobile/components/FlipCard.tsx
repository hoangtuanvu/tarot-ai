import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type CardPosition = 'past' | 'present' | 'future';

const POSITION_PATTERN: Record<CardPosition | 'default', string> = {
  past: '🌙',
  present: '⭐',
  future: '✨',
  default: '✦',
};

interface TarotCardBackProps {
  position?: CardPosition;
  positionLabel?: string;
}

function TarotCardBack({ position, positionLabel }: TarotCardBackProps) {
  const emoji = position ? POSITION_PATTERN[position] : POSITION_PATTERN.default;
  return (
    <LinearGradient
      colors={['#E9DFD2', '#F9F5F1']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={back.container}
    >
      {/* 3×3 emoji pattern grid */}
      <View style={back.grid} pointerEvents="none">
        {Array.from({ length: 9 }).map((_, i) => (
          <Text key={i} style={back.gridEmoji}>{emoji}</Text>
        ))}
      </View>

      {/* Center content */}
      <View style={back.center}>
        <Text style={back.logo}>🌿</Text>
        {positionLabel ? (
          <Text style={back.posLabel}>{positionLabel}</Text>
        ) : null}
        <Text style={back.hint}>Nhấn để lật</Text>
      </View>
    </LinearGradient>
  );
}

const back = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(201,229,233,0.3)',
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  grid: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    opacity: 0.15,
  },
  gridEmoji: {
    width: '33.33%',
    textAlign: 'center',
    fontSize: 18,
    lineHeight: 28,
  },
  center: { alignItems: 'center', gap: 4, zIndex: 2 },
  logo: { fontSize: 32 },
  posLabel: {
    fontFamily: 'Lora_400Regular',
    fontSize: 12,
    color: '#4A4A4A',
    opacity: 0.8,
  },
  hint: {
    fontSize: 10,
    color: '#5D4E75',
    fontStyle: 'italic',
    fontFamily: 'PlusJakartaSans_400Regular',
  },
});

interface FlipCardProps {
  front?: React.ReactNode;
  back: React.ReactNode;
  onFlipComplete?: () => void;
  style?: ViewStyle;
  position?: CardPosition;
  positionLabel?: string;
  initialFlipped?: boolean;
}

export function FlipCard({ front, back: backContent, onFlipComplete, style, position, positionLabel, initialFlipped = false }: FlipCardProps) {
  const [flipped, setFlipped] = useState(initialFlipped);
  const progress = useSharedValue(initialFlipped ? 1 : 0);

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
    if (flipped) return;
    progress.value = withTiming(1, { duration: 600 }, (finished) => {
      if (!finished) return;
      runOnJS(setFlipped)(true);
      if (onFlipComplete) runOnJS(onFlipComplete)();
    });
  };

  const frontFace = (position || !front)
    ? <TarotCardBack position={position} positionLabel={positionLabel} />
    : front;

  if (flipped) {
    return (
      <TouchableOpacity
        onPress={() => undefined}
        activeOpacity={1}
        style={[s.container, style]}
        testID="flip-card"
      >
        <View style={[s.face, s.revealedFace]}>{backContent}</View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.9}
      style={[s.container, style]}
      testID="flip-card"
    >
      <Animated.View style={[s.face, frontStyle]}>{frontFace}</Animated.View>
      <Animated.View style={[s.face, backStyle]}>{backContent}</Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { position: 'relative' },
  face: { width: '100%' },
  revealedFace: { backfaceVisibility: 'visible' },
});
