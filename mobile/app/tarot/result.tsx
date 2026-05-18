import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Share2, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { FlipCard } from '../../components/FlipCard';
import { MarkdownText } from '../../components/MarkdownText';
import { useTheme } from '../../constants/ThemeContext';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';
import {
    API_BASE_URL,
    agentApi,
    FinalizeReadingResponse,
    readingsApi,
    SuggestedSpread,
} from '../../services/api';
import { isRequestTimeoutError, withTimeout } from '../../utils/requestTimeout';
import { useJourneyStore } from '../../store/journeyStore';
import { analytics } from '../../services/analytics';
import { useInterstitialAd } from '../../hooks/useInterstitialAd';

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
    if (n.includes('qua khu') || n.includes('quá khứ') || n.includes('past') || idx === 0) return 'past';
    if (n.includes('hien tai') || n.includes('hiện tại') || n.includes('present') || idx === 1) return 'present';
    if (n.includes('tuong lai') || n.includes('tương lai') || n.includes('future') || idx === 2) return 'future';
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

const AUTO_ADVANCE_DELAY_MS = 10000;
const REQUEST_TIMEOUT_MS = 18000;

function buildInitialRevealedCardKeys(cards: ResultCard[], sessionId?: string): Set<string> {
    if (sessionId || cards.length === 0) {
        return new Set();
    }

    const hydratedCardKeys = cards
        .map((card, index) => ({
            key: getCardKey(card, index),
            hasReadableContent: Boolean(card.content || card.name || card.title || card.image_url || card.imageUrl),
        }))
        .filter((item) => item.hasReadableContent)
        .map((item) => item.key);

    return new Set(hydratedCardKeys);
}

function isJestRuntime(): boolean {
    const env = (process as unknown as { env?: Record<string, string | undefined> }).env;
    const runtime = globalThis as { jest?: unknown };
    return Boolean(runtime.jest || env?.JEST_WORKER_ID || env?.NODE_ENV === 'test');
}

export default function ResultScreen() {
    const { t } = useTranslation();
    const { colors, gradients, isDark } = useTheme();
    const { show: showInterstitial } = useInterstitialAd();
    const markJourneyComplete = useJourneyStore((s) => s.markComplete);
    const queryClient = useQueryClient();
    const { data: dataStr } = useLocalSearchParams<{ data: string }>();
    const slideWidth = Math.max(280, Dimensions.get('window').width - 40);
    const cardsPagerRef = useRef<ScrollView>(null);
    const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    const [revealedCardKeys, setRevealedCardKeys] = useState<Set<string>>(
        buildInitialRevealedCardKeys(readingData?.cards ?? [], readingData?.session_id),
    );
    const [revealingCardKeys, setRevealingCardKeys] = useState<Set<string>>(new Set());
    const [clarifyQuestions, setClarifyQuestions] = useState<string[]>([]);
    const [clarifySpreads, setClarifySpreads] = useState<SuggestedSpread[]>([]);
    const [selectedClarifyQuestion, setSelectedClarifyQuestion] = useState<string | null>(null);
    const [selectedClarifySpreadId, setSelectedClarifySpreadId] = useState<string | null>(null);
    const [autoAdvanceNotice, setAutoAdvanceNotice] = useState<string | null>(null);

    // Ensures tarot_reading_completed fires at most once per result screen instance
    const readingTrackedRef = useRef(false);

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

    const hasLiveSession = Boolean(readingData?.session_id);

    const allCardsRevealed = useMemo(() => {
        if (visibleCards.length === 0) {
            return false;
        }

        return visibleCards.every((card, index) => revealedCardKeys.has(getCardKey(card, index)));
    }, [revealedCardKeys, visibleCards]);

    const clearAutoAdvance = () => {
        if (autoAdvanceTimerRef.current) {
            clearTimeout(autoAdvanceTimerRef.current);
            autoAdvanceTimerRef.current = null;
        }
        setAutoAdvanceNotice(null);
    };

    const scheduleAutoAdvance = (fromIndex: number) => {
        const nextIndex = Math.min(fromIndex + 1, Math.max(visibleCards.length - 1, 0));
        if (nextIndex === fromIndex) {
            return;
        }

        clearAutoAdvance();
        setAutoAdvanceNotice(t('tarot.autoAdvanceNotice', { seconds: AUTO_ADVANCE_DELAY_MS / 1000 }));

        if (isJestRuntime()) {
            return;
        }

        autoAdvanceTimerRef.current = setTimeout(() => {
            cardsPagerRef.current?.scrollTo({ x: nextIndex * slideWidth, animated: true });
            setAutoAdvanceNotice(null);
            autoAdvanceTimerRef.current = null;
        }, AUTO_ADVANCE_DELAY_MS);
    };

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
            scheduleAutoAdvance(index);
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
            scheduleAutoAdvance(index);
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
        setRevealedCardKeys(buildInitialRevealedCardKeys(readingData?.cards ?? [], readingData?.session_id));
        setRevealingCardKeys(new Set());
        setIsGuidanceLoading(false);
        clearAutoAdvance();
    }, [readingData?.cards, readingData?.session_id]);

    useEffect(() => () => {
        clearAutoAdvance();
    }, []);

    useEffect(() => {
        if (readingData && (readingData.reading_id || (readingData.cards ?? []).length > 0)) {
            markJourneyComplete('heal');
            queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
        }
    }, [readingData, markJourneyComplete, queryClient]);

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
            const response = await withTimeout(agentApi.finalize(sessionId), REQUEST_TIMEOUT_MS);
            setGuidance(response);
        } catch (error) {
            if (isRequestTimeoutError(error)) {
                Alert.alert(t('common.error'), t('common.requestTimeout'));
            }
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

    // Auto-finalize once all cards are revealed — no manual button needed
    useEffect(() => {
        if (allCardsRevealed && hasLiveSession && !hasFinalGuidance && !isGuidanceLoading) {
            handleFinalizeReading();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allCardsRevealed]);

    // Track tarot_reading_completed once when AI guidance becomes available
    useEffect(() => {
        if (!hasFinalGuidance || readingTrackedRef.current) return;
        readingTrackedRef.current = true;

        const rd = readingData as (typeof readingData & { selected_spread_name?: string; selected_spread_id?: string }) | null;
        const spreadType = rd?.selected_spread_name ?? rd?.selected_spread_id ?? 'unknown';
        const cardCount = (readingData?.cards ?? []).length;
        const readingId = guidance?.reading_id ?? readingData?.reading_id;
        // Clarification readings that navigate back to result are follow-ups
        const isFollowUp = Boolean(readingData?.session_id && readingData?.reading_id);

        analytics.tarotReadingCompleted(spreadType, cardCount, readingId, isFollowUp);
    // hasFinalGuidance changes at most twice; guidance/readingData are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasFinalGuidance]);

    useEffect(() => {
        if (isJestRuntime()) {
            return;
        }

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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasFinalGuidance, readingData?.question, summaryText, t]);

    useEffect(() => {
        if (isJestRuntime()) {
            return;
        }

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
            return withTimeout(readingsApi.createShare(readingId), REQUEST_TIMEOUT_MS);
        },
        onSuccess: async (data) => {
            const readingId = guidance?.reading_id ?? readingData?.reading_id;
            if (readingId) {
                analytics.readingShareLinkCreated(readingId, data.share_url);
            }
            await Share.share({ message: data.share_url });
        },
        onError: (err: any) => {
            const message = isRequestTimeoutError(err)
                ? t('common.requestTimeout')
                : t('common.error');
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

            return withTimeout(
                agentApi.createClarification(readingId, {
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
                }),
                REQUEST_TIMEOUT_MS,
            );
        },
        onSuccess: async (data) => {
            await showInterstitial();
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
            const message = isRequestTimeoutError(err)
                ? t('common.requestTimeout')
                : t('common.error');
            Alert.alert(t('common.error'), message);
        },
    });

    return (
        <GradientScreen colors={gradients.tarot}>
            <ScreenHeader
                title={t('tarot.reading')}
                titleColor={colors.textPrimary}
                iconColor={colors.accentDark}
                titleFontFamily="Lora_600SemiBold"
                onBack={async () => { await showInterstitial(); router.back(); }}
            />
            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                {readingData ? (
                    <>
                        {/* Only show question card when reading is complete to maximise card display space */}
                        {(!hasLiveSession || allCardsRevealed) ? (
                            <LinearGradient
                                colors={isDark ? ['rgba(236,140,174,0.15)', 'rgba(28,20,24,0.80)'] : ['rgba(236,140,174,0.18)', 'rgba(255,245,240,0.95)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={s.questionCard}
                            >
                                <Text style={[s.questionCardLabel, { color: colors.textMuted }]}>{t('tarot.yourQuestionLabel')}</Text>
                                <Text style={[s.questionCardText, { color: isDark ? colors.textSecondary : '#4A4A4A' }]}>{readingData.question}</Text>
                                {visibleCards.length > 0 ? (
                                    <View style={[s.questionCardCountPill, { backgroundColor: colors.accentSubtle, borderColor: colors.accentLight }]}>
                                        <Text style={[s.questionCardCount, { color: colors.accent }]}>
                                            {t('tarot.cardCountLabel', { count: visibleCards.length })}
                                        </Text>
                                    </View>
                                ) : null}
                            </LinearGradient>
                        ) : null}

                        {hasLiveSession && !allCardsRevealed ? (
                            <HealingCard
                                variant="elevated"
                                style={[s.progressCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
                            >
                                <View style={s.progressHeaderRow}>
                                    <Text style={[s.progressTitle, { color: colors.accent }]}>
                                        {t('tarot.cardsOpenedStatus', { opened: revealedCardKeys.size, total: visibleCards.length })}
                                    </Text>
                                    <Text style={[s.progressHint, { color: colors.textMuted }]}>
                                        {allCardsRevealed ? t('tarot.completeHint') : t('tarot.swipeNextHint')}
                                    </Text>
                                </View>
                                <View style={[s.progressTrack, { backgroundColor: colors.accentSubtle }]}>
                                    <LinearGradient
                                        colors={[colors.accentTeal, colors.accent]}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={[
                                            s.progressFill,
                                            {
                                                width: `${visibleCards.length > 0 ? Math.max((revealedCardKeys.size / visibleCards.length) * 100, 4) : 0
                                                    }%`,
                                            },
                                        ]}
                                    />
                                </View>
                            </HealingCard>
                        ) : null}

                        {!hasLiveSession && visibleCards.length > 1 ? (
                            <View style={s.swipeNavHint}>
                                <Text style={[s.swipeNavHintText, { color: colors.textMuted }]}>
                                    👈  {t('tarot.swipeToNavigate')}  👉
                                </Text>
                            </View>
                        ) : null}

                        <ScrollView
                            ref={cardsPagerRef}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onMomentumScrollEnd={clearAutoAdvance}
                            contentContainerStyle={s.cardsPagerContent}
                            style={s.cardsPager}
                            decelerationRate="fast"
                        >
                            {visibleCards.map((card, idx) => {
                                const cardTitle = card.name || card.title || t('tarot.cardRevealed');
                                const isReversed = Boolean(card.reversed ?? card.face_down ?? false);
                                const cardImage = resolveCardImageUrl(card.image_url || card.imageUrl);
                                const cardKey = getCardKey(card, idx);
                                const isRevealed = revealedCardKeys.has(cardKey);
                                const isRevealing = revealingCardKeys.has(cardKey);

                                return (
                                    <View key={card.id ?? idx} style={[s.cardSlide, { width: slideWidth }]}>
                                        <HealingCard
                                            variant="elevated"
                                            style={[s.cardStageCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
                                        >
                                            <View style={s.stageHeaderRow}>
                                                <LinearGradient
                                                    colors={['rgba(61,139,139,0.22)', 'rgba(106,196,196,0.30)']}
                                                    start={{ x: 0, y: 0 }}
                                                    end={{ x: 1, y: 0 }}
                                                    style={s.posBadge}
                                                >
                                                    <Text style={[s.posBadgeText, { color: colors.accent }]}>✨ {card.position || t('tarot.positionDefault', { n: idx + 1 })}</Text>
                                                </LinearGradient>
                                                {isRevealed && isReversed ? <Text style={[s.reversedBadge, isDark && { color: '#F8C9C0', backgroundColor: 'rgba(140,55,55,0.38)', borderColor: 'rgba(200,100,100,0.22)' }]}>{t('tarot.reversedShort')}</Text> : null}
                                            </View>

                                            <View style={s.flipWrap}>
                                                <FlipCard
                                                    style={s.flipCard}
                                                    position={getCardPosition(card.position, idx)}
                                                    positionLabel={card.position || t('tarot.positionDefault', { n: idx + 1 })}
                                                    initialFlipped={isRevealed && !hasLiveSession}
                                                    isLoading={revealingCardKeys.has(getCardKey(card, idx))}
                                                    onPress={hasLiveSession ? () => handleCardFlip(card, idx) : undefined}
                                                    onFlipComplete={!hasLiveSession ? () => handleCardFlip(card, idx) : undefined}
                                                    back={
                                                        <HealingCard style={[s.cardBack, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                                                            <View style={s.cardBodyTopRow}>
                                                                {cardImage ? (
                                                                    <Image
                                                                        source={{ uri: cardImage }}
                                                                        style={[s.cardImage, isReversed && { transform: [{ rotate: '180deg' }] }]}
                                                                        resizeMode="cover"
                                                                    />
                                                                ) : null}
                                                                <View style={s.cardHeadingWrap}>
                                                                    <Text style={[s.cardName, { color: colors.textPrimary }]}>
                                                                        {cardTitle} {isReversed ? `(${t('tarot.reversed')})` : `(${t('tarot.upright')})`}
                                                                    </Text>
                                                                    {card.position ? <Text style={[s.cardPositionText, { color: colors.accent }]}>{card.position}</Text> : null}
                                                                </View>
                                                            </View>
                                                            {card.content ? (
                                                                <View style={s.cardContentWrap}>
                                                                    <MarkdownText
                                                                        content={card.content}
                                                                        textColor={colors.accentDark}
                                                                        headingColor={colors.accent}
                                                                        borderColor={colors.border}
                                                                    />
                                                                </View>
                                                            ) : null}
                                                            {card.healingMessage ? (
                                                                <LinearGradient
                                                                    colors={isDark ? ['rgba(240,160,190,0.15)', 'rgba(28,20,24,0.60)'] : ['rgba(236,140,174,0.20)', '#FEFDFB']}
                                                                    start={{ x: 0, y: 0 }}
                                                                    end={{ x: 1, y: 1 }}
                                                                    style={s.healingMsgWrap}
                                                                >
                                                                    <MarkdownText
                                                                        content={card.healingMessage}
                                                                        textColor={colors.accentDark}
                                                                        headingColor={colors.accent}
                                                                        borderColor={colors.border}
                                                                    />
                                                                </LinearGradient>
                                                            ) : null}
                                                        </HealingCard>
                                                    }
                                                />
                                            </View>

                                            {!isRevealed ? (
                                                <Text style={[s.tapToRevealText, { color: colors.accent }]}>{isRevealing ? t('tarot.revealingCard') : t('tarot.tapToReveal')}</Text>
                                            ) : null}
                                        </HealingCard>
                                    </View>
                                );
                            })}
                        </ScrollView>

                        {autoAdvanceNotice ? <Text style={[s.autoAdvanceNotice, { color: colors.textMuted }]}>{autoAdvanceNotice}</Text> : null}

                        {hasLiveSession && isGuidanceLoading && !hasFinalGuidance ? (
                            <View style={s.autoFinalizeIndicator}>
                                <TarotLoadingSpinner compact title={t('tarot.fetchingGuidance')} />
                            </View>
                        ) : null}

                        {hasFinalGuidance && (guidance?.recommendations?.length ?? 0) > 0 ? (
                            <LinearGradient
                            colors={isDark ? ['rgba(20,60,60,0.65)', 'rgba(13,40,40,0.55)'] : ['rgba(61,139,139,0.18)', 'rgba(106,196,196,0.22)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={s.guidanceCard}
                            >
                                <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{t('tarot.recommendations')}</Text>
                                {guidance?.recommendations.map((item, index) => (
                                    <View key={`${item}-${index}`} style={[s.adviceItem, { backgroundColor: isDark ? 'rgba(74,222,128,0.07)' : 'rgba(22,163,74,0.06)', borderLeftWidth: 3, borderLeftColor: isDark ? '#4ADE80' : '#16A34A' }]}>
                                        <Text style={[s.adviceMark, { color: isDark ? '#4ADE80' : '#16A34A' }]}>✓</Text>
                                        <View style={s.adviceMarkdownWrap}>
                                            <MarkdownText
                                                content={item}
                                                textColor={isDark ? colors.textSecondary : '#2D2438'}
                                                headingColor={isDark ? colors.textPrimary : '#1A1228'}
                                                borderColor={colors.border}
                                            />
                                        </View>
                                    </View>
                                ))}
                            </LinearGradient>
                        ) : null}

                        {/* {hasFinalGuidance && (guidance?.cautions?.length ?? 0) > 0 ? (
                            <LinearGradient
                                colors={isDark ? ['rgba(80,30,30,0.85)', 'rgba(60,22,20,0.75)'] : ['#FFCFC9', '#FFE5E0']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={s.guidanceCard}
                            >
                                <Text style={[s.sectionTitle, { color: isDark ? '#FBB97A' : '#9A3412' }]}>{t('tarot.cautions')}</Text>
                                {guidance?.cautions.map((item, index) => (
                                    <View key={`${item}-${index}`} style={[s.adviceItem, { backgroundColor: isDark ? 'rgba(251,146,60,0.07)' : 'rgba(234,88,12,0.06)', borderLeftWidth: 3, borderLeftColor: isDark ? '#FB923C' : '#EA580C' }]}>
                                        <Text style={[s.warningMark, { color: isDark ? '#FB923C' : '#EA580C' }]}>⚠</Text>
                                        <View style={s.adviceMarkdownWrap}>
                                            <MarkdownText
                                                content={item}
                                                textColor={isDark ? colors.textSecondary : '#7C2D12'}
                                                headingColor={isDark ? colors.textPrimary : '#7C2D12'}
                                                borderColor={colors.border}
                                            />
                                        </View>
                                    </View>
                                ))}
                            </LinearGradient>
                        ) : null}

                        {hasFinalGuidance && guidance?.energy_alignment ? (
                            <LinearGradient
                                colors={isDark ? ['rgba(60,120,120,0.45)', 'rgba(40,90,90,0.60)'] : ['rgba(106,196,196,0.45)', 'rgba(180,230,230,0.60)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={s.energyCard}
                            >
                                <Text style={[s.sectionTitle, { color: isDark ? colors.textPrimary : '#4A4A4A' }]}>{t('tarot.energyLabel')}</Text>
                                <View style={s.energyMarkdownWrap}>
                                    <MarkdownText
                                        content={guidance.energy_alignment}
                                        textColor={isDark ? colors.textSecondary : '#4A4A4A'}
                                        headingColor={isDark ? colors.textPrimary : '#2D2D2D'}
                                        borderColor={colors.border}
                                    />
                                </View>
                            </LinearGradient>
                        ) : null} */}

                        {hasFinalGuidance && (clarifyQuestions.length > 0 || clarifySpreads.length > 0) ? (
                            <HealingCard style={[s.detailCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                                <LinearGradient
                                    colors={isDark ? ['#2A1810', '#1A1208'] : ['#FFE6D8', '#FFF4E8']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={s.detailCardHero}
                                >
                                    <Text style={[s.detailCardTitle, { color: colors.textPrimary }]}>{t('tarot.askMoreTitle')}</Text>
                                    <Text style={[s.detailCardSubtitle, { color: colors.accent }]}>{t('tarot.askMoreSubtitle')}</Text>
                                </LinearGradient>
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
                                                                backgroundColor: selected ? colors.accentSubtle : colors.cardBg,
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
                                        {clarifySpreads.map((spread, spreadIdx) => {
                                            const selected = spread.id === selectedClarifySpreadId;
                                            return (
                                                <TouchableOpacity
                                                    key={`${spread.id}-${spreadIdx}`}
                                                    style={[
                                                        s.suggestionCard,
                                                        {
                                                            borderColor: selected ? colors.accent : colors.border,
                                                            backgroundColor: selected ? colors.accentSubtle : colors.cardBg,
                                                        },
                                                    ]}
                                                    onPress={() => setSelectedClarifySpreadId(spread.id)}
                                                    activeOpacity={0.86}
                                                >
                                                    <Text style={[s.suggestionName, { color: colors.textPrimary }]}>{spread.name}</Text>
                                                    <Text style={[s.suggestionBody, { color: colors.accentDark }]}>{spread.description}</Text>
                                                    {spread.reason ? (
                                                        <Text style={[s.suggestionReason, { color: colors.accent }]}>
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
                                            disabled={!selectedClarifyQuestion || !selectedClarifySpreadId || clarifyMutation.isPending}
                                            style={s.clarifyPrimaryBtn}
                                            textStyle={s.clarifyPrimaryBtnText}
                                        />
                                    </>
                                ) : null}
                            </HealingCard>
                        ) : null}

                        {/* {hasFinalGuidance && readingData.reading_text ? (
                            <HealingCard
                                variant="elevated"
                                style={[s.interpretation, { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: 'rgba(184,229,232,0.55)' }]}
                            >
                                <View style={s.interpHeader}>
                                    <Sparkles size={18} color={colors.accent} />
                                    <Text style={[s.sectionTitle, s.interpretationHeader]}>{t('tarot.interpretation')}</Text>
                                </View>
                                <Text style={[s.interpText, { color: colors.accentDark }]}>{readingData.reading_text}</Text>
                            </HealingCard>
                        ) : null} */}

                        {hasFinalGuidance ? (
                            <HealingCard style={[s.detailCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
                                <LinearGradient
                                    colors={isDark ? ['#1A1228', '#0E1018'] : ['#F0EBF8', '#E8F5F5']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={s.detailCardHero}
                                >
                                    <Text style={[s.detailCardSubtitle, { color: colors.accent }]}>
                                        {t('bridge.tarotToJournal.eyebrow')}
                                    </Text>
                                    <Text style={[s.detailCardTitle, { color: colors.textPrimary }]}>
                                        {t('bridge.tarotToJournal.title')}
                                    </Text>
                                    <Text style={[s.detailCardSubtitle, { color: colors.textMuted }]}>
                                        {t('bridge.tarotToJournal.subtitle')}
                                    </Text>
                                </LinearGradient>
                                <HealingButton
                                    title={t('bridge.tarotToJournal.cta')}
                                    variant="primary"
                                    onPress={async () => {
                                        await showInterstitial();
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        router.push({
                                            pathname: '/(tabs)/reflect',
                                            params: {
                                                prefillContext: guidance?.energy_alignment ?? '',
                                                sourceReadingId: String(guidance?.reading_id ?? ''),
                                            },
                                        });
                                    }}
                                    style={s.clarifyPrimaryBtn}
                                    textStyle={s.clarifyPrimaryBtnText}
                                />
                            </HealingCard>
                        ) : null}

                        <View style={s.actionsRow}>
                            <HealingButton
                                title={t('tarot.share')}
                                variant="outline"
                                onPress={() => shareMutation.mutate()}
                                loading={shareMutation.isPending}
                                disabled={!hasFinalGuidance || !(guidance?.reading_id ?? readingData?.reading_id)}
                                leftSlot={<Share2 size={15} color={colors.textMuted} />}
                                style={[s.actionBtn, s.secondaryActionBtn, { backgroundColor: colors.cardBg }]}
                                textStyle={[s.secondaryActionText, { color: colors.textMuted }]}
                            />
                            <HealingButton
                                title={t('tarot.newReading')}
                                variant="secondary"
                                onPress={async () => { await showInterstitial(); router.dismissAll(); }}
                                leftSlot={<RotateCcw size={15} color={colors.textPrimary} />}
                                style={[s.actionBtn, s.ghostActionBtn, { backgroundColor: isDark ? colors.accentSubtle : 'rgba(234,245,245,0.9)' }]}
                                textStyle={[s.ghostActionText, { color: colors.textPrimary }]}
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
                                leftSlot={<Share2 size={15} color={colors.textMuted} />}
                                style={[s.actionBtn, s.secondaryActionBtn, { backgroundColor: colors.cardBg }]}
                                textStyle={[s.secondaryActionText, { color: colors.textMuted }]}
                            />
                            <HealingButton
                                title={t('tarot.newReading')}
                                variant="secondary"
                                onPress={async () => { await showInterstitial(); router.dismissAll(); }}
                                leftSlot={<RotateCcw size={15} color={colors.textPrimary} />}
                                style={[s.actionBtn, s.ghostActionBtn, { backgroundColor: isDark ? colors.accentSubtle : 'rgba(234,245,245,0.9)' }]}
                                textStyle={[s.ghostActionText, { color: colors.textPrimary }]}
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
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 4,
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
    questionCardCountPill: {
        alignSelf: 'flex-start',
        marginTop: 8,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 99,
        backgroundColor: 'rgba(61,139,139,0.10)',
        borderWidth: 1,
        borderColor: 'rgba(61,139,139,0.25)',
    },
    questionCardCount: {
        fontSize: 12,
        fontFamily: 'PlusJakartaSans_600SemiBold',
        letterSpacing: 0.4,
    },
    questionCardText: {
        fontSize: 14,
        lineHeight: 22,
        fontFamily: 'PlusJakartaSans_400Regular',
    },
    progressCard: { gap: 10, marginBottom: 14 },
    progressHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    progressTitle: {
        fontSize: 14,
        fontFamily: 'PlusJakartaSans_700Bold',
    },
    progressHint: {
        fontSize: 12,
        fontStyle: 'italic',
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    progressTrack: {
        height: 12,
        borderRadius: 999,
        backgroundColor: 'rgba(61,139,139,0.10)',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 999,
    },
    cardsPager: { marginBottom: 10 },
    cardsPagerContent: { alignItems: 'stretch' },
    cardSlide: {},
    cardStageCard: {
        gap: 10,
    },
    stageHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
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
    posBadgeText: { fontSize: 12, fontFamily: 'PlusJakartaSans_600SemiBold' },
    reversedBadge: {
        fontSize: 13,
        color: '#F4A896',
        fontFamily: 'PlusJakartaSans_600SemiBold',
        backgroundColor: 'rgba(250,218,221,0.72)',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    flipWrap: {
        borderRadius: 20,
        overflow: 'hidden',
    },
    flipCard: { borderRadius: 24, overflow: 'hidden', minHeight: 420 },
    cardBack: { gap: 10 },
    cardBodyTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    cardImage: {
        width: 110,
        height: 160,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(74,74,74,0.12)',
    },
    cardHeadingWrap: {
        flex: 1,
        gap: 6,
    },
    cardName: { fontSize: 22, lineHeight: 30, fontFamily: 'Lora_600SemiBold' },
    cardPositionText: {
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
    cardContent: { fontSize: 14, lineHeight: 29, fontFamily: 'PlusJakartaSans_500Medium' },
    healingMsgWrap: { borderRadius: 12, padding: 10, marginTop: 6, borderLeftWidth: 4, borderLeftColor: '#F4A896' },
    healingMsg: { fontSize: 12, lineHeight: 18, fontStyle: 'italic', textAlign: 'center', fontFamily: 'PlusJakartaSans_400Regular' },
    tapToRevealText: {
        fontSize: 14,
        lineHeight: 22,
        textAlign: 'center',
        fontStyle: 'italic',
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    autoAdvanceNotice: {
        marginBottom: 14,
        textAlign: 'center',
        fontSize: 12,
        lineHeight: 18,
        fontStyle: 'italic',
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    synthesisCard: { gap: 10, marginBottom: 16 },
    synthesisHeader: {
        alignSelf: 'flex-start',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    synthesisLabel: {
        fontSize: 12,
        letterSpacing: 0.8,
        fontFamily: 'PlusJakartaSans_700Bold',
    },
    synthesisBodyWrap: {
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(184,229,232,0.45)',
        padding: 12,
    },
    synthesisText: { fontSize: 14, lineHeight: 22, fontStyle: 'italic', fontFamily: 'PlusJakartaSans_400Regular' },
    detailCard: { marginBottom: 12, gap: 10, padding: 14 },
    detailCardHero: {
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: 'rgba(244,168,150,0.22)',
        gap: 6,
    },
    detailCardTitle: {
        fontSize: 17,
        lineHeight: 24,
        fontFamily: 'Lora_600SemiBold',
    },
    detailCardSubtitle: {
        fontSize: 12,
        lineHeight: 18,
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    guidanceCard: { borderRadius: 16, padding: 14, gap: 8, marginBottom: 12 },
    sectionTitle: {
        fontSize: 18,
        lineHeight: 26,
        fontFamily: 'Lora_600SemiBold',
    },
    detailTitle: { fontSize: 14, fontFamily: 'PlusJakartaSans_600SemiBold' },
    listItem: { flex: 1, fontSize: 14, lineHeight: 21, fontFamily: 'PlusJakartaSans_400Regular' },
    adviceItem: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'flex-start',
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.52)',
        paddingVertical: 10,
        paddingHorizontal: 11,
    },
    adviceMark: {
        fontSize: 16,
        marginTop: 1,
    },
    warningMark: {
        fontSize: 16,
        marginTop: 1,
    },
    adviceMarkdownWrap: { flex: 1, marginTop: -2 },
    energyMarkdownWrap: { marginTop: 4 },
    cardContentWrap: { marginTop: 8 },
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
    primaryActionBtn: {
        marginBottom: 12,
        borderColor: 'transparent',
        shadowOpacity: 0.28,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 7 },
        elevation: 5,
    },
    primaryActionText: {
        color: '#FFFFFF',
        fontFamily: 'PlusJakartaSans_700Bold',
    },
    autoFinalizeIndicator: {
        alignItems: 'center',
        paddingVertical: 8,
        marginBottom: 12,
    },
    swipeNavHint: {
        alignItems: 'center',
        paddingVertical: 6,
        marginBottom: 4,
    },
    swipeNavHintText: {
        fontSize: 12,
        fontFamily: 'PlusJakartaSans_400Regular',
        letterSpacing: 0.3,
    },
    actionsRow: { flexDirection: 'row', gap: 10, marginTop: 4, marginBottom: 8 },
    actionBtn: { flex: 1 },
    secondaryActionBtn: {
        borderColor: 'rgba(79,101,128,0.24)',
    },
    secondaryActionText: {
        color: '#4F6580',
        fontFamily: 'PlusJakartaSans_700Bold',
    },
    ghostActionBtn: {
        borderColor: 'rgba(45,36,56,0.12)',
    },
    ghostActionText: {
        color: '#4A4A4A',
        fontFamily: 'PlusJakartaSans_700Bold',
    },
    errorCard: { marginTop: 24 },
    errorText: { fontSize: 14, textAlign: 'center', marginTop: 40, fontFamily: 'PlusJakartaSans_400Regular' },
    clarifyPrimaryBtn: {
        borderColor: 'transparent',
        backgroundColor: '#6AC4C4',
        shadowColor: '#6AC4C4',
        shadowOpacity: 0.26,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 4,
        marginTop: 4,
    },
    energyCard: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(106,196,196,0.30)',
        padding: 14,
        gap: 6,
        marginBottom: 12,
    },
    energyLabel: {
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
        color: '#4A4A4A',
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
    energyText: {
        fontSize: 14,
        lineHeight: 22,
        fontStyle: 'italic',
        fontFamily: 'PlusJakartaSans_400Regular',
    },
    clarifyPrimaryBtnText: {
        color: '#FFFFFF',
        fontFamily: 'PlusJakartaSans_700Bold',
    },
});
