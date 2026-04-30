import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Animated, Easing, Modal, AccessibilityInfo, ActivityIndicator, Switch, Linking, Pressable, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { User, Globe, Palette, Bell, MessageSquare, LogOut, ChevronRight, Calendar, Shield, Info } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { LoraText } from '../../components/LoraText';
import { FeedbackModal } from '../../components/FeedbackModal';
import { AppearanceSheet } from '../../components/AppearanceSheet';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { gratitudeApi, journalApi, notificationsApi, readingsApi } from '../../services/api';
import type { SupportedLanguage } from '../../i18n';
import { buildResultPayloadFromSummary } from '../../utils/tarotReadingSummary';
import { isRequestTimeoutError, withTimeout } from '../../utils/requestTimeout';

type TimelineEntryType = 'emotion' | 'tarot' | 'gratitude';
type TimelineRange = '7d' | '30d' | 'all';
type TimelineTypeFilter = TimelineEntryType | 'all';
type AccountContentTab = 'overview' | 'timeline';

type TimelineEntry = {
  id: string;
  type: TimelineEntryType;
  emoji: string;
  summary: string;
  timestamp: string;
  dateKey: string;
  readingId?: number;
  question?: string;
  spread?: string;
  card_count?: number;
  detailText?: string;
};

type DashboardData = {
  timeline: TimelineEntry[];
  stats: {
    emotion: number;
    tarot: number;
    gratitude: number;
    total: number;
  };
};

type TimelineGroup = {
  dateKey: string;
  entries: TimelineEntry[];
};

type TimelineCache = Record<TimelineRange, Record<TimelineTypeFilter, TimelineGroup[]>>;

type AchievementType =
  | 'first_journal'
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'emotion_explorer'
  | 'first_tarot'
  | 'tarot_50'
  | 'gratitude_master'
  | 'gratitude_100'
  | 'week_warrior'
  | 'emotions_all'
  | 'mindful_soul';

type AchievementMeta = {
  type: AchievementType;
  emoji: string;
  color: string;
  background: [string, string];
};

type ThemePalette = ReturnType<typeof useTheme>['colors'];

const MAX_TIMELINE_ITEMS = 240;
const TIMELINE_GROUP_BATCH = 5;
const TIMELINE_RANGE_OPTIONS: TimelineRange[] = ['7d', '30d', 'all'];

const ACHIEVEMENTS: AchievementMeta[] = [
  { type: 'first_journal', emoji: '📖', color: '#8B7AA8', background: ['#D4C5E8', '#F9F5F1'] },
  { type: 'streak_7', emoji: '🔥', color: '#FF6B6B', background: ['#FFE5E5', '#FFF0F0'] },
  { type: 'streak_30', emoji: '🏆', color: '#FFD93D', background: ['#FFF9E5', '#FFFEF0'] },
  { type: 'streak_100', emoji: '⚡', color: '#6C5CE7', background: ['#E8DFFF', '#F3EBF8'] },
  { type: 'emotion_explorer', emoji: '🌞', color: '#FFA502', background: ['#FFE8CC', '#FFF4E6'] },
  { type: 'first_tarot', emoji: '🔮', color: '#73B7BE', background: ['#C9E5E9', '#DCF0F2'] },
  { type: 'tarot_50', emoji: '🌙', color: '#74B9FF', background: ['#D4E8FF', '#E8F4FF'] },
  { type: 'gratitude_master', emoji: '🎁', color: '#FF7675', background: ['#FFCCCC', '#FFE6E6'] },
  { type: 'gratitude_100', emoji: '💝', color: '#F4A896', background: ['#FBE7D5', '#F9F5F1'] },
  { type: 'week_warrior', emoji: '⚔️', color: '#00B894', background: ['#CCF0DD', '#E8F9F3'] },
  { type: 'emotions_all', emoji: '🌈', color: '#A08FC6', background: ['#E9DFD2', '#F9F5F1'] },
  { type: 'mindful_soul', emoji: '🧘', color: '#9B59B6', background: ['#EDD5FF', '#F7EAFF'] },
];

function toDateKey(timestamp: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return timestamp.slice(0, 10);
  }

  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(timestamp: string, locale: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) {
    return '--:--';
  }

  return value.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCurrentStreak(dateKeys: string[]): number {
  if (!dateKeys.length) {
    return 0;
  }

  const daySet = new Set(dateKeys);
  let cursor = new Date();
  let streak = 0;

  while (true) {
    const key = toDateKey(cursor.toISOString());
    if (!daySet.has(key)) {
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function getRangeCutoff(range: TimelineRange, now = Date.now()): number {
  if (range === 'all') {
    return Number.NEGATIVE_INFINITY;
  }
  const days = range === '7d' ? 7 : 30;
  return now - days * 24 * 60 * 60 * 1000;
}

function groupTimelineByDate(entries: TimelineEntry[]): TimelineGroup[] {
  const groups: Record<string, TimelineEntry[]> = {};

  for (const entry of entries) {
    if (!groups[entry.dateKey]) {
      groups[entry.dateKey] = [];
    }
    groups[entry.dateKey]?.push(entry);
  }

  return Object.keys(groups)
    .sort((a, b) => b.localeCompare(a))
    .map((dateKey) => ({
      dateKey,
      entries: groups[dateKey] ?? [],
    }));
}

function SettingsRow({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  description,
  value,
  themeColors,
  isDark = false,
  onPress,
  destructive = false,
  showToggle = false,
  toggleValue = false,
  isLast = false,
}: {
  icon: any;
  iconBg?: string;
  iconColor?: string;
  label: string;
  description?: string;
  value?: string;
  themeColors: ThemePalette;
  isDark?: boolean;
  onPress?: () => void;
  destructive?: boolean;
  showToggle?: boolean;
  toggleValue?: boolean;
  isLast?: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, speed: 60, bounciness: 2 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 60, bounciness: 2 }).start();
  };

  const resolvedIconBg = destructive
    ? (isDark ? 'rgba(239,68,68,0.18)' : 'rgba(239,68,68,0.10)')
    : (iconBg ?? themeColors.accentLight);
  const resolvedIconColor = destructive ? '#EF4444' : (iconColor ?? themeColors.accent);
  const labelColor = destructive ? '#EF4444' : themeColors.textPrimary;

  return (
    <>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPress={onPress}
          onPressIn={onPress ? handlePressIn : undefined}
          onPressOut={onPress ? handlePressOut : undefined}
          style={s.settingsRowInner}
        >
          <View style={[s.settingsIconBadge, { backgroundColor: resolvedIconBg }]}>
            <Icon size={17} color={resolvedIconColor} strokeWidth={1.9} />
          </View>
          <View style={s.settingsRowText}>
            <Text style={[s.settingsRowLabel, { color: labelColor }]}>{label}</Text>
            {description ? (
              <Text style={[s.settingsRowDesc, { color: themeColors.textMuted }]}>{description}</Text>
            ) : null}
          </View>
          {showToggle ? (
            <View pointerEvents="none">
              <Switch
                value={toggleValue}
                trackColor={{ false: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)', true: themeColors.accent }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'}
                style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
              />
            </View>
          ) : value != null ? (
            <Text style={[s.settingsRowValue, { color: themeColors.textMuted }]}>{value}</Text>
          ) : onPress ? (
            <ChevronRight size={15} color={destructive ? '#EF4444' : themeColors.textMuted} strokeWidth={1.8} />
          ) : null}
        </Pressable>
      </Animated.View>
      {!isLast ? (
        <View style={[s.settingsDivider, { backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)' }]} />
      ) : null}
    </>
  );
}

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, mode, setMode } = useTheme();
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<AccountContentTab>('overview');
  const [selectedTimelineType, setSelectedTimelineType] = useState<TimelineEntryType | null>(null);
  const [selectedTimelineRange, setSelectedTimelineRange] = useState<TimelineRange>('30d');
  const [timelineVisibleGroups, setTimelineVisibleGroups] = useState(TIMELINE_GROUP_BATCH);
  const [selectedAchievementGuide, setSelectedAchievementGuide] = useState<AchievementType | null>(null);
  const [openingTarotEntryId, setOpeningTarotEntryId] = useState<string | null>(null);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean | null>(null);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  const heroAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);
  const isDark = mode === 'dark';

  const fadeRise = (value: Animated.Value) => ({
    opacity: value,
    transform: [
      {
        translateY: value.interpolate({
          inputRange: [0, 1],
          outputRange: [10, 0],
        }),
      },
    ],
  });

  useEffect(() => {
    Notifications.getPermissionsAsync()
      .then(({ status }) => {
        setNotificationsEnabled(status === 'granted');
      })
      .catch(() => {
        setNotificationsEnabled(null);
      });
  }, []);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (isMounted) {
        setReduceMotionEnabled(enabled);
      }
    });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setReduceMotionEnabled(enabled);
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const makeTiming = (value: Animated.Value) =>
      Animated.timing(value, {
        toValue: 1,
        duration: reduceMotionEnabled ? 1 : 220,
        easing: reduceMotionEnabled ? Easing.linear : Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

    if (reduceMotionEnabled) {
      heroAnim.setValue(1);
      statsAnim.setValue(1);
      contentAnim.setValue(1);
      return;
    }

    heroAnim.setValue(0);
    statsAnim.setValue(0);
    contentAnim.setValue(0);

    Animated.stagger(90, [makeTiming(heroAnim), makeTiming(statsAnim), makeTiming(contentAnim)]).start();
  }, [contentAnim, heroAnim, reduceMotionEnabled, statsAnim]);

  const dashboardQuery = useQuery<DashboardData>({
    queryKey: ['profileDashboard'],
    queryFn: async () => {
      const [journalResult, gratitudeResult, readingsResult] = await Promise.allSettled([
        journalApi.list(),
        gratitudeApi.list(),
        readingsApi.list(),
      ]);

      const timeline: TimelineEntry[] = [];
      let emotion = 0;
      let gratitude = 0;
      let tarot = 0;

      const byTimestampDesc = (a: { timestamp: string }, b: { timestamp: string }) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();

      const byCreatedAtDesc = (a: { created_at: string }, b: { created_at: string }) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime();

      if (journalResult.status === 'fulfilled') {
        const journalEntries = Array.isArray(journalResult.value?.entries) ? journalResult.value.entries : [];
        emotion = journalEntries.length;
        const recentJournal = [...journalEntries].sort(byTimestampDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(
          ...recentJournal.map((entry: { id: number; emoji: string; emotion_label: string; note?: string | null; timestamp: string }) => ({
            id: `emotion-${entry.id}`,
            type: 'emotion' as const,
            emoji: entry.emoji,
            summary: entry.note?.trim() || t(`journal.emotions.${entry.emotion_label}`),
            timestamp: entry.timestamp,
            dateKey: toDateKey(entry.timestamp),
          })),
        );
      }

      if (gratitudeResult.status === 'fulfilled') {
        const gratitudeEntries = Array.isArray(gratitudeResult.value?.entries) ? gratitudeResult.value.entries : [];
        gratitude = gratitudeEntries.length;
        const recentGratitude = [...gratitudeEntries].sort(byTimestampDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(
          ...recentGratitude.map((entry: { id: number; emoji?: string; gratitude_text: string; timestamp: string }) => ({
            id: `gratitude-${entry.id}`,
            type: 'gratitude' as const,
            emoji: entry.emoji || '🌸',
            summary: entry.gratitude_text,
            timestamp: entry.timestamp,
            dateKey: toDateKey(entry.timestamp),
          })),
        );
      }

      if (readingsResult.status === 'fulfilled') {
        const payload = readingsResult.value;
        const rawEntries = Array.isArray(payload) ? payload : Array.isArray(payload?.entries) ? payload.entries : [];
        tarot = rawEntries.length;
        const recentReadings = [...rawEntries].sort(byCreatedAtDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(
          ...recentReadings.map((entry: { id: number; question?: string; spread?: string; cards_count?: number; reading_text?: string; created_at: string }) => ({
            id: `tarot-${entry.id}`,
            type: 'tarot' as const,
            emoji: '🔮',
            summary: entry.question?.trim() || entry.spread || t('tarot.title'),
            timestamp: entry.created_at,
            dateKey: toDateKey(entry.created_at),
            readingId: entry.id,
            question: entry.question,
            spread: entry.spread,
            card_count: entry.cards_count,
            detailText: entry.reading_text,
          })),
        );
      }

      timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      const recentTimeline = timeline.slice(0, MAX_TIMELINE_ITEMS);

      return {
        timeline: recentTimeline,
        stats: {
          emotion,
          tarot,
          gratitude,
          total: emotion + tarot + gratitude,
        },
      };
    },
  });

  const dashboard = dashboardQuery.data ?? {
    timeline: [],
    stats: {
      emotion: 0,
      tarot: 0,
      gratitude: 0,
      total: 0,
    },
  };

  const openReadingMutation = useMutation({
    mutationFn: async (entry: TimelineEntry) => {
      if (!entry.readingId) {
        throw new Error(t('profile.dashboard.timeline.tarotDetailFallback'));
      }

      const summary = await withTimeout(readingsApi.getSummary(entry.readingId), 18000);
      return buildResultPayloadFromSummary(summary);
    },
    onSuccess: (payload) => {
      router.push({
        pathname: '/tarot/result',
        params: {
          data: JSON.stringify(payload),
        },
      });
    },
    onError: (error: unknown) => {
      const fallback = t('profile.dashboard.timeline.tarotDetailFallback');
      const message = isRequestTimeoutError(error)
        ? t('common.requestTimeout')
        : ((error as { message?: string } | undefined)?.message || fallback);
      Alert.alert(t('common.error'), message);
    },
  });

  const handleOpenTarotTimelineEntry = (entry: TimelineEntry) => {
    if (openReadingMutation.isPending) {
      return;
    }

    setOpeningTarotEntryId(entry.id);
    openReadingMutation.mutate(entry, {
      onSettled: () => {
        setOpeningTarotEntryId(null);
      },
    });
  };

  const groupedTimelineCache = useMemo<TimelineCache>(() => {
    const now = Date.now();
    const byRange: Record<TimelineRange, TimelineEntry[]> = {
      '7d': dashboard.timeline.filter((entry) => new Date(entry.timestamp).getTime() >= getRangeCutoff('7d', now)),
      '30d': dashboard.timeline.filter((entry) => new Date(entry.timestamp).getTime() >= getRangeCutoff('30d', now)),
      all: dashboard.timeline,
    };

    const types: TimelineTypeFilter[] = ['all', 'emotion', 'tarot', 'gratitude'];

    return TIMELINE_RANGE_OPTIONS.reduce((acc, range) => {
      const source = byRange[range];
      acc[range] = types.reduce((typedAcc, typeKey) => {
        const entries = typeKey === 'all' ? source : source.filter((entry) => entry.type === typeKey);
        typedAcc[typeKey] = groupTimelineByDate(entries);
        return typedAcc;
      }, {} as Record<TimelineTypeFilter, TimelineGroup[]>);
      return acc;
    }, {} as TimelineCache);
  }, [dashboard.timeline]);

  const timelineTypeKey: TimelineTypeFilter = selectedTimelineType ?? 'all';
  const groupedTimeline = groupedTimelineCache[selectedTimelineRange][timelineTypeKey];

  const olderHiddenEntries = useMemo(() => {
    if (selectedTimelineRange === 'all') {
      return 0;
    }

    const allCount = groupedTimelineCache.all[timelineTypeKey].reduce((sum, group) => sum + group.entries.length, 0);
    const visibleCount = groupedTimeline.reduce((sum, group) => sum + group.entries.length, 0);
    return Math.max(0, allCount - visibleCount);
  }, [groupedTimeline, groupedTimelineCache, selectedTimelineRange, timelineTypeKey]);

  const visibleGroupedTimeline = useMemo(
    () => groupedTimeline.slice(0, timelineVisibleGroups),
    [groupedTimeline, timelineVisibleGroups],
  );

  const hasMoreTimelineGroups = groupedTimeline.length > timelineVisibleGroups;
  const canCollapseTimeline = groupedTimeline.length > TIMELINE_GROUP_BATCH && !hasMoreTimelineGroups;

  useEffect(() => {
    setTimelineVisibleGroups(TIMELINE_GROUP_BATCH);
  }, [selectedTimelineRange, selectedTimelineType, dashboard.timeline.length]);

  const achievements = useMemo(() => {
    const uniqueDates = new Set(dashboard.timeline.map((entry) => entry.dateKey)).size;
    return {
      streak_7: dashboard.stats.emotion >= 7,
      streak_30: dashboard.stats.emotion >= 30,
      streak_100: dashboard.stats.emotion >= 100,
      first_journal: dashboard.stats.emotion >= 1,
      first_tarot: dashboard.stats.tarot >= 1,
      tarot_50: dashboard.stats.tarot >= 50,
      gratitude_100: dashboard.stats.gratitude >= 100,
      emotion_explorer: dashboard.stats.emotion >= 50,
      emotions_all: dashboard.stats.emotion >= 10 && dashboard.stats.tarot >= 1 && dashboard.stats.gratitude >= 1,
      gratitude_master: dashboard.stats.gratitude >= 50,
      week_warrior: uniqueDates >= 5,
      mindful_soul: dashboard.stats.total >= 100,
    } as Record<AchievementType, boolean>;
  }, [dashboard]);

  const uniqueActiveDays = useMemo(() => new Set(dashboard.timeline.map((entry) => entry.dateKey)).size, [dashboard.timeline]);

  const currentStreak = useMemo(() => getCurrentStreak(dashboard.timeline.map((entry) => entry.dateKey)), [dashboard.timeline]);

  const wellnessPulse = useMemo(() => {
    if (currentStreak >= 7 || dashboard.stats.total >= 80) {
      return t('profile.dashboard.wellnessPulse.strong');
    }
    if (dashboard.stats.total >= 20 || uniqueActiveDays >= 5) {
      return t('profile.dashboard.wellnessPulse.steady');
    }
    return t('profile.dashboard.wellnessPulse.start');
  }, [currentStreak, dashboard.stats.total, uniqueActiveDays, t]);

  const handleLanguageToggle = () => {
    const next: SupportedLanguage = language === 'en' ? 'vi' : 'en';
    setLanguage(next);
  };

  const handleSignOut = () => {
    Alert.alert(t('profile.signOut'), t('profile.signOutConfirm'), [
      { text: t('profile.cancel'), style: 'cancel' },
      {
        text: t('profile.signOut'),
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  const themeLabel = mode === 'light' ? t('profile.themeLight') : mode === 'dark' ? t('profile.themeDark') : t('profile.themeAuto');

  const handleAchievementGuide = (achievementType: AchievementType) => {
    setSelectedAchievementGuide(achievementType);
  };

  const handleFeedbackOpen = () => {
    setFeedbackVisible(true);
  };

  const handlePrivacyPolicy = () => {
    Linking.openURL('https://healinglinh.life/privacy').catch(() => {});
  };

  const handleNotificationsPress = async () => {
    try {
      const existing = await Notifications.getPermissionsAsync();
      let finalStatus = existing.status;

      if (finalStatus !== 'granted') {
        const asked = await Notifications.requestPermissionsAsync();
        finalStatus = asked.status;
      }

      if (finalStatus !== 'granted') {
        setNotificationsEnabled(false);
        Alert.alert(
          t('profile.notificationsPromptTitle'),
          t('profile.notificationsPromptDenied'),
          [{ text: t('common.ok') }],
        );
        return;
      }

      // Permission granted — update UI immediately regardless of token registration
      setNotificationsEnabled(true);
      Alert.alert(
        t('profile.notificationsPromptTitle'),
        t('profile.notificationsPromptEnabled'),
        [{ text: t('common.ok') }],
      );

      // Register push token silently in the background
      const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
      const easExtra = extra?.eas as { projectId?: string } | undefined;
      const easConfig = Constants.easConfig as { projectId?: string } | undefined;
      const projectId = easExtra?.projectId ?? easConfig?.projectId;
      Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)
        .then((tokenData) => {
          const deviceId = Constants.installationId || 'unknown';
          return notificationsApi.registerToken({
            device_id: deviceId,
            expo_push_token: tokenData.data,
            platform: Platform.OS,
          });
        })
        .catch((err) => {
          console.warn('Push token registration failed (non-blocking):', err);
        });
    } catch {
      setNotificationsEnabled(null);
      Alert.alert(
        t('profile.notificationsPromptTitle'),
        t('profile.notificationsPromptError'),
        [{ text: t('common.ok') }],
      );
    }
  };

  const notificationsValue = notificationsEnabled === null
    ? t('profile.notificationsStatusUnknown')
    : notificationsEnabled
      ? t('profile.notificationsStatusOn')
      : t('profile.notificationsStatusOff');

  const ui = useMemo(
    () => ({
      blob: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,15,15,0.05)',
      heroCardBg: isDark ? 'rgba(26,26,30,0.82)' : 'rgba(255,255,255,0.75)',
      heroCardBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,15,15,0.09)',
      pulseBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.64)',
      pulseDot: isDark ? '#BDA6E0' : '#8B7AA8',
      pulseText: isDark ? '#CFC5DF' : '#6B6674',
      clearFilter: isDark ? '#CBB6E8' : '#8B7AA8',
      chipBg: isDark ? 'rgba(35,35,39,0.88)' : '#FFFFFF',
      chipBorder: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(230,223,239,0.4)',
      chipActiveBg: isDark ? 'rgba(139,122,168,0.20)' : '#F8F4FB',
      chipActiveBorder: isDark ? '#B7A4D6' : '#8B7AA8',
      statTextPrimary: isDark ? '#F0EDF5' : '#4A4A4A',
      statTextSecondary: isDark ? '#ACA2BA' : '#7A7A7A',
      timelineEmotion: isDark ? 'rgba(90,78,102,0.28)' : '#F4EFEA',
      timelineTarot: isDark ? 'rgba(84,123,132,0.28)' : '#DDECEF',
      timelineGratitude: isDark ? 'rgba(137,109,92,0.30)' : '#FCEEE5',
      dateBadgeBg: isDark ? 'rgba(37,37,41,0.9)' : '#FFFFFF',
      dateBadgeBorder: isDark ? 'rgba(255,255,255,0.14)' : '#E0D9D0',
      dateBadgeTodayBg: isDark ? 'rgba(139,122,168,0.22)' : '#FBE7D5',
      dateBadgeTodayBorder: isDark ? '#B7A4D6' : '#747474',
      dateTitle: isDark ? '#D8CFDE' : '#747474',
      timelineSummary: isDark ? '#EFEAF5' : '#4A4A4A',
      timelineMeta: isDark ? '#B0A7BC' : '#7A7A7A',
      chevron: isDark ? '#B5ACBF' : '#7A7A7A',
      stateWrapBg: isDark ? 'rgba(38,38,43,0.84)' : 'rgba(255,255,255,0.7)',
      stateText: isDark ? '#BDB4C8' : '#7A7A7A',
      skeleton: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(122,122,122,0.14)',
      achievementsBg: isDark ? 'rgba(30,30,35,0.86)' : '#FFFFFF',
      achievementsBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(230,223,239,0.25)',
      achievementRowBg: isDark ? 'rgba(36,36,42,0.9)' : '#FCFAFE',
      achievementRowBorder: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(220,211,232,0.42)',
      achievementLabel: isDark ? '#E4DDEC' : '#4A4A4A',
      achievementLabelLocked: isDark ? '#817A8C' : '#A3A3A3',
      achievementStatusLockedBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(122,122,122,0.12)',
      achievementStatusLockedText: isDark ? '#AEA6B8' : '#6B6674',
      achievementStatusUnlockedBg: isDark ? 'rgba(16,185,129,0.22)' : 'rgba(16,185,129,0.14)',
      achievementStatusUnlockedText: isDark ? '#7EE4B5' : '#148A67',
      achievementProgressTrack: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(160,142,184,0.24)',
      achievementProgressFill: isDark ? '#C8B4E4' : '#8B7AA8',
      focusGradientTotal: isDark ? (['#2C2733', '#201D26'] as const) : (['#F9F5F1', '#EDE8E3'] as const),
      focusGradientDays: isDark ? (['#22323A', '#1A242B'] as const) : (['#DDECEF', '#EAF4F5'] as const),
      focusGradientStreak: isDark ? (['#3A2B26', '#2B221E'] as const) : (['#FBE7D5', '#F9F5F1'] as const),
      statGradientEmotion: isDark ? (['rgba(52,44,62,0.90)', 'rgba(35,30,43,0.88)'] as const) : (['#F9F5F1', '#E8E3E0'] as const),
      statGradientTarot: isDark ? (['rgba(22,36,50,0.90)', 'rgba(16,30,42,0.88)'] as const) : (['#D4C5E8', '#B8E5E8'] as const),
      statGradientGratitude: isDark ? (['rgba(50,28,26,0.90)', 'rgba(36,20,18,0.88)'] as const) : (['#F9F5F1', '#FFEAE2'] as const),
      statGradientTotal: isDark ? (['rgba(20,36,20,0.90)', 'rgba(14,28,14,0.88)'] as const) : (['#D9E8D8', '#C3D9C2'] as const),
      achievementLockedGradient: isDark ? (['#3A3A3A', '#2E2E2E'] as const) : (['#F3F3F3', '#EBEBEB'] as const),
      settingsBg: isDark ? 'rgba(26,26,30,0.9)' : colors.cardBg,
      settingsBorder: isDark ? 'rgba(255,255,255,0.10)' : colors.border,
      signOutBg: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.05)',
      signOutBorder: isDark ? 'rgba(239,68,68,0.35)' : 'rgba(239,68,68,0.12)',
    }),
    [colors.border, colors.cardBg, isDark],
  );

  return (
    <GradientScreen colors={gradients.profile}>
      {/* Purple blob */}
      <View
        style={{
          position: 'absolute', top: -20, left: -10,
          width: 120, height: 120, borderRadius: 60,
          backgroundColor: ui.blob,
        }}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.headerWrap}>
          <LoraText weight="600" style={[s.profileTitle, { color: colors.textPrimary }]}>{t('profile.title')}</LoraText>
          <Text style={[s.eyebrow, { color: colors.accent }]}>{t('profile.accountEyebrow')}</Text>
        </View>

        <Animated.View style={fadeRise(heroAnim)}>
          <HealingCard variant="elevated" style={[s.userCard, { backgroundColor: ui.heroCardBg, borderColor: ui.heroCardBorder }]}>
            <View style={s.heroTopRow}>
              <LinearGradient
                colors={['rgba(15,15,15,0.10)', 'rgba(6,214,160,0.1)']}
                style={s.avatar}
              >
                <User size={24} color={colors.accent} />
              </LinearGradient>
              <View style={s.userMeta}>
                <LoraText weight="600" style={[s.userName, { color: colors.textPrimary }]}>
                  {user?.name || user?.email?.split('@')[0]}
                </LoraText>
                <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
              </View>
            </View>
            <View style={[s.pulseRow, { backgroundColor: ui.pulseBg }]}>
              <Text style={[s.pulseDot, { color: ui.pulseDot }]}>✦</Text>
              <Text style={[s.pulseText, { color: ui.pulseText }]}>{wellnessPulse}</Text>
            </View>
          </HealingCard>
        </Animated.View>

        <View style={[s.accountTabsShell, { backgroundColor: ui.chipBg, borderColor: ui.chipBorder }]}>
          <View style={s.accountTabsRow}>
            {(['overview', 'timeline'] as const).map((tab) => {
              const isActive = activeTab === tab;
              const tabGradient: readonly [string, string] = tab === 'overview'
                ? (isDark
                  ? (isActive ? ['#7E5CA3', '#5D447B'] : ['rgba(126,92,163,0.28)', 'rgba(93,68,123,0.18)'])
                  : (isActive ? ['#D8B2FA', '#A382CC'] : ['#F4E8FF', '#EADAF8'])) as readonly [string, string]
                : (isDark
                  ? (isActive ? ['#4E8FA1', '#2C6171'] : ['rgba(78,143,161,0.28)', 'rgba(44,97,113,0.18)'])
                  : (isActive ? ['#B9EEF8', '#73B7BE'] : ['#E5F7FA', '#D6EEF2'])) as readonly [string, string];

              const tabTextColor = isActive
                ? '#FFFFFF'
                : tab === 'overview'
                  ? (isDark ? '#D3C2E7' : '#7F649E')
                  : (isDark ? '#B7DCE4' : '#4A8895');

              return (
                <TouchableOpacity
                  key={tab}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  style={[
                    s.accountTabChip,
                    { borderColor: ui.chipBorder },
                    isActive ? { borderColor: ui.chipActiveBorder } : undefined,
                  ]}
                  onPress={() => setActiveTab(tab)}
                >
                  <LinearGradient colors={tabGradient} style={s.accountTabGradient}>
                    <Text style={[s.accountTabText, { color: tabTextColor }]}>
                      {t(`profile.accountTabs.${tab}`)}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {activeTab === 'overview' ? (
          <Animated.View style={fadeRise(statsAnim)}>
            <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.dashboard.statistics.title')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 16 }}>
              <TouchableOpacity
                activeOpacity={0.86}
                style={{ width: '48.5%' }}
                onPress={() => {
                  setSelectedTimelineType('emotion');
                  setActiveTab('timeline');
                }}
              >
                <LinearGradient colors={ui.statGradientEmotion} style={{ borderRadius: 16, minHeight: 112, padding: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <LoraText weight="600" style={{ fontSize: 30, lineHeight: 36, color: ui.statTextPrimary }}>{dashboard.stats.emotion}</LoraText>
                  <Text style={{ marginTop: 6, fontSize: 11, textAlign: 'center', letterSpacing: 0.3, color: ui.statTextSecondary, fontFamily: 'PlusJakartaSans_600SemiBold' }}>
                    {t('profile.dashboard.statistics.emotionJournal')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.86}
                style={{ width: '48.5%' }}
                onPress={() => {
                  setSelectedTimelineType('tarot');
                  setActiveTab('timeline');
                }}
              >
                <LinearGradient colors={ui.statGradientTarot} style={{ borderRadius: 16, minHeight: 112, padding: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <LoraText weight="600" style={{ fontSize: 30, lineHeight: 36, color: ui.statTextPrimary }}>{dashboard.stats.tarot}</LoraText>
                  <Text style={{ marginTop: 6, fontSize: 11, textAlign: 'center', letterSpacing: 0.3, color: ui.statTextSecondary, fontFamily: 'PlusJakartaSans_600SemiBold' }}>
                    {t('profile.dashboard.statistics.tarotReadings')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.86}
                style={{ width: '48.5%' }}
                onPress={() => {
                  setSelectedTimelineType('gratitude');
                  setActiveTab('timeline');
                }}
              >
                <LinearGradient colors={ui.statGradientGratitude} style={{ borderRadius: 16, minHeight: 112, padding: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <LoraText weight="600" style={{ fontSize: 30, lineHeight: 36, color: ui.statTextPrimary }}>{dashboard.stats.gratitude}</LoraText>
                  <Text style={{ marginTop: 6, fontSize: 11, textAlign: 'center', letterSpacing: 0.3, color: ui.statTextSecondary, fontFamily: 'PlusJakartaSans_600SemiBold' }}>
                    {t('profile.dashboard.statistics.gratitudeNotes')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.86}
                style={{ width: '48.5%' }}
                onPress={() => {
                  setSelectedTimelineType(null);
                  setActiveTab('timeline');
                }}
              >
                <LinearGradient colors={ui.statGradientTotal} style={{ borderRadius: 16, minHeight: 112, padding: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <LoraText weight="600" style={{ fontSize: 30, lineHeight: 36, color: ui.statTextPrimary }}>{dashboard.stats.total}</LoraText>
                  <Text style={{ marginTop: 6, fontSize: 11, textAlign: 'center', letterSpacing: 0.3, color: ui.statTextSecondary, fontFamily: 'PlusJakartaSans_600SemiBold' }}>
                    {t('profile.dashboard.statistics.total')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Animated.View>
        ) : null}

        {activeTab === 'timeline' ? (
          <Animated.View style={fadeRise(contentAnim)}>
            <View style={s.blockHeader}>
              <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.dashboard.timeline.title')}</Text>
              {selectedTimelineType ? (
                <TouchableOpacity onPress={() => setSelectedTimelineType(null)} activeOpacity={0.8}>
                  <Text style={[s.clearFilter, { color: ui.clearFilter }]}>{t('profile.dashboard.timeline.clearFilter')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={s.timelineRangeRow}>
              {TIMELINE_RANGE_OPTIONS.map((range) => {
                const isActive = selectedTimelineRange === range;
                return (
                  <TouchableOpacity
                    key={range}
                    activeOpacity={0.85}
                    style={[
                      s.timelineRangeChip,
                      { backgroundColor: ui.chipBg, borderColor: ui.chipBorder },
                      isActive ? { borderColor: ui.chipActiveBorder, backgroundColor: ui.chipActiveBg } : undefined,
                    ]}
                    onPress={() => setSelectedTimelineRange(range)}
                  >
                    <Text style={[s.timelineRangeText, { color: isActive ? ui.clearFilter : ui.statTextSecondary }]}>
                      {t(`profile.dashboard.timeline.ranges.${range}`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {olderHiddenEntries > 0 ? (
              <Text style={[s.timelineHiddenHint, { color: ui.stateText }]}>
                {t('profile.dashboard.timeline.hiddenOlder', { count: olderHiddenEntries })}
              </Text>
            ) : null}

            <View style={s.timelineWrap}>
              {dashboardQuery.isLoading ? (
                <View style={[s.stateWrap, { backgroundColor: ui.stateWrapBg }]}>
                  <View style={[s.skeletonLine, s.skeletonTitle, { backgroundColor: ui.skeleton }]} />
                  <View style={[s.skeletonLine, { backgroundColor: ui.skeleton }]} />
                  <View style={[s.skeletonLine, { width: '88%', backgroundColor: ui.skeleton }]} />
                  <Text style={[s.stateText, { color: ui.stateText }]}>{t('profile.dashboard.timeline.loading')}</Text>
                </View>
              ) : null}

              {!dashboardQuery.isLoading && groupedTimeline.length === 0 ? (
                <View style={[s.stateWrap, { backgroundColor: ui.stateWrapBg }]}>
                  <Text style={[s.stateText, { color: ui.stateText }]}>{t('profile.dashboard.timeline.empty')}</Text>
                </View>
              ) : null}

              {!dashboardQuery.isLoading && groupedTimeline.length > 0 ? (
                <View style={s.timelineList}>
                  {visibleGroupedTimeline.map((group) => {
                    const todayKey = toDateKey(new Date().toISOString());
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const yesterdayKey = toDateKey(yesterday.toISOString());
                    const isToday = group.dateKey === todayKey;
                    const isYesterday = group.dateKey === yesterdayKey;

                    const dateValue = new Date(`${group.dateKey}T00:00:00`);
                    const dateLabel = isToday
                      ? t('profile.dashboard.timeline.today')
                      : isYesterday
                        ? t('profile.dashboard.timeline.yesterday')
                        : dateValue.toLocaleDateString(locale, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                        });

                    return (
                      <View key={group.dateKey} style={s.dateGroup}>
                        <View style={s.dateHeader}>
                          <View
                            style={[
                              s.dateBadge,
                              { backgroundColor: ui.dateBadgeBg, borderColor: ui.dateBadgeBorder },
                              isToday ? [s.dateBadgeToday, { backgroundColor: ui.dateBadgeTodayBg, borderColor: ui.dateBadgeTodayBorder }] : undefined,
                            ]}
                          >
                            <Calendar size={14} color={isToday ? ui.dateTitle : ui.statTextSecondary} />
                          </View>
                          <Text style={[s.dateTitle, { color: ui.dateTitle }]}>{dateLabel}</Text>
                        </View>

                        <View style={s.dateEntries}>
                          {group.entries.map((entry) => {
                            const isTarot = entry.type === 'tarot';
                            const isOpeningThisEntry = openingTarotEntryId === entry.id;
                            return (
                              <TouchableOpacity
                                key={entry.id}
                                activeOpacity={isTarot ? 0.85 : 1}
                                style={[
                                  s.timelineCard,
                                  entry.type === 'emotion' ? [s.timelineEmotion, { backgroundColor: ui.timelineEmotion }] : undefined,
                                  entry.type === 'tarot' ? [s.timelineTarot, { backgroundColor: ui.timelineTarot }] : undefined,
                                  entry.type === 'gratitude' ? [s.timelineGratitude, { backgroundColor: ui.timelineGratitude }] : undefined,
                                ]}
                                onPress={() => {
                                  if (isTarot) {
                                    handleOpenTarotTimelineEntry(entry);
                                  }
                                }}
                                disabled={isOpeningThisEntry}
                              >
                                <Text style={s.timelineEmoji}>{entry.emoji}</Text>
                                <View style={s.timelineContent}>
                                  <Text numberOfLines={2} style={[s.timelineSummary, { color: ui.timelineSummary }]}>
                                    {entry.summary}
                                  </Text>
                                  <Text style={[s.timelineMeta, { color: ui.timelineMeta }]}>
                                    {formatTime(entry.timestamp, locale)} • {t(`profile.dashboard.timeline.types.${entry.type}`)}{entry.type === 'tarot' && entry.card_count ? ` • ${t('profile.dashboard.timeline.cardCount', { count: entry.card_count })}` : ''}
                                  </Text>
                                </View>
                                {isTarot ? (
                                  isOpeningThisEntry ? <ActivityIndicator size="small" color={ui.chevron} /> : <ChevronRight size={16} color={ui.chevron} />
                                ) : null}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}

                  {hasMoreTimelineGroups ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[s.timelinePagerButton, { borderColor: ui.chipBorder, backgroundColor: ui.chipBg }]}
                      onPress={() => setTimelineVisibleGroups((prev) => prev + TIMELINE_GROUP_BATCH)}
                    >
                      <Text style={[s.timelinePagerText, { color: ui.clearFilter }]}>{t('profile.dashboard.timeline.showOlder')}</Text>
                    </TouchableOpacity>
                  ) : null}

                  {canCollapseTimeline ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[s.timelinePagerButton, { borderColor: ui.chipBorder, backgroundColor: ui.chipBg }]}
                      onPress={() => setTimelineVisibleGroups(TIMELINE_GROUP_BATCH)}
                    >
                      <Text style={[s.timelinePagerText, { color: ui.clearFilter }]}>{t('profile.dashboard.timeline.showLess')}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
          </Animated.View>
        ) : null}

        {activeTab === 'overview' ? (
          <Animated.View style={fadeRise(contentAnim)}>
            <View style={[s.achievementsCard, { backgroundColor: ui.achievementsBg, borderColor: ui.achievementsBorder, borderRadius: 24, padding: 16 }]}>
              <LoraText
                weight="600"
                style={{ textAlign: 'center', fontSize: 22, lineHeight: 28, marginBottom: 14, color: ui.statTextPrimary }}
              >
                {`🏆 ${t('profile.dashboard.achievements.title')}`}
              </LoraText>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
                {ACHIEVEMENTS.map((item) => {
                  const unlocked = achievements[item.type];
                  return (
                    <TouchableOpacity
                      key={item.type}
                      activeOpacity={0.86}
                      style={{ width: '30.8%', alignItems: 'center', minHeight: 132 }}
                      onPress={() => handleAchievementGuide(item.type)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('profile.dashboard.achievements.viewGuide')}: ${t(`profile.dashboard.achievements.items.${item.type}`)}`}
                    >
                      <LinearGradient
                        colors={unlocked ? item.background : ui.achievementLockedGradient}
                        style={[
                          s.achievementCircle,
                          {
                            width: 72,
                            height: 72,
                            borderRadius: 36,
                          },
                          !unlocked ? s.achievementCircleLocked : undefined,
                        ]}
                      >
                        <Text style={{ fontSize: 28 }}>{unlocked ? item.emoji : '🔒'}</Text>
                        {unlocked ? <View style={[s.achievementDot, { backgroundColor: item.color, top: 4, right: 5, width: 11, height: 11, borderRadius: 6 }]} /> : null}
                      </LinearGradient>

                      <Text
                        numberOfLines={2}
                        style={[
                          s.achievementLabel,
                          {
                            marginTop: 8,
                            fontSize: 12,
                            lineHeight: 16,
                            textAlign: 'center',
                            color: ui.achievementLabel,
                          },
                          !unlocked ? [s.achievementLabelLocked, { color: ui.achievementLabelLocked }] : undefined,
                        ]}
                      >
                        {t(`profile.dashboard.achievements.items.${item.type}`)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ marginTop: 12, textAlign: 'center', fontSize: 12, fontStyle: 'italic', color: ui.timelineMeta }}>
                {t('profile.dashboard.achievements.keepGoing')}
              </Text>
            </View>

            <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.settings')}</Text>

            <View style={s.settingsWrap}>
              {/* Personalization */}
              <Text style={[s.settingsSectionLabel, { color: colors.textMuted }]}>
                {t('profile.settingGroups.personalization')}
              </Text>
              <View style={[s.settingsCard, { backgroundColor: ui.settingsBg, borderColor: ui.settingsBorder }]}>
                <SettingsRow
                  icon={Globe}
                  iconBg={isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF'}
                  iconColor="#3B82F6"
                  label={t('profile.language')}
                  description={t('profile.settingDescriptions.language')}
                  value={language.toUpperCase()}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={handleLanguageToggle}
                />
                <SettingsRow
                  icon={Palette}
                  iconBg={isDark ? 'rgba(139,92,246,0.18)' : '#F5F3FF'}
                  iconColor="#8B5CF6"
                  label={t('profile.theme')}
                  description={t('profile.settingDescriptions.theme')}
                  value={themeLabel}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={() => setAppearanceVisible(true)}
                  isLast
                />
              </View>

              {/* Alerts */}
              <Text style={[s.settingsSectionLabel, { color: colors.textMuted }]}>
                {t('profile.settingGroups.alerts')}
              </Text>
              <View style={[s.settingsCard, { backgroundColor: ui.settingsBg, borderColor: ui.settingsBorder }]}>
                <SettingsRow
                  icon={Bell}
                  iconBg={isDark ? 'rgba(239,68,68,0.18)' : '#FEF2F2'}
                  iconColor="#EF4444"
                  label={t('profile.notifications')}
                  description={t('profile.settingDescriptions.notifications')}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={handleNotificationsPress}
                  showToggle
                  toggleValue={notificationsEnabled === true}
                  isLast
                />
              </View>

              {/* Support */}
              <Text style={[s.settingsSectionLabel, { color: colors.textMuted }]}>
                {t('profile.settingGroups.support')}
              </Text>
              <View style={[s.settingsCard, { backgroundColor: ui.settingsBg, borderColor: ui.settingsBorder }]}>
                <SettingsRow
                  icon={MessageSquare}
                  iconBg={isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5'}
                  iconColor="#10B981"
                  label={t('profile.feedback')}
                  description={t('profile.settingDescriptions.feedback')}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={handleFeedbackOpen}
                />
                <SettingsRow
                  icon={Shield}
                  iconBg={isDark ? 'rgba(100,116,139,0.18)' : '#F8FAFC'}
                  iconColor="#64748B"
                  label={t('profile.privacyPolicy')}
                  description={t('profile.settingDescriptions.privacyPolicy')}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={handlePrivacyPolicy}
                  isLast
                />
              </View>

              {/* About */}
              <Text style={[s.settingsSectionLabel, { color: colors.textMuted }]}>
                {t('profile.settingGroups.about')}
              </Text>
              <View style={[s.settingsCard, { backgroundColor: ui.settingsBg, borderColor: ui.settingsBorder }]}>
                <SettingsRow
                  icon={Info}
                  iconBg={isDark ? 'rgba(132,121,200,0.18)' : 'rgba(132,121,200,0.12)'}
                  iconColor="#8479C8"
                  label={t('profile.version')}
                  value={`v${Constants.expoConfig?.version ?? '—'}`}
                  themeColors={colors}
                  isDark={isDark}
                  isLast
                />
              </View>

              {/* Danger zone */}
              <View style={[s.settingsCard, { backgroundColor: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(239,68,68,0.04)', borderColor: isDark ? 'rgba(239,68,68,0.25)' : 'rgba(239,68,68,0.15)' }]}>
                <SettingsRow
                  icon={LogOut}
                  label={t('profile.signOut')}
                  description={t('profile.settingDescriptions.signOut')}
                  themeColors={colors}
                  isDark={isDark}
                  onPress={handleSignOut}
                  destructive
                  isLast
                />
              </View>
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      <Modal visible={Boolean(selectedAchievementGuide)} animationType="slide" transparent onRequestClose={() => setSelectedAchievementGuide(null)}>
        <View style={s.guideModalBackdrop}>
          <View style={[s.guideModalCard, { backgroundColor: ui.achievementsBg, borderColor: ui.achievementsBorder }]}>
            <Text style={[s.guideModalTitle, { color: ui.timelineSummary }]}>{t('profile.dashboard.achievements.guideTitle')}</Text>
            {selectedAchievementGuide ? (
              <>
                <Text style={[s.guideModalAchievement, { color: ui.clearFilter }]}>
                  {t(`profile.dashboard.achievements.items.${selectedAchievementGuide}`)}
                </Text>
                <Text style={[s.guideModalBody, { color: ui.timelineMeta }]}>
                  {t(`profile.dashboard.achievements.instructions.${selectedAchievementGuide}`)}
                </Text>
              </>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.9}
              style={[s.guideModalClose, { borderColor: ui.chipActiveBorder, backgroundColor: ui.chipActiveBg }]}
              onPress={() => setSelectedAchievementGuide(null)}
            >
              <Text style={[s.guideModalCloseText, { color: ui.clearFilter }]}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <FeedbackModal visible={feedbackVisible} onClose={() => setFeedbackVisible(false)} />
      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 104, gap: 16 },
  headerWrap: { alignItems: 'center', gap: 4, marginBottom: 4 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  profileTitle: { fontSize: 28, lineHeight: 36 },
  userCard: {
    gap: 12,
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderColor: 'rgba(15,15,15,0.09)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(15,15,15,0.10)',
    borderWidth: 1,
  },
  userMeta: { flex: 1 },
  userName: { fontSize: 15 },
  userEmail: { fontSize: 13, marginTop: 2 },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.64)',
  },
  pulseDot: {
    fontSize: 12,
    color: '#8B7AA8',
  },
  pulseText: {
    flex: 1,
    fontSize: 12,
    color: '#6B6674',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  blockHeader: {
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountTabsShell: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 4,
    marginBottom: 12,
  },
  accountTabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  accountTabChip: {
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 44,
    flex: 1,
    overflow: 'hidden',
  },
  accountTabGradient: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  primaryTimelineCta: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  primaryTimelineCtaText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  accountTabText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  clearFilter: {
    fontSize: 12,
    color: '#8B7AA8',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  quickStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickStatChip: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(230,223,239,0.4)',
  },
  quickStatChipActive: {
    borderColor: '#8B7AA8',
    backgroundColor: '#F8F4FB',
  },
  quickStatEmoji: {
    fontSize: 17,
    marginBottom: 2,
  },
  quickStatValue: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 17,
    color: '#4A4A4A',
  },
  quickStatLabel: {
    marginTop: 2,
    fontSize: 10,
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  focusStatsGrid: {
    gap: 10,
    marginBottom: 16,
  },
  focusStatCard: {
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  focusStatOverline: {
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  focusStatValue: {
    marginTop: 2,
    fontSize: 28,
    lineHeight: 33,
    color: '#4A4A4A',
  },
  focusStatHint: {
    marginTop: 2,
    fontSize: 12,
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  streakCard: {
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  streakLabel: {
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  streakBadge: {
    fontSize: 11,
    color: '#8B7AA8',
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  streakValue: {
    marginTop: 3,
    fontSize: 30,
    lineHeight: 34,
    color: '#4A4A4A',
  },
  timelineWrap: {
    marginBottom: 18,
  },
  timelineList: {
    gap: 14,
  },
  dateGroup: {
    gap: 10,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadgeToday: {
    backgroundColor: '#FBE7D5',
    borderColor: '#747474',
  },
  dateTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
    color: '#747474',
  },
  dateEntries: {
    gap: 8,
  },
  timelineCard: {
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timelineEmotion: {
    backgroundColor: '#F4EFEA',
  },
  timelineTarot: {
    backgroundColor: '#DDECEF',
  },
  timelineGratitude: {
    backgroundColor: '#FCEEE5',
  },
  timelineEmoji: {
    fontSize: 20,
  },
  timelineContent: {
    flex: 1,
    gap: 2,
  },
  timelineSummary: {
    fontSize: 14,
    color: '#4A4A4A',
    fontFamily: 'PlusJakartaSans_500Medium',
    lineHeight: 20,
  },
  timelineMeta: {
    fontSize: 11,
    color: '#7A7A7A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  stateWrap: {
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  stateText: {
    fontSize: 13,
    color: '#7A7A7A',
  },
  skeletonLine: {
    width: '100%',
    height: 10,
    borderRadius: 999,
  },
  skeletonTitle: {
    height: 12,
    width: '66%',
  },
  timelinePagerButton: {
    marginTop: 4,
    paddingVertical: 11,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  timelinePagerText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  timelineRangeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  timelineRangeChip: {
    borderWidth: 1,
    borderRadius: 999,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  timelineRangeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  timelineHiddenHint: {
    fontSize: 12,
    marginBottom: 10,
  },
  achievementsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(230,223,239,0.25)',
    marginBottom: 18,
  },
  achievementsGrid: {
    gap: 10,
  },
  achievementItem: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  achievementCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  achievementCircleLocked: {
    borderColor: 'rgba(200,200,200,0.4)',
  },
  achievementEmoji: {
    fontSize: 21,
  },
  achievementDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  achievementLabel: {
    flex: 1,
    fontSize: 12,
    color: '#4A4A4A',
    lineHeight: 16,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  achievementLabelLocked: {
    color: '#A3A3A3',
  },
  achievementMain: {
    flex: 1,
    gap: 6,
  },
  achievementHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  achievementStatus: {
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  achievementStatusText: {
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  achievementProgressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  achievementProgressFill: {
    height: '100%',
    borderRadius: 999,
  },
  achievementProgressText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  achievementGuideButton: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 999,
    minHeight: 36,
    minWidth: 86,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  achievementGuideText: {
    fontSize: 10,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  guideModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  guideModalCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 10,
  },
  guideModalTitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  guideModalAchievement: {
    fontSize: 16,
    fontFamily: 'Lora_600SemiBold',
  },
  guideModalBody: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  guideModalClose: {
    marginTop: 6,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideModalCloseText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  settingsWrap: {
    marginBottom: 28,
  },
  settingsSectionLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginHorizontal: 4,
  },
  settingsCard: {
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 20,
  },
  settingsRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 14,
  },
  settingsIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsRowText: {
    flex: 1,
  },
  settingsRowLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  settingsRowDesc: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  settingsRowValue: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  settingsDivider: {
    height: 1,
    marginLeft: 66,
  },
});
