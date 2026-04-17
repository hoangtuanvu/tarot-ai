import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Sparkles, Star, Sun } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';

const SPREADS = [
  { key: 'single', icon: Star, route: '/tarot/reading?spread=single' },
  { key: 'threeCard', icon: Sparkles, route: '/tarot/reading?spread=three_card' },
  { key: 'daily', icon: Sun, route: '/tarot/reading?spread=daily' },
] as const;

export default function TarotScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('tarot.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('tarot.chooseSpread')}</Text>

        {SPREADS.map(({ key, icon: Icon, route }) => (
          <TouchableOpacity
            key={key}
            style={[s.spreadCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
            onPress={() => router.push(route as any)}
            activeOpacity={0.8}
          >
            <Icon size={28} color={colors.accent} strokeWidth={1.5} />
            <View style={s.spreadInfo}>
              <Text style={[s.spreadTitle, { color: colors.textPrimary }]}>
                {t(`tarot.${key}`)}
              </Text>
              <Text style={[s.spreadDesc, { color: colors.textMuted }]}>
                {t(`tarot.${key}Desc`)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 14, marginBottom: 24 },
  spreadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginBottom: 12,
    gap: 16,
  },
  spreadInfo: { flex: 1 },
  spreadTitle: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
  spreadDesc: { fontSize: 13 },
});
