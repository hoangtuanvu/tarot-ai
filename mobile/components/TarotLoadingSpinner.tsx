import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';

interface TarotLoadingSpinnerProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function TarotLoadingSpinner({
  title,
  subtitle,
  compact = false,
}: TarotLoadingSpinnerProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(0.96);
  const shimmer = useSharedValue(0.45);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 2200, easing: Easing.linear }),
      -1,
    );
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 700, easing: Easing.out(Easing.cubic) }),
        withTiming(0.96, { duration: 700, easing: Easing.inOut(Easing.cubic) }),
      ),
      -1,
    );
    shimmer.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 850, easing: Easing.inOut(Easing.quad) }),
        withTiming(0.4, { duration: 850, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const glyphStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: shimmer.value,
  }));

  return (
    <View style={[s.container, compact ? s.containerCompact : null]}>
      <View style={[s.ringWrap, compact ? s.ringWrapCompact : null]}>
        <Animated.View style={[s.halo, glyphStyle]} />
        <Animated.View
          style={[
            s.ring,
            ringStyle,
            { borderColor: '#8B7AA8' },
          ]}
        />
        <View style={s.innerRing} />
        <Animated.View style={glyphStyle}>
          <Sparkles size={compact ? 20 : 24} color={'#7B68A6'} />
        </Animated.View>
      </View>
      <Text style={[s.label, compact ? s.labelCompact : null, { color: colors.textPrimary }]}>
        {title ?? t('tarot.loadingAnalyzing')}
      </Text>
      <Text style={[s.sub, { color: colors.textMuted }]}>
        {subtitle ?? t('tarot.loadingEnergizing')}
      </Text>
      <View style={s.skeletonWrap}>
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={[
              s.skeletonLine,
              i === 2 ? s.skeletonLineShort : null,
              shimmerStyle,
              { backgroundColor: i === 0 ? 'rgba(123,104,166,0.14)' : 'rgba(118,209,204,0.2)' },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  containerCompact: {
    paddingVertical: 14,
  },
  ringWrap: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringWrapCompact: {
    width: 64,
    height: 64,
  },
  halo: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(212,197,232,0.35)',
  },
  ring: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderTopColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  innerRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(118,209,204,0.25)',
  },
  label: { fontSize: 15, letterSpacing: 0.2, textAlign: 'center', fontFamily: 'PlusJakartaSans_700Bold' },
  labelCompact: { fontSize: 14 },
  sub: {
    fontSize: 12,
    textAlign: 'center',
    fontStyle: 'italic',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  skeletonWrap: {
    marginTop: 4,
    width: 200,
    gap: 6,
    alignItems: 'center',
  },
  skeletonLine: {
    height: 8,
    width: '100%',
    borderRadius: 999,
  },
  skeletonLineShort: {
    width: '58%',
  },
});
