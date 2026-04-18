import React from 'react';
import { Pressable, PressableProps, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '../constants/ThemeContext';
import { FontSizes, Spacing } from '../constants/theme';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: PressableProps['onPress'];
  actionAccessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({
  title,
  actionLabel,
  onActionPress,
  actionAccessibilityLabel,
  style,
}: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={[s.row, style]}>
      <Text style={[s.title, { color: colors.textPrimary }]}>{title}</Text>
      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityState={{ disabled: false }}
          accessibilityLabel={actionAccessibilityLabel ?? actionLabel}
          hitSlop={8}
        >
          <Text
            style={[
              s.action,
              {
                color: colors.accent,
              },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : actionLabel ? (
        <Text style={[s.action, { color: colors.textMuted }]}>{actionLabel}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  title: {
    fontSize: FontSizes.titleLg,
    fontWeight: '700',
    flexShrink: 1,
  },
  action: {
    fontSize: FontSizes.body,
    fontWeight: '600',
  },
});
