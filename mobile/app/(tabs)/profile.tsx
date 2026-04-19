import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { User, Globe, Palette, Bell, MessageSquare, LogOut, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GradientScreen } from '../../components/GradientScreen';
import { HealingCard } from '../../components/HealingCard';
import { SectionHeader } from '../../components/SectionHeader';
import { LoraText } from '../../components/LoraText';
import { useTheme } from '../../constants/ThemeContext';
import { Colors, Gradients } from '../../constants/theme';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import type { SupportedLanguage } from '../../i18n';

function SettingsRow({
  icon: Icon,
  label,
  value,
  onPress,
  isLast,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
  isLast?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[s.row, !isLast && { borderBottomWidth: 1, borderBottomColor: Colors.borderSubtle }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={s.iconBadge}>
        <Icon size={16} color={Colors.accent} />
      </View>
      <Text style={s.rowLabel}>{label}</Text>
      <View style={s.rowRight}>
        {value && <Text style={s.rowValue}>{value}</Text>}
        <ChevronRight size={18} color="#94a3b8" />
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
      {/* Purple blob */}
      <View
        style={{
          position: 'absolute', top: -20, left: -10,
          width: 120, height: 120, borderRadius: 60,
          backgroundColor: 'rgba(157,78,221,0.07)',
        }}
        pointerEvents="none"
      />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.accent }]}>{t('profile.accountEyebrow')}</Text>
        <SectionHeader title={t('profile.title')} style={s.titleRow} />

        {/* Avatar card */}
        <HealingCard variant="elevated" style={s.userCard}>
          <LinearGradient
            colors={['rgba(157,78,221,0.2)', 'rgba(6,214,160,0.1)']}
            style={s.avatar}
          >
            <User size={24} color={Colors.accent} />
          </LinearGradient>
          <View style={s.userMeta}>
            <LoraText weight="600" style={s.userName}>
              {user?.name || user?.email?.split('@')[0]}
            </LoraText>
            <Text style={[s.userEmail, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
        </HealingCard>

        <HealingCard style={s.preferenceIntro}>
          <SectionHeader title={t('profile.preferencesTitle')} />
          <Text style={[s.preferenceCopy, { color: colors.textSecondary }]}>{t('profile.preferencesSubtitle')}</Text>
        </HealingCard>

        <Text style={[s.section, { color: colors.textMuted }]}>{t('profile.settings')}</Text>

        {/* Grouped settings card */}
        <View style={s.settingsGroupCard}>
          <SettingsRow icon={Globe} label={t('profile.language')} value={language.toUpperCase()} onPress={handleLanguageToggle} />
          <SettingsRow icon={Palette} label={t('profile.theme')} value={themeLabel} onPress={handleThemeCycle} />
          <SettingsRow icon={Bell} label={t('profile.notifications')} />
          <SettingsRow icon={MessageSquare} label={t('profile.feedback')} isLast />
        </View>

        {/* Sign out — separate red-bordered card */}
        <TouchableOpacity style={s.signOutCard} onPress={handleSignOut} activeOpacity={0.7}>
          <LogOut size={18} color="#EF4444" />
          <Text style={s.signOutText}>{t('profile.signOut')}</Text>
        </TouchableOpacity>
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
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderColor: 'rgba(157,78,221,0.15)',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'rgba(157,78,221,0.25)',
    borderWidth: 2,
  },
  userMeta: { flex: 1 },
  userName: { fontSize: 16, color: Colors.textPrimary },
  userEmail: { fontSize: 13, marginTop: 2 },
  preferenceIntro: { gap: 8, marginBottom: 18 },
  preferenceCopy: { fontSize: 14, lineHeight: 21 },
  section: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 },
  settingsGroupCard: {
    backgroundColor: Colors.cardBg,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 28,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: 15, color: Colors.textPrimary, fontWeight: '500' },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowValue: { fontSize: 13, color: Colors.accent, fontWeight: '600' },
  signOutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(239,68,68,0.05)',
    borderColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#EF4444',
  },
});
