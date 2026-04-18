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
import { Colors, Radius, Shadows, Spacing } from '../constants/theme';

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
          shadowColor: Colors.accent,
          shadowOpacity: 0.12,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
        }
      : undefined;

  const cardStyle = [
    s.card,
    {
      backgroundColor: colors.cardBg,
      borderColor: Colors.border,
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
      accessibilityLabel={accessibilityLabel}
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
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  elevated: {
    ...Shadows.medium,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.995 }],
  },
});

interface HealingCardSectionProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function HealingCardHeader({ children, style }: HealingCardSectionProps) {
  return <View style={[sectionStyles.header, style]}>{children}</View>;
}

export function HealingCardContent({ children, style }: HealingCardSectionProps) {
  return <View style={[sectionStyles.content, style]}>{children}</View>;
}

export function HealingCardFooter({ children, style }: HealingCardSectionProps) {
  return <View style={[sectionStyles.footer, style]}>{children}</View>;
}

const sectionStyles = StyleSheet.create({
  header: {
    marginBottom: Spacing.sm,
  },
  content: {
    gap: Spacing.sm,
  },
  footer: {
    marginTop: Spacing.md,
  },
});
