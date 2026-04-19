import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Alert, Share, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { FlipCard } from '../../components/FlipCard';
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

function getCardPosition(pos?: string, idx?: number): 'past' | 'present' | 'future' | undefined {
  const n = (pos || '').toLowerCase();
  if (n.includes('quá khứ') || n.includes('past') || idx === 0) return 'past';
  if (n.includes('hiện tại') || n.includes('present') || idx === 1) return 'present';
  if (n.includes('tương lai') || n.includes('future') || idx === 2) return 'future';
  return undefined;
}

function getCardKey(card: ResultCard, index: number): string {
  return card.id ?? `card-${index}`;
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
  const [revealedCardKeys, setRevealedCardKeys] = useState<Set<string>>(new Set());
  const [revealingCardKeys, setRevealingCardKeys] = useState<Set<string>>(new Set());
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

  const hasFinalGuidance = useMemo(() => {
    if (!guidance) {
      return false;
    }

    return Boolean(
      guidance.reading_id
      || (guidance.recommendations?.length ?? 0) > 0
      || (guidance.cautions?.length ?? 0) > 0
      || guidance.energy_alignment,
    );
  }, [guidance]);

  const allCardsRevealed = useMemo(() => {
    if (visibleCards.length === 0) {
      return false;
    }

    return visibleCards.every((card, index) => revealedCardKeys.has(getCardKey(card, index)));
  }, [revealedCardKeys, visibleCards]);

  const handleCardFlip = async (card: ResultCard, index: number) => {
    const cardKey = getCardKey(card, index);
    if (revealedCardKeys.has(cardKey) || revealingCardKeys.has(cardKey)) {
      return;
    }

    setRevealingCardKeys((prev) => {
      const next = new Set(prev);
      next.add(cardKey);
      return next;
    });

    const sessionId = readingData?.session_id;
    if (!sessionId || !card.id) {
      setRevealedCardKeys((prev) => {
        const next = new Set(prev);
        next.add(cardKey);
        return next;
      });
      setRevealingCardKeys((prev) => {
        const next = new Set(prev);
        next.delete(cardKey);
        return next;
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }

    try {
      const revealed = await agentApi.revealCard(sessionId, card.id);
      setVisibleCards((prev) =>
        prev.map((item, itemIndex) => {
          if (itemIndex !== index) {
            return item;
          }

          return {
            ...item,
            title: revealed.title,
            name: revealed.title,
            image_url: revealed.image_url ?? item.image_url,
            content: revealed.content,
            position: revealed.position ?? item.position,
          } satisfies ResultCard;
        }),
      );

      setRevealedCardKeys((prev) => {
        const next = new Set(prev);
        next.add(cardKey);
        return next;
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert(t('common.error'), t('tarot.cardRevealFailed'));
    } finally {
      setRevealingCardKeys((prev) => {
        const next = new Set(prev);
        next.delete(cardKey);
        return next;
      });
    }
  };

  useEffect(() => {
    setVisibleCards(readingData?.cards ?? []);
    setRevealedCardKeys(new Set());
    setRevealingCardKeys(new Set());
    setIsGuidanceLoading(false);
  }, [readingData?.cards]);

  useEffect(() => {
    setGuidance(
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
  }, [readingData]);

  const handleFinalizeReading = async () => {
    const sessionId = readingData?.session_id;
    if (!sessionId || hasFinalGuidance || isGuidanceLoading) {
      return;
    }

    setIsGuidanceLoading(true);

    try {
      const response = await agentApi.finalize(sessionId);
      setGuidance(response);
    } catch {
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
    } finally {
      setIsGuidanceLoading(false);
    }
  };

  useEffect(() => {
    if (!hasFinalGuidance || !readingData?.question || !summaryText || summaryText === t('tarot.interpretation')) {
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
  }, [hasFinalGuidance, readingData?.question, selectedClarifyQuestion, summaryText, t]);

  useEffect(() => {
    if (!hasFinalGuidance || !readingData?.question || !selectedClarifyQuestion) {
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
  }, [hasFinalGuidance, readingData?.question, selectedClarifyQuestion]);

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
      <ScreenHeader title={t('tarot.reading')} titleColor="#2D2438" iconColor="#5D4E75" titleFontFamily="Lora_600SemiBold" />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {readingData ? (
          <>
            {/* Question card */}
            <LinearGradient
              colors={['#FFE5EC', '#FFF5E6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.questionCard}
            >
              <Text style={s.questionCardLabel}>CÂU HỎI CỦA BẠN</Text>
              <Text style={s.questionCardText}>{readingData.question}</Text>
            </LinearGradient>

            {/* Synthesis card at top */}
            <HealingCard
              variant="elevated"
              style={[s.synthesisCard, { backgroundColor: 'rgba(255,255,255,0.90)', borderColor: 'rgba(74,74,74,0.08)' }]}
            >
              <Text style={[s.synthesisLabel, { color: '#8B7AA8' }]}>{t('tarot.synthesisTitle')}</Text>
              {!allCardsRevealed ? (
                <Text style={[s.synthesisText, { color: '#8B7AA8' }]}>{t('tarot.flipAllCardsFirst')}</Text>
              ) : isGuidanceLoading ? (
                <TarotLoadingSpinner />
              ) : (
                <Text style={[s.synthesisText, { color: '#5D4E75' }]}>
                  {hasFinalGuidance ? (guidance?.energy_alignment || summaryText) : t('tarot.fetchingGuidance')}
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
                  <Text style={[s.positionLabel, { color: '#8B7AA8' }]}>
                    {t('tarot.positionLabel', { n: idx + 1, name: card.position || String(idx + 1) })}
                  </Text>
                  <FlipCard
                    style={s.flipCard}
                    position={getCardPosition(card.position, idx)}
                    positionLabel={card.position || t('tarot.positionLabel', { n: idx + 1, name: String(idx + 1) })}
                    onFlipComplete={() => handleCardFlip(card, idx)}
                    back={
                      <HealingCard style={[s.cardBack, { backgroundColor: 'rgba(255,255,255,0.92)', borderColor: 'rgba(74,74,74,0.08)' }]}>
                        {card.position ? (
                          <View style={s.posBadgeWrap}>
                            <LinearGradient
                              colors={['#D4C5E8', '#B8E5E8']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={s.posBadge}
                            >
                              <Text style={s.posBadgeText}>✨ {card.position}</Text>
                            </LinearGradient>
                          </View>
                        ) : null}
                        {cardImage ? (
                          <Image source={{ uri: cardImage }} style={s.cardImage} resizeMode="cover" />
                        ) : null}
                        <Text style={[s.cardName, { color: '#2D2438' }]}>
                          {cardTitle} {isReversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                        </Text>
                        {card.content && (
                          <Text style={[s.cardContent, { color: '#5D4E75' }]}>{card.content}</Text>
                        )}
                        {card.healingMessage && (
                          <LinearGradient
                            colors={['#FADADD', '#FEFDFB']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={s.healingMsgWrap}
                          >
                            <Text style={[s.healingMsg, { color: '#5D4E75' }]}>{card.healingMessage}</Text>
                          </LinearGradient>
                        )}
                      </HealingCard>
                    }
                  />
                </View>
              );
            })}

            {!hasFinalGuidance ? (
              <HealingButton
                title={t('tarot.finalizeReading')}
                variant="secondary"
                onPress={() => handleFinalizeReading()}
                loading={isGuidanceLoading}
                disabled={!allCardsRevealed || isGuidanceLoading}
                style={s.tarotSecondaryBtn}
                textStyle={s.tarotSecondaryBtnText}
              />
            ) : null}

            {/* Recommendations */}
            {hasFinalGuidance && (guidance?.recommendations?.length ?? 0) > 0 && (
              <LinearGradient
                colors={['#C5B8E0', '#E8DFF5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.guidanceCard}
              >
                <Text style={[s.sectionTitle, { color: '#5D4E75' }]}>{t('tarot.recommendations')}</Text>
                {guidance?.recommendations.map((item, index) => (
                  <Text key={`${item}-${index}`} style={[s.listItem, { color: '#5D4E75' }]}>
                    • {item}
                  </Text>
                ))}
              </LinearGradient>
            )}

            {/* Cautions */}
            {hasFinalGuidance && (guidance?.cautions?.length ?? 0) > 0 && (
              <LinearGradient
                colors={['#FFCFC9', '#FFE5E0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.guidanceCard}
              >
                <Text style={[s.sectionTitle, { color: '#5D5B7E' }]}>{t('tarot.cautions')}</Text>
                {guidance?.cautions.map((item, index) => (
                  <Text key={`${item}-${index}`} style={[s.listItem, { color: '#5D5B7E' }]}>
                    • {item}
                  </Text>
                ))}
              </LinearGradient>
            )}

            {/* Energy alignment */}
            {hasFinalGuidance && guidance?.energy_alignment ? (
              <LinearGradient
                colors={['#9FD8D6', '#D4F1EF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.energyCard}
              >
                <Text style={s.energyLabel}>NĂNG LƯỢNG VŨ TRỤ</Text>
                <Text style={s.energyText}>{guidance.energy_alignment}</Text>
              </LinearGradient>
            ) : null}

            {/* Clarification section */}
            {hasFinalGuidance && (clarifyQuestions.length > 0 || clarifySpreads.length > 0) && (
              <HealingCard style={[s.detailCard, { backgroundColor: 'rgba(255,255,255,0.90)', borderColor: 'rgba(74,74,74,0.08)' }]}> 
                <Text style={s.sectionTitle}>{t('tarot.askMoreTitle')}</Text>
                {clarifyQuestions.length > 0 ? (
                  <>
                    <Text style={[s.detailTitle, { color: '#2D2438' }]}>{t('tarot.suggestedQuestions')}</Text>
                    <View style={s.chipWrap}>
                      {clarifyQuestions.map((question) => {
                        const selected = selectedClarifyQuestion === question;
                        return (
                          <TouchableOpacity
                            key={question}
                            style={[
                              s.chip,
                              {
                                backgroundColor: selected ? 'rgba(230,223,239,0.42)' : 'rgba(255,255,255,0.92)',
                                borderColor: selected ? '#8B7AA8' : 'rgba(74,74,74,0.08)',
                              },
                            ]}
                            onPress={() => setSelectedClarifyQuestion(question)}
                            activeOpacity={0.85}
                          >
                            <Text style={[s.chipText, { color: '#2D2438' }]}>{question}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                ) : null}

                {clarifySpreads.length > 0 ? (
                  <>
                    <Text style={[s.detailTitle, { color: '#2D2438' }]}>{t('tarot.suggestedClarifySpreads')}</Text>
                    {clarifySpreads.map((spread) => {
                      const selected = spread.id === selectedClarifySpreadId;
                      return (
                        <TouchableOpacity
                          key={spread.id}
                          style={[
                            s.suggestionCard,
                            {
                              borderColor: selected ? '#8B7AA8' : 'rgba(74,74,74,0.08)',
                              backgroundColor: selected ? 'rgba(230,223,239,0.42)' : 'rgba(255,255,255,0.92)',
                            },
                          ]}
                          onPress={() => setSelectedClarifySpreadId(spread.id)}
                          activeOpacity={0.86}
                        >
                          <Text style={[s.suggestionName, { color: '#2D2438' }]}>{spread.name}</Text>
                          <Text style={[s.suggestionBody, { color: '#5D4E75' }]}>{spread.description}</Text>
                          {spread.reason ? (
                            <Text style={[s.suggestionReason, { color: '#8B7AA8' }]}> 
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
                      style={s.tarotSecondaryBtn}
                      textStyle={s.tarotSecondaryBtnText}
                    />
                  </>
                ) : null}
              </HealingCard>
            )}

            {/* Interpretation card */}
            {hasFinalGuidance && readingData.reading_text && (
              <HealingCard
                variant="elevated"
                style={[s.interpretation, { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: 'rgba(184,229,232,0.55)' }]}
              >
                <View style={s.interpHeader}>
                  <Sparkles size={18} color={'#8B7AA8'} />
                  <Text style={[s.sectionTitle, s.interpretationHeader]}>{t('tarot.interpretation')}</Text>
                </View>
                <Text style={[s.interpText, { color: '#5D4E75' }]}>{readingData.reading_text}</Text>
              </HealingCard>
            )}

            {/* Actions row */}
            <View style={s.actionsRow}>
              <HealingButton
                title={t('tarot.share')}
                variant="outline"
                onPress={() => shareMutation.mutate()}
                loading={shareMutation.isPending}
                disabled={!hasFinalGuidance || !(guidance?.reading_id ?? readingData?.reading_id)}
                style={s.actionBtn}
              />
              <HealingButton
                title={t('tarot.newReading')}
                variant="secondary"
                onPress={() => router.dismissAll()}
                style={[s.actionBtn, s.tarotSecondaryBtn]}
                textStyle={s.tarotSecondaryBtnText}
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
                variant="secondary"
                onPress={() => router.dismissAll()}
                style={[s.actionBtn, s.tarotSecondaryBtn]}
                textStyle={s.tarotSecondaryBtnText}
              />
            </View>
          </>
        )}
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 112 },
  questionCard: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(74,74,74,0.1)',
    marginBottom: 12,
  },
  questionCardLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: '#7A7A7A',
    marginBottom: 4,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  questionCardText: {
    fontSize: 14,
    color: '#2D2438',
    lineHeight: 22,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  synthesisCard: { gap: 8, marginBottom: 16 },
  synthesisLabel: { fontSize: 11, letterSpacing: 1, fontFamily: 'PlusJakartaSans_600SemiBold' },
  synthesisText: { fontSize: 14, lineHeight: 22, fontStyle: 'italic', fontFamily: 'PlusJakartaSans_400Regular' },
  cardSection: { marginBottom: 16 },
  positionLabel: {
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 6,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  flipCard: { borderRadius: 24, overflow: 'hidden' },
  cardBack: { gap: 10 },
  cardImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 6 },
  cardName: { fontSize: 15, fontFamily: 'Lora_600SemiBold' },
  cardContent: { fontSize: 14, lineHeight: 22, fontFamily: 'PlusJakartaSans_400Regular' },
  posBadgeWrap: { alignItems: 'center', marginBottom: 10 },
  posBadge: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 5,
    shadowColor: 'rgba(160,135,198,0.4)',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    shadowOpacity: 1,
    elevation: 3,
  },
  posBadgeText: { fontSize: 12, color: '#3A2F52', fontFamily: 'PlusJakartaSans_600SemiBold' },
  healingMsgWrap: { borderRadius: 12, padding: 10, marginTop: 6, borderLeftWidth: 4, borderLeftColor: '#F4A896' },
  healingMsg: { fontSize: 12, lineHeight: 18, fontStyle: 'italic', textAlign: 'center', fontFamily: 'PlusJakartaSans_400Regular' },
  detailCard: { marginBottom: 12, gap: 8 },
  guidanceCard: { borderRadius: 16, borderWidth: 2, padding: 14, gap: 8, marginBottom: 12 },
  sectionTitle: {
    fontSize: 18,
    lineHeight: 26,
    fontFamily: 'Lora_600SemiBold',
    color: '#2D2438',
  },
  detailTitle: { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold' },
  listItem: { fontSize: 14, lineHeight: 21, fontFamily: 'PlusJakartaSans_400Regular' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { fontSize: 13, lineHeight: 18, fontFamily: 'PlusJakartaSans_500Medium' },
  suggestionCard: { borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, gap: 3, marginTop: 6 },
  suggestionName: { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold' },
  suggestionBody: { fontSize: 13, lineHeight: 18, fontFamily: 'PlusJakartaSans_400Regular' },
  suggestionReason: { fontSize: 12, lineHeight: 16, fontFamily: 'PlusJakartaSans_400Regular' },
  interpretation: { marginTop: 4, gap: 8 },
  interpHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  interpretationHeader: { flex: 1 },
  interpText: { fontSize: 14, lineHeight: 22, fontFamily: 'PlusJakartaSans_400Regular' },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12, marginBottom: 8 },
  actionBtn: { flex: 1 },
  errorCard: { marginTop: 24 },
  errorText: { fontSize: 14, textAlign: 'center', marginTop: 40, fontFamily: 'PlusJakartaSans_400Regular' },
  tarotSecondaryBtn: {
    borderColor: 'transparent',
    backgroundColor: '#8B4BD9',
    shadowColor: '#8B4BD9',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  energyCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(118,209,204,0.35)',
    padding: 14,
    gap: 6,
    marginBottom: 12,
  },
  energyLabel: {
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#2D2438',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  energyText: {
    fontSize: 14,
    lineHeight: 22,
    fontStyle: 'italic',
    color: '#2D2438',
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  tarotSecondaryBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});
