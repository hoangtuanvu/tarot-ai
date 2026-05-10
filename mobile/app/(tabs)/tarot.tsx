import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { SpreadListCard, type Spread } from '../../components/SpreadListCard';
import { useTheme } from '../../constants/ThemeContext';
import { agentApi } from '../../services/api';
import { analytics } from '../../services/analytics';

function isJestRuntime(): boolean {
  const env = (process as unknown as { env?: Record<string, string | undefined> }).env;
  const runtime = globalThis as { jest?: unknown };
  return Boolean(runtime.jest || env?.JEST_WORKER_ID || env?.NODE_ENV === 'test');
}

const SPREADS: Spread[] = [
  { id: 'single', icon: '🌙', name: 'tarot.single', description: 'tarot.singleDesc', previewSlots: 1 },
  { id: 'three_card', icon: '⚡', name: 'tarot.threeCard', description: 'tarot.threeCardDesc', previewSlots: 3 },
  { id: 'five_card', icon: '🌟', name: 'tarot.fiveCard', description: 'tarot.fiveCardDesc', previewSlots: 5 },
  { id: 'clarity_three', icon: '💫', name: 'tarot.clarityThree', description: 'tarot.clarityThreeDesc', badge: 'tarot.clarificationSpreadLabel', previewSlots: 3 },
  { id: 'action_three', icon: '🎯', name: 'tarot.actionThree', description: 'tarot.actionThreeDesc', previewSlots: 3 },
];

export default function TarotScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients } = useTheme();

  // ── Personalized question chips ──────────────────────────────────────────
  const lang = i18n.language.startsWith('vi') ? 'vi' : 'en';
  const todayKey = `tarot_suggestions_${new Date().toISOString().slice(0, 10)}_${lang}`;
  const [suggestedChips, setSuggestedChips] = React.useState<string[] | null>(null);
  const [chipsLoading, setChipsLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    async function loadChips() {
      try {
        const cached = await AsyncStorage.getItem(todayKey);
        if (cached) {
          const parsed: string[] = JSON.parse(cached);
          if (!cancelled && Array.isArray(parsed) && parsed.length === 3) {
            setSuggestedChips(parsed);
            setChipsLoading(false);
            return;
          }
        }
        const data = await agentApi.getSuggestedQuestions(lang);
        if (!cancelled && data?.questions?.length === 3) {
          await AsyncStorage.setItem(todayKey, JSON.stringify(data.questions));
          setSuggestedChips(data.questions);
        }
      } catch {
        // Silently fall back to hardcoded i18n chips
      } finally {
        if (!cancelled) setChipsLoading(false);
      }
    }
    loadChips();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);
  const breatheAnim = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (isJestRuntime()) {
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheAnim, { toValue: 1.1, duration: 2000, useNativeDriver: true }),
        Animated.timing(breatheAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);
  const [question, setQuestion] = React.useState('');
  const [isRoutingSuggestion, setIsRoutingSuggestion] = React.useState(false);

  useFocusEffect(
    React.useCallback(() => {
      setIsRoutingSuggestion(false);
    }, []),
  );

  const { prefillQuestion, suggestedSpread } = useLocalSearchParams<{
    prefillQuestion?: string;
    suggestedSpread?: string;
  }>();

  // Pre-fill question from bridge navigation
  React.useEffect(() => {
    if (prefillQuestion && prefillQuestion.trim()) {
      // Params arrive as raw strings (not URL-encoded) from router.push({params:...}).
      // decodeURIComponent is a no-op for plain text but throws on bare `%` from LLM output.
      try {
        setQuestion(decodeURIComponent(prefillQuestion.trim()));
      } catch {
        setQuestion(prefillQuestion.trim());
      }
    }
  }, [prefillQuestion]);

  const handleSpreadPress = useCallback(
    (spreadId: string) => {
      const hasQuestion = Boolean(question.trim());
      analytics.tarotSpreadSelected(spreadId, hasQuestion);
      const params = question.trim()
        ? `/tarot/reading?spread=${spreadId}&question=${encodeURIComponent(question.trim())}`
        : `/tarot/reading?spread=${spreadId}`;
      router.push(params as any);
    },
    [question],
  );

  const handleSuggestPress = () => {
    if (!question.trim()) return;
    analytics.tarotAiSuggestPressed(question.trim().length);
    setIsRoutingSuggestion(true);
    router.push(`/tarot/random?question=${encodeURIComponent(question.trim())}` as any);
  };

  // Translated spreads are stable across re-renders caused by question typing.
  // Only re-computed when language changes (very rare during a session).
  const translatedSpreads = useMemo(
    () =>
      SPREADS.map((spread) => ({
        ...spread,
        name: t(spread.name),
        description: t(spread.description),
        badge: spread.badge ? t(spread.badge) : undefined,
      })),
    [t],
  );

  return (
    <GradientScreen colors={gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
            {t('tarot.title')}
          </LoraText>
          <Text style={[s.subtitle, { color: colors.accentDark }]}>
            {t('tarot.readingIntro')}
          </Text>
          <View style={s.heroBadgeRow}>
            <Text style={[s.eyebrow, { color: colors.accentDark, backgroundColor: colors.accentSubtle }]}>✦ LIVE PREVIEW</Text>
            <Animated.Text style={[s.glyph, { color: colors.accent, transform: [{ scale: breatheAnim }] }]}>✦</Animated.Text>
          </View>
        </View>

        {/* Question input */}
        <HealingCard style={[s.questionCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <Text style={[s.questionLabel, { color: colors.textPrimary }]}>
            {t('tarot.askQuestion')}
          </Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.bg, color: colors.textPrimary, borderColor: colors.border }]}
            placeholder={t('tarot.questionPlaceholderLanding')}
            placeholderTextColor={colors.textPlaceholder}
            value={question}
            onChangeText={setQuestion}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {/* Suggested questions */}
          <View style={s.suggestionWrap}>
            <Text style={[s.suggestionLabel, { color: colors.textSecondary }]}>
              {t('tarot.questionSuggestions')}
            </Text>
            <View style={s.chipRow}>
              {chipsLoading ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                (suggestedChips ?? [
                  t('tarot.questionExample1'),
                  t('tarot.questionExample2'),
                  t('tarot.questionExample3'),
                ]).map((example) => (
                  <Pressable
                    key={example}
                    style={({ pressed }) => [
                      s.chip,
                      {
                        backgroundColor: pressed
                          ? 'rgba(164,158,224,0.25)'
                          : 'rgba(230,223,239,0.30)',
                        borderColor: 'rgba(168,155,185,0.25)',
                      },
                    ]}
                    onPress={() => setQuestion(example)}
                  >
                    <Text style={[s.chipText, { color: colors.textSecondary }]}>{example}</Text>
                  </Pressable>
                ))
              )}
            </View>
          </View>

          <HealingButton
            title={t('tarot.suggestSpreadsBtn')}
            onPress={handleSuggestPress}
            loading={isRoutingSuggestion}
            disabled={!question.trim()}
            style={s.primaryCta}
            textStyle={s.primaryCtaText}
          />
        </HealingCard>

        {/* Spreads list */}
        <Text style={[s.orLabel, { color: colors.accentDark }]}>{t('tarot.orChooseSpread')}</Text>
        <View style={s.spreadList}>
          {translatedSpreads.map((spread) => {
            const isSuggested = suggestedSpread === spread.id;
            return (
              <View
                key={spread.id}
                style={isSuggested ? {
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: colors.accent,
                } : undefined}
              >
                <SpreadListCard
                  spread={spread}
                  onPress={() => handleSpreadPress(spread.id)}
                  darkVariant={false}
                />
              </View>
            );
          })}
        </View>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 110, gap: 16 },
  hero: { alignItems: 'center', gap: 8, paddingBottom: 2 },
  heroBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center' },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  glyph: { fontSize: 24, alignSelf: 'center' },
  title: { fontSize: 28, lineHeight: 36, textAlign: 'center' },
  subtitle: { fontSize: 14, lineHeight: 20, textAlign: 'center', fontFamily: 'PlusJakartaSans_500Medium' },
  questionCard: { gap: 10 },
  questionLabel: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
    fontFamily: 'Lora_600SemiBold',
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
    minHeight: 92,
    lineHeight: 21,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  primaryCta: {
    borderColor: 'transparent',
    marginTop: 4,
    shadowOpacity: 0.30,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  orLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  spreadList: { gap: 12 },
  suggestionWrap: { gap: 8 },
  suggestionLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_400Regular',
  },

});
