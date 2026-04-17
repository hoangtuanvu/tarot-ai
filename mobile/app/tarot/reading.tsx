import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { agentApi } from '../../services/api';
import { useTheme } from '../../constants/ThemeContext';
import { ScreenHeader } from '../../components/ScreenHeader';

export default function ReadingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { spread } = useLocalSearchParams<{ spread: string }>();
  const [question, setQuestion] = useState('');

  const mutation = useMutation({
    mutationFn: () => agentApi.query({ question, spread: spread || 'single' }),
    onSuccess: (data) => {
      router.push({ pathname: '/tarot/result', params: { data: JSON.stringify(data) } });
    },
    onError: (err: any) => {
      const message = err?.response?.data?.detail || err?.message || t('common.error');
      Alert.alert(t('common.error'), message);
    },
  });

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.bg }]}>
      <ScreenHeader title={t('tarot.reading')} />
      <KeyboardAvoidingView
        style={s.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Text style={[s.label, { color: colors.textPrimary }]}>{t('tarot.askQuestion')}</Text>
        <TextInput
          style={[s.input, { backgroundColor: colors.inputBg, color: colors.textPrimary, borderColor: colors.border }]}
          placeholder={t('tarot.questionPlaceholder')}
          placeholderTextColor={colors.textPlaceholder}
          value={question}
          onChangeText={setQuestion}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        <TouchableOpacity
          style={[s.drawBtn, { backgroundColor: colors.accent }, (!question.trim() || mutation.isPending) && s.disabled]}
          onPress={() => mutation.mutate()}
          disabled={!question.trim() || mutation.isPending}
          activeOpacity={0.8}
        >
          {mutation.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={s.drawBtnText}>{t('tarot.drawCards')}</Text>
          )}
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    fontSize: 15,
    minHeight: 120,
    marginBottom: 24,
  },
  drawBtn: { borderRadius: 12, padding: 16, alignItems: 'center' },
  drawBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.5 },
});
