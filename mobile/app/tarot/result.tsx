import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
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
    <GradientScreen colors={Gradients.tarot}>
      <ScreenHeader title={t('tarot.reading')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            <HealingCard variant="elevated" style={s.summaryCard}>
              <SectionHeader title={t('tarot.resultSummaryTitle')} />
              <Text style={[s.summaryText, { color: colors.textSecondary }]}>
                {readingData.reading_text || t('tarot.interpretation')}
              </Text>
            </HealingCard>

            {readingData.cards?.map((card: any, idx: number) => (
              <HealingCard key={idx} style={s.cardBox}>
                <Text style={[s.cardName, { color: colors.accent }]}>
                  {card.name} {card.reversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                </Text>
                {card.content && (
                  <Text style={[s.cardContent, { color: colors.textSecondary }]}>{card.content}</Text>
                )}
              </HealingCard>
            ))}

            {readingData.reading_text && (
              <HealingCard variant="elevated" style={s.interpretation}>
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={colors.accent} />
                  <SectionHeader title={t('tarot.interpretation')} style={s.interpretationHeader} />
                </View>
                <Text style={[s.interpText, { color: colors.textSecondary }]}>{readingData.reading_text}</Text>
              </HealingCard>
            )}
          </>
        ) : (
          <HealingCard style={s.errorCard}>
            <Text style={[s.errorText, { color: colors.textMuted }]}>{t('tarot.resultFallback')}</Text>
          </HealingCard>
        )}

        <HealingButton
          title={t('tarot.newReading')}
          onPress={() => router.dismissAll()}
        />
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  summaryCard: {
    gap: 10,
    marginBottom: 16,
  },
  summaryText: { fontSize: 14, lineHeight: 22 },
  cardBox: {
    marginBottom: 12,
  },
  cardName: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  cardContent: { fontSize: 14, lineHeight: 22 },
  interpretation: {
    marginTop: 12,
    marginBottom: 24,
    gap: 8,
  },
  interpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  interpretationHeader: { flex: 1 },
  interpText: { fontSize: 14, lineHeight: 22 },
  errorCard: { marginTop: 24, marginBottom: 24 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
});
