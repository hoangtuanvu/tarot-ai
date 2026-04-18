import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { User, Globe, Palette, Bell, MessageSquare, LogOut, ChevronRight } from 'lucide-react-native';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingButton } from '../../components/HealingButton';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';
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
    <GradientScreen colors={Gradients.profile}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.accent }]}>{t('profile.accountEyebrow')}</Text>
        <SectionHeader title={t('profile.title')} style={s.titleRow} />

        <HealingCard variant="elevated" style={s.userCard}>
          <View style={[s.avatar, { backgroundColor: colors.accentLight }]}>
            <User size={24} color={colors.accent} />
          </View>
          <View style={s.userMeta}>
            <Text style={[s.userName, { color: colors.textPrimary }]}>
              {user?.name || user?.email?.split('@')[0]}
            </Text>
            <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
        </HealingCard>

        <HealingCard style={s.preferenceIntro}>
          <SectionHeader title={t('profile.preferencesTitle')} />
          <Text style={[s.preferenceCopy, { color: colors.textSecondary }]}>{t('profile.preferencesSubtitle')}</Text>
        </HealingCard>

        <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.settings')}</Text>

        <HealingCard style={s.settingsCard}>
          <SettingsRow icon={Globe} label={t('profile.language')} value={language.toUpperCase()} onPress={handleLanguageToggle} />
          <SettingsRow icon={Palette} label={t('profile.theme')} value={themeLabel} onPress={handleThemeCycle} />
          <SettingsRow icon={Bell} label={t('profile.notifications')} />
          <SettingsRow icon={MessageSquare} label={t('profile.feedback')} />
        </HealingCard>

        <HealingButton
          title={t('profile.signOut')}
          variant="outline"
          onPress={handleSignOut}
          leftSlot={<LogOut size={18} color={colors.accent} />}
          textStyle={{ color: colors.accent }}
          style={{ borderColor: colors.accent }}
        />
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 100 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 8 },
  titleRow: { marginBottom: 20 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  userMeta: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '600' },
  userEmail: { fontSize: 13, marginTop: 2 },
  preferenceIntro: { gap: 8, marginBottom: 18 },
  preferenceCopy: { fontSize: 14, lineHeight: 21 },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  settingsCard: { padding: 0, overflow: 'hidden', marginBottom: 28 },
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
});
