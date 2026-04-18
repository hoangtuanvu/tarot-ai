import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../constants/ThemeContext';

export interface Spread {
  id: string;
  icon: string;
  name: string;
  description: string;
  badge?: string;
}

interface SpreadListCardProps {
  spread: Spread;
  onPress: () => void;
}

export function SpreadListCard({ spread, onPress }: SpreadListCardProps) {
  const { colors } = useTheme();

  const handlePress = () => {
    Haptics.selectionAsync();
    onPress();
  };

  return (
    <TouchableOpacity
      style={[s.row, { backgroundColor: 'rgba(255,255,255,0.55)', borderColor: 'rgba(180,140,255,0.2)' }]}
      onPress={handlePress}
      activeOpacity={0.82}
    >
      <View style={[s.iconWrap, { backgroundColor: colors.accentLight }]}>
        <Text style={s.icon}>{spread.icon}</Text>
      </View>
      <View style={s.textWrap}>
        <Text style={[s.name, { color: colors.textPrimary }]}>{spread.name}</Text>
        <Text style={[s.desc, { color: colors.textMuted }]}>{spread.description}</Text>
        {spread.badge ? (
          <Text style={[s.badge, { color: colors.accent }]}>{spread.badge}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  icon: { fontSize: 18 },
  textWrap: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: '700', lineHeight: 20 },
  desc: { fontSize: 12, lineHeight: 17 },
  badge: { fontSize: 10, fontWeight: '600', marginTop: 2, opacity: 0.8 },
});
