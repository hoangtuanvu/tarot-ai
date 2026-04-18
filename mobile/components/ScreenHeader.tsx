import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Spacing } from '../constants/theme';

interface ScreenHeaderProps {
  title: string;
  showBack?: boolean;
}

export function ScreenHeader({ title, showBack = true }: ScreenHeaderProps) {
  const { colors } = useTheme();
  return (
    <View style={s.header}>
      {showBack && (
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.85}
        >
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
      <Text style={[s.title, { color: colors.textPrimary }]}>{title}</Text>
      <View style={{ width: showBack ? 22 : 0 }} />
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  title: { fontSize: FontSizes.titleSm, fontWeight: '700' },
});
