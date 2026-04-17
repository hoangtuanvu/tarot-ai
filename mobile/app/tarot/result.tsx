import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { ScreenHeader } from '../../components/ScreenHeader';

export default function ResultScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: dataStr } = useLocalSearchParams<{ data: string }>();

  let readingData: any = null;
  try {
    readingData = dataStr ? JSON.parse(dataStr) : null;
  } catch {
    readingData = null;
  }

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('tarot.reading')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            {/* Cards */}
            {readingData.cards?.map((card: any, idx: number) => (
              <View key={idx} style={[s.cardBox, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <Text style={[s.cardName, { color: colors.accent }]}>
                  {card.name} {card.reversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                </Text>
                {card.content && (
                  <Text style={[s.cardContent, { color: colors.textSecondary }]}>{card.content}</Text>
                )}
              </View>
            ))}

            {/* Interpretation */}
            {readingData.reading_text && (
              <View style={[s.interpretation, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={colors.accent} />
                  <Text style={[s.interpTitle, { color: colors.textPrimary }]}>{t('tarot.interpretation')}</Text>
                </View>
                <Text style={[s.interpText, { color: colors.textSecondary }]}>{readingData.reading_text}</Text>
              </View>
            )}
          </>
        ) : (
          <Text style={[s.errorText, { color: colors.textMuted }]}>{t('common.error')}</Text>
        )}

        {/* New Reading Button */}
        <TouchableOpacity
          style={[s.newBtn, { backgroundColor: colors.accent }]}
          onPress={() => router.dismissAll()}
          activeOpacity={0.8}
        >
          <Text style={s.newBtnText}>{t('tarot.newReading')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  cardBox: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardName: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  cardContent: { fontSize: 14, lineHeight: 22 },
  interpretation: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginTop: 12,
    marginBottom: 24,
  },
  interpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  interpTitle: { fontSize: 16, fontWeight: '700' },
  interpText: { fontSize: 14, lineHeight: 22 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
  newBtn: { borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  newBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
