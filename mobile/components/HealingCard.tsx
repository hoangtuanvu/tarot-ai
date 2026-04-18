import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  View,
  ViewProps,
  ViewStyle,
} from 'react-native';

import { useTheme } from '../constants/ThemeContext';

type HealingCardVariant = 'default' | 'elevated';

interface HealingCardProps {
  children: React.ReactNode;
  variant?: HealingCardVariant;
  onPress?: PressableProps['onPress'];
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  containerProps?: Omit<ViewProps, 'children' | 'style'>;
  pressableProps?: Omit<PressableProps, 'children' | 'disabled' | 'onPress' | 'style'>;
}

export function HealingCard({
  children,
  variant = 'default',
  onPress,
  disabled,
  accessibilityLabel,
  style,
  contentStyle,
  containerProps,
  pressableProps,
}: HealingCardProps) {
  const { colors } = useTheme();
  const isPressable = Boolean(onPress);
  const elevatedStyle =
    variant === 'elevated'
      ? {
          shadowColor: colors.textPrimary,
        }
      : undefined;

  const cardStyle = [
    s.card,
    {
      backgroundColor: colors.cardBg,
      borderColor: colors.border,
    },
    variant === 'elevated' ? s.elevated : undefined,
    elevatedStyle,
    style,
    contentStyle,
  ];

  if (!isPressable) {
    return (
      <View style={cardStyle} {...containerProps}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      accessibilityLabel={accessibilityLabel ?? 'Card'}
      style={({ pressed }) => [pressed && !disabled ? s.pressed : undefined]}
      {...pressableProps}
    >
      <View style={cardStyle} {...containerProps}>
        {children}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  elevated: {
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.94,
  },
});
