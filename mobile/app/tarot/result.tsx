import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Alert, Share, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation } from '@tanstack/react-query';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { FlipCard } from '../../components/FlipCard';
import { SectionHeader } from '../../components/SectionHeader';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';
import {
  API_BASE_URL,
  agentApi,
  FinalizeReadingResponse,
  readingsApi,
  SuggestedSpread,
} from '../../services/api';

interface ResultCard {
  id?: string;
  title?: string;
  name?: string;
  image_url?: string;
  imageUrl?: string;
  reversed?: boolean;
  face_down?: boolean;
  content?: string;
  position?: string;
  healingMessage?: string;
}

interface ResultPayload {
  session_id?: string;
  question?: string;
  reading_text?: string;
  cards?: ResultCard[];
  recommendations?: string[];
  cautions?: string[];
  energy_alignment?: string;
  reading_id?: number;
}

function resolveCardImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) {
    return undefined;
  }

  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  if (imageUrl.startsWith('/')) {
    return `${API_BASE_URL}${imageUrl}`;
  }

  return `${API_BASE_URL}/${imageUrl}`;
}

export default function ResultScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data: dataStr } = useLocalSearchParams<{ data: string }>();

  const readingData = useMemo(() => {
    try {
      return (dataStr ? JSON.parse(dataStr) : null) as ResultPayload | null;
    } catch {
      return null;
    }
  }, [dataStr]);

  const [guidance, setGuidance] = useState<FinalizeReadingResponse | null>(
    readingData
      ? {
          session_id: readingData.session_id ?? '',
          recommendations: readingData.recommendations ?? [],
          cautions: readingData.cautions ?? [],
          energy_alignment: readingData.energy_alignment ?? '',
          reading_id: readingData.reading_id,
        }
      : null,
  );
  const [isGuidanceLoading, setIsGuidanceLoading] = useState(false);
  const [visibleCards, setVisibleCards] = useState<ResultCard[]>(readingData?.cards ?? []);
  const [clarifyQuestions, setClarifyQuestions] = useState<string[]>([]);
  const [clarifySpreads, setClarifySpreads] = useState<SuggestedSpread[]>([]);
  const [selectedClarifyQuestion, setSelectedClarifyQuestion] = useState<string | null>(null);
  const [selectedClarifySpreadId, setSelectedClarifySpreadId] = useState<string | null>(null);

  const summaryText = useMemo(() => {
    if (readingData?.reading_text) {
      return readingData.reading_text;
    }
    if (guidance?.energy_alignment) {
      return guidance.energy_alignment;
    }
    return t('tarot.interpretation');
  }, [guidance?.energy_alignment, readingData?.reading_text, t]);

  const handleCardFlip = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  useEffect(() => {
    const sessionId = readingData?.session_id;
    const cards = readingData?.cards ?? [];

    if (!sessionId || cards.length === 0) {
      return;
    }

    let mounted = true;
    setIsGuidanceLoading(true);

    const revealAndFinalize = async () => {
      try {
        const revealedCards = await Promise.all(
          cards.map(async (card) => {
            if (!card?.id) {
              return card;
            }

            try {
              const revealed = await agentApi.revealCard(sessionId, card.id);
              return {
                ...card,
                title: revealed.title,
                name: revealed.title,
                image_url: revealed.image_url ?? card.image_url,
                content: revealed.content,
                position: revealed.position ?? card.position,
              } satisfies ResultCard;
            } catch {
              return card;
            }
          }),
        );

        if (mounted) {
          setVisibleCards(revealedCards);
        }

        const response = await agentApi.finalize(sessionId);
        if (mounted) {
          setGuidance(response);
        }
      } catch {
        if (mounted) {
          setGuidance((prev) => {
            if (prev && (prev.recommendations?.length ?? 0) > 0) {
              return prev;
            }

            return {
              session_id: sessionId,
              recommendations: [t('tarot.guidanceFallback')],
              cautions: [],
              energy_alignment: '',
            };
          });
        }
      } finally {
        if (mounted) {
          setIsGuidanceLoading(false);
        }
      }
    };

    revealAndFinalize();

    return () => {
      mounted = false;
    };
  }, [readingData?.cards, readingData?.session_id, t]);

  useEffect(() => {
    if (!readingData?.question || !summaryText || summaryText === t('tarot.interpretation')) {
      return;
    }

    let mounted = true;
    agentApi
      .suggestClarifyQuestions({
        original_question: readingData.question,
        original_reading_text: summaryText,
      })
      .then((response) => {
        if (!mounted) {
          return;
        }
        const nextQuestions = response.questions ?? [];
        setClarifyQuestions(nextQuestions);
        if (nextQuestions.length > 0 && !selectedClarifyQuestion) {
          setSelectedClarifyQuestion(nextQuestions[0]);
        }
      })
      .catch(() => {
        if (mounted) {
          setClarifyQuestions([]);
        }
      });

    return () => {
      mounted = false;
    };
  }, [readingData?.question, selectedClarifyQuestion, summaryText, t]);

  useEffect(() => {
    if (!readingData?.question || !selectedClarifyQuestion) {
      return;
    }

    let mounted = true;
    agentApi
      .suggestClarifySpreads({
        original_question: readingData.question,
        clarification_question: selectedClarifyQuestion,
      })
      .then((response) => {
        if (!mounted) {
          return;
        }
        const spreads = response.spreads ?? [];
        setClarifySpreads(spreads);
        if (spreads.length > 0) {
          setSelectedClarifySpreadId((prev) => prev ?? spreads[0].id);
        }
      })
      .catch(() => {
        if (mounted) {
          setClarifySpreads([]);
          setSelectedClarifySpreadId(null);
        }
      });

    return () => {
      mounted = false;
    };
  }, [readingData?.question, selectedClarifyQuestion]);

  const shareMutation = useMutation({
    mutationFn: async () => {
      const readingId = guidance?.reading_id ?? readingData?.reading_id;
      if (!readingId) {
        throw new Error(t('tarot.shareUnavailable'));
      }
      return readingsApi.createShare(readingId);
    },
    onSuccess: async (data) => {
      await Share.share({ message: data.share_url });
    },
    onError: (err: any) => {
      const message = err?.message || err?.response?.data?.detail || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  const clarifyMutation = useMutation({
    mutationFn: async () => {
      const readingId = guidance?.reading_id ?? readingData?.reading_id;
      if (!readingId || !selectedClarifyQuestion) {
        throw new Error(t('tarot.clarifyEmpty'));
      }

      const selectedClarifySpread = clarifySpreads.find(
        (spread) => spread.id === selectedClarifySpreadId,
      );

      return agentApi.createClarification(readingId, {
        question: selectedClarifyQuestion,
        spread_id: selectedClarifySpreadId ?? 'clarity-three',
        spread_object: selectedClarifySpread
          ? {
              id: selectedClarifySpread.id,
              name: selectedClarifySpread.name,
              description: selectedClarifySpread.description,
              positions: selectedClarifySpread.positions,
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
            question: selectedClarifyQuestion,
          }),
        },
      });
    },
    onError: (err: any) => {
      const message = err?.message || err?.response?.data?.detail || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScreenHeader title={t('tarot.reading')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            {/* Question label */}
            <Text style={[s.questionMeta, { color: colors.textMuted }]}>{readingData.question}</Text>

            {/* Synthesis card at top */}
            <HealingCard variant="elevated" style={s.synthesisCard}>
              <Text style={[s.synthesisLabel, { color: colors.accent }]}>{t('tarot.synthesisTitle')}</Text>
              {isGuidanceLoading ? (
                <TarotLoadingSpinner />
              ) : (
                <Text style={[s.synthesisText, { color: colors.textSecondary }]}>
                  {guidance?.energy_alignment || summaryText}
                </Text>
              )}
            </HealingCard>

            {/* Cards with position labels */}
            {visibleCards.map((card, idx) => {
              const cardTitle = card.name || card.title || t('tarot.cardRevealed');
              const isReversed = Boolean(card.reversed ?? card.face_down ?? false);
              const cardImage = resolveCardImageUrl(card.image_url || card.imageUrl);

              return (
                <View key={card.id ?? idx} style={s.cardSection}>
                  <Text style={[s.positionLabel, { color: colors.accent }]}>
                    {t('tarot.positionLabel', { n: idx + 1, name: card.position || String(idx + 1) })}
                  </Text>
                  <FlipCard
                    style={s.flipCard}
                    onFlipComplete={handleCardFlip}
                    front={
                      <View style={[s.cardFront, { backgroundColor: colors.accent }]}>
                        <Text style={s.cardGlyph}>✦</Text>
                        <Text style={s.tapHint}>{t('tarot.tapToReveal')}</Text>
                      </View>
                    }
                    back={
                      <HealingCard style={s.cardBack}>
                        {cardImage ? (
                          <Image source={{ uri: cardImage }} style={s.cardImage} resizeMode="cover" />
                        ) : null}
                        <Text style={[s.cardName, { color: colors.accent }]}>
                          {cardTitle} {isReversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                        </Text>
                        {card.content && (
                          <Text style={[s.cardContent, { color: colors.textSecondary }]}>{card.content}</Text>
                        )}
                        {card.healingMessage && (
                          <View style={[s.healingMsgWrap, { backgroundColor: colors.accentSubtle }]}>
                            <Text style={[s.healingMsg, { color: colors.textMuted }]}>{card.healingMessage}</Text>
                          </View>
                        )}
                      </HealingCard>
                    }
                  />
                </View>
              );
            })}

            {/* Recommendations */}
            {(guidance?.recommendations?.length ?? 0) > 0 && (
              <HealingCard style={s.detailCard}>
                <SectionHeader title={t('tarot.recommendations')} />
                {guidance?.recommendations.map((item, index) => (
                  <Text key={`${item}-${index}`} style={[s.listItem, { color: colors.textSecondary }]}>
                    • {item}
                  </Text>
                ))}
              </HealingCard>
            )}

            {/* Cautions */}
            {(guidance?.cautions?.length ?? 0) > 0 && (
              <HealingCard style={s.detailCard}>
                <SectionHeader title={t('tarot.cautions')} />
                {guidance?.cautions.map((item, index) => (
                  <Text key={`${item}-${index}`} style={[s.listItem, { color: colors.textSecondary }]}>
                    • {item}
                  </Text>
                ))}
              </HealingCard>
            )}

            {/* Clarification section */}
            {(clarifyQuestions.length > 0 || clarifySpreads.length > 0) && (
              <HealingCard style={s.detailCard}>
                <SectionHeader title={t('tarot.askMoreTitle')} />
                {clarifyQuestions.length > 0 ? (
                  <>
                    <Text style={[s.detailTitle, { color: colors.textPrimary }]}>{t('tarot.suggestedQuestions')}</Text>
                    <View style={s.chipWrap}>
                      {clarifyQuestions.map((question) => {
                        const selected = selectedClarifyQuestion === question;
                        return (
                          <TouchableOpacity
                            key={question}
                            style={[
                              s.chip,
                              {
                                backgroundColor: selected ? colors.accentLight : colors.cardBg,
                                borderColor: selected ? colors.accent : colors.border,
                              },
                            ]}
                            onPress={() => setSelectedClarifyQuestion(question)}
                            activeOpacity={0.85}
                          >
                            <Text style={[s.chipText, { color: colors.textPrimary }]}>{question}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                ) : null}

                {clarifySpreads.length > 0 ? (
                  <>
                    <Text style={[s.detailTitle, { color: colors.textPrimary }]}>{t('tarot.suggestedClarifySpreads')}</Text>
                    {clarifySpreads.map((spread) => {
                      const selected = spread.id === selectedClarifySpreadId;
                      return (
                        <TouchableOpacity
                          key={spread.id}
                          style={[
                            s.suggestionCard,
                            {
                              borderColor: selected ? colors.accent : colors.border,
                              backgroundColor: selected ? colors.accentLight : colors.cardBg,
                            },
                          ]}
                          onPress={() => setSelectedClarifySpreadId(spread.id)}
                          activeOpacity={0.86}
                        >
                          <Text style={[s.suggestionName, { color: colors.textPrimary }]}>{spread.name}</Text>
                          <Text style={[s.suggestionBody, { color: colors.textSecondary }]}>{spread.description}</Text>
                          {spread.reason ? (
                            <Text style={[s.suggestionReason, { color: colors.textMuted }]}>
                              {t('tarot.spreadReason', { reason: spread.reason })}
                            </Text>
                          ) : null}
                        </TouchableOpacity>
                      );
                    })}

                    <HealingButton
                      title={t('tarot.startClarification')}
                      variant="secondary"
                      onPress={() => clarifyMutation.mutate()}
                      loading={clarifyMutation.isPending}
                    />
                  </>
                ) : null}
              </HealingCard>
            )}

            {/* Interpretation card */}
            {readingData.reading_text && (
              <HealingCard variant="elevated" style={s.interpretation}>
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={colors.accent} />
                  <SectionHeader title={t('tarot.interpretation')} style={s.interpretationHeader} />
                </View>
                <Text style={[s.interpText, { color: colors.textSecondary }]}>{readingData.reading_text}</Text>
              </HealingCard>
            )}

            {/* Actions row */}
            <View style={s.actionsRow}>
              <HealingButton
                title={t('tarot.share')}
                variant="outline"
                onPress={() => shareMutation.mutate()}
                loading={shareMutation.isPending}
                disabled={!(guidance?.reading_id ?? readingData?.reading_id)}
                style={s.actionBtn}
              />
              <HealingButton
                title={t('tarot.newReading')}
                onPress={() => router.dismissAll()}
                style={s.actionBtn}
              />
            </View>
          </>
        ) : (
          <>
            <HealingCard style={s.errorCard}>
              <Text style={[s.errorText, { color: colors.textMuted }]}>{t('tarot.emptyState')}</Text>
            </HealingCard>
            <View style={s.actionsRow}>
              <HealingButton
                title={t('tarot.share')}
                variant="outline"
                onPress={() => shareMutation.mutate()}
                loading={shareMutation.isPending}
                disabled
                style={s.actionBtn}
              />
              <HealingButton
                title={t('tarot.newReading')}
                onPress={() => router.dismissAll()}
                style={s.actionBtn}
              />
            </View>
          </>
        )}
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  questionMeta: { fontSize: 12, fontStyle: 'italic', textAlign: 'center', marginBottom: 4 },
  synthesisCard: { gap: 8, marginBottom: 16 },
  synthesisLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  synthesisText: { fontSize: 14, lineHeight: 22, fontStyle: 'italic' },
  cardSection: { marginBottom: 16 },
  positionLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6 },
  flipCard: { borderRadius: 16, overflow: 'hidden' },
  cardFront: {
    height: 180,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cardGlyph: { fontSize: 40 },
  tapHint: { fontSize: 13, fontWeight: '600' },
  cardBack: { gap: 8 },
  cardImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 6 },
  cardName: { fontSize: 16, fontWeight: '700' },
  cardContent: { fontSize: 14, lineHeight: 22 },
  healingMsgWrap: { borderRadius: 10, padding: 10, marginTop: 6 },
  healingMsg: { fontSize: 12, lineHeight: 18, fontStyle: 'italic' },
  detailCard: { marginBottom: 12, gap: 8 },
  detailTitle: { fontSize: 14, fontWeight: '700' },
  listItem: { fontSize: 14, lineHeight: 21 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { fontSize: 13, lineHeight: 18 },
  suggestionCard: { borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, gap: 3, marginTop: 6 },
  suggestionName: { fontSize: 14, fontWeight: '700' },
  suggestionBody: { fontSize: 13, lineHeight: 18 },
  suggestionReason: { fontSize: 12, lineHeight: 16 },
  interpretation: { marginTop: 4, gap: 8 },
  interpHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  interpretationHeader: { flex: 1 },
  interpText: { fontSize: 14, lineHeight: 22 },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 8 },
  actionBtn: { flex: 1 },
  errorCard: { marginTop: 24 },
  errorText: { fontSize: 15, textAlign: 'center', marginTop: 40 },
});
