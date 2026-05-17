import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Pencil,
  Sparkle,
  X,
} from 'lucide-react-native';

import { GradientScreen } from '../../components/GradientScreen';
import { AdBanner } from '../../components/AdBanner';
import { HealingCard } from '../../components/HealingCard';
import { HealingButton } from '../../components/HealingButton';
import { LoraText } from '../../components/LoraText';
import { MarkdownText } from '../../components/MarkdownText';
import { WheelDatePicker } from '../../components/WheelDatePicker';
import { useTheme } from '../../constants/ThemeContext';
import { FontSizes, Radius, Spacing } from '../../constants/theme';
import { compatibilityApi, numerologyApi } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { analytics } from '../../services/analytics';
import {
  getNumberContent,
  type NumerologyNumberContent,
} from '../../utils/numerologyContent';
import {
  getRelationshipStyling,
  getScoreVerdict,
  getScoreColor,
  getVerdictBg,
  getVerdictBorder,
} from '../../utils/compatibilityUtils';

interface NumerologyProfile {
  id: number;
  full_name: string;
  birth_date: string;
  life_path_number: number;
  destiny_number: number;
  soul_number: number;
  personality_number: number;
}

interface DailyReading {
  id: number;
  reading_date: string;
  personal_day_number: number;
  personal_month_number: number;
  personal_year_number: number;
  day_insight: string | null;
  day_journal_prompt: string | null;
  day_tarot_question: string | null;
  day_primary_action: string | null;
  month_insight: string | null;
  month_tarot_suggestion: string | null;
  month_journal_prompts: string[] | null;
  year_insight: string | null;
}

interface FullNumerologyResponse {
  profile: NumerologyProfile;
  today_reading: DailyReading;
}

const FULL_QUERY_KEY = ['numerologyFull'];

const NAME_PATTERN = /^[a-zA-ZÀ-ỹ\s]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export default function CosmosScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients } = useTheme();
  const queryClient = useQueryClient();
  const language = i18n.language === 'vi' ? 'vi' : 'en';
  const [isRecalculating, setIsRecalculating] = useState(false);

  const fullQuery = useQuery<FullNumerologyResponse | null>({
    queryKey: [...FULL_QUERY_KEY, language],
    queryFn: async () => {
      try {
        return await numerologyApi.getFullAnalysis(language);
      } catch {
        // 404 or no profile yet
        return null;
      }
    },
  });

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: FULL_QUERY_KEY });
    }, [queryClient]),
  );

  const profile = fullQuery.data?.profile ?? null;
  const todayReading = fullQuery.data?.today_reading ?? null;

  if (fullQuery.isLoading || isRecalculating) {
    return <CosmosLoadingScreen gradient={gradients.profile} isRecalculating={isRecalculating} />;
  }

  if (!profile || !todayReading) {
    return <CosmosOnboarding gradient={gradients.profile} />;
  }

  return (
    <CosmosMain
      profile={profile}
      reading={todayReading}
      language={language}
      gradient={gradients.profile}
      onRecalculate={() => {
        setIsRecalculating(true);
        setTimeout(() => setIsRecalculating(false), 3000);
      }}
    />
  );
}

// ─── Loading screen ───────────────────────────────────────────────────────────

function CosmosLoadingScreen({
  gradient,
  isRecalculating = false,
}: {
  gradient: readonly [string, string, ...string[]];
  isRecalculating?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  return (
    <GradientScreen colors={gradient}>
      <View style={styles.fullCenter}>
        <Animated.View style={{ opacity: pulse }}>
          <Sparkle color={colors.goldAccent} size={44} strokeWidth={1.4} />
        </Animated.View>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          {isRecalculating ? t('cosmos.recalculating') : t('cosmos.loading')}
        </Text>
        {isRecalculating ? (
          <Text style={[styles.loadingSubtext, { color: colors.textMuted }]}>
            {t('cosmos.recalculatingSubtext')}
          </Text>
        ) : null}
      </View>
    </GradientScreen>
  );
}

// ─── Onboarding ───────────────────────────────────────────────────────────────

interface CosmosOnboardingProps {
  gradient: readonly [string, string, ...string[]];
}

function CosmosOnboarding({ gradient }: CosmosOnboardingProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const [name, setName] = useState(user?.name ?? '');
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: (data: { full_name: string; birth_date: string }) =>
      numerologyApi.createProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FULL_QUERY_KEY });
    },
    onError: () => {
      setError(t('cosmos.onboarding.submitError'));
    },
  });

  const handleSubmit = () => {
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName || !NAME_PATTERN.test(trimmedName)) {
      setError(t('cosmos.onboarding.nameError'));
      return;
    }
    if (!DATE_PATTERN.test(birthDate)) {
      setError(t('cosmos.onboarding.dateError'));
      return;
    }
    analytics.cosmosProfileCreated();
    createMutation.mutate({ full_name: trimmedName, birth_date: birthDate });
  };

  return (
    <GradientScreen colors={gradient}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.onboardingScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.iconHalo, { backgroundColor: 'rgba(132,121,200,0.18)' }]}>
            <Sparkle color={colors.accent} size={28} strokeWidth={1.6} />
          </View>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            {t('cosmos.onboarding.eyebrow')}
          </Text>
          <LoraText style={[styles.headline, { color: colors.textPrimary }]}>
            {t('cosmos.onboarding.headline')}
          </LoraText>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {t('cosmos.onboarding.body')}
          </Text>

          <View style={styles.formGroup}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('cosmos.onboarding.namePlaceholder')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  backgroundColor: colors.cardBg,
                },
              ]}
            />
            <WheelDatePicker
              value={birthDate}
              onConfirm={setBirthDate}
              placeholder={t('cosmos.onboarding.datePlaceholder')}
            />
            {error ? (
              <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            ) : null}
            <HealingButton
              title={t('cosmos.onboarding.cta')}
              onPress={handleSubmit}
              loading={createMutation.isPending}
              size="md"
              variant="cosmos"
              style={{ marginTop: Spacing.md }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

interface CosmosMainProps {
  profile: NumerologyProfile;
  reading: DailyReading;
  language: 'en' | 'vi';
  gradient: readonly [string, string, ...string[]];
  onRecalculate?: () => void;
}

function CosmosMain({ profile, reading, language, gradient, onRecalculate }: CosmosMainProps) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const [cosmosTab, setCosmosTab] = useState<'reading' | 'compatibility'>('reading');
  const [monthOpen, setMonthOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const locale = i18n.language === 'vi' ? 'vi-VN' : 'en-US';

  const formattedBirth = useMemo(() => {
    const parsed = new Date(`${profile.birth_date}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return profile.birth_date;
    }
    return parsed.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, [profile.birth_date, locale]);

  const dayContent = getNumberContent(reading.personal_day_number, language);

  const goJournal = (prompt?: string) => {
    analytics.cosmosJournalBridgePressed();
    if (prompt?.trim()) {
      router.push({ pathname: '/(tabs)/journal', params: { prefillPrompt: prompt.trim() } });
    } else {
      router.push('/(tabs)/journal');
    }
  };

  const goGratitude = (prompt?: string) => {
    if (prompt?.trim()) {
      router.push({ pathname: '/(tabs)/gratitude', params: { prefillPrompt: prompt.trim() } });
    } else {
      router.push('/(tabs)/gratitude');
    }
  };

  const goTarot = () => {
    analytics.cosmosTarotBridgePressed();
    router.push('/(tabs)/tarot');
  };

  return (
    <GradientScreen colors={gradient}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.eyebrowSm, { color: colors.accent, textAlign: 'center' }]}>
            {t('cosmos.eyebrow')}
          </Text>
          <LoraText style={[styles.titleLg, { color: colors.textPrimary }]}>
            {profile.full_name}
          </LoraText>
          <Text style={[styles.bodySm, { color: colors.textMuted, textAlign: 'center' }]}>
            {t('cosmos.bornOn', { date: formattedBirth })}
          </Text>
        </View>
        <Pressable
          onPress={() => setIsEditing(true)}
          accessibilityRole="button"
          accessibilityLabel={t('cosmos.editProfile')}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.cardBg,
              borderColor: colors.border,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Pencil color={colors.textSecondary} size={18} strokeWidth={1.8} />
        </Pressable>
      </View>

      {/* Inner tab bar — pill segmented control */}
      <View style={styles.innerTabBar}>
        <View style={[styles.innerTabTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)' }]}>
          <Pressable
            onPress={() => { setCosmosTab('reading'); analytics.cosmosTabViewed('reading'); }}
            style={[
              styles.innerTab,
              cosmosTab === 'reading' && [
                styles.innerTabActive,
                {
                  backgroundColor: isDark ? 'rgba(212,184,106,0.18)' : 'rgba(184,134,11,0.10)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(212,184,106,0.40)' : 'rgba(184,134,11,0.28)',
                },
              ],
            ]}
            accessibilityRole="tab"
          >
            <Text style={[
              styles.innerTabText,
              { color: cosmosTab === 'reading' ? colors.goldAccent : colors.textMuted },
            ]}>
              🌟 {t('cosmos.tabs.reading')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => { setCosmosTab('compatibility'); analytics.cosmosTabViewed('compatibility'); }}
            style={[
              styles.innerTab,
              cosmosTab === 'compatibility' && [
                styles.innerTabActive,
                {
                  backgroundColor: isDark ? 'rgba(212,184,106,0.18)' : 'rgba(184,134,11,0.10)',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(212,184,106,0.40)' : 'rgba(184,134,11,0.28)',
                },
              ],
            ]}
            accessibilityRole="tab"
          >
            <Text style={[
              styles.innerTabText,
              { color: cosmosTab === 'compatibility' ? colors.goldAccent : colors.textMuted },
            ]}>
              💘 {t('cosmos.tabs.compatibility')}
            </Text>
          </Pressable>
        </View>
      </View>

      {cosmosTab === 'reading' ? (
      <ScrollView
        contentContainerStyle={styles.mainScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Today's Energy hero */}
        <HealingCard variant="elevated" style={styles.heroCard}>
          <Text style={[styles.eyebrowSm, { color: colors.accent }]}>
            {t('cosmos.sections.todayEyebrow')}
          </Text>
          <View style={styles.heroNumberRow}>
            <LoraText style={[styles.heroNumber, { color: colors.textPrimary }]}>
              {String(reading.personal_day_number)}
            </LoraText>
            <View style={{ flex: 1, marginLeft: Spacing.md }}>
              <LoraText style={[styles.heroTitle, { color: colors.textPrimary }]}>
                {dayContent.title}
              </LoraText>
              <Text style={[styles.bodySm, { color: colors.textMuted }]}>
                {t('cosmos.sections.personalDay')}
              </Text>
            </View>
          </View>
          <MarkdownText
            content={reading.day_insight ?? t('cosmos.insightUnavailable')}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
          <View style={{ gap: Spacing.sm }}>
            {reading.day_journal_prompt ? (
              <Pressable
                onPress={() => goGratitude(reading.day_journal_prompt!)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.actionBox,
                  {
                    backgroundColor: colors.goldLight,
                    borderColor: colors.goldBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text style={[styles.actionLabel, { color: colors.goldAccent }]}>
                  {t('cosmos.chips.journalPrompt')} ✏️
                </Text>
                <Text style={[styles.body, { color: colors.textPrimary }]}>
                  {reading.day_journal_prompt}
                </Text>
                <Text style={[styles.chipText, { color: colors.goldAccent, marginTop: 4 }]}>
                  ✨ {t('cosmos.chips.gratitudePrompt')} →
                </Text>
              </Pressable>
            ) : null}
            {reading.day_tarot_question ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/tarot',
                    params: {
                      prefillQuestion: reading.day_tarot_question!,
                      suggestedSpread: 'three_card',
                    },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={t('bridge.numerologyToTarot.cta')}
                style={({ pressed }) => [
                  styles.actionBox,
                  {
                    backgroundColor: colors.goldLight,
                    borderColor: colors.goldBorder,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text style={[styles.actionLabel, { color: colors.goldAccent }]}>
                  {t('bridge.numerologyToTarot.eyebrow')}
                </Text>
                <Text style={[styles.body, { color: colors.textPrimary }]}>
                  {reading.day_tarot_question}
                </Text>
                <Text style={[styles.chipText, { color: colors.goldAccent, marginTop: 4 }]}>
                  {t('bridge.numerologyToTarot.cta')} →
                </Text>
              </Pressable>
            ) : null}
            
          </View>
        </HealingCard>

        {/* This Month */}
        <CollapsibleCard
          title={t('cosmos.sections.thisMonth')}
          subtitle={`${t('cosmos.sections.personalMonth')} · ${reading.personal_month_number}`}
          open={monthOpen}
          onToggle={() => setMonthOpen((v) => !v)}
          colors={colors}
        >
          <MarkdownText
            content={reading.month_insight ?? t('cosmos.insightUnavailable')}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
          {Array.isArray(reading.month_journal_prompts) &&
          reading.month_journal_prompts.length > 0 ? (
            <View style={styles.subBlock}>
              <Text style={[styles.subHeader, { color: colors.textPrimary }]}>
                {t('cosmos.monthPrompts')}
              </Text>
              {reading.month_journal_prompts.map((prompt, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => goGratitude(prompt)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.promptCard,
                    { borderColor: colors.border, opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <Text style={[styles.body, { color: colors.textSecondary }]}>
                    {prompt}
                  </Text>
                  <Text style={[styles.promptActionText, { color: colors.goldAccent, marginTop: 6 }]}>
                    ✨ {t('cosmos.chips.gratitudePrompt')} →
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {reading.month_tarot_suggestion ? (
            <Pressable
              onPress={goTarot}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.promptCard,
                {
                  borderColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.actionLabel, { color: colors.goldAccent }]}>
                {t('bridge.numerologyToTarot.eyebrow')}
              </Text>
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                {reading.month_tarot_suggestion}
              </Text>
              <Text style={[styles.chipText, { color: colors.goldAccent, marginTop: 4 }]}>
                {t('bridge.numerologyToTarot.cta')} →
              </Text>
            </Pressable>
          ) : null}
        </CollapsibleCard>

        {/* This Year */}
        <CollapsibleCard
          title={t('cosmos.sections.thisYear')}
          subtitle={`${t('cosmos.sections.personalYear')} · ${reading.personal_year_number}`}
          open={yearOpen}
          onToggle={() => setYearOpen((v) => !v)}
          colors={colors}
        >
          <MarkdownText
            content={reading.year_insight ?? t('cosmos.insightUnavailable')}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </CollapsibleCard>

        {/* Core numbers grid */}
        <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
          {t('cosmos.sections.coreNumbers')}
        </Text>
        <View style={styles.grid}>
          <CoreNumberCard
            label={t('cosmos.sections.lifePath')}
            value={profile.life_path_number}
            language={language}
            onPress={() => setSelectedNumber(profile.life_path_number)}
            colors={colors}
          />
          <CoreNumberCard
            label={t('cosmos.sections.destiny')}
            value={profile.destiny_number}
            language={language}
            onPress={() => setSelectedNumber(profile.destiny_number)}
            colors={colors}
          />
          <CoreNumberCard
            label={t('cosmos.sections.soul')}
            value={profile.soul_number}
            language={language}
            onPress={() => setSelectedNumber(profile.soul_number)}
            colors={colors}
          />
          <CoreNumberCard
            label={t('cosmos.sections.personality')}
            value={profile.personality_number}
            language={language}
            onPress={() => setSelectedNumber(profile.personality_number)}
            colors={colors}
          />
        </View>

      </ScrollView>
      ) : (
        <CompatibilitySection language={language} colors={colors} myLifePathNumber={profile.life_path_number} />
      )}

      <NumberDetailSheet
        number={selectedNumber}
        language={language}
        onClose={() => setSelectedNumber(null)}
      />

      <EditProfileModal
        visible={isEditing}
        profile={profile}
        onClose={() => setIsEditing(false)}
        onRecalculate={onRecalculate}
      />
      <AdBanner insideTabBar />
    </GradientScreen>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface CollapsibleCardProps {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  children: React.ReactNode;
}

function CollapsibleCard({
  title,
  subtitle,
  open,
  onToggle,
  colors,
  children,
}: CollapsibleCardProps) {
  return (
    <HealingCard style={styles.collapseCard}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        style={styles.collapseHeader}
      >
        <View style={{ flex: 1 }}>
          <LoraText style={[styles.collapseTitle, { color: colors.textPrimary }]}>
            {title}
          </LoraText>
          {subtitle ? (
            <Text style={[styles.bodySm, { color: colors.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {open ? (
          <ChevronUp color={colors.textSecondary} size={20} strokeWidth={1.8} />
        ) : (
          <ChevronDown color={colors.textSecondary} size={20} strokeWidth={1.8} />
        )}
      </Pressable>
      {open ? <View style={styles.collapseBody}>{children}</View> : null}
    </HealingCard>
  );
}

interface CoreNumberCardProps {
  label: string;
  value: number;
  language: 'en' | 'vi';
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
}

function CoreNumberCard({
  label,
  value,
  language,
  onPress,
  colors,
}: CoreNumberCardProps) {
  const content = getNumberContent(value, language);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.coreCard,
        {
          backgroundColor: colors.cardBg,
          borderColor: colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text style={[styles.coreLabel, { color: colors.textMuted }]}>{label}</Text>
      <View style={styles.coreNumberRow}>
        <LoraText style={[styles.coreNumber, { color: colors.textPrimary }]}>
          {String(value)}
        </LoraText>
        <Text style={styles.coreEmoji}>{content.emoji}</Text>
      </View>
      <Text
        style={[styles.coreSubtitle, { color: colors.textSecondary }]}
        numberOfLines={2}
      >
        {content.subtitle}
      </Text>
    </Pressable>
  );
}

// ─── Compatibility section ────────────────────────────────────────────────────

const RELATIONSHIP_TYPES = [
  { key: 'crush', emoji: '💘' },
  { key: 'partner', emoji: '💑' },
  { key: 'friend', emoji: '🤝' },
  { key: 'family', emoji: '👨‍👩‍👧' },
  { key: 'colleague', emoji: '💼' },
] as const;

type RelationshipType = typeof RELATIONSHIP_TYPES[number]['key'];

interface CompatibilityResult {
  id: number;
  relationship_type: string;
  their_birth_date: string;
  their_life_path_number: number;
  your_life_path_number: number;
  compatibility_score: number;
  energy_explanation: string | null;
  core_strength: string | null;
  growth_area: string | null;
  personal_message: string | null;
}

interface CompatibilitySectionProps {
  language: 'en' | 'vi';
  colors: ReturnType<typeof useTheme>['colors'];
  myLifePathNumber?: number;
}

function CompatibilitySection({ language, colors, myLifePathNumber }: CompatibilitySectionProps) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const queryClient = useQueryClient();
  const [relType, setRelType] = useState<RelationshipType>('partner');
  const [theirDate, setTheirDate] = useState('');
  const [result, setResult] = useState<CompatibilityResult | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null);
  const [expandedHistoryDetail, setExpandedHistoryDetail] = useState<CompatibilityResult | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const historyQuery = useQuery({
    queryKey: ['compatHistory'],
    queryFn: () => compatibilityApi.getHistory(20, 0),
  });

  const calcMutation = useMutation({
    mutationFn: () =>
      compatibilityApi.calculate({
        their_birth_date: theirDate,
        relationship_type: relType,
        language,
      }),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ['compatHistory'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => compatibilityApi.deleteReading(id),
    onMutate: (id) => setDeletingId(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['compatHistory'] });
      setDeletingId(null);
      if (expandedHistoryId === id) {
        setExpandedHistoryId(null);
        setExpandedHistoryDetail(null);
      }
    },
    onError: () => setDeletingId(null),
  });

  const handleExpandHistory = async (id: number) => {
    if (expandedHistoryId === id) {
      setExpandedHistoryId(null);
      setExpandedHistoryDetail(null);
      return;
    }
    setExpandedHistoryId(id);
    setExpandedHistoryDetail(null);
    setLoadingDetail(true);
    try {
      const detail = await compatibilityApi.getReading(id);
      setExpandedHistoryDetail(detail);
    } catch {
      setExpandedHistoryDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const relEmoji = (key: string) =>
    RELATIONSHIP_TYPES.find((r) => r.key === key)?.emoji ?? '💫';

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.compatTabScroll}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Clean intro banner ─────────────────────────────────────────── */}
      <View style={[styles.compatBanner, { backgroundColor: colors.goldLight, borderColor: colors.goldBorder }]}>
        <Text style={{ fontSize: 28 }}>💘</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrowSm, { color: colors.goldAccent }]}>
            {t('cosmos.compatibility.eyebrow')}
          </Text>
          <Text style={[styles.bodySm, { color: colors.textSecondary, marginTop: 2 }]}>
            {t('cosmos.compatibility.subtitle')}
          </Text>
        </View>
      </View>

      {/* ── Relationship type chips ─────────────────────────────────────── */}
      <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
        {t('cosmos.compatibility.relationshipLabel')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: Spacing.md }}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {RELATIONSHIP_TYPES.map(({ key, emoji }) => {
          const active = relType === key;
          return (
            <Pressable
              key={key}
              onPress={() => setRelType(key)}
              style={[
                styles.relChip,
                {
                  backgroundColor: active ? colors.goldLight : colors.cardBg,
                  borderColor: active ? colors.goldAccent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: FontSizes.body }}>{emoji}</Text>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.goldAccent : colors.textMuted, fontWeight: active ? '700' : '400' },
                ]}
              >
                {t(`cosmos.compatibility.types.${key}`)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ── Their birth date ────────────────────────────────────────────── */}
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        {t('cosmos.compatibility.theirBirthLabel')}
      </Text>
      <WheelDatePicker
        value={theirDate}
        onConfirm={setTheirDate}
        placeholder={t('cosmos.onboarding.datePlaceholder')}
        style={{ marginBottom: Spacing.md }}
      />

      {/* ── Calculate button ────────────────────────────────────────────── */}
      <HealingButton
        title={
          calcMutation.isPending
            ? t('cosmos.compatibility.calculating')
            : t('cosmos.compatibility.calculate')
        }
        onPress={() => {
          if (theirDate) calcMutation.mutate();
        }}
        loading={calcMutation.isPending}
        size="md"
        variant="cosmos"
      />

      {calcMutation.isError ? (
        <Text style={[styles.errorText, { color: colors.error, marginTop: Spacing.sm }]}>
          {t('cosmos.compatibility.error')}
        </Text>
      ) : null}

      {/* ── Latest result card ──────────────────────────────────────────── */}
      {result ? (
        <CompatibilityResultCard
          result={result}
          myLifePathNumber={myLifePathNumber}
          colors={colors}
          t={t}
          language={language}
          isDark={isDark}
        />
      ) : null}

      {/* ── History ─────────────────────────────────────────────────────── */}
      <View style={styles.historySection}>
        <Text style={[styles.sectionHeader, { color: colors.textPrimary }]}>
          {t('cosmos.compatibility.historyTitle')}
        </Text>

        {historyQuery.isLoading ? (
          <Text style={[styles.bodySm, { color: colors.textMuted }]}>
            {t('cosmos.compatibility.loadingHistory')}
          </Text>
        ) : historyQuery.data?.results?.length ? (
          historyQuery.data.results.map((item) => {
            const isExpanded = expandedHistoryId === item.id;
            const sColor = getScoreColor(item.compatibility_score, colors.goldAccent);
            const emoji = relEmoji(item.relationship_type);
            const isDeleting = deletingId === item.id;
            return (
              <View
                key={item.id}
                style={[styles.historyCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}
              >
                {/* Card header row */}
                <Pressable
                  onPress={() => handleExpandHistory(item.id)}
                  style={styles.historyCardHeader}
                >
                  <Text style={{ fontSize: 20 }}>{emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.chipText, { color: colors.textPrimary }]}>
                      {t(`cosmos.compatibility.types.${item.relationship_type}`)}
                    </Text>
                    <Text style={[styles.bodySm, { color: colors.textMuted }]}>
                      {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>

                  {/* Score badge */}
                  <View style={[styles.historyScoreBadge, { borderColor: sColor }]}>
                    <Text style={[styles.historyScore, { color: sColor }]}>
                      {item.compatibility_score}%
                    </Text>
                  </View>

                  {isExpanded ? (
                    <ChevronUp color={colors.textMuted} size={16} strokeWidth={2} />
                  ) : (
                    <ChevronDown color={colors.textMuted} size={16} strokeWidth={2} />
                  )}
                </Pressable>

                {/* Expanded full detail */}
                {isExpanded ? (
                  <View style={[styles.historyExpanded, { borderTopColor: colors.border }]}>
                    {loadingDetail && !expandedHistoryDetail ? (
                      <Text style={[styles.bodySm, { color: colors.textMuted }]}>
                        {t('cosmos.compatibility.loadingHistory')}
                      </Text>
                    ) : expandedHistoryDetail && expandedHistoryDetail.id === item.id ? (
                      <CompatibilityResultCard
                        result={expandedHistoryDetail}
                        myLifePathNumber={myLifePathNumber}
                        colors={colors}
                        t={t}
                        language={language}
                        isDark={isDark}
                        compact
                      />
                    ) : null}

                    {/* Delete */}
                    <Pressable
                      onPress={() => !isDeleting && deleteMutation.mutate(item.id)}
                      style={({ pressed }) => [
                        styles.deleteButton,
                        { opacity: pressed || isDeleting ? 0.5 : 1 },
                      ]}
                    >
                      <X color={colors.error} size={14} strokeWidth={2} />
                      <Text style={[styles.bodySm, { color: colors.error }]}>
                        {isDeleting ? '...' : t('cosmos.compatibility.deleteReading')}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })
        ) : (
          <Text style={[styles.bodySm, { color: colors.textMuted }]}>
            {t('cosmos.compatibility.historyEmpty')}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

// ─── Compatibility result card (matches web layout) ──────────────────────────

interface CompatibilityResultCardProps {
  result: CompatibilityResult;
  colors: ReturnType<typeof useTheme>['colors'];
  t: (key: string, opts?: Record<string, unknown>) => string;
  myLifePathNumber?: number;
  language?: 'en' | 'vi';
  isDark?: boolean;
  /** In compact mode (inside history expand), hide outer padding */
  compact?: boolean;
}

function CompatibilityResultCard({ result, colors, t, myLifePathNumber, compact, language = 'en', isDark = false }: CompatibilityResultCardProps) {
  const styling = getRelationshipStyling(result.relationship_type, language);
  const verdict = getScoreVerdict(result.compatibility_score, result.relationship_type, language);
  const scoreColor = getScoreColor(result.compatibility_score, colors.goldAccent);
  const verdictBg = getVerdictBg(result.compatibility_score);
  const verdictBorder = getVerdictBorder(result.compatibility_score);

  const yourLP = myLifePathNumber ?? result.your_life_path_number;

  return (
    <View
      style={[
        styles.compatResultCard,
        {
          backgroundColor: colors.cardBg,
          borderColor: styling.borderColor,
          marginTop: compact ? 0 : Spacing.lg,
        },
      ]}
    >
      {/* ── Life path numbers with relation emoji ──────────────────── */}
      <View style={styles.lifePathRow}>
        <View style={styles.lifePathBox}>
          <LoraText style={[styles.lifePathNum, { color: colors.textPrimary }]}>
            {String(yourLP)}
          </LoraText>
          <Text style={[styles.lifePathLabel, { color: colors.textMuted }]}>
            {t('cosmos.compatibility.you')}
          </Text>
        </View>
        <Text style={styles.relEmoji}>{styling.emoji}</Text>
        <View style={styles.lifePathBox}>
          <LoraText style={[styles.lifePathNum, { color: colors.textPrimary }]}>
            {String(result.their_life_path_number)}
          </LoraText>
          <Text style={[styles.lifePathLabel, { color: colors.textMuted }]}>
            {t('cosmos.compatibility.them')}
          </Text>
        </View>
      </View>

      {/* ── Score ──────────────────────────────────────────────────── */}
      <View style={styles.scoreCentreBox}>
        <LoraText style={[styles.scoreLarge, { color: scoreColor }]}>
          {result.compatibility_score}%
        </LoraText>
        <Text style={[styles.scoreCaption, { color: colors.textMuted }]}>
          {styling.scoreLabel}
        </Text>
      </View>

      {/* ── Progress meter ─────────────────────────────────────────── */}
      <View style={styles.meterWrap}>
        <View style={[styles.meterTrack, { backgroundColor: colors.border }]}>
          <LinearGradient
            colors={[styling.accentColor, `${styling.accentColor}88`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.meterFill, { width: `${result.compatibility_score}%` as `${number}%` }]}
          />
        </View>
        <View style={styles.meterLabels}>
          <Text style={[styles.meterLabel, { color: colors.textMuted }]}>{styling.meterStart}</Text>
          <Text style={[styles.meterLabel, { color: colors.textMuted }]}>{styling.meterEnd}</Text>
        </View>
      </View>

      {/* ── Verdict pill ───────────────────────────────────────────── */}
      <View style={[styles.verdictPill, { backgroundColor: verdictBg, borderColor: verdictBorder }]}>
        <Text style={[styles.verdictTitle, { color: colors.textPrimary }]}>{verdict.title}</Text>
        <Text style={[styles.verdictSub, { color: colors.textSecondary }]}>{verdict.subtitle}</Text>
      </View>

      {/* ── Energy explanation ─────────────────────────────────────── */}
      {result.energy_explanation ? (
        <View style={[styles.insightCard, {
          backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.70)',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(230,223,239,0.4)',
        }]}>
          <View style={styles.insightHeader}>
            <Text style={styles.insightIcon}>🧭</Text>
            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
              {t('cosmos.compatibility.energyExplanation')}
            </Text>
          </View>
          <MarkdownText
            content={result.energy_explanation}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </View>
      ) : null}

      {/* ── Core strength ──────────────────────────────────────────── */}
      {result.core_strength ? (
        <View style={[styles.insightCard, {
          backgroundColor: isDark ? 'rgba(164,158,224,0.10)' : 'rgba(230,223,239,0.22)',
          borderColor: isDark ? 'rgba(164,158,224,0.22)' : 'rgba(230,223,239,0.4)',
        }]}>
          <View style={styles.insightHeader}>
            <Text style={styles.insightIcon}>💎</Text>
            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
              {t('cosmos.compatibility.coreStrength')}
            </Text>
          </View>
          <MarkdownText
            content={result.core_strength}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </View>
      ) : null}

      {/* ── Growth area ────────────────────────────────────────────── */}
      {result.growth_area ? (
        <View style={[styles.insightCard, {
          backgroundColor: isDark ? 'rgba(255,179,71,0.08)' : 'rgba(255,179,71,0.10)',
          borderColor: isDark ? 'rgba(255,179,71,0.20)' : 'rgba(255,179,71,0.25)',
        }]}>
          <View style={styles.insightHeader}>
            <Text style={styles.insightIcon}>🌱</Text>
            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
              {t('cosmos.compatibility.growthArea')}
            </Text>
          </View>
          <MarkdownText
            content={result.growth_area}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </View>
      ) : null}

      {/* ── Personal message ───────────────────────────────────────── */}
      {result.personal_message ? (
        <View style={[styles.insightCard, { backgroundColor: `${styling.accentColor}${isDark ? '18' : '10'}`, borderColor: `${styling.accentColor}${isDark ? '35' : '25'}` }]}>
          <View style={styles.insightHeader}>
            <Text style={styles.insightIcon}>🌸</Text>
            <Text style={[styles.inputLabel, { color: colors.textMuted }]}>
              {t('cosmos.compatibility.personalMessage')}
            </Text>
          </View>
          <MarkdownText
            content={result.personal_message}
            textColor={colors.textSecondary}
            headingColor={colors.textPrimary}
            borderColor={colors.border}
          />
        </View>
      ) : null}
    </View>
  );
}

interface NumberDetailSheetProps {
  number: number | null;
  language: 'en' | 'vi';
  onClose: () => void;
}

function NumberDetailSheet({ number, language, onClose }: NumberDetailSheetProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { bottom: safeBottom } = useSafeAreaInsets();
  const router = useRouter();
  const visible = number !== null;
  const content: NumerologyNumberContent | null =
    number !== null ? getNumberContent(number, language) : null;

  // Swipe-down to dismiss — claim touch immediately on the handle area
  const panY = useRef(new Animated.Value(0)).current;
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gs) => {
        if (gs.dy > 0) panY.setValue(gs.dy);
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dy > 80) {
          panY.setValue(0);
          onClose();
        } else {
          Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    }),
  ).current;

  const goJournalFromDetail = useCallback(
    (prompt: string) => {
      onClose();
      router.push({ pathname: '/(tabs)/journal', params: { prefillPrompt: prompt } });
    },
    [onClose, router],
  );

  const goGratitudeFromDetail = useCallback(
    (prompt: string) => {
      onClose();
      router.push({ pathname: '/(tabs)/gratitude', params: { prefillPrompt: prompt } });
    },
    [onClose, router],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        {/* Tap-to-dismiss backdrop sits behind the sheet */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        {/* Sheet is an Animated.View for swipe-down gesture */}
        <Animated.View
          style={[
            styles.detailSheet,
            { backgroundColor: colors.modalBg, borderColor: colors.border, transform: [{ translateY: panY }] },
          ]}
        >
          {/* Drag handle — pan responder attached here */}
          <View {...panResponder.panHandlers} style={styles.detailHandleArea}>
            <View style={[styles.detailHandle, { backgroundColor: colors.border }]} />
          </View>
          {content ? (
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={[styles.detailScroll, { paddingBottom: Spacing.xxl + safeBottom + 16 }]}
              showsVerticalScrollIndicator={true}
            >
              <View style={styles.detailHeader}>
                <View style={{ flex: 1 }}>
                  <LoraText style={[styles.detailNumber, { color: colors.textPrimary }]}>
                    {String(content.number)} {content.emoji}
                  </LoraText>
                  <LoraText style={[styles.detailTitle, { color: colors.textPrimary }]}>
                    {content.title}
                  </LoraText>
                  <Text style={[styles.bodySm, { color: colors.accent }]}>
                    {content.subtitle}
                  </Text>
                </View>
                <Pressable
                  onPress={onClose}
                  accessibilityLabel={t('cosmos.detail.close')}
                  style={({ pressed }) => [
                    styles.iconButton,
                    {
                      backgroundColor: 'rgba(0,0,0,0.04)',
                      borderColor: colors.border,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <X color={colors.textSecondary} size={18} strokeWidth={2} />
                </Pressable>
              </View>

              <MarkdownText
                content={content.description}
                textColor={colors.textSecondary}
                headingColor={colors.textPrimary}
                borderColor={colors.border}
              />

              <DetailList
                title={t('cosmos.detail.strengths')}
                items={content.strengths}
                colors={colors}
                accent="#3FA0A0"
              />
              <DetailList
                title={t('cosmos.detail.challenges')}
                items={content.challenges}
                colors={colors}
                accent="#EC8CAE"
              />
              <DetailList
                title={t('cosmos.detail.affirmations')}
                items={content.affirmations}
                colors={colors}
                accent={colors.accent}
              />
              <DetailList
                title={t('cosmos.detail.journalPrompts')}
                items={content.journalPrompts}
                colors={colors}
                accent={colors.accent}
                onPressGratitude={goGratitudeFromDetail}
              />
            </ScrollView>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

interface DetailListProps {
  title: string;
  items: string[];
  colors: ReturnType<typeof useTheme>['colors'];
  accent: string;
  onPressJournal?: (item: string) => void;
  onPressGratitude?: (item: string) => void;
}

function DetailList({ title, items, colors, accent, onPressJournal, onPressGratitude }: DetailListProps) {
  const { t } = useTranslation();
  if (!items?.length) return null;
  return (
    <View style={styles.detailBlock}>
      <Text style={[styles.detailListHeader, { color: accent }]}>{title}</Text>
      {items.map((item, idx) => (
        <View key={idx} style={styles.detailListRow}>
          <Text style={[styles.bullet, { color: accent }]}>•</Text>
          <View style={{ flex: 1 }}>
            {onPressGratitude ? (
              <Pressable
                onPress={() => onPressGratitude(item)}
                accessibilityRole="button"
                style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
              >
                <Text style={[styles.body, { color: colors.textSecondary }]}>{item}</Text>
                <Text style={[styles.promptActionText, { color: colors.goldAccent, marginTop: 4 }]}>
                  ✨ {t('cosmos.chips.gratitudePrompt')} →
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.body, { color: colors.textSecondary }]}>{item}</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

// ─── Edit profile modal ──────────────────────────────────────────────────────

interface EditProfileModalProps {
  visible: boolean;
  profile: NumerologyProfile;
  onClose: () => void;
  onRecalculate?: () => void;
}

function EditProfileModal({ visible, profile, onClose, onRecalculate }: EditProfileModalProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.full_name);
  const [birthDate, setBirthDate] = useState(profile.birth_date);
  const [error, setError] = useState<string | null>(null);

  // Sync form values when modal opens
  useEffect(() => {
    if (visible) {
      setName(profile.full_name);
      setBirthDate(profile.birth_date);
      setError(null);
    }
  }, [visible, profile.full_name, profile.birth_date]);

  const updateMutation = useMutation({
    mutationFn: (data: { full_name: string; birth_date: string }) =>
      numerologyApi.createProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FULL_QUERY_KEY });
      onRecalculate?.();
      onClose();
    },
    onError: () => {
      setError(t('cosmos.onboarding.submitError'));
    },
  });

  const handleSave = () => {
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName || !NAME_PATTERN.test(trimmedName)) {
      setError(t('cosmos.onboarding.nameError'));
      return;
    }
    if (!DATE_PATTERN.test(birthDate)) {
      setError(t('cosmos.onboarding.dateError'));
      return;
    }
    updateMutation.mutate({ full_name: trimmedName, birth_date: birthDate });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ width: '100%' }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.editSheet,
              { backgroundColor: colors.modalBg, borderColor: colors.border },
            ]}
          >
            <View style={styles.detailHandle} />
            <View style={styles.editHeader}>
              <LoraText style={[styles.collapseTitle, { color: colors.textPrimary }]}>
                {t('cosmos.edit.title')}
              </LoraText>
              <Pressable
                onPress={onClose}
                accessibilityLabel={t('cosmos.detail.close')}
                style={({ pressed }) => [
                  styles.iconButton,
                  {
                    backgroundColor: 'rgba(0,0,0,0.04)',
                    borderColor: colors.border,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <X color={colors.textSecondary} size={18} strokeWidth={2} />
              </Pressable>
            </View>
            <View style={styles.formGroup}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t('cosmos.onboarding.namePlaceholder')}
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
                style={[
                  styles.input,
                  {
                    color: colors.textPrimary,
                    borderColor: colors.border,
                    backgroundColor: colors.inputBg,
                  },
                ]}
              />
              <WheelDatePicker
                value={birthDate}
                onConfirm={setBirthDate}
              />
              {error ? (
                <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
              ) : null}
              <HealingButton
                title={t('cosmos.edit.save')}
                onPress={handleSave}
                loading={updateMutation.isPending}
                size="md"
                variant="cosmos"
                style={{ marginTop: Spacing.md }}
              />
              <HealingButton
                title={t('cosmos.edit.cancel')}
                onPress={onClose}
                size="md"
                variant="ghost"
              />
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  loadingText: {
    fontSize: FontSizes.body,
  },
  // Onboarding
  onboardingScroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.xxl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconHalo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  eyebrow: {
    fontSize: FontSizes.overline,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  eyebrowSm: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  headline: {
    fontSize: FontSizes.titleLg,
    textAlign: 'center',
  },
  body: {
    fontSize: FontSizes.body,
    lineHeight: 22,
  },
  bodySm: {
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  formGroup: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: FontSizes.body,
  },
  errorText: {
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    marginTop: 4,
  },
  // Main
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.md,
  },
  titleLg: {
    fontSize: FontSizes.display,
    lineHeight: 34,
    textAlign: 'center',
    marginTop: 2,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  mainScroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 120 : 96,
    gap: Spacing.lg,
  },
  heroCard: {
    gap: Spacing.md,
  },
  heroNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroNumber: {
    fontSize: 56,
    lineHeight: 60,
  },
  heroTitle: {
    fontSize: FontSizes.titleSm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  chipText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '600',
  },
  actionBox: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 4,
  },
  actionLabel: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  collapseCard: {
    paddingVertical: Spacing.md,
  },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  collapseTitle: {
    fontSize: FontSizes.titleSm,
  },
  collapseBody: {
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  subBlock: {
    gap: Spacing.xs,
  },
  subHeader: {
    fontSize: FontSizes.bodySm,
    fontWeight: '700',
    marginBottom: 4,
  },
  promptRow: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  promptCard: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  promptActionRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  promptActionChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  promptActionText: {
    fontSize: FontSizes.caption,
    fontWeight: '600',
  },
  sectionHeader: {
    fontSize: FontSizes.titleSm,
    fontWeight: '600',
    marginTop: Spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  coreCard: {
    flexBasis: '47%',
    flexGrow: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: 4,
  },
  coreLabel: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  coreNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coreNumber: {
    fontSize: 40,
    lineHeight: 44,
  },
  coreEmoji: {
    fontSize: 24,
  },
  coreSubtitle: {
    fontSize: FontSizes.bodySm,
    lineHeight: 18,
  },
  // Detail sheet
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,10,35,0.65)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    height: '88%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.md,
  },
  detailHandleArea: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
  },
  detailHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  editSheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  detailScroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  detailNumber: {
    fontSize: FontSizes.titleLg,
  },
  detailTitle: {
    fontSize: FontSizes.titleSm,
    marginTop: 2,
  },
  detailBlock: {
    gap: Spacing.xs,
  },
  detailListHeader: {
    fontSize: FontSizes.caption,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  detailListRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  bullet: {
    fontSize: FontSizes.body,
    fontWeight: '700',
    width: 14,
  },
  // Compatibility
  compatSection: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  compatTabScroll: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 120 : 96,
    gap: Spacing.md,
  },
  // Clean banner header (replaces cluttered iconHalo + eyebrow)
  compatBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  // Result card (web-style)
  compatResultCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  lifePathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
    paddingVertical: Spacing.sm,
  },
  lifePathBox: {
    alignItems: 'center',
    gap: 4,
  },
  lifePathNum: {
    fontSize: FontSizes.titleLg,
    fontWeight: '600',
  },
  lifePathLabel: {
    fontSize: FontSizes.caption,
  },
  relEmoji: {
    fontSize: 36,
  },
  scoreCentreBox: {
    alignItems: 'center',
    gap: 4,
    marginVertical: Spacing.xs,
  },
  scoreLarge: {
    fontSize: 48,
    fontWeight: '600',
    lineHeight: 52,
  },
  scoreCaption: {
    fontSize: FontSizes.bodySm,
  },
  meterWrap: {
    gap: Spacing.xs,
  },
  meterTrack: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 5,
  },
  meterLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meterLabel: {
    fontSize: 10,
  },
  verdictPill: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  verdictTitle: {
    fontSize: FontSizes.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  verdictSub: {
    fontSize: FontSizes.bodySm,
    textAlign: 'center',
    lineHeight: 18,
  },
  insightCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  insightIcon: {
    fontSize: 20,
  },
  historySection: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  historyCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  historyScoreBadge: {
    borderWidth: 2,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
  },
  historyScore: {
    fontSize: FontSizes.bodySm,
    fontWeight: '700',
  },
  historyExpanded: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginTop: Spacing.xs,
  },
  // Inner tab bar — pill segmented control
  innerTabBar: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  innerTabTrack: {
    flexDirection: 'row',
    borderRadius: Radius.pill,
    padding: 4,
  },
  innerTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
  innerTabActive: {
    shadowColor: '#C8A84B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  innerTabText: {
    fontSize: FontSizes.bodySm,
    fontWeight: '600',
  },
  compatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  relChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  inputLabel: {
    fontSize: FontSizes.caption,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  loadingSubtext: {
    fontSize: FontSizes.caption,
    textAlign: 'center',
    marginTop: 4,
  },
});
