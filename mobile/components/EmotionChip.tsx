import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { AccentGradient, Colors, FontSizes, Radius, Spacing } from '../constants/theme';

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
  const isInteractive = typeof onPress === 'function';
  const isDisabled = disabled || !isInteractive;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isInteractive ? 'button' : undefined}
      accessibilityState={{ disabled: isDisabled, selected }}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      {({ pressed }) => {
        const opacity = isDisabled ? 0.5 : pressed ? 0.85 : 1;

        if (selected) {
          return (
            <LinearGradient
              colors={AccentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[s.chip, s.selectedChip, { opacity }, style]}
            >
              <Text style={s.emoji}>{emoji}</Text>
              <Text style={[s.label, s.selectedText]}>{label}</Text>
            </LinearGradient>
          );
        }

        return (
          <View
            style={[
              s.chip,
              s.unselectedChip,
              {
                opacity,
              },
              style,
            ]}
          >
            <Text style={s.emoji}>{emoji}</Text>
            <Text style={[s.label, s.unselectedText]}>{label}</Text>
          </View>
        );
      }}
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
  selectedChip: {
    borderColor: 'transparent',
  },
  unselectedChip: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accentMid,
  },
  emoji: {
    fontSize: FontSizes.body,
  },
  label: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
  selectedText: {
    color: '#FFFFFF',
  },
  unselectedText: {
    color: Colors.accentDark,
  },
});
