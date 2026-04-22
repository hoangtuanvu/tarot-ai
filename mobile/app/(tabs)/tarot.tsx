import React from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { router, useFocusEffect } from 'expo-router';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { SpreadListCard, type Spread } from '../../components/SpreadListCard';
import { Gradients } from '../../constants/theme';
import { useTheme } from '../../constants/ThemeContext';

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
  const { t } = useTranslation();
  const { colors } = useTheme();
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

  const handleSpreadPress = (spreadId: string) => {
    const params = question.trim()
      ? `/tarot/reading?spread=${spreadId}&question=${encodeURIComponent(question.trim())}`
      : `/tarot/reading?spread=${spreadId}`;
    router.push(params as any);
  };

  const handleSuggestPress = () => {
    if (!question.trim()) return;
    setIsRoutingSuggestion(true);
    router.push(`/tarot/random?question=${encodeURIComponent(question.trim())}` as any);
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <View style={s.heroBadgeRow}>
            <Text style={[s.eyebrow, { color: colors.accentDark, backgroundColor: colors.accentSubtle }]}>✦ LIVE PREVIEW</Text>
          </View>
          <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
            {t('tarot.title')}
          </LoraText>
          <Text style={[s.subtitle, { color: colors.accentDark }]}>
            {t('tarot.readingIntro')}
          </Text>
          <Animated.Text style={[s.glyph, { color: colors.accent, transform: [{ scale: breatheAnim }] }]}>✦</Animated.Text>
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
          {SPREADS.map((spread) => (
            <SpreadListCard
              key={spread.id}
              spread={{
                ...spread,
                name: t(spread.name),
                description: t(spread.description),
                badge: spread.badge ? t(spread.badge) : undefined,
              }}
              onPress={() => handleSpreadPress(spread.id)}
              darkVariant={false}
            />
          ))}
        </View>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 110, gap: 16 },
  hero: { alignItems: 'flex-start', gap: 8, paddingBottom: 2 },
  heroBadgeRow: { alignSelf: 'center' },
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
  title: { fontSize: 36, lineHeight: 44, textAlign: 'left' },
  subtitle: { fontSize: 18, lineHeight: 30, textAlign: 'left', paddingRight: 8, fontFamily: 'PlusJakartaSans_500Medium' },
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
  metaLine: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 12,
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  orLabel: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  spreadList: { gap: 12 },

});
