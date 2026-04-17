import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react-native';
import { useTheme } from '../../constants/ThemeContext';

export default function ReflectScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <View style={s.center}>
        <Heart size={48} color={colors.accent} strokeWidth={1.5} />
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('reflect.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('reflect.comingSoon')}</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  subtitle: { fontSize: 15, textAlign: 'center' },
});
