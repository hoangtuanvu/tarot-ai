import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Greeting */}
        <Text style={[s.greeting, { color: colors.textMuted }]}>
          {t('home.greeting', { timeOfDay: t(`common.${getTimeOfDay()}`) })}
          {user?.name ? `, ${user.name}` : ''}
        </Text>

        {/* Daily Reading Card */}
        <TouchableOpacity
          style={[s.dailyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
          onPress={() => router.push('/(tabs)/tarot')}
          activeOpacity={0.8}
        >
          <View style={s.dailyCardHeader}>
            <Sparkles size={24} color={colors.accent} />
            <Text style={[s.dailyCardTitle, { color: colors.textPrimary }]}>
              {t('home.dailyReading')}
            </Text>
          </View>
          <Text style={[s.dailyCardSubtitle, { color: colors.textMuted }]}>
            {t('home.noReadingYet')}
          </Text>
          <View style={[s.startBtn, { backgroundColor: colors.accent }]}>
            <Text style={s.startBtnText}>{t('home.startReading')}</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  greeting: { fontSize: 15, marginBottom: 20 },
  dailyCard: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    marginBottom: 24,
  },
  dailyCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  dailyCardTitle: { fontSize: 18, fontWeight: '700' },
  dailyCardSubtitle: { fontSize: 14, lineHeight: 20, marginBottom: 20 },
  startBtn: { borderRadius: 12, padding: 14, alignItems: 'center' },
  startBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
