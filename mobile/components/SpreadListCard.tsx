import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

export interface Spread {
  id: string;
  icon: string;
  name: string;
  description: string;
  badge?: string;
  previewSlots?: number;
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
    cardBg: 'rgba(255,255,255,0.08)',
    cardBorder: 'rgba(255,255,255,0.16)',
    nameTxt: '#F0E6FF',
    descTxt: '#D8CEE8',
    arrowColor: '#E6DFEF',
    iconBg: 'rgba(255,255,255,0.12)',
  };

  const cardBg = darkVariant ? darkColors.cardBg : colors.surfaceInteractive;
  const borderColor = darkVariant ? darkColors.cardBorder : colors.surfaceBorderSoft;
  const nameColor = darkVariant ? darkColors.nameTxt : colors.textPrimary;
  const descColor = darkVariant ? darkColors.descTxt : colors.textMuted;
  const badgeColor = darkVariant ? darkColors.arrowColor : colors.accent;
  const iconBg = darkVariant ? darkColors.iconBg : colors.accentLight;
  const previewSlots = Math.max(1, Math.min(7, spread.previewSlots ?? 3));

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
        <View style={s.previewWrap}>
          <View style={[s.previewHintBar, { backgroundColor: darkVariant ? 'rgba(255,255,255,0.16)' : 'rgba(201,229,233,0.22)' }]}>
            <Text style={s.previewHintIcon}>💡</Text>
          </View>
          <View style={s.previewSlotsRow}>
            {Array.from({ length: previewSlots }).map((_, index) => (
              <View
                key={`${spread.id}-slot-${index}`}
                style={[
                  s.previewSlot,
                  {
                    backgroundColor: darkVariant ? 'rgba(255,255,255,0.22)' : 'rgba(201,229,233,0.9)',
                  },
                ]}
              />
            ))}
          </View>
        </View>
        {spread.badge ? (
          <View style={s.badgeWrap}>
            <LinearGradient
              colors={['#D4C5E8', '#B8E5E8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.badgePill}
            >
              <Text style={s.badgeText}>{spread.badge}</Text>
            </LinearGradient>
          </View>
        ) : null}
      </View>
      <Text style={[s.arrow, { color: badgeColor }]}>→</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  icon: { fontSize: 15 },
  textWrap: { flex: 1, gap: 4 },
  name: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 22,
    fontFamily: 'Lora_600SemiBold',
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  previewWrap: {
    gap: 8,
    marginTop: 6,
  },
  previewHintBar: {
    borderRadius: 12,
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  previewHintIcon: {
    fontSize: 14,
  },
  previewSlotsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  previewSlot: {
    width: 30,
    height: 28,
    borderRadius: 8,
  },
  badgeWrap: { marginTop: Spacing.xxs },
  badgePill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: FontSizes.caption,
    fontWeight: '600',
    color: '#3A2F52',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  arrow: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 3,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
});
