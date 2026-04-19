import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { EmotionChip } from '../../components/EmotionChip';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
import { journalApi } from '../../services/api';

type JournalEntry = {
    id: number;
    emoji: string;
    emotion_label: string;
    note?: string | null;
    timestamp: string;
};

type JournalListResponse = {
    entries: JournalEntry[];
    total: number;
    today_count: number;
};

const JOURNAL_QUERY_KEY = ['journalEntries'];

const JOURNAL_EMOTIONS = [
    { key: 'peaceful', emoji: '😇' },
    { key: 'happy', emoji: '😍' },
    { key: 'sad', emoji: '😔' },
    { key: 'anxious', emoji: '😰' },
    { key: 'angry', emoji: '😠' },
    { key: 'fragile', emoji: '🥺' },
    { key: 'overwhelmed', emoji: '🤯' },
    { key: 'stressed', emoji: '😖' },
    { key: 'reflective', emoji: '💭' },
    { key: 'confused', emoji: '🤔' },
    { key: 'strong', emoji: '💪' },
    { key: 'serene', emoji: '🌸' },
] as const;

type JournalEmotion = (typeof JOURNAL_EMOTIONS)[number];

function getErrorMessage(error: unknown, fallback: string): string {
    const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
    const message = (error as { message?: string })?.message;
    return detail || message || fallback;
}

function toDateKey(timestamp: string): string {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
        return timestamp;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey: string, locale: string, language: string): string {
    const today = toDateKey(new Date().toISOString());
    if (dateKey === today) {
        return language === 'vi' ? 'Hôm nay' : 'Today';
    }

    const parsed = new Date(`${dateKey}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
        return dateKey;
    }

    return parsed.toLocaleDateString(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    });
}

function formatTime(timestamp: string, locale: string): string {
    const value = new Date(timestamp);
    if (Number.isNaN(value.getTime())) {
        return timestamp;
    }

    return value.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function JournalScreen() {
    const { t, i18n } = useTranslation();
    const { colors } = useTheme();
    const queryClient = useQueryClient();
    const [selectedEmotion, setSelectedEmotion] = useState<JournalEmotion | null>(null);
    const [note, setNote] = useState('');

    const listQuery = useQuery<JournalListResponse>({
        queryKey: JOURNAL_QUERY_KEY,
        queryFn: () => journalApi.list(),
    });

    const createMutation = useMutation({
        mutationFn: (payload: { emoji: string; emotion_label: string; note?: string }) =>
            journalApi.create(payload),
        onSuccess: async () => {
            setNote('');
            setSelectedEmotion(null);
            await queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
        },
    });

    const entries = listQuery.data?.entries ?? [];
    const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
    const todayKey = toDateKey(new Date().toISOString());

    const groupedByDate = useMemo(() => {
        const groups: Record<string, JournalEntry[]> = {};

        for (const entry of entries) {
            const key = toDateKey(entry.timestamp);
            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(entry);
        }

        return Object.keys(groups)
            .sort((a, b) => (a < b ? 1 : -1))
            .map((key) => ({
                key,
                entries: groups[key].slice().sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
            }));
    }, [entries]);

    const saveEntry = (shouldSaveNote: boolean) => {
        if (!selectedEmotion) {
            return;
        }

        createMutation.mutate({
            emoji: selectedEmotion.emoji,
            emotion_label: selectedEmotion.key,
            note: shouldSaveNote && note.trim().length > 0 ? note.trim() : undefined,
        });
    };

    return (
        <GradientScreen colors={Gradients.journal}>
            <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
                    <View style={s.headerWrap}>
                        <LoraText weight="500" style={s.headerTitle}>
                            {t('journal.title')}
                        </LoraText>
                        <Text style={[s.headerPrompt, { color: colors.textMuted }]}>{t('journal.prompt')}</Text>
                    </View>

                    <HealingCard variant="elevated" style={s.emotionCard}>
                        <View style={s.grid}>
                            {JOURNAL_EMOTIONS.map((emotion) => {
                                const label = t(`journal.emotions.${emotion.key}`);
                                return (
                                    <View key={emotion.key} style={s.gridItem}>
                                        <EmotionChip
                                            emoji={emotion.emoji}
                                            label={label}
                                            variant="tile"
                                            onPress={() => {
                                                setSelectedEmotion(emotion);
                                                setNote('');
                                            }}
                                            accessibilityLabel={label}
                                            style={s.emotionTile}
                                        />
                                    </View>
                                );
                            })}
                        </View>
                    </HealingCard>

                    <View style={s.timelineHeader}>
                        <Text style={[s.historyTitle, { color: colors.textPrimary }]}>{t('journal.recentEntries')}</Text>
                        {!listQuery.isLoading ? (
                            <Text style={s.todayBadge}>{t('journal.todayCount', { count: listQuery.data?.today_count ?? 0 })}</Text>
                        ) : null}
                    </View>

                    {listQuery.isLoading ? (
                        <View style={s.stateWrap}>
                            <ActivityIndicator size="small" color="#747474" />
                            <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.loading')}</Text>
                        </View>
                    ) : null}

                    {listQuery.isError ? (
                        <View style={s.stateWrap}>
                            <Text style={[s.errorText, { color: colors.error }]}>
                                {getErrorMessage(listQuery.error, t('journal.error'))}
                            </Text>
                            <HealingButton title={t('common.retry')} variant="outline" onPress={() => listQuery.refetch()} />
                        </View>
                    ) : null}

                    {!listQuery.isLoading && !listQuery.isError && groupedByDate.length === 0 ? (
                        <View style={s.stateWrap}>
                            <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.emptyState')}</Text>
                        </View>
                    ) : null}

                    {!listQuery.isLoading && !listQuery.isError && groupedByDate.length > 0 ? (
                        <View style={s.timelineWrap}>
                            <View style={s.timelineLine} />
                            {groupedByDate.map((group) => {
                                const isToday = group.key === todayKey;
                                return (
                                    <View key={group.key} style={s.dateBlock}>
                                        <View style={s.dateRow}>
                                            <View style={[s.dateDot, isToday ? s.dateDotToday : undefined]}>
                                                <Text style={[s.dateDotGlyph, isToday ? s.dateDotGlyphToday : undefined]}>◦</Text>
                                            </View>
                                            <Text style={[s.dateTitle, isToday ? s.dateTitleToday : undefined]}>
                                                {formatDateLabel(group.key, locale, i18n.language)}
                                            </Text>
                                        </View>

                                        <View style={s.entriesList}>
                                            {group.entries.map((entry) => (
                                                <View key={entry.id} style={s.entryCard}>
                                                    <View style={s.entryHeader}>
                                                        <Text style={s.entryLabel}>{entry.emoji} {t(`journal.emotions.${entry.emotion_label}`)}</Text>
                                                        <Text style={[s.entryTime, { color: colors.textMuted }]}>
                                                            {formatTime(entry.timestamp, locale)}
                                                        </Text>
                                                    </View>
                                                    {entry.note ? (
                                                        <Text style={[s.entryNote, { color: '#7A7A7A' }]}>{entry.note}</Text>
                                                    ) : (
                                                        <Text style={[s.entryNote, { color: colors.textMuted }]}>{t('journal.noNote')}</Text>
                                                    )}
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    ) : null}

                    <Text style={[s.affirmation, { color: colors.textMuted }]}>{t('journal.affirmation')}</Text>
                </ScrollView>
            </KeyboardAvoidingView>

            <Modal
                visible={Boolean(selectedEmotion)}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    if (!createMutation.isPending) {
                        setSelectedEmotion(null);
                        setNote('');
                    }
                }}
            >
                <View style={s.modalBackdrop}>
                    <View style={s.modalCard}>
                        <Text style={s.modalEmoji}>{selectedEmotion?.emoji}</Text>
                        <LoraText weight="500" style={s.modalTitle}>
                            {selectedEmotion ? t(`journal.emotions.${selectedEmotion.key}`) : ''}
                        </LoraText>

                        <View style={s.modalInputWrap}>
                            <TextInput
                                style={s.modalInput}
                                value={note}
                                onChangeText={setNote}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                                placeholder={t('journal.notePlaceholder')}
                                placeholderTextColor={colors.textPlaceholder}
                                editable={!createMutation.isPending}
                            />
                        </View>

                        {createMutation.isError ? (
                            <Text style={[s.errorText, { color: colors.error }]}>
                                {getErrorMessage(createMutation.error, t('journal.createError'))}
                            </Text>
                        ) : null}

                        <View style={s.modalActions}>
                            <HealingButton
                                title={t('journal.skipEntry')}
                                variant="outline"
                                style={[s.modalButton, s.skipButton]}
                                textStyle={s.skipButtonText}
                                onPress={() => saveEntry(false)}
                                disabled={createMutation.isPending}
                            />
                            <HealingButton
                                title={t('journal.saveEntry')}
                                variant="secondary"
                                style={[s.modalButton, s.saveButton]}
                                textStyle={s.saveButtonText}
                                loading={createMutation.isPending}
                                onPress={() => saveEntry(true)}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </GradientScreen>
    );
}

const s = StyleSheet.create({
    flex: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: 22,
        paddingTop: 16,
        paddingBottom: 96,
        gap: 16,
    },
    headerWrap: {
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },
    headerTitle: {
        fontSize: 30,
        lineHeight: 38,
        color: '#747474',
    },
    headerPrompt: {
        fontSize: 15,
        lineHeight: 21,
        textAlign: 'center',
        paddingHorizontal: 8,
    },
    emotionCard: {
        borderRadius: 24,
        borderColor: 'rgba(255,255,255,0.6)',
        backgroundColor: '#FEFDFB',
        shadowColor: '#000000',
        shadowOpacity: 0.05,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 6 },
        elevation: 3,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: 10,
    },
    gridItem: {
        width: '31.5%',
    },
    emotionTile: {
        width: '100%',
    },
    timelineHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 2,
    },
    historyTitle: {
        fontFamily: 'PlusJakartaSans_600SemiBold',
        fontSize: 16,
    },
    todayBadge: {
        fontSize: 12,
        color: '#7A7A7A',
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: '#FBE7D5',
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    stateWrap: {
        borderRadius: 16,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: 'rgba(255,255,255,0.6)',
    },
    stateText: {
        fontSize: 14,
    },
    errorText: {
        fontSize: 13,
        lineHeight: 18,
        textAlign: 'center',
    },
    timelineWrap: {
        position: 'relative',
        gap: 16,
        paddingBottom: 2,
    },
    timelineLine: {
        position: 'absolute',
        left: 19,
        top: 10,
        bottom: 0,
        width: 2,
        backgroundColor: '#E0D9D0',
    },
    dateBlock: {
        gap: 10,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    dateDot: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 2.5,
        borderColor: '#E0D9D0',
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dateDotToday: {
        backgroundColor: '#C9E5E9',
        borderColor: '#7A7A7A',
    },
    dateDotGlyph: {
        fontSize: 22,
        lineHeight: 22,
        color: '#7A7A7A',
    },
    dateDotGlyphToday: {
        color: '#747474',
    },
    dateTitle: {
        fontSize: 15,
        color: '#747474',
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
    dateTitleToday: {
        color: '#4A4A4A',
    },
    entriesList: {
        marginLeft: 50,
        gap: 10,
    },
    entryCard: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(233, 223, 210, 0.5)',
        backgroundColor: '#F9F5F1',
        paddingHorizontal: 14,
        paddingVertical: 12,
        shadowColor: '#000000',
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
        gap: 4,
    },
    entryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    entryLabel: {
        flex: 1,
        color: '#747474',
        fontSize: 14,
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    entryTime: {
        fontSize: 12,
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    entryNote: {
        fontSize: 13,
        lineHeight: 18,
    },
    affirmation: {
        textAlign: 'center',
        fontSize: 13,
        paddingTop: 8,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(249,245,241,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 18,
    },
    modalCard: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 24,
        backgroundColor: '#FEFDFB',
        padding: 20,
        shadowColor: '#000000',
        shadowOpacity: 0.08,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 8 },
        elevation: 6,
        gap: 12,
    },
    modalEmoji: {
        fontSize: 48,
        textAlign: 'center',
    },
    modalTitle: {
        fontSize: 28,
        lineHeight: 32,
        color: '#747474',
        textAlign: 'center',
    },
    modalInputWrap: {
        borderRadius: 16,
        padding: 12,
        backgroundColor: '#F9F5F1',
    },
    modalInput: {
        minHeight: 96,
        color: '#747474',
        fontSize: 15,
        lineHeight: 22,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 10,
    },
    modalButton: {
        flex: 1,
        borderRadius: 12,
    },
    skipButton: {
        backgroundColor: 'transparent',
        borderColor: 'rgba(122, 122, 122, 0.2)',
        borderWidth: 1,
    },
    skipButtonText: {
        color: '#7A7A7A',
        fontSize: 14,
        fontFamily: 'PlusJakartaSans_500Medium',
    },
    saveButton: {
        backgroundColor: '#E6DFEF',
        borderColor: '#E6DFEF',
        borderWidth: 1,
        shadowColor: '#E6DFEF',
        shadowOpacity: 0.45,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 3,
    },
    saveButtonText: {
        color: '#747474',
        fontSize: 14,
        fontFamily: 'PlusJakartaSans_600SemiBold',
    },
});
