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

type HealingButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';

interface HealingButtonProps {
  title: string;
  variant?: HealingButtonVariant;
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
          opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1,
        },
        style,
      ]}
      {...pressableProps}
    >
      {loading ? (
        <ActivityIndicator color={palette.textColor} />
      ) : (
        <View style={s.contentRow}>
          {leftSlot}
          <Text style={[s.label, { color: palette.textColor }, textStyle]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
  },
});
