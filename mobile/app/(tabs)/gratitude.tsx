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
import { gratitudeApi } from '../../services/api';

type GratitudeEntry = {
  id: number;
  emoji: string;
  gratitude_text: string;
  note?: string | null;
  timestamp: string;
};

type GratitudeListResponse = {
  entries: GratitudeEntry[];
  total: number;
  today_count: number;
};

const GRATITUDE_QUERY_KEY = ['gratitudeEntries'];

const GRATITUDE_EMOJIS = ['🌸', '🙏', '💛', '🌞', '🌿'] as const;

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

export default function GratitudeScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [selectedEmoji, setSelectedEmoji] = useState<string>(GRATITUDE_EMOJIS[0]);
  const [gratitudeText, setGratitudeText] = useState('');
  const [note, setNote] = useState('');

  const listQuery = useQuery<GratitudeListResponse>({
    queryKey: GRATITUDE_QUERY_KEY,
    queryFn: () => gratitudeApi.list(),
  });

  const createMutation = useMutation({
    mutationFn: (payload: { emoji: string; gratitude_text: string; note?: string }) =>
      gratitudeApi.create(payload),
    onSuccess: async () => {
      setGratitudeText('');
      setNote('');
      await queryClient.invalidateQueries({ queryKey: GRATITUDE_QUERY_KEY });
    },
  });

  const entries = listQuery.data?.entries ?? [];
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
  const canSubmit = Boolean(gratitudeText.trim());

  return (
    <GradientScreen colors={Gradients.gratitude}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <View style={s.heroWrap}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('gratitude.title')}</Text>
            <LoraText weight="600" style={[s.title, { color: colors.textPrimary }]}>
              {t('gratitude.newEntry')}
            </LoraText>
            <Text style={[s.heroSubtitle, { color: colors.textMuted }]}>{t('gratitude.prompt')}</Text>
          </View>

          <HealingCard variant="elevated" style={s.card}>
            <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{t('gratitude.title')}</Text>
            <Text style={[s.helperText, { color: colors.textMuted }]}>{t('gratitude.gratitudePlaceholder')}</Text>

            <View style={s.chipsWrap}>
              {GRATITUDE_EMOJIS.map((emoji) => (
                <EmotionChip
                  key={emoji}
                  emoji={emoji}
                  label={emoji}
                  selected={selectedEmoji === emoji}
                  onPress={() => setSelectedEmoji(emoji)}
                  accessibilityLabel={t('gratitude.selectEmoji', { emoji })}
                />
              ))}
            </View>

            <TextInput
              style={[
                s.input,
                {
                  backgroundColor: colors.inputBg,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              value={gratitudeText}
              onChangeText={setGratitudeText}
              placeholder={t('gratitude.gratitudePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
            />

            <TextInput
              style={[
                s.input,
                s.noteInput,
                {
                  backgroundColor: colors.inputBg,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              placeholder={t('gratitude.notePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
            />

            <HealingButton
              title={t('gratitude.saveEntry')}
              onPress={() =>
                createMutation.mutate({
                  emoji: selectedEmoji,
                  gratitude_text: gratitudeText.trim(),
                  note: note.trim() || undefined,
                })
              }
              loading={createMutation.isPending}
              disabled={!canSubmit}
            />

            {createMutation.isError ? (
              <Text style={[s.errorText, { color: colors.error }]}>
                {getErrorMessage(createMutation.error, t('gratitude.createError'))}
              </Text>
            ) : null}
          </HealingCard>

          <HealingCard style={s.card}>
            <View style={s.listHeader}>
              <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{t('gratitude.recentEntries')}</Text>
              <Text style={[s.countLabel, { color: colors.textMuted }]}>
                {t('gratitude.todayCount', { count: listQuery.data?.today_count ?? 0 })}
              </Text>
            </View>

            {listQuery.isLoading ? (
              <View style={s.stateWrap}>
                <ActivityIndicator size="small" color={colors.accent} />
                <Text style={[s.stateText, { color: colors.textMuted }]}>{t('gratitude.loading')}</Text>
              </View>
            ) : null}

            {listQuery.isError ? (
              <View style={s.stateWrap}>
                <Text style={[s.errorText, { color: colors.error }]}>
                  {getErrorMessage(listQuery.error, t('gratitude.error'))}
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
                <Text style={[s.stateText, { color: colors.textMuted }]}>{t('gratitude.emptyState')}</Text>
              </View>
            ) : null}

            {!listQuery.isLoading && !listQuery.isError && entries.length > 0 ? (
              <View style={s.entriesWrap}>
                {entries.map((entry) => (
                  <HealingCard key={entry.id} style={s.entryCard}>
                    <View style={s.entryHeader}>
                      <Text style={[s.entryTitle, { color: colors.textPrimary }]}>
                        {entry.emoji} {entry.gratitude_text}
                      </Text>
                      <Text style={[s.entryDate, { color: colors.textMuted }]}>
                        {formatDate(entry.timestamp, locale)}
                      </Text>
                    </View>
                    {entry.note ? (
                      <Text style={[s.entryNote, { color: colors.textSecondary }]}>{entry.note}</Text>
                    ) : (
                      <Text style={[s.entryNote, { color: colors.textMuted }]}>{t('gratitude.noNote')}</Text>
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
    letterSpacing: 0.8,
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
    minHeight: 48,
    fontSize: 15,
  },
  noteInput: {
    minHeight: 84,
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
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  entryTitle: {
    flex: 1,
    fontSize: 15,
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