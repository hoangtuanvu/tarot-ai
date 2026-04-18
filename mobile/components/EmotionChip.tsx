import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { useTheme } from '../constants/ThemeContext';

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
          opacity: isDisabled ? 0.5 : pressed ? 0.88 : 1,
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
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  emoji: {
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
});
