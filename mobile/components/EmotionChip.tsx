import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

interface EmotionChipProps {
  emoji: string;
  label: string;
  selected?: boolean;
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function EmotionChip({
  emoji,
  label,
  selected = false,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
}: EmotionChipProps) {
  const { colors } = useTheme();
  const isInteractive = typeof onPress === 'function';
  const isDisabled = disabled || !isInteractive;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isInteractive ? 'button' : undefined}
      accessibilityState={{ disabled: isDisabled, selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        s.chip,
        {
          backgroundColor: selected ? colors.accentLight : colors.cardBg,
          borderColor: selected ? colors.accent : colors.border,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <Text style={s.emoji}>{emoji}</Text>
      <Text style={[s.label, { color: selected ? colors.accent : colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  emoji: {
    fontSize: FontSizes.body,
  },
  label: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
});
