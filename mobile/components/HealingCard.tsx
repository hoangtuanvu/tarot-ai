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
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  pressableProps?: Omit<PressableProps, 'onPress' | 'style' | 'disabled'>;
  viewProps?: Omit<ViewProps, 'style'>;
}

export function HealingCard({
  children,
  variant = 'default',
  onPress,
  disabled,
  style,
  contentStyle,
  pressableProps,
  viewProps,
}: HealingCardProps) {
  const { colors } = useTheme();
  const cardStyle = [
    s.card,
    {
      backgroundColor: colors.cardBg,
      borderColor: colors.border,
    },
    variant === 'elevated' ? s.elevated : undefined,
    style,
  ];

  const body = <View style={[cardStyle, contentStyle]}>{children}</View>;

  if (!onPress) {
    return (
      <View {...viewProps}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [pressed && !disabled ? s.pressed : undefined]}
      {...pressableProps}
    >
      {body}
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
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.94,
  },
});
