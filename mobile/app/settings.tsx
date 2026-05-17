import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Animated,
  Pressable,
  Switch,
  Platform,
  Linking,
  TextInput,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  FlatList,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Globe, Palette, Bell, MessageSquare, Shield, LogOut, ChevronRight, Clock, Moon, Trash2, UserCircle2 } from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientScreen } from '../components/GradientScreen';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppearanceSheet } from '../components/AppearanceSheet';
import { FeedbackModal } from '../components/FeedbackModal';
import { useTheme } from '../constants/ThemeContext';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { notificationsApi, userSettingsApi } from '../services/api';
import { analytics } from '../services/analytics';
import { getStableDeviceId } from '../utils/deviceId';
import type { SupportedLanguage } from '../i18n';

type ThemePalette = ReturnType<typeof useTheme>['colors'];

function SettingsRow({
  icon: Icon,
  iconBg,
  iconColor,
  label,
  description,
  value,
  themeColors,
  isDark,
  onPress,
  destructive,
  showToggle,
  toggleValue,
  isLast,
}: {
  icon: any;
  iconBg?: string;
  iconColor?: string;
  label: string;
  description?: string;
  value?: string;
  themeColors: ThemePalette;
  isDark: boolean;
  onPress?: () => void;
  destructive?: boolean;
  showToggle?: boolean;
  toggleValue?: boolean;
  isLast?: boolean;
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 60,
      bounciness: 2,
    }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 60,
      bounciness: 2,
    }).start();
  };

  const resolvedIconBg = destructive
    ? isDark
      ? 'rgba(239,68,68,0.18)'
      : 'rgba(239,68,68,0.10)'
    : iconBg ?? themeColors.accentLight;
  const resolvedIconColor = destructive ? '#EF4444' : iconColor ?? themeColors.accent;
  const labelColor = destructive ? '#EF4444' : themeColors.textPrimary;

  return (
    <>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPress={onPress}
          onPressIn={onPress ? handlePressIn : undefined}
          onPressOut={onPress ? handlePressOut : undefined}
          style={s.rowInner}
        >
          <View style={[s.iconBadge, { backgroundColor: resolvedIconBg }]}>
            <Icon size={17} color={resolvedIconColor} strokeWidth={1.9} />
          </View>
          <View style={s.rowText}>
            <Text style={[s.rowLabel, { color: labelColor }]}>{label}</Text>
            {description ? (
              <Text style={[s.rowDesc, { color: themeColors.textMuted }]}>{description}</Text>
            ) : null}
          </View>
          {showToggle ? (
            <View pointerEvents="none">
              <Switch
                value={toggleValue}
                trackColor={{
                  false: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
                  true: themeColors.accent,
                }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)'}
                style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
              />
            </View>
          ) : value != null ? (
            <Text style={[s.rowValue, { color: themeColors.textMuted }]}>{value}</Text>
          ) : onPress ? (
            <ChevronRight
              size={15}
              color={destructive ? '#EF4444' : themeColors.textMuted}
              strokeWidth={1.8}
            />
          ) : null}
        </Pressable>
      </Animated.View>
      {!isLast ? (
        <View
          style={[
            s.divider,
            {
              backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
            },
          ]}
        />
      ) : null}
    </>
  );
}

// ─── Drum-roll wheel picker (Apple Clock style) ──────────────────────────────
const WHEEL_ITEM_H = 52;
const WHEEL_VISIBLE = 5; // items visible at once; centre item = selected
const WHEEL_H = WHEEL_ITEM_H * WHEEL_VISIBLE; // 260 pt
// Smaller loops — FlatList virtualizes so the full array is never rendered at once.
const HOUR_LOOP = 10;   // 24 × 10 = 240 items
const MINUTE_LOOP = 5;  // 60 × 5  = 300 items

const hourWheelItems = Array.from({ length: 24 * HOUR_LOOP }, (_, i) =>
  String(i % 24).padStart(2, '0')
);
const minuteWheelItems = Array.from({ length: 60 * MINUTE_LOOP }, (_, i) =>
  String(i % 60).padStart(2, '0')
);

function WheelPicker({
  items,
  initialIndex,
  onSelect,
  bgColor,
  textColor,
  highlightColor,
}: {
  items: string[];
  initialIndex: number;
  onSelect: (index: number) => void;
  bgColor: string;  // solid hex e.g. '#FFFFFF'
  textColor: string;
  highlightColor: string;
}) {
  // FlatList ref — virtualizes rendering so only ~7 items exist in the view tree.
  const listRef = useRef<FlatList<string>>(null);

  useEffect(() => {
    // scrollToOffset with getItemLayout is O(1) — no layout traversal needed.
    const t = setTimeout(() => {
      listRef.current?.scrollToOffset({ offset: initialIndex * WHEEL_ITEM_H, animated: false });
    }, 80);
    return () => clearTimeout(t);
  }, []);

  const snap = (y: number) => {
    const idx = Math.round(y / WHEEL_ITEM_H);
    const clamped = Math.max(0, Math.min(idx, items.length - 1));
    listRef.current?.scrollToOffset({ offset: clamped * WHEEL_ITEM_H, animated: true });
    onSelect(clamped);
  };

  const fadeOut = bgColor + '00'; // #RRGGBB → #RRGGBBAA (transparent)

  return (
    <View style={{ width: 88, height: WHEEL_H, overflow: 'hidden' }}>
      {/* Selection highlight sits behind the text */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: WHEEL_ITEM_H * 2,
          left: 4,
          right: 4,
          height: WHEEL_ITEM_H,
          backgroundColor: highlightColor,
          borderRadius: 14,
        }}
      />
      {/* FlatList virtualizes: only renders visible items + a small buffer.
          getItemLayout makes scrollToOffset O(1) — critical for large lists. */}
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <View style={{ height: WHEEL_ITEM_H, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 26, fontFamily: 'PlusJakartaSans_700Bold', color: textColor, letterSpacing: 1 }}>
              {item}
            </Text>
          </View>
        )}
        getItemLayout={(_, index) => ({
          length: WHEEL_ITEM_H,
          // offset = top-padding + items before this one
          offset: WHEEL_ITEM_H * 2 + index * WHEEL_ITEM_H,
          index,
        })}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_H}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: WHEEL_ITEM_H * 2 }}
        onMomentumScrollEnd={(e) => snap(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => snap(e.nativeEvent.contentOffset.y)}
        nestedScrollEnabled
        windowSize={3}
        maxToRenderPerBatch={8}
      />
      {/* Top fade — overlays non-selected rows */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: WHEEL_ITEM_H * 2 + 4 }}>
        <LinearGradient colors={[bgColor, fadeOut]} style={{ flex: 1 }} />
      </View>
      {/* Bottom fade */}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: WHEEL_ITEM_H * 2 + 4 }}>
        <LinearGradient colors={[fadeOut, bgColor]} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, gradients, mode, isDark } = useTheme();
  const { logout, deleteAccount, user } = useAuthStore();
  const isLocalAccount = !user?.auth_provider || user.auth_provider === 'email';
  const { language, setLanguage } = useSettingsStore();
  const queryClient = useQueryClient();

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean | null>(null);
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [deleteAccountVisible, setDeleteAccountVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [pickerHour, setPickerHour] = useState(6);    // actual hour  0-23
  const [pickerMinute, setPickerMinute] = useState(30); // actual minute 0 | 30

  // API-backed notification settings
  const [morningTime, setMorningTime] = useState('06:30');
  const [eveningEnabled, setEveningEnabled] = useState(true);
  const [notificationsEnabledSetting, setNotificationsEnabledSetting] = useState(true);

  const settingsQuery = useQuery({
    queryKey: ['userSettings'],
    queryFn: userSettingsApi.get,
  });

  useEffect(() => {
    if (settingsQuery.data) {
      setMorningTime(settingsQuery.data.notification_morning_time ?? '06:30');
      setEveningEnabled(settingsQuery.data.evening_reminder_enabled ?? true);
      setNotificationsEnabledSetting(settingsQuery.data.notifications_enabled ?? true);
    }
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: userSettingsApi.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userSettings'] });
    },
  });

  useEffect(() => {
    Notifications.getPermissionsAsync()
      .then(({ status }) => setNotificationsEnabled(status === 'granted'))
      .catch(() => setNotificationsEnabled(null));
  }, []);

  const themeLabel =
    mode === 'light'
      ? t('profile.themeLight')
      : mode === 'dark'
        ? t('profile.themeDark')
        : t('profile.themeAuto');

  const handleLanguageToggle = () => {
    const next: SupportedLanguage = language === 'en' ? 'vi' : 'en';
    analytics.settingsLanguageChanged(language, next);
    setLanguage(next);
  };

  const handleSignOut = () => {
    Alert.alert(t('profile.signOut'), t('profile.signOutConfirm'), [
      { text: t('profile.cancel'), style: 'cancel' },
      {
        text: t('profile.signOut'),
        style: 'destructive',
        onPress: async () => {
          analytics.settingsSignedOut();
          await logout();
          router.replace('/login');
        },
      },
    ]);
  };

  const handlePrivacyPolicy = () => {
    Linking.openURL('https://healinglinh.life/privacy').catch(() => { });
  };

  const handleDeleteAccountPress = () => {
    Alert.alert(
      t('profile.deleteAccountConfirmTitle'),
      t('profile.deleteAccountConfirmMessage'),
      [
        { text: t('profile.cancel'), style: 'cancel' },
        {
          text: t('profile.deleteAccount'),
          style: 'destructive',
          onPress: () => {
            setDeletePassword('');
            setDeleteAccountVisible(true);
          },
        },
      ],
    );
  };

  const handleDeleteAccountConfirm = async () => {
    setDeleteLoading(true);
    try {
      await deleteAccount(isLocalAccount ? (deletePassword || undefined) : undefined);
      analytics.settingsAccountDeleted();
      setDeleteAccountVisible(false);
      Alert.alert('', t('profile.deleteAccountSuccess'), [
        { text: t('common.ok'), onPress: () => router.replace('/login') },
      ]);
    } catch (err: any) {
      const status = err?.response?.status;
      const detail: string = err?.response?.data?.detail ?? '';
      if (status === 401 || detail.toLowerCase().includes('incorrect')) {
        Alert.alert(t('profile.deleteAccountConfirmTitle'), t('profile.deleteAccountWrongPassword'));
      } else {
        Alert.alert(t('profile.deleteAccountConfirmTitle'), t('profile.deleteAccountError'));
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleNotificationsToggle = async () => {
    if (notificationsEnabledSetting) {
      // Turning OFF: disable backend only
      const next = false;
      analytics.settingsNotificationsToggled(next);
      setNotificationsEnabledSetting(next);
      saveMutation.mutate({ notifications_enabled: next });
      return;
    }
    // Turning ON: check/request OS permission first
    try {
      const existing = await Notifications.getPermissionsAsync();
      let finalStatus = existing.status;
      if (finalStatus !== 'granted') {
        const { status: askedStatus } = await Notifications.requestPermissionsAsync();
        finalStatus = askedStatus;
      }
      if (finalStatus !== 'granted') {
        setNotificationsEnabled(false);
        Alert.alert(
          t('profile.notificationsPromptTitle'),
          t('profile.notificationsPromptDenied'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            {
              text: t('profile.notificationsOpenSettings'),
              onPress: () => Linking.openSettings(),
            },
          ],
        );
        return;
      }
      setNotificationsEnabled(true);
      const next = true;
      analytics.settingsNotificationsToggled(next);
      setNotificationsEnabledSetting(next);
      saveMutation.mutate({ notifications_enabled: next });
      Notifications.getDevicePushTokenAsync()
        .then(async (tokenData) => {
          const deviceId = await getStableDeviceId();
          return notificationsApi.registerToken({
            device_id: deviceId,
            device_token: tokenData.data,
            platform: tokenData.type,
          });
        })
        .catch((err) => {
          console.warn('Push token registration failed:', err);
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

  const handleEveningReminderToggle = () => {
    const next = !eveningEnabled;
    setEveningEnabled(next);
    saveMutation.mutate({ evening_reminder_enabled: next });
  };

  const handleTestNotification = async () => {
    try {
      setTestingPush(true);
      const result = await notificationsApi.testPush();
      Alert.alert(
        t('profile.testNotification'),
        result.message,
        [{ text: t('common.ok') }],
      );
    } catch (err: any) {
      Alert.alert(
        t('profile.testNotification'),
        err?.response?.data?.detail ?? 'Failed — check server logs for APNs errors.',
        [{ text: t('common.ok') }],
      );
    } finally {
      setTestingPush(false);
    }
  };

  const openTimePicker = () => {
    const parts = morningTime.split(':');
    const h = parseInt(parts[0] ?? '6', 10);
    const m = parseInt(parts[1] ?? '30', 10);
    setPickerHour(!isNaN(h) && h >= 0 && h <= 23 ? h : 6);
    setPickerMinute(!isNaN(m) && m >= 15 ? 30 : 0);
    setTimePickerVisible(true);
  };

  const confirmTimePicker = () => {
    const timeStr = `${String(pickerHour).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')}`;
    setMorningTime(timeStr);
    saveMutation.mutate({ notification_morning_time: timeStr });
    setTimePickerVisible(false);
  };

  const cardBg = isDark ? 'rgba(26,26,30,0.9)' : colors.cardBg;
  const cardBorder = isDark ? 'rgba(255,255,255,0.10)' : colors.border;

  return (
    <GradientScreen colors={gradients.profile}>
      <ScreenHeader
        title={t('profile.settings')}
        titleColor={colors.textPrimary}
        iconColor={colors.accent}
      />

      <ScrollView
        style={s.scrollView}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Account */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.account')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={UserCircle2}
            iconBg={isDark ? colors.accentLight : colors.accentSubtle}
            iconColor={colors.accent}
            label={t('profile.editProfileTitle')}
            themeColors={colors}
            isDark={isDark}
            onPress={() => router.push('/profile-edit')}
            isLast
          />
        </View>

        {/* Personalization */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.personalization')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={Globe}
            iconBg={isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF'}
            iconColor="#3B82F6"
            label={t('profile.language')}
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
            value={themeLabel}
            themeColors={colors}
            isDark={isDark}
            onPress={() => setAppearanceVisible(true)}
            isLast
          />
        </View>

        {/* Alerts */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.alerts')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={Bell}
            iconBg={isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB'}
            iconColor="#F59E0B"
            label={t('profile.notifications')}
            description={
              notificationsEnabledSetting && notificationsEnabled === false
                ? t('profile.notificationsPermissionBanner')
                : undefined
            }
            themeColors={colors}
            isDark={isDark}
            onPress={handleNotificationsToggle}
            showToggle
            toggleValue={notificationsEnabledSetting}
          />
          {notificationsEnabledSetting ? (
            <>
              <View
                style={[
                  s.divider,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.07)'
                      : 'rgba(0,0,0,0.06)',
                    marginLeft: 0,
                  },
                ]}
              />
              <SettingsRow
                icon={Clock}
                iconBg={isDark ? 'rgba(96,165,250,0.18)' : '#EFF6FF'}
                iconColor="#3B82F6"
                label={t('profile.notificationTime')}
                value={morningTime}
                themeColors={colors}
                isDark={isDark}
                onPress={openTimePicker}
              />
              <View
                style={[
                  s.divider,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.07)'
                      : 'rgba(0,0,0,0.06)',
                    marginLeft: 0,
                  },
                ]}
              />
              <SettingsRow
                icon={Moon}
                iconBg={isDark ? 'rgba(139,92,246,0.18)' : '#F5F3FF'}
                iconColor="#8B5CF6"
                label={t('profile.eveningReminder')}
                themeColors={colors}
                isDark={isDark}
                onPress={handleEveningReminderToggle}
                showToggle
                toggleValue={eveningEnabled}
              />
            </>
          ) : null}
        </View>

        {/* Support */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.support')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={MessageSquare}
            iconBg={isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5'}
            iconColor="#10B981"
            label={t('profile.feedback')}
            themeColors={colors}
            isDark={isDark}
            onPress={() => setFeedbackVisible(true)}
          />
          <SettingsRow
            icon={Shield}
            iconBg={isDark ? 'rgba(100,116,139,0.18)' : '#F8FAFC'}
            iconColor="#64748B"
            label={t('profile.privacyPolicy')}
            themeColors={colors}
            isDark={isDark}
            onPress={handlePrivacyPolicy}
            isLast
          />
        </View>

        {/* Account */}
        <View
          style={[
            s.card,
            {
              backgroundColor: isDark ? 'rgba(239,68,68,0.12)' : 'rgba(239,68,68,0.05)',
              borderColor: isDark ? 'rgba(239,68,68,0.35)' : 'rgba(239,68,68,0.12)',
            },
          ]}
        >
          <SettingsRow
            icon={LogOut}
            label={t('profile.signOut')}
            themeColors={colors}
            isDark={isDark}
            onPress={handleSignOut}
            destructive
          />
          <SettingsRow
            icon={Trash2}
            label={t('profile.deleteAccount')}
            themeColors={colors}
            isDark={isDark}
            onPress={handleDeleteAccountPress}
            destructive
            isLast
          />
        </View>
      </ScrollView>

      {/* Delete Account Password Modal */}
      <Modal
        visible={deleteAccountVisible}
        transparent
        animationType="fade"
        onRequestClose={() => !deleteLoading && setDeleteAccountVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={s.modalOverlay}
        >
          <View
            style={[
              s.modalCard,
              {
                backgroundColor: colors.modalBg,
                borderColor: isDark ? 'rgba(239,68,68,0.4)' : 'rgba(239,68,68,0.2)',
              },
            ]}
          >
            <View style={s.modalIconRow}>
              <View style={[s.modalIconBadge, { backgroundColor: 'rgba(239,68,68,0.15)' }]}>
                <Trash2 size={22} color="#EF4444" strokeWidth={1.8} />
              </View>
            </View>
            <Text style={[s.modalTitle, { color: colors.textPrimary }]}>
              {t('profile.deleteAccountConfirmTitle')}
            </Text>
            <Text style={[s.modalBody, { color: colors.textMuted }]}>
              {isLocalAccount
                ? t('profile.deleteAccountPasswordPlaceholder')
                : t('profile.deleteAccountOAuthBody')}
            </Text>
            {isLocalAccount ? (
              <TextInput
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder={t('profile.deleteAccountPasswordPlaceholder')}
                placeholderTextColor={isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'}
                secureTextEntry
                autoCapitalize="none"
                editable={!deleteLoading}
                style={[
                  s.modalInput,
                  {
                    color: colors.textPrimary,
                    borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)',
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                  },
                ]}
              />
            ) : null}
            <View style={s.modalButtons}>
              <Pressable
                onPress={() => !deleteLoading && setDeleteAccountVisible(false)}
                style={[
                  s.modalBtn,
                  s.modalBtnCancel,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  },
                ]}
              >
                <Text style={[s.modalBtnText, { color: colors.textPrimary }]}>
                  {t('profile.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleDeleteAccountConfirm}
                disabled={deleteLoading}
                style={[s.modalBtn, s.modalBtnDanger, { opacity: deleteLoading ? 0.6 : 1 }]}
              >
                {deleteLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={[s.modalBtnText, { color: '#FFFFFF' }]}>
                    {t('profile.deleteAccountConfirmButton')}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Morning Time Picker Modal — Apple Clock drum-roll style */}
      <Modal
        visible={timePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTimePickerVisible(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setTimePickerVisible(false)}>
          <Pressable style={[s.modalCard, { backgroundColor: colors.modalBg, borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border }]} onPress={() => {}}>
            {/* Icon + title */}
            <View style={s.modalIconRow}>
              <View style={[s.modalIconBadge, { backgroundColor: isDark ? 'rgba(96,165,250,0.18)' : '#EFF6FF' }]}>
                <Clock size={22} color="#3B82F6" strokeWidth={1.8} />
              </View>
            </View>
            <Text style={[s.modalTitle, { color: colors.textPrimary }]}>
              {t('profile.notificationTime')}
            </Text>

            {/* Drum-roll wheels */}
            <View style={s.wheelRow}>
              <WheelPicker
                key={`h-${timePickerVisible}`}
                items={hourWheelItems}
                initialIndex={pickerHour + 24 * (HOUR_LOOP / 2)}
                onSelect={(idx) => setPickerHour(idx % 24)}
                bgColor={colors.modalBg}
                textColor={colors.textPrimary}
                highlightColor={isDark ? 'rgba(59,130,246,0.18)' : 'rgba(59,130,246,0.11)'}
              />
              <Text style={[s.wheelColon, { color: colors.textPrimary }]}>:</Text>
              <WheelPicker
                key={`m-${timePickerVisible}`}
                items={minuteWheelItems}
                initialIndex={pickerMinute + 60 * Math.floor(MINUTE_LOOP / 2)}
                onSelect={(idx) => setPickerMinute(idx % 60)}
                bgColor={colors.modalBg}
                textColor={colors.textPrimary}
                highlightColor={isDark ? 'rgba(59,130,246,0.18)' : 'rgba(59,130,246,0.11)'}
              />
            </View>

            {/* Action buttons */}
            <View style={s.modalButtons}>
              <Pressable
                onPress={() => setTimePickerVisible(false)}
                style={[s.modalBtn, s.modalBtnCancel, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}
              >
                <Text style={[s.modalBtnText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={confirmTimePicker}
                style={[s.modalBtn, { backgroundColor: '#3B82F6' }]}
              >
                <Text style={[s.modalBtnText, { color: '#FFFFFF' }]}>{t('common.done')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
      <FeedbackModal visible={feedbackVisible} onClose={() => setFeedbackVisible(false)} />
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 48,
    gap: 8,
  },
  groupLabel: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
    marginTop: 12,
    marginHorizontal: 4,
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 9,
    gap: 14,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  rowDesc: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  rowValue: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  divider: {
    height: 1,
    marginLeft: 66,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 12,
  },
  modalIconRow: {
    alignItems: 'center',
    marginBottom: 4,
  },
  modalIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: 'PlusJakartaSans_700Bold',
    textAlign: 'center',
  },
  modalBody: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_400Regular',
    textAlign: 'center',
    lineHeight: 19,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_400Regular',
    marginTop: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnCancel: {},
  modalBtnDanger: {
    backgroundColor: '#EF4444',
  },
  modalBtnText: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  // Drum-roll wheel picker
  wheelRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 2,
    paddingVertical: 4,
  },
  wheelColon: {
    fontSize: 30,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginBottom: 4,
    marginHorizontal: 2,
  },
});
