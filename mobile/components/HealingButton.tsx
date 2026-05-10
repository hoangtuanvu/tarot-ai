import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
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
import { AccentGradient, GoldGradient, FontSizes, Radius, Spacing } from '../constants/theme';

type HealingButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'cosmos';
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
  size = 'sm',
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
      gradient: AccentGradient,
    },
    cosmos: {
      backgroundColor: colors.goldAccent,
      borderColor: colors.goldAccent,
      textColor: '#FFFFFF',
      gradient: GoldGradient,
    },
    secondary: {
      backgroundColor: colors.accentLight,
      borderColor: 'rgba(15,15,15,0.10)',
      textColor: colors.accentDark,
      gradient: null,
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: colors.accent,
      textColor: colors.accent,
      gradient: null,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      textColor: colors.textSecondary,
      gradient: null,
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

  const buttonContent = loading ? (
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
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole={isInteractive ? 'button' : undefined}
      accessibilityState={{ disabled: isDisabled }}
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        { opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1 },
        pressed && !isDisabled ? s.pressed : undefined,
      ]}
      {...pressableProps}
    >
      {variant === 'primary' || variant === 'cosmos' ? (
        <LinearGradient
          colors={palette.gradient ?? AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            s.button,
            s.primaryButton,
            {
              minHeight: sizeStyles.minHeight,
              paddingHorizontal: sizeStyles.paddingHorizontal,
              shadowColor: colors.accent,
            },
            style,
          ]}
        >
          {buttonContent}
        </LinearGradient>
      ) : (
        <View
          style={[
            s.button,
            {
              backgroundColor: palette.backgroundColor,
              borderColor: palette.borderColor,
              minHeight: sizeStyles.minHeight,
              paddingHorizontal: sizeStyles.paddingHorizontal,
            },
            style,
          ]}
        >
          {buttonContent}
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
  primaryButton: {
    borderWidth: 0,
    shadowOpacity: Platform.OS === 'ios' ? 0.28 : 0,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    fontWeight: '600',
  },
  pressed: {
    transform: [{ scale: 0.99 }],
  },
});
