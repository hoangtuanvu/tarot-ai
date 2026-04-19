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
import { Gradients } from '../../constants/theme';
import { ScreenHeader } from '../../components/ScreenHeader';

const MAX_QUESTION_REFINEMENT_CHARS = 220;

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
  const { spread, question: questionParam } = useLocalSearchParams<{ spread: string; question: string }>();
  const [question, setQuestion] = useState(questionParam ?? '');
  const [suggestedSpreads, setSuggestedSpreads] = useState<SuggestedSpread[]>([]);
  const [selectedSpreadId, setSelectedSpreadId] = useState<string | null>(null);
  const spreadKey = SPREAD_LABELS[spread || 'single'] || 'single';
  const trimmedQuestion = question.trim();
  const remainingChars = Math.max(0, MAX_QUESTION_REFINEMENT_CHARS - question.length);

  const handleQuestionChange = (nextQuestion: string) => {
    setQuestion(nextQuestion.slice(0, MAX_QUESTION_REFINEMENT_CHARS));
  };

  const suggestionMutation = useMutation({
    mutationFn: () => agentApi.suggestSpreads(trimmedQuestion),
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
    if (questionParam && !spread && trimmedQuestion && suggestedSpreads.length === 0) {
      suggestionMutation.mutate();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mutation = useMutation({
    mutationFn: () => {
      const selectedSpread = suggestedSpreads.find((item) => item.id === selectedSpreadId);
      return agentApi.query({
        question: trimmedQuestion,
        spread: spread || 'single',
        spread_id: selectedSpreadId ?? undefined,
        spread_object: selectedSpread
          ? {
              id: selectedSpread.id,
              name: selectedSpread.name,
              description: selectedSpread.description,
              positions: selectedSpread.positions,
            }
          : undefined,
      });
    },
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
      <ScreenHeader title={t('tarot.chooseSpreadTitle')} titleColor="#2D2438" iconColor="#5D4E75" titleFontFamily="Lora_600SemiBold" />
      <KeyboardAvoidingView
        style={s.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <HealingCard variant="elevated" style={[s.infoCard, { backgroundColor: 'rgba(255,255,255,0.86)', borderColor: 'rgba(74,74,74,0.08)' }]}> 
            <Text style={[s.eyebrow, { color: '#5D4E75' }]}>{t(`tarot.${spreadKey}`)}</Text>
            <Text style={s.infoTitle}>{t('tarot.askQuestion')}</Text>
            <Text style={[s.body, { color: '#5D4E75' }]}>{t('tarot.readingIntro')}</Text>
          </HealingCard>

          <HealingCard style={[s.formCard, { backgroundColor: 'rgba(255,255,255,0.90)', borderColor: 'rgba(74,74,74,0.08)' }]}> 
            <Text style={[s.label, { color: '#2D2438' }]}>{t('tarot.readingSummaryTitle')}</Text>
            <Text style={[s.refineLabel, { color: '#8B7AA8' }]}>{t('tarot.refineQuestionLabel')}</Text>
            <TextInput
              style={[s.input, { backgroundColor: 'rgba(249,245,241,0.98)', color: '#2D2438', borderColor: 'rgba(74,74,74,0.08)' }]}
              placeholder={t('tarot.questionPlaceholder')}
              placeholderTextColor="#A89BB9"
              value={question}
              onChangeText={handleQuestionChange}
              multiline
              numberOfLines={5}
              maxLength={MAX_QUESTION_REFINEMENT_CHARS}
              textAlignVertical="top"
            />
            <Text style={[s.refineHint, { color: '#8B7AA8' }]}> 
              {t('tarot.refineQuestionHint', { remaining: remainingChars })}
            </Text>
            <HealingButton
              title={t('tarot.suggestSpreads')}
              variant="secondary"
              onPress={() => suggestionMutation.mutate()}
              disabled={!trimmedQuestion}
              loading={suggestionMutation.isPending}
              style={s.tarotPrimaryBtn}
              textStyle={s.tarotPrimaryBtnText}
            />

            {suggestedSpreads.length > 0 && (
              <View style={s.suggestionsWrap}>
                <Text style={s.suggestionTitle}> 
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
                          borderColor: selected ? '#8B7AA8' : 'rgba(74,74,74,0.08)',
                          backgroundColor: selected ? 'rgba(230,223,239,0.42)' : 'rgba(255,255,255,0.90)',
                        },
                      ]}
                      onPress={() => setSelectedSpreadId(suggestion.id)}
                      activeOpacity={0.88}
                    >
                      <Text style={[s.suggestionName, { color: '#2D2438' }]}>{suggestion.name}</Text>
                      <Text style={[s.suggestionBody, { color: '#5D4E75' }]}>{suggestion.description}</Text>
                      {suggestion.reason ? (
                        <Text style={[s.suggestionReason, { color: '#8B7AA8' }]}> 
                          {t('tarot.spreadReason', { reason: suggestion.reason })}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
            <HealingButton
              title={t('tarot.drawCardsBtn')}
              variant="secondary"
              onPress={() => mutation.mutate()}
              disabled={!trimmedQuestion}
              loading={mutation.isPending}
              style={s.tarotPrimaryBtn}
              textStyle={s.tarotPrimaryBtnText}
            />
          </HealingCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  content: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 44, gap: 16 },
  infoCard: { gap: 10 },
  formCard: { gap: 14 },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  infoTitle: {
    fontSize: 24,
    lineHeight: 32,
    color: '#2D2438',
    fontFamily: 'Lora_600SemiBold',
  },
  body: { fontSize: 15, lineHeight: 24, fontFamily: 'PlusJakartaSans_400Regular' },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#2D2438', fontFamily: 'Lora_600SemiBold' },
  refineLabel: { fontSize: 12, fontWeight: '600', marginTop: -6, marginBottom: 2, fontFamily: 'PlusJakartaSans_500Medium' },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
    minHeight: 112,
    marginBottom: 6,
    lineHeight: 21,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  refineHint: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: -2,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  suggestionsWrap: {
    gap: 8,
  },
  suggestionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2D2438',
    fontFamily: 'Lora_600SemiBold',
  },
  suggestionCard: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 4,
  },
  suggestionName: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  suggestionBody: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  suggestionReason: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  tarotPrimaryBtn: {
    borderColor: 'transparent',
    backgroundColor: '#8B4BD9',
    shadowColor: '#8B4BD9',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  tarotPrimaryBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
