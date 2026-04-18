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
import { router } from 'expo-router';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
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
  { id: 'single', icon: '🌙', name: 'tarot.single', description: 'tarot.singleDesc' },
  { id: 'three_card', icon: '⚡', name: 'tarot.threeCard', description: 'tarot.threeCardDesc' },
  { id: 'five_card', icon: '🌟', name: 'tarot.fiveCard', description: 'tarot.fiveCardDesc' },
  { id: 'clarity_three', icon: '💫', name: 'tarot.clarityThree', description: 'tarot.clarityThreeDesc', badge: 'tarot.clarificationSpreadLabel' },
  { id: 'action_three', icon: '🎯', name: 'tarot.actionThree', description: 'tarot.actionThreeDesc' },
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

  const handleSpreadPress = (spreadId: string) => {
    const params = question.trim()
      ? `/tarot/reading?spread=${spreadId}&question=${encodeURIComponent(question.trim())}`
      : `/tarot/reading?spread=${spreadId}`;
    router.push(params as any);
  };

  const handleSuggestPress = () => {
    if (!question.trim()) return;
    router.push(`/tarot/reading?question=${encodeURIComponent(question.trim())}` as any);
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <Text style={[s.eyebrow, { color: colors.accent }]}>✦ T A R O T ✦</Text>
          <Animated.Text style={[s.glyph, { transform: [{ scale: breatheAnim }] }]}>
            🔮
          </Animated.Text>
          <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
            {t('tarot.title')}
          </LoraText>
          <Text style={[s.subtitle, { color: colors.textMuted }]}>
            {t('tarot.readingIntro')}
          </Text>
        </View>

        {/* Question input */}
        <HealingCard style={s.questionCard}>
          <Text style={[s.questionLabel, { color: colors.accent }]}>
            {t('tarot.askQuestion')}
          </Text>
          <TextInput
            style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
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
            variant="secondary"
            onPress={handleSuggestPress}
            disabled={!question.trim()}
          />
        </HealingCard>

        {/* Spreads list */}
        <Text style={[s.orLabel, { color: colors.textMuted }]}>{t('tarot.orChooseSpread')}</Text>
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
            />
          ))}
        </View>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100, gap: 14 },
  hero: { alignItems: 'center', gap: 8, paddingBottom: 4 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 3, textTransform: 'uppercase' },
  glyph: { fontSize: 40 },
  title: { fontSize: 22, textAlign: 'center' },
  subtitle: { fontSize: 13, lineHeight: 20, textAlign: 'center', paddingHorizontal: 16 },
  questionCard: { gap: 10 },
  questionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    lineHeight: 20,
  },
  orLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', letterSpacing: 0.3 },
  spreadList: { gap: 10 },
});
