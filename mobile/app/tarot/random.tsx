import React, { useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    Alert,
    TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { agentApi, SuggestedSpread } from '../../services/api';
import { GradientScreen } from '../../components/GradientScreen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TarotLoadingSpinner } from '../../components/TarotLoadingSpinner';
import { useTheme } from '../../constants/ThemeContext';
import { isRequestTimeoutError, withTimeout } from '../../utils/requestTimeout';

const REQUEST_TIMEOUT_MS = 18000;

export default function RandomDrawScreen() {
    const { t, i18n } = useTranslation();
    const { gradients, colors, isDark } = useTheme();
    const { question: questionParam } = useLocalSearchParams<{ question: string }>();
    const question = questionParam ?? '';
    const lang = i18n.language.startsWith('vi') ? 'vi' : 'en';
    const [spreads, setSpreads] = useState<SuggestedSpread[]>([]);

    const fallbackSpreads = useMemo<SuggestedSpread[]>(
        () => [
            { id: 'single', name: t('tarot.drawRandom1'), description: t('tarot.drawRandom1Desc'), positions: ['Message'], reason: '', card_count: 1 },
            { id: 'three_card', name: t('tarot.drawRandom3'), description: t('tarot.drawRandom3Desc'), positions: ['Past', 'Present', 'Future'], reason: '', card_count: 3 },
            { id: 'five_card', name: t('tarot.drawRandom5'), description: t('tarot.drawRandom5Desc'), positions: ['Past', 'Present', 'Future', 'Cause', 'Solution'], reason: '', card_count: 5 },
        ],
        [t],
    );

    const suggestMutation = useMutation({
        mutationFn: () => withTimeout(agentApi.suggestSpreads(question, lang), REQUEST_TIMEOUT_MS),
        onSuccess: (data) => {
            setSpreads(data?.spreads?.length ? data.spreads : fallbackSpreads);
        },
        onError: () => {
            setSpreads(fallbackSpreads);
        },
    });

    const readingMutation = useMutation({
        mutationFn: (spread: SuggestedSpread) =>
            withTimeout(
                agentApi.query({
                    question,
                    spread: spread.id,
                    spread_id: spread.id,
                    spread_object: {
                        id: spread.id,
                        name: spread.name,
                        description: spread.description,
                        positions: spread.positions,
                    },
                    lang,
                }),
                REQUEST_TIMEOUT_MS,
            ),
        onSuccess: (data, spread) => {
            router.push({
                pathname: '/tarot/result',
                params: {
                    data: JSON.stringify({
                        ...data,
                        question,
                        selected_spread_id: spread.id,
                        selected_spread_name: spread.name,
                    }),
                },
            });
        },
        onError: (err: unknown) => {
            const e = err as { response?: { data?: { detail?: string } }; message?: string };
            const message = isRequestTimeoutError(err)
                ? t('common.requestTimeout')
                : t('common.error');
            Alert.alert(t('common.error'), message);
        },
    });

    useEffect(() => {
        if (question) {
            suggestMutation.mutate();
        } else {
            setSpreads(fallbackSpreads);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Loading: AI fetching spread suggestions or reading in progress
    if (suggestMutation.isPending || readingMutation.isPending) {
        return (
            <GradientScreen colors={gradients.tarot}>
                <TarotLoadingSpinner
                    title={t('tarot.loadingAnalyzing')}
                    subtitle={t('tarot.loadingEnergizing')}
                />
            </GradientScreen>
        );
    }

    return (
        <GradientScreen colors={gradients.tarot}>
            <ScreenHeader
                title={t('tarot.drawRandomTitle')}
                titleColor={colors.textPrimary}
                iconColor={colors.accent}
                titleFontFamily="Lora_600SemiBold"
            />
            <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                {/* Question display */}
                {question ? (
                    <View style={s.questionWrap}>
                        <Text style={s.questionGlyph}>✨</Text>
                        <Text style={[s.questionText, { color: colors.textMuted }]}>"{question}"</Text>
                    </View>
                ) : null}

                {/* Section header */}
                <Text style={[s.sectionTitle, { color: colors.accent }]}>{t('tarot.universeSuggests')}</Text>

                {/* AI-suggested spread cards */}
                <View style={s.options}>
                    {spreads.map((spread, spreadIdx) => (
                        <TouchableOpacity
                            key={`${spread.id}-${spreadIdx}`}
                            style={[s.optCard, { backgroundColor: colors.cardBg, borderColor: isDark ? colors.border : colors.accentLight }]}
                            onPress={() => {
                                if (!readingMutation.isPending) {
                                    readingMutation.mutate(spread);
                                }
                            }}
                            activeOpacity={0.88}
                            disabled={readingMutation.isPending}
                        >
                            <View style={s.optHeader}>
                                <Text style={[s.optLabel, { color: colors.textPrimary }]}>{spread.name}</Text>
                                <Text style={[s.optArrow, { color: colors.accent }]}>›</Text>
                            </View>

                            {spread.description ? (
                                <Text style={[s.optDesc, { color: colors.textMuted }]}>{spread.description}</Text>
                            ) : null}

                            {spread.reason ? (
                                <Text style={[s.optReason, { color: colors.accent }]}>{t('tarot.spreadReason', { reason: spread.reason })}</Text>
                            ) : null}

                            {/* Card slot previews */}
                            <View style={s.slotsRow}>
                                {spread.positions.map((_, i) => (
                                    <View key={i} style={[s.slot, { backgroundColor: colors.accentLight }]}>
                                        <Text style={[s.slotNum, { color: colors.textMuted }]}>{i + 1}</Text>
                                    </View>
                                ))}
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
            </ScrollView>
        </GradientScreen>
    );
}

const s = StyleSheet.create({
    scroll: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 80, gap: 20 },

    questionWrap: {
        alignItems: 'center',
        gap: 8,
        paddingVertical: 16,
    },
    questionGlyph: { fontSize: 32 },
    questionText: {
        fontSize: 15,
        lineHeight: 24,
        fontStyle: 'italic',
        fontFamily: 'Lora_400Regular',
        textAlign: 'center',
        paddingHorizontal: 8,
    },

    sectionTitle: {
        fontSize: 14,
        fontFamily: 'PlusJakartaSans_600SemiBold',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        textAlign: 'center',
    },

    options: { gap: 12 },
    optCard: {
        borderRadius: 20,
        borderWidth: 1,
        paddingVertical: 18,
        paddingHorizontal: 18,
        gap: 10,
        shadowColor: 'rgba(0,0,0,0.08)',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
    },
    optHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    optLabel: {
        fontSize: 17,
        fontFamily: 'Lora_600SemiBold',
        lineHeight: 24,
        flex: 1,
    },
    optDesc: {
        fontSize: 13,
        color: '#5D4E75',
        fontFamily: 'PlusJakartaSans_400Regular',
        lineHeight: 20,
    },
    optReason: {
        fontSize: 12,
        color: '#76D1CC',
        fontFamily: 'PlusJakartaSans_400Regular',
        lineHeight: 18,
        fontStyle: 'italic',
    },
    optArrow: {
        fontSize: 26,
        color: '#76D1CC',
        lineHeight: 32,
        paddingLeft: 4,
    },

    slotsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        paddingTop: 4,
    },
    slot: {
        width: 28,
        height: 44,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    slotNum: {
        fontSize: 11,
        color: '#525252',
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
});

