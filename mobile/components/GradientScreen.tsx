import React from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../constants/ThemeContext';

type GradientColors = readonly [string, string, ...string[]] | readonly string[];

interface GradientScreenProps {
  colors: GradientColors;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  safeAreaStyle?: StyleProp<ViewStyle>;
}

export function GradientScreen({ colors, children, style, safeAreaStyle }: GradientScreenProps) {
  const { colors: themeColors } = useTheme();
  const gradientColors: readonly [string, string, ...string[]] =
    colors.length >= 2
      ? [colors[0] ?? themeColors.bg, colors[1] ?? themeColors.bg, ...colors.slice(2)]
      : [themeColors.bg, themeColors.bg];

  return (
    <LinearGradient colors={gradientColors} style={[s.gradient, style]}>
      <SafeAreaView style={[s.safeArea, safeAreaStyle]}>{children}</SafeAreaView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
});
