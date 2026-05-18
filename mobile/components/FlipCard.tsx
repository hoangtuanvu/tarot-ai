import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated as RNAnimated, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../constants/ThemeContext';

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

function TarotCardBack({ positionLabel }: TarotCardBackProps) {
  const { isDark } = useTheme();
  const { t } = useTranslation();
  const pulseAnim = useRef(new RNAnimated.Value(1)).current;

  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(pulseAnim, { toValue: 1.18, duration: 1400, useNativeDriver: true }),
        RNAnimated.timing(pulseAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <LinearGradient
      colors={isDark ? ['#0D1A1A', '#1A3535', '#2D6868'] : ['#1E5C5C', '#3D8B8B', '#6AC4C4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={back.container}
    >
      <View style={back.center}>
        <RNAnimated.Text style={[back.logo, { transform: [{ scale: pulseAnim }] }]}>🎴</RNAnimated.Text>
        {positionLabel ? (
          <Text style={back.posLabel}>{positionLabel}</Text>
        ) : null}
        <Text style={back.hint}>{t('tarot.flipHint')}</Text>
      </View>
    </LinearGradient>
  );
}

const back = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(61,139,139,0.35)',
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: 'rgba(61,139,139,0.4)',
    shadowOpacity: 1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  center: { alignItems: 'center', gap: 6, zIndex: 2 },
  logo: { fontSize: 48 },
  posLabel: {
    fontFamily: 'Lora_400Regular',
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
  },
  hint: {
    fontSize: 10,
    fontStyle: 'italic',
    fontFamily: 'PlusJakartaSans_400Regular',
    color: 'rgba(255,255,255,0.5)',
  },
});

// ── Loading overlay (orbiting particles) ──────────────────────────────────────
function LoadingOverlay() {  const { t } = useTranslation();  const { isDark } = useTheme();  const rotAnim = useRef(new RNAnimated.Value(0)).current;
  const pulseAnim = useRef(new RNAnimated.Value(1)).current;

  useEffect(() => {
    const rot = RNAnimated.loop(
      RNAnimated.timing(rotAnim, { toValue: 1, duration: 2000, useNativeDriver: true })
    );
    const pulse = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(pulseAnim, { toValue: 1.3, duration: 750, useNativeDriver: true }),
        RNAnimated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    rot.start();
    pulse.start();
    return () => { rot.stop(); pulse.stop(); };
  }, [rotAnim, pulseAnim]);

  const spin = rotAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const RADIUS = 28;
  const SIZE = 72;
  const CENTER = SIZE / 2;

  const particles = [
    { angle: -90, emoji: '✨' },
    { angle: 30,  emoji: '🌙' },
    { angle: 150, emoji: '⭐' },
  ];

  return (
    <View style={[ov.container, { backgroundColor: isDark ? 'rgba(13,26,26,0.96)' : 'rgba(209,235,235,0.96)' }]}>
      <View style={ov.inner}>
        <RNAnimated.View style={[{ width: SIZE, height: SIZE }, { transform: [{ rotate: spin }] }]}>
          {particles.map(({ angle, emoji }) => {
            const rad = angle * (Math.PI / 180);
            const x = CENTER + RADIUS * Math.cos(rad) - 8;
            const y = CENTER + RADIUS * Math.sin(rad) - 8;
            return (
              <Text key={emoji} style={[ov.particle, { left: x, top: y }]}>{emoji}</Text>
            );
          })}
        </RNAnimated.View>
        <RNAnimated.Text style={[ov.centerEmoji, { transform: [{ scale: pulseAnim }] }]}>🔮</RNAnimated.Text>
      </View>
      <Text style={[ov.text, { color: isDark ? '#6AC4C4' : '#1E5C5C' }]}>{t('tarot.exploring')}</Text>
    </View>
  );
}

const ov = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    gap: 8,
  },
  inner: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  particle: { position: 'absolute', fontSize: 14 },
  centerEmoji: { position: 'absolute', fontSize: 22 },
  text: {
    fontSize: 11,
    fontStyle: 'italic',
    fontFamily: 'PlusJakartaSans_400Regular',
  },
});

interface FlipCardProps {
  front?: React.ReactNode;
  back: React.ReactNode;
  /** Called after flip animation completes (immediate-flip mode). */
  onFlipComplete?: () => void;
  /** Called when user taps — flip is deferred until isLoading goes false. */
  onPress?: () => void;
  style?: ViewStyle;
  position?: CardPosition;
  positionLabel?: string;
  initialFlipped?: boolean;
  /** When true: shows loading overlay on unflipped face; auto-flips when it becomes false. */
  isLoading?: boolean;
}

export function FlipCard({
  front,
  back: backContent,
  onFlipComplete,
  onPress: onPressProp,
  style,
  position,
  positionLabel,
  initialFlipped = false,
  isLoading = false,
}: FlipCardProps) {
  const [flipped, setFlipped] = useState(initialFlipped);
  // pendingFlip: user tapped but we're waiting for isLoading → false before flipping
  const [pendingFlip, setPendingFlip] = useState(false);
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

  const doFlip = React.useCallback(() => {
    progress.value = withTiming(1, {
      duration: 700,
      easing: Easing.bezier(0.34, 1.56, 0.64, 1),
    }, (finished) => {
      if (!finished) return;
      runOnJS(setFlipped)(true);
      if (onFlipComplete) runOnJS(onFlipComplete)();
    });
  }, [progress, onFlipComplete]);

  // Auto-flip once data finishes loading (isLoading: true → false)
  useEffect(() => {
    if (pendingFlip && !isLoading && !flipped) {
      setPendingFlip(false);
      doFlip();
    }
  }, [pendingFlip, isLoading, flipped, doFlip]);

  const handlePress = () => {
    if (flipped || pendingFlip) return;
    if (onPressProp) {
      // Deferred-flip mode: show loading on unflipped face, flip after data loads
      setPendingFlip(true);
      onPressProp();
    } else {
      doFlip();
    }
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
        <View style={[s.face, s.revealedFace]}>
          {backContent}
        </View>
      </TouchableOpacity>
    );
  }

  // Unflipped state — show loading overlay on card face while waiting for data
  const showLoadingOnFront = pendingFlip && isLoading;

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={pendingFlip ? 1 : 0.9}
      style={[s.container, style]}
      testID="flip-card"
    >
      <Animated.View style={[s.face, frontStyle]}>
        {frontFace}
        {showLoadingOnFront && <LoadingOverlay />}
      </Animated.View>
      <Animated.View style={[s.face, backStyle]}>{backContent}</Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { position: 'relative' },
  face: { width: '100%' },
  revealedFace: { backfaceVisibility: 'visible' },
});
