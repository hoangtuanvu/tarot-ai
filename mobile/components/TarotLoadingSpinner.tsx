import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../constants/ThemeContext';

export function TarotLoadingSpinner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 3000, easing: Easing.linear }),
      -1,
    );
    pulse.value = withRepeat(
      withTiming(1.12, { duration: 1800 }),
      -1,
      true,
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const glyphStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <View style={s.container}>
      <View style={s.ringWrap}>
        <Animated.View
          style={[
            s.ring,
            ringStyle,
            { borderColor: '#8B7AA8' },
          ]}
        />
        <View style={s.innerRing} />
        <Animated.Text style={[s.glyph, glyphStyle]}>🔮</Animated.Text>
      </View>
      <Text style={[s.label, { color: colors.textPrimary }]}>
        {t('tarot.loadingAnalyzing')}
      </Text>
      <Text style={[s.sub, { color: colors.textMuted }]}>
        {t('tarot.loadingEnergizing')}
      </Text>
      <View style={s.dots}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.dot, { backgroundColor: '#76D1CC' }]} />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  ringWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
  },
  innerRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E6DFEF',
    opacity: 0.5,
  },
  glyph: { fontSize: 28 },
  label: { fontSize: 15, fontWeight: '500', letterSpacing: 0.2 },
  sub: { fontSize: 12, fontStyle: 'italic' },
  dots: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, opacity: 0.6 },
});
