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
import { Sparkles } from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { SpreadListCard, type Spread } from '../../components/SpreadListCard';
import { Gradients } from '../../constants/theme';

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

  const handleSpreadPress = (spreadId: string) => {
    const params = question.trim()
      ? `/tarot/reading?spread=${spreadId}&question=${encodeURIComponent(question.trim())}`
      : `/tarot/reading?spread=${spreadId}`;
    router.push(params as any);
  };

  const handleSuggestPress = () => {
    if (!question.trim()) return;
    setIsRoutingSuggestion(true);
    router.push(`/tarot/reading?question=${encodeURIComponent(question.trim())}&auto_suggest=1` as any);
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <View style={s.heroBadgeRow}>
            <Text style={[s.eyebrow, { color: '#5D4E75' }]}>✦ LIVE PREVIEW</Text>
          </View>
          <LoraText weight="600" style={[s.title, { color: '#2D2438' }]}>
            {t('tarot.title')}
          </LoraText>
          <Text style={[s.subtitle, { color: '#5D4E75' }]}>
            {t('tarot.readingIntro')}
          </Text>
          <Animated.Text style={[s.glyph, { transform: [{ scale: breatheAnim }] }]}>✦</Animated.Text>
        </View>

        {/* Question input */}
        <HealingCard style={[s.questionCard, { backgroundColor: 'rgba(255,255,255,0.86)', borderColor: 'rgba(74,74,74,0.08)' }]}>
          <Text style={[s.questionLabel, { color: '#2D2438' }]}>
            {t('tarot.askQuestion')}
          </Text>
          <TextInput
            style={[s.input, { backgroundColor: 'rgba(249,245,241,0.98)', color: '#2D2438', borderColor: 'rgba(74,74,74,0.08)' }]}
            placeholder={t('tarot.questionPlaceholderLanding')}
            placeholderTextColor="#A89BB9"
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
            leftSlot={<Sparkles size={15} color="#FFFFFF" />}
            style={s.primaryCta}
            textStyle={s.primaryCtaText}
          />
        </HealingCard>

        {/* Spreads list */}
        <Text style={[s.orLabel, { color: 'rgba(93,78,117,0.75)' }]}>{t('tarot.orChooseSpread')}</Text>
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
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    backgroundColor: 'rgba(230,223,239,0.75)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  glyph: { fontSize: 24, color: '#8B7AA8', alignSelf: 'center' },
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
    backgroundColor: '#5C4A78',
    marginTop: 4,
    shadowColor: '#5C4A78',
    shadowOpacity: 0.34,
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
