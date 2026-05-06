import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';

import { useTheme } from '../../constants/ThemeContext';
import { intelligenceApi, WeeklySynthesisData, TopEmotion } from '../../services/api';

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function WeeklySynthesisScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const isVi = i18n.language.startsWith('vi');

  const { data, isLoading, isError } = useQuery<WeeklySynthesisData>({
    queryKey: ['intelligence', 'weekly-synthesis'],
    queryFn: intelligenceApi.getWeeklySynthesis,
    staleTime: 3_600_000,
    retry: 1,
  });

  const styles = makeStyles(colors, insets.top);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>{t('weeklySynthesis.loading')}</Text>
      </View>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <Text style={styles.title}>{t('weeklySynthesis.title')}</Text>
          <View style={styles.backButton} />
        </View>
        <View style={[styles.centered, { flex: 1 }]}>
          <View style={styles.card}>
            <Text style={styles.errorText}>{t('weeklySynthesis.error')}</Text>
          </View>
        </View>
      </View>
    );
  }

  // ── Empty ──────────────────────────────────────────────────────────────────
  if (!data) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <Text style={styles.title}>{t('weeklySynthesis.title')}</Text>
          <View style={styles.backButton} />
        </View>
        <View style={[styles.centered, { flex: 1 }]}>
          <View style={styles.card}>
            <Text style={styles.emptyText}>{t('weeklySynthesis.empty')}</Text>
          </View>
        </View>
      </View>
    );
  }

  const narrative = isVi ? data.content_vi : data.content_en;
  const suggestions = isVi ? data.action_suggestions_vi : data.action_suggestions_en;

  // ── Main content ───────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={8}>
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        <Text style={styles.title}>{t('weeklySynthesis.title')}</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date range */}
        <Text style={styles.dateRange}>
          {formatDateShort(data.week_start)} — {formatDateShort(data.week_end)}
        </Text>

        {/* Top emotions */}
        {data.top_emotions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('weeklySynthesis.topEmotions')}</Text>
            <View style={styles.chipsRow}>
              {data.top_emotions.map((item: TopEmotion) => (
                <View key={item.emotion} style={styles.chip}>
                  <Text style={styles.chipText}>
                    {item.emotion}
                    {item.count > 1 ? ` ×${item.count}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Narrative */}
        {narrative ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('weeklySynthesis.narrative')}</Text>
            <View style={styles.card}>
              <Text style={styles.narrativeText}>{narrative}</Text>
            </View>
          </View>
        ) : null}

        {/* Action suggestions */}
        {suggestions && suggestions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t('weeklySynthesis.suggestions')}</Text>
            <View style={styles.card}>
              {suggestions.map((item: string, index: number) => (
                <View key={index} style={styles.suggestionRow}>
                  <Text style={styles.suggestionNumber}>{index + 1}.</Text>
                  <Text style={styles.suggestionText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: insets.bottom + 24 }} />
      </ScrollView>
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof import('../../constants/ThemeContext').useTheme>['colors'], topInset: number) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bg,
      paddingTop: topInset,
    },
    centered: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    backButton: {
      width: 36,
      alignItems: 'center',
    },
    backIcon: {
      fontSize: 28,
      color: colors.accent,
      lineHeight: 32,
    },
    title: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.accent,
      flex: 1,
      textAlign: 'center',
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    dateRange: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginBottom: 20,
    },
    section: {
      marginBottom: 20,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 8,
    },
    chipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      backgroundColor: colors.accentSubtle,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    chipText: {
      fontSize: 13,
      color: colors.accent,
      fontWeight: '500',
    },
    card: {
      backgroundColor: colors.cardBg,
      borderRadius: 12,
      padding: 16,
    },
    narrativeText: {
      fontSize: 15,
      color: colors.textPrimary,
      lineHeight: 24,
    },
    suggestionRow: {
      flexDirection: 'row',
      marginBottom: 12,
    },
    suggestionNumber: {
      fontSize: 15,
      color: colors.accent,
      fontWeight: '600',
      width: 24,
      lineHeight: 22,
    },
    suggestionText: {
      fontSize: 15,
      color: colors.textPrimary,
      lineHeight: 22,
      flex: 1,
    },
    loadingText: {
      marginTop: 12,
      fontSize: 14,
      color: colors.textMuted,
    },
    errorText: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 22,
    },
    emptyText: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      lineHeight: 22,
    },
  });
}
