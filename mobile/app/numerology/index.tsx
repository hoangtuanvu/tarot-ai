import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { ScreenHeader } from '../../components/ScreenHeader';
import { useTheme } from '../../constants/ThemeContext';
import { numerologyApi } from '../../services/api';

type NumerologyProfile = {
  id: number;
  full_name: string;
  birth_date: string;
  life_path_number: number;
  destiny_number: number;
  soul_number: number;
  personality_number: number;
};

type DailyReading = {
  id: number;
  reading_date: string;
  personal_day_number: number;
  personal_month_number: number;
  personal_year_number: number;
  day_insight?: string | null;
  day_journal_prompt?: string | null;
  day_primary_action?: string | null;
  month_insight?: string | null;
  year_insight?: string | null;
};

const PROFILE_QUERY_KEY = ['numerologyProfile'];
const DAILY_QUERY_KEY = ['numerologyDailyReading'];

function isValidBirthDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year
    && parsed.getUTCMonth() === month - 1
    && parsed.getUTCDate() === day
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
  const message = (error as { message?: string })?.message;
  return detail || message || fallback;
}

function isNotFoundError(error: unknown): boolean {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return status === 404;
}

export default function NumerologyScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthDateError, setBirthDateError] = useState<string | null>(null);

  const profileQuery = useQuery<NumerologyProfile | null>({
    queryKey: PROFILE_QUERY_KEY,
    queryFn: () => numerologyApi.getProfile(),
    retry: false,
  });

  const hasProfile = Boolean(profileQuery.data?.id);
  const showCreateProfile = !profileQuery.isLoading && (hasProfile ? false : !profileQuery.isError || isNotFoundError(profileQuery.error));

  const dailyReadingQuery = useQuery<DailyReading>({
    queryKey: DAILY_QUERY_KEY,
    queryFn: () => numerologyApi.getDailyReading(),
    enabled: hasProfile,
    retry: false,
  });

  const createProfileMutation = useMutation({
    mutationFn: (payload: { full_name: string; birth_date: string }) => numerologyApi.createProfile(payload),
    onSuccess: async () => {
      setBirthDate('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PROFILE_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DAILY_QUERY_KEY }),
      ]);
    },
  });

  const profile = profileQuery.data;
  const daily = dailyReadingQuery.data;
  const normalizedBirthDate = birthDate.trim();
  const birthDateIsValid = isValidBirthDate(normalizedBirthDate);
  const canCreateProfile = Boolean(fullName.trim()) && birthDateIsValid;
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);

  const handleCreateProfile = () => {
    if (!birthDateIsValid) {
      setBirthDateError(t('numerology.birthDateInvalid'));
      return;
    }

    setBirthDateError(null);
    createProfileMutation.mutate({
      full_name: fullName.trim(),
      birth_date: normalizedBirthDate,
    });
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}> 
      <ScreenHeader title={t('numerology.title')} />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {profileQuery.isLoading ? (
          <HealingCard variant="elevated" style={s.stateCard}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[s.body, { color: colors.textMuted }]}>{t('numerology.loadingProfile')}</Text>
          </HealingCard>
        ) : null}

        {profileQuery.isError && !isNotFoundError(profileQuery.error) ? (
          <HealingCard variant="elevated" style={s.stateCard}>
            <Text style={[s.errorText, { color: colors.error }]}>
              {getErrorMessage(profileQuery.error, t('numerology.profileError'))}
            </Text>
            <HealingButton
              title={t('common.retry')}
              variant="outline"
              onPress={() => profileQuery.refetch()}
            />
          </HealingCard>
        ) : null}

        {showCreateProfile ? (
          <HealingCard variant="elevated" style={s.card}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('numerology.profileFormEyebrow')}</Text>
            <Text style={[s.title, { color: colors.textPrimary }]}>{t('numerology.profileFormTitle')}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>{t('numerology.profileFormSummary')}</Text>

            <TextInput
              style={[
                s.input,
                {
                  backgroundColor: colors.inputBg,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              value={fullName}
              onChangeText={setFullName}
              placeholder={t('numerology.fullNamePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              autoCapitalize="words"
            />

            <TextInput
              style={[
                s.input,
                {
                  backgroundColor: colors.inputBg,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                },
              ]}
              value={birthDate}
              onChangeText={(value) => {
                setBirthDate(value);
                if (birthDateError) {
                  setBirthDateError(null);
                }
              }}
              placeholder={t('numerology.birthDatePlaceholder')}
              placeholderTextColor={colors.textPlaceholder}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {birthDateError ? (
              <Text style={[s.errorText, { color: colors.error }]}>{birthDateError}</Text>
            ) : null}

            <HealingButton
              title={t('numerology.createProfile')}
              loading={createProfileMutation.isPending}
              disabled={!canCreateProfile}
              onPress={handleCreateProfile}
            />

            {createProfileMutation.isError ? (
              <Text style={[s.errorText, { color: colors.error }]}>
                {getErrorMessage(createProfileMutation.error, t('numerology.createProfileError'))}
              </Text>
            ) : null}
          </HealingCard>
        ) : null}

        {profile ? (
          <HealingCard style={s.card}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('numerology.profileEyebrow')}</Text>
            <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{profile.full_name}</Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {t('numerology.profileBornOn', {
                date: new Date(profile.birth_date).toLocaleDateString(locale),
              })}
            </Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {t('numerology.profileNumbers', {
                lifePath: profile.life_path_number,
                destiny: profile.destiny_number,
                soul: profile.soul_number,
                personality: profile.personality_number,
              })}
            </Text>
          </HealingCard>
        ) : null}

        {hasProfile && dailyReadingQuery.isLoading ? (
          <HealingCard style={s.stateCard}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[s.body, { color: colors.textMuted }]}>{t('numerology.loadingReading')}</Text>
          </HealingCard>
        ) : null}

        {hasProfile && dailyReadingQuery.isError ? (
          <HealingCard style={s.stateCard}>
            <Text style={[s.errorText, { color: colors.error }]}>
              {getErrorMessage(dailyReadingQuery.error, t('numerology.readingError'))}
            </Text>
            <HealingButton
              title={t('common.retry')}
              variant="outline"
              onPress={() => dailyReadingQuery.refetch()}
            />
          </HealingCard>
        ) : null}

        {hasProfile && !dailyReadingQuery.isLoading && !dailyReadingQuery.isError && !daily ? (
          <HealingCard style={s.stateCard}>
            <Text style={[s.body, { color: colors.textMuted }]}>{t('numerology.readingEmpty')}</Text>
          </HealingCard>
        ) : null}

        {daily ? (
          <HealingCard variant="elevated" style={s.card}>
            <Text style={[s.eyebrow, { color: colors.accent }]}>{t('numerology.dailyEyebrow')}</Text>
            <Text style={[s.sectionTitle, { color: colors.textPrimary }]}> 
              {t('numerology.dailyNumbers', {
                day: daily.personal_day_number,
                month: daily.personal_month_number,
                year: daily.personal_year_number,
              })}
            </Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {daily.day_insight || t('numerology.dayInsightEmpty')}
            </Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {t('numerology.journalPromptLabel')}: {daily.day_journal_prompt || t('numerology.dayPromptEmpty')}
            </Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {t('numerology.monthInsightLabel')}: {daily.month_insight || t('numerology.monthInsightEmpty')}
            </Text>
            <Text style={[s.body, { color: colors.textSecondary }]}>
              {t('numerology.yearInsightLabel')}: {daily.year_insight || t('numerology.yearInsightEmpty')}
            </Text>
          </HealingCard>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    gap: 12,
  },
  stateCard: {
    gap: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    fontSize: 15,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
  },
});