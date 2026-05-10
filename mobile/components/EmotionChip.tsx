import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { AccentGradient, FontSizes, Radius, Spacing } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';

interface EmotionChipProps {
  emoji: string;
  label: string;
  selected?: boolean;
  variant?: 'pill' | 'tile';
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function EmotionChip({
  emoji,
  label,
  selected = false,
  variant = 'pill',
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
    >
      {({ pressed }) => {
        const opacity = isDisabled ? 0.5 : pressed ? 0.85 : 1;

        if (selected) {
          return (
            <LinearGradient
              colors={variant === 'tile' ? [colors.bg, colors.bg] : AccentGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                s.chip,
                variant === 'tile' ? s.tileChip : undefined,
                s.selectedChip,
                variant === 'tile' ? s.selectedTileChip : undefined,
                variant === 'tile' ? { borderColor: colors.border } : undefined,
                { opacity },
                style,
              ]}
            >
              <Text style={variant === 'tile' ? s.tileEmoji : s.emoji}>{emoji}</Text>
              <Text
                style={[
                  s.label,
                  variant === 'tile' ? s.tileLabel : undefined,
                  s.selectedText,
                  variant === 'tile' ? s.selectedTileText : undefined,
                ]}
              >
                {label}
              </Text>
            </LinearGradient>
          );
        }

        return (
          <View
            style={[
              s.chip,
              variant === 'tile' ? s.tileChip : undefined,
              s.unselectedChip,
              { backgroundColor: colors.accentLight, borderColor: colors.accentMid },
              variant === 'tile' ? [s.unselectedTileChip, { backgroundColor: colors.bg, borderColor: colors.border }] : undefined,
              { opacity },
              style,
            ]}
          >
            <Text style={variant === 'tile' ? s.tileEmoji : s.emoji}>{emoji}</Text>
            <Text
              style={[
                s.label,
                variant === 'tile' ? s.tileLabel : undefined,
                s.unselectedText,
                { color: colors.accentDark },
                variant === 'tile' ? s.unselectedTileText : undefined,
              ]}
            >
              {label}
            </Text>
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
    justifyContent: 'center',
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
  },
  tileChip: {
    flexDirection: 'column',
    minHeight: 104,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  selectedTileChip: {
    borderColor: 'rgba(116, 116, 116, 0.35)',
    shadowColor: '#E6DFEF',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  unselectedTileChip: {
  },
  emoji: {
    fontSize: FontSizes.body,
  },
  tileEmoji: {
    fontSize: 34,
    marginBottom: 2,
  },
  label: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
  tileLabel: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 15,
    fontWeight: '500',
  },
  selectedText: {
    color: '#FFFFFF',
  },
  selectedTileText: {
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  unselectedText: {
  },
  unselectedTileText: {
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
});
