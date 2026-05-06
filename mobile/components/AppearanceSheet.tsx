import React from 'react';
import { Modal, View, Pressable, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../constants/ThemeContext';

type ThemeMode = 'light' | 'dark' | 'auto';

interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function AppearanceSheet({ visible, onClose }: AppearanceSheetProps) {
  const { colors, mode, setMode } = useTheme();
  const { t } = useTranslation();

  const OPTIONS: Array<{ mode: ThemeMode; icon: string; label: string; subtitle: string }> = [
    { mode: 'light', icon: '☀️', label: t('profile.themeLight'), subtitle: t('profile.themeLightSubtitle') },
    { mode: 'dark',  icon: '🌙', label: t('profile.themeDark'),  subtitle: t('profile.themeDarkSubtitle') },
    { mode: 'auto',  icon: '📱', label: t('profile.themeAuto'),  subtitle: t('profile.themeAutoSubtitle') },
  ];

  const handleSelect = (selected: ThemeMode) => {
    setMode(selected);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[s.root, { backgroundColor: colors.modalBg }]}>
        <View style={[s.header, { borderBottomColor: colors.borderSubtle }]}>
          <Text style={[s.title, { color: colors.textPrimary }]}>{t('profile.themeSheetTitle')}</Text>
          <TouchableOpacity style={[s.closeBtn, { backgroundColor: colors.cardBg }]} onPress={onClose} hitSlop={12}>
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <View style={s.content}>
          {OPTIONS.map((opt) => {
            const active = mode === opt.mode;
            return (
              <Pressable
                key={opt.mode}
                onPress={() => handleSelect(opt.mode)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={opt.label}
                style={[
                  s.row,
                  {
                    backgroundColor: active ? colors.accentLight : colors.cardBg,
                    borderColor: active ? colors.accent : colors.borderSubtle,
                  },
                ]}
              >
                <View style={[s.iconBadge, { backgroundColor: colors.accentLight }]}>
                  <Text style={s.icon}>{opt.icon}</Text>
                </View>
                <View style={s.rowText}>
                  <Text style={[s.label, { color: colors.textPrimary }]}>{opt.label}</Text>
                  <Text style={[s.subtitle, { color: colors.textMuted }]}>{opt.subtitle}</Text>
                </View>
                {active && <View style={[s.dot, { backgroundColor: colors.accent }]} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 20 : 16,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    gap: 10,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Lora_600SemiBold',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 18,
  },
  rowText: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
});
