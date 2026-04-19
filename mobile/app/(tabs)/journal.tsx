import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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

type JournalEmotionKey = 'calm' | 'grounded' | 'strong' | 'heavy' | 'hopeful';

const JOURNAL_EMOTIONS = [
  { key: 'calm', emoji: '😊', labelKey: 'journal.emotions.calm' },
  { key: 'grounded', emoji: '😌', labelKey: 'journal.emotions.grounded' },
  { key: 'strong', emoji: '💪', labelKey: 'journal.emotions.strong' },
  { key: 'heavy', emoji: '🌧️', labelKey: 'journal.emotions.heavy' },
  { key: 'hopeful', emoji: '🌱', labelKey: 'journal.emotions.hopeful' },
] as const;

function isJournalEmotionKey(value: string): value is JournalEmotionKey {
  return JOURNAL_EMOTIONS.some((option) => option.key === value);
}

function localizeEmotionLabel(value: string, t: (key: string) => string): string {
  if (isJournalEmotionKey(value)) {
    return t(`journal.emotions.${value}`);
  }

  return value;
}

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
  const message = (error as { message?: string })?.message;
  return detail || message || fallback;
}

function formatDate(timestamp: string, locale: string) {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return timestamp;
  }
  return value.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  });
}

export default function JournalScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [selectedEmotionKey, setSelectedEmotionKey] = useState<JournalEmotionKey>(JOURNAL_EMOTIONS[0].key);
  const [selectedEmoji, setSelectedEmoji] = useState<string>(JOURNAL_EMOTIONS[0].emoji);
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
      await queryClient.invalidateQueries({ queryKey: JOURNAL_QUERY_KEY });
    },
  });

  const entries = listQuery.data?.entries ?? [];
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
  const canSubmit = Boolean(selectedEmotionKey.trim());

  return (
    <GradientScreen colors={Gradients.journal}>
      <View
        style={{
          position: 'absolute', top: -20, right: -10,
          width: 120, height: 120, borderRadius: 60,
          backgroundColor: 'rgba(157,78,221,0.07)',
        }}
        pointerEvents="none"
      />
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={s.heroWrap}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('journal.title')}</Text>
            <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
              {t('journal.newEntry')}
            </LoraText>
            <Text style={[s.heroSubtitle, { color: colors.textMuted }]}>{t('journal.prompt')}</Text>
          </View>

          <HealingCard variant="elevated" style={[s.card, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
            <Text style={[s.sectionTitle, { color: colors.accent }]}>{t('journal.title')}</Text>
            <Text style={[s.helperText, { color: colors.textMuted }]}>{t('journal.notePlaceholder')}</Text>

            <View style={s.chipsWrap}>
              {JOURNAL_EMOTIONS.map((option) => {
                const label = t(option.labelKey);
                const selected = selectedEmotionKey === option.key;
                return (
                  <EmotionChip
                    key={option.labelKey}
                    emoji={option.emoji}
                    label={label}
                    selected={selected}
                    onPress={() => {
                      setSelectedEmotionKey(option.key);
                      setSelectedEmoji(option.emoji);
                    }}
                    accessibilityLabel={label}
                  />
                );
              })}
            </View>

            <TextInput
              style={[
                s.input,
                {
                  backgroundColor: 'rgba(157,78,221,0.04)',
                  color: colors.textPrimary,
                  borderColor: 'rgba(157,78,221,0.12)',
                },
              ]}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder={t('journal.notePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
            />

            <HealingButton
              variant="primary"
              title={t('journal.saveEntry')}
              onPress={() =>
                createMutation.mutate({
                  emoji: selectedEmoji,
                  emotion_label: selectedEmotionKey,
                  note: note.trim() || undefined,
                })
              }
              loading={createMutation.isPending}
              disabled={!canSubmit}
            />

            {createMutation.isError ? (
              <Text style={[s.errorText, { color: colors.error }]}>
                {getErrorMessage(createMutation.error, t('journal.createError'))}
              </Text>
            ) : null}
          </HealingCard>

          <HealingCard style={s.card}>
            <View style={s.listHeader}>
              <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{t('journal.recentEntries')}</Text>
              <Text style={[s.countLabel, { color: colors.textMuted }]}>
                {t('journal.todayCount', { count: listQuery.data?.today_count ?? 0 })}
              </Text>
            </View>

            {listQuery.isLoading ? (
              <View style={s.stateWrap}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.loading')}</Text>
              </View>
            ) : null}

            {listQuery.isError ? (
              <View style={s.stateWrap}>
                <Text style={[s.errorText, { color: colors.error }]}>
                  {getErrorMessage(listQuery.error, t('journal.error'))}
                </Text>
                <HealingButton
                  title={t('common.retry')}
                  variant="outline"
                  onPress={() => listQuery.refetch()}
                />
              </View>
            ) : null}

            {!listQuery.isLoading && !listQuery.isError && entries.length === 0 ? (
              <View style={s.stateWrap}>
                <Text style={[s.stateText, { color: colors.textMuted }]}>{t('journal.emptyState')}</Text>
              </View>
            ) : null}

            {!listQuery.isLoading && !listQuery.isError && entries.length > 0 ? (
              <View style={s.entriesWrap}>
                {entries.map((entry) => (
                  <HealingCard key={entry.id} style={[s.entryCard, { backgroundColor: 'rgba(255,255,255,0.65)', borderColor: 'rgba(157,78,221,0.1)' }]}>
                    <View style={s.entryHeader}>
                      <View style={s.entryEmojiBubble}>
                        <Text style={[s.entryEmotion, { color: colors.textPrimary }]}>
                          {entry.emoji} {localizeEmotionLabel(entry.emotion_label, t)}
                        </Text>
                      </View>
                      <Text style={[s.entryDate, { color: colors.textMuted }]}>
                        {formatDate(entry.timestamp, locale)}
                      </Text>
                    </View>
                    {entry.note ? (
                      <Text style={[s.entryNote, { color: colors.textPrimary }]}>{entry.note}</Text>
                    ) : (
                      <Text style={[s.entryNote, { color: colors.textMuted }]}>{t('journal.noNote')}</Text>
                    )}
                  </HealingCard>
                ))}
              </View>
            ) : null}
          </HealingCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
    gap: 16,
  },
  heroWrap: {
    gap: 6,
    marginBottom: 2,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
  },
  heroSubtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    gap: 12,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  helperText: {
    fontSize: 14,
    lineHeight: 20,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 96,
    fontSize: 15,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  countLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  stateWrap: {
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  stateText: {
    fontSize: 14,
    lineHeight: 20,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
  },
  entriesWrap: {
    gap: 10,
  },
  entryCard: {
    gap: 8,
  },
  entryEmojiBubble: {
    backgroundColor: 'rgba(157,78,221,0.12)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  entryEmotion: {
    fontSize: 16,
    fontWeight: '700',
  },
  entryDate: {
    fontSize: 13,
    fontWeight: '600',
  },
  entryNote: {
    fontSize: 14,
    lineHeight: 20,
  },
});