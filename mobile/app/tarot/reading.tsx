import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { agentApi } from '../../services/api';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
import { ScreenHeader } from '../../components/ScreenHeader';

const SPREAD_LABELS: Record<string, string> = {
  single: 'single',
  three_card: 'threeCard',
  daily: 'daily',
};

export default function ReadingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { spread } = useLocalSearchParams<{ spread: string }>();
  const [question, setQuestion] = useState('');
  const spreadKey = SPREAD_LABELS[spread || 'single'] || 'single';

  const mutation = useMutation({
    mutationFn: () => agentApi.query({ question, spread: spread || 'single' }),
    onSuccess: (data) => {
      router.push({ pathname: '/tarot/result', params: { data: JSON.stringify(data) } });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.detail || err?.message || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScreenHeader title={t('tarot.reading')} />
      <KeyboardAvoidingView
        style={s.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <HealingCard variant="elevated" style={s.infoCard}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t(`tarot.${spreadKey}`)}</Text>
            <SectionHeader title={t('tarot.askQuestion')} />
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('tarot.readingIntro')}</Text>
          </HealingCard>

          <HealingCard style={s.formCard}>
            <Text style={[s.label, { color: colors.textPrimary }]}>{t('tarot.readingSummaryTitle')}</Text>
            <TextInput
              style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder={t('tarot.questionPlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              value={question}
              onChangeText={setQuestion}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
            <HealingButton
              title={t('tarot.drawCards')}
              onPress={() => mutation.mutate()}
              disabled={!question.trim()}
              loading={mutation.isPending}
            />
          </HealingCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  content: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36, gap: 16 },
  infoCard: { gap: 10 },
  formCard: { gap: 14 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  body: { fontSize: 14, lineHeight: 21 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    fontSize: 15,
    minHeight: 120,
    marginBottom: 6,
  },
});
