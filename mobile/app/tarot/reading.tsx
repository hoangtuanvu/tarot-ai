import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { agentApi, SuggestedSpread } from '../../services/api';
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
  five_card: 'fiveCard',
  clarity_three: 'clarityThree',
  action_three: 'actionThree',
};

export default function ReadingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { spread, question: questionParam } = useLocalSearchParams<{ spread: string; question: string }>();
  const [question, setQuestion] = useState(questionParam ?? '');
  const [suggestedSpreads, setSuggestedSpreads] = useState<SuggestedSpread[]>([]);
  const [selectedSpreadId, setSelectedSpreadId] = useState<string | null>(null);
  const spreadKey = SPREAD_LABELS[spread || 'single'] || 'single';

  const suggestionMutation = useMutation({
    mutationFn: () => agentApi.suggestSpreads(question.trim()),
    onSuccess: (data) => {
      const spreads = data?.spreads ?? [];
      setSuggestedSpreads(spreads);
      if (!selectedSpreadId && spreads.length > 0) {
        setSelectedSpreadId(spreads[0].id);
      }
    },
    onError: (err: any) => {
      const message = err?.response?.data?.detail || err?.message || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  useEffect(() => {
    if (questionParam && !spread && question.trim() && suggestedSpreads.length === 0) {
      suggestionMutation.mutate();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mutation = useMutation({
    mutationFn: () =>
      agentApi.query({
        question,
        spread: spread || 'single',
        spread_id: selectedSpreadId ?? undefined,
      }),
    onSuccess: (data) => {
      router.push({
        pathname: '/tarot/result',
        params: {
          data: JSON.stringify({
            ...data,
            question,
            selected_spread_id: selectedSpreadId,
            selected_spread_name:
              suggestedSpreads.find((spreadItem) => spreadItem.id === selectedSpreadId)?.name ?? null,
          }),
        },
      });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.detail || err?.message || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScreenHeader title={t('tarot.chooseSpreadTitle')} />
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
              title={t('tarot.suggestSpreads')}
              variant="secondary"
              onPress={() => suggestionMutation.mutate()}
              disabled={!question.trim()}
              loading={suggestionMutation.isPending}
            />

            {suggestedSpreads.length > 0 && (
              <View style={s.suggestionsWrap}>
                <Text style={[s.suggestionTitle, { color: colors.textPrimary }]}> 
                  {t('tarot.suggestedSpreads')}
                </Text>
                {suggestedSpreads.map((suggestion) => {
                  const selected = suggestion.id === selectedSpreadId;
                  return (
                    <TouchableOpacity
                      key={suggestion.id}
                      style={[
                        s.suggestionCard,
                        {
                          borderColor: selected ? colors.accent : colors.border,
                          backgroundColor: selected ? colors.accentLight : colors.cardBg,
                        },
                      ]}
                      onPress={() => setSelectedSpreadId(suggestion.id)}
                      activeOpacity={0.88}
                    >
                      <Text style={[s.suggestionName, { color: colors.textPrimary }]}>{suggestion.name}</Text>
                      <Text style={[s.suggestionBody, { color: colors.textSecondary }]}>{suggestion.description}</Text>
                      {suggestion.reason ? (
                        <Text style={[s.suggestionReason, { color: colors.textMuted }]}> 
                          {t('tarot.spreadReason', { reason: suggestion.reason })}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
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
  suggestionsWrap: {
    gap: 8,
  },
  suggestionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  suggestionCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 4,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: '700',
  },
  suggestionBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  suggestionReason: {
    fontSize: 12,
    lineHeight: 16,
  },
});
