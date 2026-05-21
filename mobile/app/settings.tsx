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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Globe, Palette, Bell, MessageSquare, Shield, LogOut, ChevronRight, Clock, Moon, Trash2, UserCircle2, ChevronUp, ChevronDown, Timer } from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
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

// ─── Simple +/- time spinner ─────────────────────────────────────────────────
function TimeSpinner({
  value,
  max,
  onChange,
  textColor,
  mutedColor,
  accentColor,
}: {
  value: number;
  max: number;
  onChange: (next: number) => void;
  textColor: string;
  mutedColor: string;
  accentColor: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  const increment = () => onChange((value + 1) > max ? 0 : value + 1);
  const decrement = () => onChange((value - 1) < 0 ? max : value - 1);

  const handleFocus = () => setDraft('');

  const handleChangeText = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setDraft(digits);
    if (digits.length >= 2) {
      const num = Math.min(parseInt(digits.slice(0, 2), 10), max);
      onChange(num);
      setDraft(null);
      inputRef.current?.blur();
    }
  };

  const handleBlur = () => {
    if (draft !== null && draft.length > 0) {
      const num = Math.min(parseInt(draft, 10), max);
      onChange(isNaN(num) ? 0 : num);
    }
    setDraft(null);
  };

  const displayValue = draft !== null ? draft : String(value).padStart(2, '0');

  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Pressable
        onPress={increment}
        hitSlop={10}
        style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 8 })}
        accessibilityRole="button"
      >
        <ChevronUp size={26} color={accentColor} strokeWidth={2.5} />
      </Pressable>
      <TextInput
        ref={inputRef}
        value={displayValue}
        onFocus={handleFocus}
        onChangeText={handleChangeText}
        onBlur={handleBlur}
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        style={{
          width: 72,
          height: 64,
          borderRadius: 16,
          backgroundColor: mutedColor,
          textAlign: 'center',
          fontSize: 36,
          fontFamily: 'PlusJakartaSans_700Bold',
          color: textColor,
          letterSpacing: 1,
          padding: 0,
          includeFontPadding: false,
        }}
      />
      <Pressable
        onPress={decrement}
        hitSlop={10}
        style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, padding: 8 })}
        accessibilityRole="button"
      >
        <ChevronDown size={26} color={accentColor} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { colors, gradients, mode, isDark } = useTheme();
  const { logout, deleteAccount, user } = useAuthStore();
  const isLocalAccount = !user?.auth_provider || user.auth_provider === 'email';
  const { language, setLanguage, autoAdvanceEnabled, autoAdvanceDuration, setAutoAdvanceEnabled, setAutoAdvanceDuration } = useSettingsStore();
  const queryClient = useQueryClient();
  const { bottom: safeBottom } = useSafeAreaInsets();

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean | null>(null);
  const [appearanceVisible, setAppearanceVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [deleteAccountVisible, setDeleteAccountVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [testingPush, setTestingPush] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [pickerHour, setPickerHour] = useState(6);    // actual hour 0-23
  const [pickerMinute, setPickerMinute] = useState(30); // actual minute 0-59
  const [durationPickerVisible, setDurationPickerVisible] = useState(false);
  const [pickerDuration, setPickerDuration] = useState(autoAdvanceDuration);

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
    const lang = language === 'en' ? 'en' : 'vi';
    Linking.openURL(`https://healinglinh.life/privacy?lang=${lang}`).catch(() => { });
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
    setPickerMinute(!isNaN(m) && m >= 0 && m <= 59 ? m : 0);
    setTimePickerVisible(true);
  };

  const confirmTimePicker = () => {
    const timeStr = `${String(pickerHour).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')}`;
    setMorningTime(timeStr);
    saveMutation.mutate({ notification_morning_time: timeStr });
    setTimePickerVisible(false);
  };

  const openDurationPicker = () => {
    setPickerDuration(autoAdvanceDuration);
    setDurationPickerVisible(true);
  };

  const confirmDurationPicker = () => {
    setAutoAdvanceDuration(pickerDuration);
    setDurationPickerVisible(false);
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
            label={t('profile.language')}
            value={language.toUpperCase()}
            themeColors={colors}
            isDark={isDark}
            onPress={handleLanguageToggle}
          />
          <SettingsRow
            icon={Palette}
            label={t('profile.theme')}
            value={themeLabel}
            themeColors={colors}
            isDark={isDark}
            onPress={() => setAppearanceVisible(true)}
            isLast
          />
        </View>

        {/* Tarot */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.tarot')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={Timer}
            label={t('profile.autoAdvanceLabel')}
            description={t('profile.autoAdvanceDescription')}
            themeColors={colors}
            isDark={isDark}
            onPress={() => setAutoAdvanceEnabled(!autoAdvanceEnabled)}
            showToggle
            toggleValue={autoAdvanceEnabled}
            isLast={!autoAdvanceEnabled}
          />
          {autoAdvanceEnabled ? (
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
                label={t('profile.autoAdvanceDuration')}
                value={t('profile.autoAdvanceDurationValue', { seconds: autoAdvanceDuration })}
                themeColors={colors}
                isDark={isDark}
                onPress={openDurationPicker}
                isLast
              />
            </>
          ) : null}
        </View>

        {/* Alerts */}
        <Text style={[s.groupLabel, { color: colors.textMuted }]}>
          {t('profile.settingGroups.alerts')}
        </Text>
        <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <SettingsRow
            icon={Bell}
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
            label={t('profile.feedback')}
            themeColors={colors}
            isDark={isDark}
            onPress={() => setFeedbackVisible(true)}
          />
          <SettingsRow
            icon={Shield}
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

      {/* Morning Time Picker Modal — simple +/- spinner */}
      <Modal
        visible={timePickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTimePickerVisible(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setTimePickerVisible(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              s.modalCard,
              {
                backgroundColor: colors.modalBg,
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border,
                paddingBottom: safeBottom + 24,
              },
            ]}
          >
            {/* Drag handle */}
            <View style={s.sheetHandleArea}>
              <View style={[s.sheetHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)' }]} />
            </View>

            {/* Title row */}
            <View style={[s.modalIconRow, { flexDirection: 'row', gap: 10 }]}>
              <Clock size={20} color={colors.accent} strokeWidth={1.8} />
              <Text style={[s.modalTitle, { color: colors.textPrimary }]}>
                {t('profile.notificationTime')}
              </Text>
            </View>

            {/* Spinners */}
            <View style={s.timeSpinnerRow}>
              <TimeSpinner
                value={pickerHour}
                max={23}
                onChange={setPickerHour}
                textColor={colors.textPrimary}
                mutedColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}
                accentColor={colors.accent}
              />
              <Text style={[s.timeColon, { color: colors.textPrimary }]}>:</Text>
              <TimeSpinner
                value={pickerMinute}
                max={59}
                onChange={setPickerMinute}
                textColor={colors.textPrimary}
                mutedColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}
                accentColor={colors.accent}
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
                style={[s.modalBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[s.modalBtnText, { color: '#FFFFFF' }]}>{t('common.done')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Auto-Advance Duration Picker Modal */}
      <Modal
        visible={durationPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDurationPickerVisible(false)}
      >
        <Pressable style={s.modalOverlay} onPress={() => setDurationPickerVisible(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              s.modalCard,
              {
                backgroundColor: colors.modalBg,
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : colors.border,
                paddingBottom: safeBottom + 24,
              },
            ]}
          >
            <View style={s.sheetHandleArea}>
              <View style={[s.sheetHandle, { backgroundColor: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)' }]} />
            </View>
            <View style={[s.modalIconRow, { flexDirection: 'row', gap: 10 }]}>
              <Timer size={20} color={colors.accent} strokeWidth={1.8} />
              <Text style={[s.modalTitle, { color: colors.textPrimary }]}>
                {t('profile.autoAdvanceDurationPickerTitle')}
              </Text>
            </View>
            <View style={[s.timeSpinnerRow, { justifyContent: 'center', gap: 16 }]}>
              <TimeSpinner
                value={pickerDuration}
                max={60}
                onChange={setPickerDuration}
                textColor={colors.textPrimary}
                mutedColor={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}
                accentColor={colors.accent}
              />
              <Text style={[s.timeColon, { color: colors.textMuted, fontSize: 16, alignSelf: 'center', marginTop: 0 }]}>
                {t('profile.autoAdvanceDurationUnit')}
              </Text>
            </View>
            <View style={s.modalButtons}>
              <Pressable
                onPress={() => setDurationPickerVisible(false)}
                style={[s.modalBtn, s.modalBtnCancel, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}
              >
                <Text style={[s.modalBtnText, { color: colors.textPrimary }]}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={confirmDurationPicker}
                style={[s.modalBtn, { backgroundColor: colors.accent }]}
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
    justifyContent: 'flex-end',
  },
  modalCard: {
    width: '100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 24,
    paddingTop: 8,
    gap: 12,
  },
  sheetHandleArea: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalIconRow: {
    alignItems: 'center',
    justifyContent: 'center',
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
  // Time spinner
  timeSpinnerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 8,
  },
  timeColon: {
    fontSize: 36,
    fontFamily: 'PlusJakartaSans_700Bold',
    marginBottom: 4,
  },
});
