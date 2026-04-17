import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { User, Globe, Palette, Bell, MessageSquare, LogOut, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { SupportedLanguage } from '../../i18n';

function SettingsRow({
  icon: Icon,
  label,
  value,
  onPress,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={[s.row, { borderColor: colors.border }]} onPress={onPress} activeOpacity={0.7}>
      <Icon size={20} color={colors.accent} />
      <Text style={[s.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      <View style={s.rowRight}>
        {value && <Text style={[s.rowValue, { color: colors.textMuted }]}>{value}</Text>}
        <ChevronRight size={18} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const { user, logout } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();

  const handleLanguageToggle = () => {
    const next: SupportedLanguage = language === 'en' ? 'vi' : 'en';
    setLanguage(next);
  };

  const handleThemeCycle = () => {
    const modes = ['light', 'dark', 'auto'] as const;
    const idx = modes.indexOf(mode);
    setMode(modes[(idx + 1) % modes.length]);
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

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('profile.title')}</Text>

        {/* User info */}
        <View style={[s.userCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <View style={[s.avatar, { backgroundColor: colors.accentLight }]}>
            <User size={24} color={colors.accent} />
          </View>
          <View>
            <Text style={[s.userName, { color: colors.textPrimary }]}>
              {user?.name || user?.email?.split('@')[0]}
            </Text>
            <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
        </View>

        {/* Settings */}
        <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.settings')}</Text>

        <View style={[s.settingsCard, { backgroundColor: colors.cardBg, borderColor: colors.border }]}>
          <SettingsRow icon={Globe} label={t('profile.language')} value={language.toUpperCase()} onPress={handleLanguageToggle} />
          <SettingsRow icon={Palette} label={t('profile.theme')} value={themeLabel} onPress={handleThemeCycle} />
          <SettingsRow icon={Bell} label={t('profile.notifications')} />
          <SettingsRow icon={MessageSquare} label={t('profile.feedback')} />
        </View>

        {/* Sign out */}
        <TouchableOpacity style={[s.signOutBtn, { borderColor: colors.error }]} onPress={handleSignOut} activeOpacity={0.8}>
          <LogOut size={18} color={colors.error} />
          <Text style={[s.signOutText, { color: colors.error }]}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 14,
    marginBottom: 28,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  userName: { fontSize: 16, fontWeight: '600' },
  userEmail: { fontSize: 13, marginTop: 2 },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  settingsCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 28 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
  },
  rowLabel: { flex: 1, fontSize: 15 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowValue: { fontSize: 13 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
});
