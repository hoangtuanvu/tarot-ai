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
  darkVariant?: boolean;
}

export function SpreadListCard({ spread, onPress, darkVariant }: SpreadListCardProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  // Dark variant colors for use on dark backgrounds
  const darkColors = {
    cardBg: 'rgba(255,255,255,0.07)',
    cardBorder: 'rgba(199,125,255,0.2)',
    nameTxt: '#F0E6FF',
    descTxt: '#9B8CC4',
    arrowColor: '#C77DFF',
    iconBg: 'rgba(157,78,221,0.25)',
  };

  const cardBg = darkVariant ? darkColors.cardBg : colors.surfaceInteractive;
  const borderColor = darkVariant ? darkColors.cardBorder : colors.surfaceBorderSoft;
  const nameColor = darkVariant ? darkColors.nameTxt : colors.textPrimary;
  const descColor = darkVariant ? darkColors.descTxt : colors.textMuted;
  const badgeColor = darkVariant ? darkColors.arrowColor : colors.accent;
  const iconBg = darkVariant ? darkColors.iconBg : colors.accentLight;

  return (
    <TouchableOpacity
      style={[
        s.row,
        {
          backgroundColor: cardBg,
          borderColor: borderColor,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      <View style={[s.iconWrap, { backgroundColor: iconBg }]}>
        <Text style={s.icon}>{spread.icon}</Text>
      </View>
      <View style={s.textWrap}>
        <Text style={[s.name, { color: nameColor }]}>{spread.name}</Text>
        <Text style={[s.desc, { color: descColor }]}>{spread.description}</Text>
        {spread.badge ? (
          <Text style={[s.badge, { color: badgeColor }]}>{spread.badge}</Text>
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
