import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
  Easing,
  Modal,
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { router, useFocusEffect } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Camera, ChevronRight, Settings, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoraText } from '../../components/LoraText';
import { AdBanner } from '../../components/AdBanner';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { API_BASE_URL, gratitudeApi, journalApi, readingsApi } from '../../services/api';
import { analytics } from '../../services/analytics';
import { buildResultPayloadFromSummary } from '../../utils/tarotReadingSummary';
import { isRequestTimeoutError, withTimeout } from '../../utils/requestTimeout';

// ─── Types ────────────────────────────────────────────────────────────────────

type TimelineEntryType = 'emotion' | 'tarot' | 'gratitude';
type TimelineRange = '7d' | '30d' | 'all';
type TimelineTypeFilter = TimelineEntryType | 'all';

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

// ─── Constants ────────────────────────────────────────────────────────────────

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

// ─── Utilities ────────────────────────────────────────────────────────────────

function toDateKey(timestamp: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) return timestamp.slice(0, 10);
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(timestamp: string, locale: string): string {
  const value = new Date(timestamp);
  if (Number.isNaN(value.getTime())) return '--:--';
  return value.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function getCurrentStreak(dateKeys: string[]): number {
  if (!dateKeys.length) return 0;
  const daySet = new Set(dateKeys);
  let cursor = new Date();
  let streak = 0;
  while (true) {
    const key = toDateKey(cursor.toISOString());
    if (!daySet.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getRangeCutoff(range: TimelineRange, now = Date.now()): number {
  if (range === 'all') return Number.NEGATIVE_INFINITY;
  const days = range === '7d' ? 7 : 30;
  return now - days * 24 * 60 * 60 * 1000;
}

function groupTimelineByDate(entries: TimelineEntry[]): TimelineGroup[] {
  const groups: Record<string, TimelineEntry[]> = {};
  for (const entry of entries) {
    if (!groups[entry.dateKey]) groups[entry.dateKey] = [];
    groups[entry.dateKey]?.push(entry);
  }
  return Object.keys(groups)
    .sort((a, b) => b.localeCompare(a))
    .map((dateKey) => ({ dateKey, entries: groups[dateKey] ?? [] }));
}

function getInitials(name?: string, email?: string): string {
  if (name) return name.trim().charAt(0).toUpperCase();
  if (email) return email.trim().charAt(0).toUpperCase();
  return '?';
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { colors, gradients, mode } = useTheme();
  const { user, uploadAvatar } = useAuthStore();
  const queryClient = useQueryClient();
  const isDark = mode === 'dark';
  const locale = useMemo(() => (i18n.language === 'vi' ? 'vi-VN' : 'en-US'), [i18n.language]);

  const [selectedTimelineType, setSelectedTimelineType] = useState<TimelineEntryType | null>(null);
  const [selectedTimelineRange, setSelectedTimelineRange] = useState<TimelineRange>('30d');
  const [timelineVisibleGroups, setTimelineVisibleGroups] = useState(TIMELINE_GROUP_BATCH);
  const [selectedAchievementGuide, setSelectedAchievementGuide] = useState<AchievementType | null>(null);
  const [openingTarotEntryId, setOpeningTarotEntryId] = useState<string | null>(null);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'timeline' | 'insights'>('timeline');

  const heroAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  // ── Reduce motion ──────────────────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (isMounted) setReduceMotionEnabled(enabled);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotionEnabled);
    return () => { isMounted = false; sub.remove(); };
  }, []);

  // ── Entrance animations ────────────────────────────────────────────────────
  useEffect(() => {
    const makeTiming = (value: Animated.Value) =>
      Animated.timing(value, {
        toValue: 1,
        duration: reduceMotionEnabled ? 1 : 220,
        easing: reduceMotionEnabled ? Easing.linear : Easing.out(Easing.cubic),
        useNativeDriver: true,
      });

    if (reduceMotionEnabled) {
      heroAnim.setValue(1); statsAnim.setValue(1); contentAnim.setValue(1);
      return;
    }

    heroAnim.setValue(0); statsAnim.setValue(0); contentAnim.setValue(0);
    Animated.stagger(90, [makeTiming(heroAnim), makeTiming(statsAnim), makeTiming(contentAnim)]).start();
  }, [contentAnim, heroAnim, reduceMotionEnabled, statsAnim]);

  const fadeRise = (value: Animated.Value) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
  });

  // ── Proactive refresh on tab focus — moved below dashboardQuery declaration

  // ── Data fetching ──────────────────────────────────────────────────────────
  const dashboardQuery = useQuery<DashboardData>({
    queryKey: ['profileDashboard'],
    staleTime: 0,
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
        const entries = Array.isArray(journalResult.value?.entries) ? journalResult.value.entries : [];
        emotion = entries.length;
        const recent = [...entries].sort(byTimestampDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(...recent.map((entry: { id: number; emoji: string; emotion_label: string; note?: string | null; timestamp: string }) => ({
          id: `emotion-${entry.id}`,
          type: 'emotion' as const,
          emoji: entry.emoji,
          summary: entry.note?.trim() || t(`journal.emotions.${entry.emotion_label}`),
          timestamp: entry.timestamp,
          dateKey: toDateKey(entry.timestamp),
        })));
      }

      if (gratitudeResult.status === 'fulfilled') {
        const entries = Array.isArray(gratitudeResult.value?.entries) ? gratitudeResult.value.entries : [];
        gratitude = entries.length;
        const recent = [...entries].sort(byTimestampDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(...recent.map((entry: { id: number; emoji?: string; gratitude_text: string; timestamp: string }) => ({
          id: `gratitude-${entry.id}`,
          type: 'gratitude' as const,
          emoji: entry.emoji || '🌸',
          summary: entry.gratitude_text,
          timestamp: entry.timestamp,
          dateKey: toDateKey(entry.timestamp),
        })));
      }

      if (readingsResult.status === 'fulfilled') {
        const payload = readingsResult.value;
        const rawEntries = Array.isArray(payload) ? payload : Array.isArray(payload?.entries) ? payload.entries : [];
        tarot = rawEntries.length;
        const recent = [...rawEntries].sort(byCreatedAtDesc).slice(0, MAX_TIMELINE_ITEMS);
        timeline.push(...recent.map((entry: { id: number; question?: string; spread?: string; cards_count?: number; reading_text?: string; created_at: string }) => ({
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
        })));
      }

      timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      return {
        timeline: timeline.slice(0, MAX_TIMELINE_ITEMS),
        stats: { emotion, tarot, gratitude, total: emotion + tarot + gratitude },
      };
    },
  });

  const dashboard = dashboardQuery.data ?? {
    timeline: [],
    stats: { emotion: 0, tarot: 0, gratitude: 0, total: 0 },
  };

  // ── Proactive refresh on tab focus ─────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      dashboardQuery.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  // ── Timeline open reading ──────────────────────────────────────────────────
  const openReadingMutation = useMutation({
    mutationFn: async (entry: TimelineEntry) => {
      if (!entry.readingId) throw new Error(t('profile.dashboard.timeline.tarotDetailFallback'));
      const summary = await withTimeout(readingsApi.getSummary(entry.readingId), 18000);
      return buildResultPayloadFromSummary(summary);
    },
    onSuccess: (payload) => {
      if (payload.reading_id) {
        analytics.readingOpened(payload.reading_id);
      }
      router.push({ pathname: '/tarot/result', params: { data: JSON.stringify(payload) } });
    },
    onError: (error: unknown) => {
      const message = isRequestTimeoutError(error)
        ? t('common.requestTimeout')
        : t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  const handleOpenTarotEntry = (entry: TimelineEntry) => {
    if (openReadingMutation.isPending) return;
    setOpeningTarotEntryId(entry.id);
    openReadingMutation.mutate(entry, { onSettled: () => setOpeningTarotEntryId(null) });
  };

  // ── Timeline delete entry ──────────────────────────────────────────────────
  const deleteEntryMutation = useMutation({
    mutationFn: async (entry: TimelineEntry) => {
      if (entry.type === 'tarot' && entry.readingId != null) {
        return readingsApi.delete(entry.readingId);
      }
      const numericId = parseInt(entry.id.split('-').slice(1).join('-'), 10);
      if (entry.type === 'emotion') {
        return journalApi.delete(numericId);
      }
      return gratitudeApi.delete(numericId);
    },
    onMutate: async (entry: TimelineEntry) => {
      await queryClient.cancelQueries({ queryKey: ['profileDashboard'] });
      const previous = queryClient.getQueryData<DashboardData>(['profileDashboard']);
      queryClient.setQueryData<DashboardData>(['profileDashboard'], (current) => {
        if (!current) return current;
        const filtered = current.timeline.filter((e) => e.id !== entry.id);
        const stats = { ...current.stats };
        if (entry.type === 'emotion') stats.emotion = Math.max(0, stats.emotion - 1);
        else if (entry.type === 'tarot') stats.tarot = Math.max(0, stats.tarot - 1);
        else if (entry.type === 'gratitude') stats.gratitude = Math.max(0, stats.gratitude - 1);
        stats.total = stats.emotion + stats.tarot + stats.gratitude;
        return { timeline: filtered, stats };
      });
      return { previous };
    },
    onError: (_error, _entry, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['profileDashboard'], context.previous);
      }
      Alert.alert(t('common.error'), t('profile.dashboard.timeline.deleteError'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['profileDashboard'] });
    },
  });

  const handleDeleteTimelineEntry = (entry: TimelineEntry) => {
    if (deleteEntryMutation.isPending) return;
    Alert.alert(
      t('profile.dashboard.timeline.deleteConfirmTitle'),
      t('profile.dashboard.timeline.deleteConfirmMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => deleteEntryMutation.mutate(entry),
        },
      ],
    );
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const groupedTimelineCache = useMemo<TimelineCache>(() => {
    const now = Date.now();
    const byRange: Record<TimelineRange, TimelineEntry[]> = {
      '7d': dashboard.timeline.filter((e) => new Date(e.timestamp).getTime() >= getRangeCutoff('7d', now)),
      '30d': dashboard.timeline.filter((e) => new Date(e.timestamp).getTime() >= getRangeCutoff('30d', now)),
      all: dashboard.timeline,
    };
    const types: TimelineTypeFilter[] = ['all', 'emotion', 'tarot', 'gratitude'];
    return TIMELINE_RANGE_OPTIONS.reduce((acc, range) => {
      const source = byRange[range];
      acc[range] = types.reduce((typedAcc, typeKey) => {
        const entries = typeKey === 'all' ? source : source.filter((e) => e.type === typeKey);
        typedAcc[typeKey] = groupTimelineByDate(entries);
        return typedAcc;
      }, {} as Record<TimelineTypeFilter, TimelineGroup[]>);
      return acc;
    }, {} as TimelineCache);
  }, [dashboard.timeline]);

  const timelineTypeKey: TimelineTypeFilter = selectedTimelineType ?? 'all';
  const groupedTimeline = groupedTimelineCache[selectedTimelineRange][timelineTypeKey];

  const olderHiddenEntries = useMemo(() => {
    if (selectedTimelineRange === 'all') return 0;
    const allCount = groupedTimelineCache.all[timelineTypeKey].reduce((sum, g) => sum + g.entries.length, 0);
    const visibleCount = groupedTimeline.reduce((sum, g) => sum + g.entries.length, 0);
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
    const uniqueDates = new Set(dashboard.timeline.map((e) => e.dateKey)).size;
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

  const achievementProgress = useMemo(() => {
    const uniqueDates = new Set(dashboard.timeline.map((e) => e.dateKey)).size;
    const { emotion, tarot, gratitude, total } = dashboard.stats;
    return {
      first_journal: { current: emotion, target: 1 },
      streak_7: { current: emotion, target: 7 },
      streak_30: { current: emotion, target: 30 },
      streak_100: { current: emotion, target: 100 },
      emotion_explorer: { current: emotion, target: 50 },
      first_tarot: { current: tarot, target: 1 },
      tarot_50: { current: tarot, target: 50 },
      gratitude_master: { current: gratitude, target: 50 },
      gratitude_100: { current: gratitude, target: 100 },
      week_warrior: { current: uniqueDates, target: 5 },
      emotions_all: {
        current: (emotion >= 10 ? 1 : 0) + (tarot >= 1 ? 1 : 0) + (gratitude >= 1 ? 1 : 0),
        target: 3,
      },
      mindful_soul: { current: total, target: 100 },
    } as Record<AchievementType, { current: number; target: number }>;
  }, [dashboard]);

  const uniqueActiveDays = useMemo(
    () => new Set(dashboard.timeline.map((e) => e.dateKey)).size,
    [dashboard.timeline],
  );
  const currentStreak = useMemo(
    () => getCurrentStreak(dashboard.timeline.map((e) => e.dateKey)),
    [dashboard.timeline],
  );
  const achievementsUnlocked = useMemo(
    () => ACHIEVEMENTS.filter((a) => achievements[a.type]).length,
    [achievements],
  );

  // ── Theme tokens ───────────────────────────────────────────────────────────
  const ui = useMemo(() => ({
    avatarBg: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
    avatarBorder: isDark ? colors.accent + '55' : colors.accent + '66',
    streakText: isDark ? '#FF8A8A' : '#D94F4F',
    tabBarBg: isDark ? 'rgba(255,255,255,0.10)' : '#E9DFD2',
    tabActiveBg: isDark ? 'rgba(255,255,255,0.18)' : '#FFFFFF',
    tabActiveText: isDark ? colors.textPrimary : '#4A4A4A',
    tabInactiveText: colors.textMuted,
    statGradientEmotionA: isDark ? 'rgba(40,26,40,0.92)' : '#F9F5FF',
    statGradientEmotionB: isDark ? 'rgba(30,18,30,0.90)' : '#EFE8FF',
    statGradientTarotA: isDark ? 'rgba(20,38,50,0.92)' : '#EBF6FA',
    statGradientTarotB: isDark ? 'rgba(14,28,40,0.90)' : '#C9E5E9',
    statGradientGratitudeA: isDark ? 'rgba(50,28,26,0.92)' : '#FEF3EE',
    statGradientGratitudeB: isDark ? 'rgba(36,20,18,0.90)' : '#FFDECE',
    statGradientStreakA: isDark ? 'rgba(60,36,20,0.92)' : '#FFF7ED',
    statGradientStreakB: isDark ? 'rgba(44,26,12,0.90)' : '#FFE4C4',
    statGradientTotalA: isDark ? 'rgba(20,36,20,0.92)' : '#EDFAF5',
    statGradientTotalB: isDark ? 'rgba(14,28,14,0.90)' : '#C3E9D8',
    statTextPrimary: isDark ? colors.textPrimary : '#2D2438',
    statTextSecondary: isDark ? colors.textMuted : '#7A6A8A',
    achievementLockedGradA: isDark ? '#3A3A3A' : '#F3F3F3',
    achievementLockedGradB: isDark ? '#2E2E2E' : '#EBEBEB',
    achievementLabel: isDark ? colors.textSecondary : '#4A4A4A',
    achievementLabelLocked: isDark ? '#555' : '#A3A3A3',
    timelineCardEmotion: isDark ? 'rgba(80,50,90,0.35)' : '#F4EFEA',
    timelineCardTarot: isDark ? 'rgba(30,60,80,0.35)' : '#DDECEF',
    timelineCardGratitude: isDark ? 'rgba(80,40,30,0.35)' : '#FCEEE5',
    timelineSummary: isDark ? colors.textPrimary : '#4A4A4A',
    timelineMeta: isDark ? colors.textMuted : '#7A7A7A',
    rangeBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.7)',
    rangeBorder: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(200,190,215,0.4)',
    rangeActiveBg: isDark ? 'rgba(139,122,168,0.30)' : 'rgba(139,122,168,0.15)',
    rangeActiveBorder: isDark ? colors.accent : '#8B7AA8',
    rangeActiveText: isDark ? colors.accent : '#5D447B',
    clearFilter: isDark ? colors.accent : '#8B7AA8',
    chipBg: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)',
    chipBorder: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(200,190,215,0.35)',
    dateDotBg: isDark ? colors.surfaceStrong : '#FFFFFF',
    dateDotBorder: isDark ? 'rgba(255,255,255,0.15)' : '#E0D9D0',
    guideCardBg: isDark ? '#1E1E28' : '#FFFFFF',
    guideCardBorder: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(230,223,239,0.5)',
  }), [colors, isDark]);

  const initials = getInitials(user?.name, user?.email);
  const displayName = user?.name || user?.email?.split('@')[0];
  const avatarUrl = user?.avatar_url ?? null;
  const isEmailUser = user?.auth_provider === 'email' || !user?.auth_provider;

  // Build full URL for /uploads/... paths (relative to API base)
  const resolvedAvatarUrl = useMemo(() => {
    if (!avatarUrl) return null;
    if (avatarUrl.startsWith('http')) return avatarUrl;
    return `${API_BASE_URL}${avatarUrl}`;
  }, [avatarUrl]);

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [lightboxVisible, setLightboxVisible] = useState(false);

  const showAvatarPicker = useCallback(() => {
    Alert.alert(
      t('profile.avatar.changeTitle'),
      t('profile.avatar.changeMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('profile.avatar.fromLibrary'),
          onPress: async () => {
            try {
              const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
              if (status !== 'granted') {
                Alert.alert(t('profile.avatar.permissionDenied'));
                return;
              }
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
              });
              if (!result.canceled && result.assets[0]) {
                setIsUploadingAvatar(true);
                try {
                  await uploadAvatar(result.assets[0].uri, result.assets[0].mimeType ?? 'image/jpeg');
                } finally {
                  setIsUploadingAvatar(false);
                }
              }
            } catch {
              Alert.alert(t('common.error'), t('profile.avatar.uploadFailed'));
            }
          },
        },
        {
          text: t('profile.avatar.fromCamera'),
          onPress: async () => {
            try {
              const { status } = await ImagePicker.requestCameraPermissionsAsync();
              if (status !== 'granted') {
                Alert.alert(t('profile.avatar.permissionDenied'));
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
              });
              if (!result.canceled && result.assets[0]) {
                setIsUploadingAvatar(true);
                try {
                  await uploadAvatar(result.assets[0].uri, result.assets[0].mimeType ?? 'image/jpeg');
                } finally {
                  setIsUploadingAvatar(false);
                }
              }
            } catch {
              Alert.alert(t('common.error'), t('profile.avatar.uploadFailed'));
            }
          },
        },
      ],
    );
  }, [t, uploadAvatar]);

  const handleAvatarPress = useCallback(() => {
    if (resolvedAvatarUrl) {
      setLightboxVisible(true);
    } else if (isEmailUser) {
      showAvatarPicker();
    }
  }, [resolvedAvatarUrl, isEmailUser, showAvatarPicker]);

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={[s.safeArea, { backgroundColor: colors.bg }]}>
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── Header strip ─────────────────────────────────────────────── */}
        <Animated.View style={[s.headerStrip, fadeRise(heroAnim)]}>
          {/* Avatar */}
          <TouchableOpacity
            onPress={handleAvatarPress}
            activeOpacity={resolvedAvatarUrl || isEmailUser ? 0.75 : 1}
            accessibilityLabel={t('profile.viewPhotoTitle')}
            style={s.avatarWrapper}
          >
            <View style={[s.avatarCircle, { backgroundColor: ui.avatarBg, borderColor: ui.avatarBorder }]}>
              {resolvedAvatarUrl ? (
                <Image
                  source={{ uri: resolvedAvatarUrl }}
                  style={s.avatarImage}
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <LoraText weight="600" style={[s.avatarInitial, { color: colors.accent }]}>
                  {initials}
                </LoraText>
              )}
              {isUploadingAvatar ? (
                <View style={s.avatarUploadOverlay}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                </View>
              ) : null}
            </View>
            {isEmailUser ? (
              <View style={[s.avatarCameraBtn, { backgroundColor: colors.accent }]}>
                <Camera size={11} color="#FFFFFF" strokeWidth={2} />
              </View>
            ) : null}
          </TouchableOpacity>

          {/* Name + streak */}
          <View style={s.headerText}>
            <LoraText weight="600" style={[s.headerName, { color: colors.textPrimary }]}>
              {displayName}
            </LoraText>
            {currentStreak > 0 ? (
              <Text style={[s.headerStreak, { color: ui.streakText }]}>
                🔥 {t('profile.dashboard.statistics.dayStreak', { count: currentStreak })}
              </Text>
            ) : (
              <Text style={[s.headerEmail, { color: colors.textMuted }]} numberOfLines={1}>
                {user?.email}
              </Text>
            )}
          </View>

          {/* Settings button */}
          <TouchableOpacity
            style={[s.settingsBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.05)' }]}
            onPress={() => router.push('/settings')}

            accessibilityLabel={t('profile.settings')}
            hitSlop={12}
            activeOpacity={0.8}
          >
            <Settings size={18} color={colors.accent} strokeWidth={1.8} />
          </TouchableOpacity>
        </Animated.View>

        {/* ─── 3-col stat cards ─────────────────────────────────────────── */}
        <Animated.View style={[s.statRow, fadeRise(statsAnim)]}>
          {([
            { key: 'emotion', emoji: '💭', count: dashboard.stats.emotion, label: t('profile.dashboard.statistics.emotionJournal'), gradA: ui.statGradientEmotionA, gradB: ui.statGradientEmotionB, type: 'emotion' as const },
            { key: 'gratitude', emoji: '🌸', count: dashboard.stats.gratitude, label: t('profile.dashboard.statistics.gratitudeNotes'), gradA: ui.statGradientGratitudeA, gradB: ui.statGradientGratitudeB, type: 'gratitude' as const },
            { key: 'tarot', emoji: '🔮', count: dashboard.stats.tarot, label: t('profile.dashboard.statistics.tarotReadings'), gradA: ui.statGradientTarotA, gradB: ui.statGradientTarotB, type: 'tarot' as const },
          ] as const).map((item) => {
            const isActive = selectedTimelineType === item.type;
            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.86}
                style={[s.statCard, isActive && { borderColor: colors.accent, borderWidth: 1.5 }]}
                onPress={() => {
                  setSelectedTimelineType(isActive ? null : item.type);
                  setSelectedTab('timeline');
                }}
              >
                <LinearGradient colors={[item.gradA, item.gradB]} style={s.statCardInner}>
                  <Text style={s.statCardEmoji}>{item.emoji}</Text>
                  <LoraText weight="600" style={[s.statCardCount, { color: ui.statTextPrimary }]}>
                    {item.count}
                  </LoraText>
                  <Text numberOfLines={2} style={[s.statCardLabel, { color: ui.statTextSecondary }]}>
                    {item.label}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </Animated.View>

        {/* ─── Tab bar ──────────────────────────────────────────────────── */}
        <Animated.View style={[s.tabBarWrap, fadeRise(contentAnim)]}>
          <View style={[s.tabBar, { backgroundColor: ui.tabBarBg }]}>
            {(['timeline', 'insights'] as const).map((tab) => {
              const isActive = selectedTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[s.tabItem, isActive && [s.tabItemActive, { backgroundColor: ui.tabActiveBg }]]}
                  onPress={() => setSelectedTab(tab)}
                  activeOpacity={0.85}
                >
                  <Text style={[s.tabText, { color: isActive ? ui.tabActiveText : ui.tabInactiveText }]}>
                    {t(tab === 'timeline' ? 'profile.dashboard.tabs.timeline' : 'profile.dashboard.tabs.insights')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* ─── Timeline tab ─────────────────────────────────────────────── */}
        {selectedTab === 'timeline' ? (
          <Animated.View style={[s.tabContent, fadeRise(contentAnim)]}>
            {/* Range filter */}
            <View style={s.rangeRow}>
              {TIMELINE_RANGE_OPTIONS.map((range) => {
                const isActive = selectedTimelineRange === range;
                return (
                  <TouchableOpacity
                    key={range}
                    activeOpacity={0.85}
                    style={[
                      s.rangeChip,
                      { backgroundColor: ui.rangeBg, borderColor: ui.rangeBorder },
                      isActive ? { backgroundColor: ui.rangeActiveBg, borderColor: ui.rangeActiveBorder } : undefined,
                    ]}
                    onPress={() => setSelectedTimelineRange(range)}
                  >
                    <Text style={[s.rangeChipText, { color: isActive ? ui.rangeActiveText : ui.statTextSecondary }]}>
                      {t(`profile.dashboard.timeline.ranges.${range}`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Loading */}
            {dashboardQuery.isLoading ? (
              <View style={s.stateWrap}>
                <ActivityIndicator size="small" color={colors.textMuted} />
                <Text style={[s.stateText, { color: colors.textMuted }]}>
                  {t('profile.dashboard.timeline.loading')}
                </Text>
              </View>
            ) : null}

            {/* Hidden older entries hint */}
            {olderHiddenEntries > 0 ? (
              <Text style={[s.hiddenHint, { color: colors.textMuted }]}>
                {t('profile.dashboard.timeline.hiddenOlder', { count: olderHiddenEntries })}
              </Text>
            ) : null}

            {/* Empty state */}
            {!dashboardQuery.isLoading && groupedTimeline.length === 0 ? (
              <View style={[s.stateWrap, { backgroundColor: ui.chipBg, borderColor: ui.chipBorder, borderWidth: 1 }]}>
                <Text style={[s.stateText, { color: colors.textMuted }]}>
                  {t('profile.dashboard.timeline.empty')}
                </Text>
              </View>
            ) : null}

            {/* Timeline entries */}
            {visibleGroupedTimeline.length > 0 ? (
              <View style={s.timelineList}>
                {visibleGroupedTimeline.map((group) => {
                  const today = toDateKey(new Date().toISOString());
                  const yesterday = toDateKey(new Date(Date.now() - 86400000).toISOString());
                  const isToday = group.dateKey === today;
                  const isYesterday = group.dateKey === yesterday;
                  const dateLabel = isToday
                    ? t('profile.dashboard.timeline.today')
                    : isYesterday
                      ? t('profile.dashboard.timeline.yesterday')
                      : new Date(group.dateKey).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' });

                  return (
                    <View key={group.dateKey} style={s.dateGroup}>
                      <View style={s.dateRow}>
                        <View style={[
                          s.dateCircle,
                          {
                            backgroundColor: isToday ? '#FBE7D5' : (isDark ? colors.surfaceStrong : '#FFFFFF'),
                            borderColor: isToday ? '#747474' : (isDark ? 'rgba(255,255,255,0.15)' : '#E0D9D0'),
                          },
                        ]}>
                          <Calendar size={15} color={isToday ? '#747474' : colors.textMuted} strokeWidth={2} />
                        </View>
                        <Text style={[s.dateLabel, { color: isToday ? colors.textPrimary : colors.textSecondary }]}>
                          {dateLabel}
                        </Text>
                      </View>

                      <View style={s.dateEntries}>
                        {group.entries.map((entry) => {
                          const bgColor = entry.type === 'emotion'
                            ? ui.timelineCardEmotion
                            : entry.type === 'tarot'
                              ? ui.timelineCardTarot
                              : ui.timelineCardGratitude;
                          const isOpening = openingTarotEntryId === entry.id;
                          return (
                            <TouchableOpacity
                              key={entry.id}
                              activeOpacity={0.8}
                              onPress={entry.type === 'tarot' ? () => handleOpenTarotEntry(entry) : undefined}
                              onLongPress={() => handleDeleteTimelineEntry(entry)}
                              delayLongPress={500}
                              style={[s.timelineCard, { backgroundColor: bgColor }]}
                              accessibilityLabel={entry.summary}
                              accessibilityHint={t('profile.dashboard.timeline.deleteEntry')}
                            >
                              <View style={s.timelineCardInner}>
                                <View style={s.timelineCardLeft}>
                                  {isOpening ? (
                                    <ActivityIndicator size="small" color={colors.textMuted} style={{ width: 28 }} />
                                  ) : (
                                    <Text style={s.timelineEmoji}>{entry.emoji}</Text>
                                  )}
                                  <View style={s.timelineContent}>
                                    <Text numberOfLines={2} style={[s.timelineSummary, { color: ui.timelineSummary }]}>
                                      {entry.summary}
                                    </Text>
                                    <Text style={[s.timelineMeta, { color: ui.timelineMeta }]}>
                                      {formatTime(entry.timestamp, locale)}
                                      {entry.type === 'tarot' && entry.card_count
                                        ? `  ·  ${t('profile.dashboard.timeline.cardCount', { count: entry.card_count })}`
                                        : null}
                                    </Text>
                                  </View>
                                </View>
                                {entry.type === 'tarot' ? (
                                  <ChevronRight size={15} color={colors.textMuted} strokeWidth={1.8} />
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}

                <View style={s.pagerRow}>
                  {hasMoreTimelineGroups ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[s.pagerBtn, { borderColor: ui.chipBorder, backgroundColor: ui.chipBg }]}
                      onPress={() => setTimelineVisibleGroups((p) => p + TIMELINE_GROUP_BATCH)}
                    >
                      <Text style={[s.pagerText, { color: ui.clearFilter }]}>
                        {t('profile.dashboard.timeline.showOlder')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  {canCollapseTimeline ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      style={[s.pagerBtn, { borderColor: ui.chipBorder, backgroundColor: ui.chipBg }]}
                      onPress={() => setTimelineVisibleGroups(TIMELINE_GROUP_BATCH)}
                    >
                      <Text style={[s.pagerText, { color: ui.clearFilter }]}>
                        {t('profile.dashboard.timeline.showLess')}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ) : null}
          </Animated.View>
        ) : null}

        {/* ─── Insights tab ─────────────────────────────────────────────── */}
        {selectedTab === 'insights' ? (
          <Animated.View style={[s.tabContent, fadeRise(contentAnim)]}>
            {/* 2×2 Activity summary — data NOT duplicated from top stat cards */}
            <View style={s.insightStatsGrid}>
              {([
                { emoji: '🔥', gradA: ui.statGradientStreakA, gradB: ui.statGradientStreakB, value: String(currentStreak), label: t('profile.dashboard.statistics.currentStreak') },
                { emoji: '📅', gradA: ui.statGradientTarotA, gradB: ui.statGradientTarotB, value: String(uniqueActiveDays), label: t('profile.dashboard.statistics.activeDays') },
                { emoji: '✨', gradA: ui.statGradientTotalA, gradB: ui.statGradientTotalB, value: String(dashboard.stats.total), label: t('profile.dashboard.statistics.total') },
                { emoji: '🏆', gradA: ui.statGradientEmotionA, gradB: ui.statGradientEmotionB, value: `${achievementsUnlocked}/${ACHIEVEMENTS.length}`, label: t('profile.dashboard.achievements.title') },
              ] as const).map((item, idx) => (
                <View key={idx} style={s.insightStatCell}>
                  <LinearGradient colors={[item.gradA, item.gradB]} style={s.insightStatInner}>
                    <Text style={s.statCardEmoji}>{item.emoji}</Text>
                    <LoraText weight="600" style={[s.insightStatCount, { color: ui.statTextPrimary }]}>
                      {item.value}
                    </LoraText>
                    <Text style={[s.insightStatLabel, { color: ui.statTextSecondary }]}>
                      {item.label}
                    </Text>
                  </LinearGradient>
                </View>
              ))}
            </View>

            {/* Achievements */}
            <View style={s.sectionHeaderRow}>
              <View style={[s.sectionAccent, { backgroundColor: '#E6A040' }]} />
              <Text style={[s.sectionLabelLg, { color: colors.textPrimary }]}>
                {`🏆 ${t('profile.dashboard.achievements.title')}`}
              </Text>
            </View>
            <View style={s.achievementGrid}>
              {ACHIEVEMENTS.map((item) => {
                const unlocked = achievements[item.type];
                return (
                  <TouchableOpacity
                    key={item.type}
                    activeOpacity={0.86}
                    style={s.achievementItem}
                    onPress={() => setSelectedAchievementGuide(item.type)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('profile.dashboard.achievements.viewGuide')}: ${t(`profile.dashboard.achievements.items.${item.type}`)}`}
                  >
                    <LinearGradient
                      colors={unlocked ? item.background : [ui.achievementLockedGradA, ui.achievementLockedGradB]}
                      style={[s.achievementCircle, !unlocked && s.achievementCircleLocked]}
                    >
                      <Text style={s.achievementEmoji}>{unlocked ? item.emoji : '🔒'}</Text>
                      {unlocked ? (
                        <View style={[s.achievementDot, { backgroundColor: item.color }]} />
                      ) : null}
                    </LinearGradient>
                    <Text
                      numberOfLines={2}
                      style={[
                        s.achievementLabel,
                        { color: unlocked ? ui.achievementLabel : ui.achievementLabelLocked },
                      ]}
                    >
                      {t(`profile.dashboard.achievements.items.${item.type}`)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      {/* ─── Achievement detail bottom sheet ─────────────────────────────── */}
      <Modal
        visible={Boolean(selectedAchievementGuide)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedAchievementGuide(null)}
      >
        <TouchableOpacity
          style={s.guideBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedAchievementGuide(null)}
        >
          <TouchableOpacity activeOpacity={1} style={[s.guideCard, { backgroundColor: ui.guideCardBg }]} onPress={() => { }}>
            {/* Drag handle */}
            <View style={[s.guideDragHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)' }]} />

            {selectedAchievementGuide ? (() => {
              const meta = ACHIEVEMENTS.find((a) => a.type === selectedAchievementGuide)!;
              const unlocked = achievements[selectedAchievementGuide];
              const prog = achievementProgress[selectedAchievementGuide];
              const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));

              return (
                <>
                  {/* Gradient banner */}
                  <LinearGradient
                    colors={unlocked ? meta.background : (isDark ? ['#2A2A2A', '#1E1E1E'] : ['#EFEFEF', '#E2E2E2'])}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.guideBanner}
                  >
                    <Text style={s.guideBannerEmoji}>{unlocked ? meta.emoji : '🔒'}</Text>
                    <View style={[s.guideBadge, {
                      backgroundColor: unlocked ? meta.color + '28' : (isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)'),
                      borderColor: unlocked ? meta.color + '55' : (isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'),
                    }]}>
                      <Text style={[s.guideBadgeText, { color: unlocked ? meta.color : (isDark ? '#888' : '#999') }]}>
                        {unlocked
                          ? t('profile.dashboard.achievements.status.unlocked')
                          : t('profile.dashboard.achievements.status.locked')}
                      </Text>
                    </View>
                  </LinearGradient>

                  {/* Body */}
                  <View style={s.guideBody}>
                    <LoraText weight="600" style={[s.guideAchievementName, { color: ui.timelineSummary }]}>
                      {t(`profile.dashboard.achievements.items.${selectedAchievementGuide}`)}
                    </LoraText>

                    {/* Progress bar — show when locked */}
                    {!unlocked ? (
                      <View style={s.guideProgressWrap}>
                        <View style={[s.guideProgressTrack, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)' }]}>
                          <View
                            style={[s.guideProgressFill, {
                              width: `${pct}%` as any,
                              backgroundColor: meta.color,
                            }]}
                          />
                        </View>
                        <Text style={[s.guideProgressLabel, { color: ui.timelineMeta }]}>
                          {t('profile.dashboard.achievements.progress', {
                            current: Math.min(prog.current, prog.target),
                            target: prog.target,
                          })}
                        </Text>
                      </View>
                    ) : null}

                    {/* Instruction */}
                    <Text style={[s.guideInstruction, { color: ui.timelineMeta }]}>
                      {t(`profile.dashboard.achievements.instructions.${selectedAchievementGuide}`)}
                    </Text>

                    {/* Celebration for unlocked */}
                    {unlocked ? (
                      <View style={[s.guideCelebration, { backgroundColor: meta.color + '14', borderColor: meta.color + '30' }]}>
                        <Text style={[s.guideCelebrationText, { color: meta.color }]}>
                          {t('profile.dashboard.achievements.keepGoing')}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Close button */}
                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={[s.guideCloseBtn, {
                      backgroundColor: unlocked ? meta.color : (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)'),
                    }]}
                    onPress={() => setSelectedAchievementGuide(null)}
                  >
                    <Text style={[s.guideCloseBtnText, {
                      color: unlocked ? '#FFFFFF' : (isDark ? colors.textPrimary : '#333'),
                    }]}>
                      {t('common.close')}
                    </Text>
                  </TouchableOpacity>
                </>
              );
            })() : null}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* ─── Avatar Lightbox ───────────────────────────────────────── */}
      <Modal
        visible={lightboxVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLightboxVisible(false)}
      >
        <Pressable
          style={s.lightboxOverlay}
          onPress={() => setLightboxVisible(false)}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        >
          <Pressable onPress={(e) => e.stopPropagation()} style={s.lightboxContent}>
            {resolvedAvatarUrl ? (
              <Image
                source={{ uri: resolvedAvatarUrl }}
                style={s.lightboxImage}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            ) : null}
            {!isEmailUser ? (
              <View style={s.lightboxBadge}>
                <Text style={s.lightboxBadgeText}>{t('profile.editProfilePhotoSyncedGoogle')}</Text>
              </View>
            ) : null}
            {isEmailUser ? (
              <TouchableOpacity
                style={s.lightboxChangeBtn}
                activeOpacity={0.85}
                onPress={() => { setLightboxVisible(false); showAvatarPicker(); }}
              >
                <Camera size={15} color="#FFFFFF" strokeWidth={2} />
                <Text style={s.lightboxChangeBtnText}>{t('profile.avatar.changeTitle')}</Text>
              </TouchableOpacity>
            ) : null}
          </Pressable>

          {/* Close button */}
          <TouchableOpacity
            style={s.lightboxClose}
            onPress={() => setLightboxVisible(false)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <X size={22} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </Pressable>
      </Modal>

      <AdBanner insideTabBar />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  // Root
  safeArea: {
    flex: 1,
  },

  // Layout
  scroll: {
    paddingBottom: 104,
    paddingTop: 8,
    gap: 16,
  },

  // Header strip
  headerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  avatarWrapper: {
    position: 'relative',
    flexShrink: 0,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  avatarUploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 23,
  },
  avatarCameraBtn: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  avatarInitial: {
    fontSize: 20,
    lineHeight: 24,
  },

  // ── Lightbox ─────────────────────────────────────────────────────────
  lightboxOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxContent: {
    alignItems: 'center',
    gap: 16,
  },
  lightboxImage: {
    width: Dimensions.get('window').width * 0.78,
    height: Dimensions.get('window').width * 0.78,
    borderRadius: Dimensions.get('window').width * 0.39,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  lightboxBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  lightboxBadgeText: {
    color: 'rgba(255,255,255,0.80)',
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  lightboxChangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  lightboxChangeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  lightboxClose: {
    position: 'absolute',
    top: 56,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
    gap: 2,
    alignItems: 'center',
  },
  headerName: {
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
  },
  headerStreak: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  headerEmail: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  // 3-col stat cards
  statRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statCardInner: {
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 3,
    minHeight: 90,
    justifyContent: 'center',
  },
  statCardEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },
  statCardCount: {
    fontSize: 26,
    lineHeight: 30,
  },
  statCardLabel: {
    fontSize: 10,
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.2,
  },

  // Tab bar
  tabBarWrap: {
    paddingHorizontal: 20,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },

  // Tab content wrapper
  tabContent: {
    paddingHorizontal: 20,
    gap: 12,
  },

  // Section headers (used in Insights tab)
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionAccent: {
    width: 4,
    height: 20,
    borderRadius: 3,
  },
  sectionLabelLg: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.1,
  },

  // Insights tab — 2×2 stats grid
  insightStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  insightStatCell: {
    width: '48%' as any,
    borderRadius: 18,
    overflow: 'hidden',
  },
  insightStatInner: {
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 4,
  },
  insightStatCount: {
    fontSize: 30,
    lineHeight: 36,
  },
  insightStatLabel: {
    fontSize: 11,
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.2,
  },


  // Achievements grid
  achievementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  achievementItem: {
    width: '30%' as any,
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  achievementCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  achievementCircleLocked: {
    borderColor: 'rgba(200,200,200,0.3)',
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  achievementLabel: {
    fontSize: 10,
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_500Medium',
    lineHeight: 14,
  },

  // Timeline
  typeFilterRow: {
    gap: 8,
    paddingRight: 20,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    minHeight: 34,
  },
  typeChipEmoji: {
    fontSize: 13,
  },
  typeChipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  rangeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rangeChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  rangeChipText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  timelineList: {
    gap: 14,
  },
  dateGroup: {
    gap: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  dateEntries: {
    marginLeft: 48,
    gap: 8,
  },
  timelineCard: {
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 13,
  },
  timelineCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timelineCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timelineEmoji: {
    fontSize: 22,
    width: 28,
    textAlign: 'center',
  },
  timelineContent: {
    flex: 1,
    gap: 3,
  },
  timelineSummary: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_500Medium',
    lineHeight: 20,
  },
  timelineMeta: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  hiddenHint: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  stateWrap: {
    borderRadius: 14,
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 13,
    textAlign: 'center',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  pagerRow: {
    gap: 8,
  },
  pagerBtn: {
    paddingVertical: 11,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pagerText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },

  // Achievement detail bottom sheet
  guideBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  guideCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    paddingBottom: 32,
  },
  guideDragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  guideBanner: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 22,
    gap: 10,
  },
  guideBannerEmoji: {
    fontSize: 52,
    lineHeight: 60,
  },
  guideBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 14,
  },
  guideBadgeText: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.3,
  },
  guideBody: {
    paddingHorizontal: 22,
    paddingTop: 18,
    gap: 12,
  },
  guideAchievementName: {
    fontSize: 20,
    lineHeight: 26,
  },
  guideProgressWrap: {
    gap: 6,
  },
  guideProgressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  guideProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  guideProgressLabel: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    textAlign: 'right',
  },
  guideInstruction: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  guideCelebration: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  guideCelebrationText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    lineHeight: 18,
  },
  guideCloseBtn: {
    marginHorizontal: 22,
    marginTop: 18,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideCloseBtnText: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
});
