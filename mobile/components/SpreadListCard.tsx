import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

export interface Spread {
  id: string;
  icon: string;
  name: string;
  description: string;
  badge?: string;
}

interface SpreadListCardProps {
  spread: Spread;
  onPress: () => void;
}

export function SpreadListCard({ spread, onPress }: SpreadListCardProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <TouchableOpacity
      style={[
        s.row,
        {
          backgroundColor: colors.surfaceInteractive,
          borderColor: colors.surfaceBorderSoft,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      <View style={[s.iconWrap, { backgroundColor: colors.accentLight }]}>
        <Text style={s.icon}>{spread.icon}</Text>
      </View>
      <View style={s.textWrap}>
        <Text style={[s.name, { color: colors.textPrimary }]}>{spread.name}</Text>
        <Text style={[s.desc, { color: colors.textMuted }]}>{spread.description}</Text>
        {spread.badge ? (
          <Text style={[s.badge, { color: colors.accent }]}>{spread.badge}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: { fontSize: FontSizes.titleSm },
  textWrap: { flex: 1, gap: Spacing.xxs },
  name: { fontSize: FontSizes.body, fontWeight: '700', lineHeight: 20 },
  desc: { fontSize: FontSizes.overline, lineHeight: 18 },
  badge: { fontSize: FontSizes.caption, fontWeight: '600', marginTop: Spacing.xxs, opacity: 0.84 },
});
