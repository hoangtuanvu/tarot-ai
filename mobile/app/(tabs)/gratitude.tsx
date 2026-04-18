import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GradientScreen } from '../../components/GradientScreen';
import { useTheme } from '../../constants/ThemeContext';
import { Gradients } from '../../constants/theme';

export default function GratitudeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <GradientScreen colors={Gradients.gratitude}>
      <View style={s.container}>
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('gratitude.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('gratitude.empty')}</Text>
      </View>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
  },
});