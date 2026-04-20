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
import { Send, Sparkles } from 'lucide-react-native';
import { agentApi, SuggestedSpread } from '../../services/api';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { Gradients } from '../../constants/theme';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';
import { isRequestTimeoutError, withTimeout } from '../../utils/requestTimeout';

const MAX_QUESTION_REFINEMENT_CHARS = 220;
const REQUEST_TIMEOUT_MS = 18000;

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
  const { spread, question: questionParam } = useLocalSearchParams<{
    spread: string;
    question: string;
  }>();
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
    mutationFn: () => withTimeout(agentApi.suggestSpreads(trimmedQuestion), REQUEST_TIMEOUT_MS),
    onSuccess: (data) => {
      const spreads = data?.spreads ?? [];
      setSuggestedSpreads(spreads);
      if (!selectedSpreadId && spreads.length > 0) {
        setSelectedSpreadId(spreads[0].id);
      }
    },
    onError: (err: any) => {
      const message = isRequestTimeoutError(err)
        ? t('common.requestTimeout')
        : err?.response?.data?.detail || err?.message || t('common.error');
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
      return withTimeout(
        agentApi.query({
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
        }),
        REQUEST_TIMEOUT_MS,
      );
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
      const message = isRequestTimeoutError(err)
        ? t('common.requestTimeout')
        : err?.response?.data?.detail || err?.message || t('common.error');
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
              variant="outline"
              onPress={() => suggestionMutation.mutate()}
              disabled={!trimmedQuestion}
              loading={suggestionMutation.isPending}
              leftSlot={<Sparkles size={15} color="#4F6580" />}
              style={s.tarotSuggestBtn}
              textStyle={s.tarotSuggestBtnText}
            />

            {suggestionMutation.isPending ? (
              <HealingCard style={[s.loadingCard, { backgroundColor: 'rgba(255,255,255,0.88)', borderColor: 'rgba(118,209,204,0.45)' }]}>
                <TarotLoadingSpinner
                  title={t('tarot.loadingAnalyzing')}
                  subtitle={t('tarot.loadingEnergizing')}
                />
              </HealingCard>
            ) : null}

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
              variant="primary"
              onPress={() => mutation.mutate()}
              disabled={!trimmedQuestion}
              loading={mutation.isPending}
              leftSlot={<Send size={15} color="#FFFFFF" />}
              style={s.tarotDrawBtn}
              textStyle={s.tarotDrawBtnText}
            />
          </HealingCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  content: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 112, gap: 14 },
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
    fontSize: 22,
    lineHeight: 30,
    color: '#2D2438',
    fontFamily: 'Lora_600SemiBold',
  },
  body: { fontSize: 14, lineHeight: 22, fontFamily: 'PlusJakartaSans_400Regular' },
  label: { fontSize: 15, marginBottom: 10, color: '#2D2438', fontFamily: 'Lora_600SemiBold' },
  refineLabel: { fontSize: 11, marginTop: -4, marginBottom: 2, fontFamily: 'PlusJakartaSans_500Medium' },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    fontSize: 14,
    minHeight: 108,
    marginBottom: 6,
    lineHeight: 20,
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
    fontSize: 14,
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
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  suggestionBody: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  suggestionReason: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  tarotSuggestBtn: {
    borderColor: 'rgba(92,74,120,0.25)',
    backgroundColor: 'rgba(244,239,250,0.92)',
  },
  tarotSuggestBtnText: {
    color: '#5C4A78',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  loadingCard: {
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  tarotDrawBtn: {
    borderColor: 'transparent',
    backgroundColor: '#5C4A78',
    shadowColor: '#5C4A78',
    shadowOpacity: 0.34,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  tarotDrawBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
