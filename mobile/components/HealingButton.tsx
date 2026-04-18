import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';

import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../constants/theme';

type HealingButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type HealingButtonSize = 'sm' | 'md' | 'lg';

interface HealingButtonProps {
  title: string;
  variant?: HealingButtonVariant;
  size?: HealingButtonSize;
  loading?: boolean;
  disabled?: boolean;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  leftSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  pressableProps?: Omit<PressableProps, 'style' | 'onPress' | 'disabled'>;
}

export function HealingButton({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onPress,
  accessibilityLabel,
  leftSlot,
  style,
  textStyle,
  pressableProps,
}: HealingButtonProps) {
  const { colors } = useTheme();
  const isInteractive = typeof onPress === 'function';
  const isDisabled = disabled || loading || !isInteractive;

  const palette = {
    primary: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
      textColor: colors.cardBg,
    },
    secondary: {
      backgroundColor: colors.accentLight,
      borderColor: colors.accentLight,
      textColor: colors.textPrimary,
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: colors.accent,
      textColor: colors.accent,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      textColor: colors.textSecondary,
    },
  }[variant];

  const sizeStyles = {
    sm: {
      minHeight: 44,
      paddingHorizontal: Spacing.lg,
      labelSize: FontSizes.body,
    },
    md: {
      minHeight: 48,
      paddingHorizontal: Spacing.xl,
      labelSize: FontSizes.bodyLg,
    },
    lg: {
      minHeight: 54,
      paddingHorizontal: Spacing.xxl,
      labelSize: FontSizes.titleSm,
    },
  }[size];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isInteractive ? 'button' : undefined}
      accessibilityState={{ disabled: isDisabled }}
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: palette.backgroundColor,
          borderColor: palette.borderColor,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          minHeight: sizeStyles.minHeight,
          paddingHorizontal: sizeStyles.paddingHorizontal,
        },
        pressed && !isDisabled ? s.pressed : undefined,
        style,
      ]}
      {...pressableProps}
    >
      {loading ? (
        <ActivityIndicator color={palette.textColor} />
      ) : (
        <View style={s.contentRow}>
          {leftSlot}
          <Text
            style={[s.label, { color: palette.textColor, fontSize: sizeStyles.labelSize }, textStyle]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontWeight: '700',
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
});
