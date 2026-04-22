import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, X, AlertCircle, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { feedbackApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../constants/ThemeContext';

type FeedbackType = 'positive' | 'feature' | 'bug' | 'general';

interface FeedbackModalProps {
  visible: boolean;
  onClose: () => void;
}

interface FeedbackTypeConfig {
  id: FeedbackType;
  icon: string;
  gradient: readonly [string, string];
  gradientDark: readonly [string, string];
  borderColor: string;
  borderColorDark: string;
  accentColor: string;
  accentColorDark: string;
}

const FEEDBACK_TYPES: FeedbackTypeConfig[] = [
  {
    id: 'positive', icon: '💝',
    gradient: ['#FBE7D5', '#FFD6E0'], gradientDark: ['rgba(180,80,100,0.28)', 'rgba(140,60,80,0.22)'],
    borderColor: 'rgba(255,179,199,0.5)', borderColorDark: 'rgba(200,100,130,0.45)',
    accentColor: '#C06080', accentColorDark: '#E8A0B8',
  },
  {
    id: 'feature', icon: '✨',
    gradient: ['#E6DFEF', '#D4C5E8'], gradientDark: ['rgba(120,90,180,0.28)', 'rgba(90,60,150,0.22)'],
    borderColor: 'rgba(201,168,222,0.5)', borderColorDark: 'rgba(160,120,220,0.45)',
    accentColor: '#7048A8', accentColorDark: '#B89EE0',
  },
  {
    id: 'bug', icon: '🐛',
    gradient: ['#FFE5E5', '#FFD6D6'], gradientDark: ['rgba(160,50,50,0.28)', 'rgba(120,35,35,0.22)'],
    borderColor: 'rgba(255,160,160,0.5)', borderColorDark: 'rgba(200,80,80,0.45)',
    accentColor: '#C05050', accentColorDark: '#E08888',
  },
  {
    id: 'general', icon: '💭',
    gradient: ['#C9E5E9', '#B8E5E8'], gradientDark: ['rgba(50,130,140,0.28)', 'rgba(35,100,110,0.22)'],
    borderColor: 'rgba(168,208,215,0.5)', borderColorDark: 'rgba(80,180,190,0.45)',
    accentColor: '#3A8890', accentColorDark: '#6AC4C8',
  },
];

export function FeedbackModal({ visible, onClose }: FeedbackModalProps) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const user = useAuthStore((s) => s.user);

  const [feedbackType, setFeedbackType] = useState<FeedbackType>('general');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible && user?.email) {
      setEmail(user.email);
    }
  }, [visible, user]);

  const reset = () => {
    setFeedbackType('general');
    setMessage('');
    setEmail('');
    setError('');
    setIsSuccess(false);
  };

  const handleClose = () => {
    onClose();
    setTimeout(reset, 300);
  };

  const handleSubmit = async () => {
    if (message.trim().length < 10 || isSubmitting) return;

    setIsSubmitting(true);
    setError('');

    try {
      await feedbackApi.submit({
        type: feedbackType,
        message: message.trim(),
        email: email.trim() || undefined,
        context: {
          screen: 'home',
          action: 'feedback_modal',
          timestamp: new Date().toISOString(),
          userAgent: `mobile/${Platform.OS}`,
        },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(handleClose, 2800);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { detail?: string } }; message?: string };
      const status = axiosErr?.response?.status;
      const detail = axiosErr?.response?.data?.detail;
      const networkMsg = axiosErr?.message;
      console.error('[FeedbackModal] submit failed', { status, detail, networkMsg });
      const displayErr = detail
        ? `Lỗi ${status}: ${detail}`
        : networkMsg
          ? `Lỗi mạng: ${networkMsg}`
          : t('feedback.messages.error');
      setError(displayErr);
      setIsSubmitting(false);
    }
  };

  const selectedType = FEEDBACK_TYPES.find((ft) => ft.id === feedbackType)!;
  const isReady = message.trim().length >= 10;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={[s.root, { backgroundColor: isDark ? colors.bg : '#FAFAFA' }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Close button */}
        <Pressable style={[s.closeBtn, { backgroundColor: isDark ? colors.cardBg : '#F0EEF5' }]} onPress={handleClose} hitSlop={12}>
          <X size={20} color={colors.textSecondary} />
        </Pressable>

        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isSuccess ? (
            <View style={s.successBox}>
              <Text style={s.successEmoji}>💝</Text>
              <Text style={[s.successTitle, { color: colors.textPrimary }]}>
                {t('feedback.messages.success')}
              </Text>
              <Text style={[s.successBody, { color: colors.textSecondary }]}>
                {t('feedback.messages.successSubtitle')}
              </Text>
            </View>
          ) : (
            <>
              {/* Header */}
              <View style={s.header}>
                <Text style={s.headerEmoji}>💌</Text>
                <Text style={[s.headerTitle, { color: colors.textPrimary }]}>
                  {t('feedback.header.title')}
                </Text>
                <Text style={[s.headerSubtitle, { color: colors.textSecondary }]}>
                  {t('feedback.header.subtitle')}
                </Text>
              </View>

              {/* Type selector — compact horizontal chips */}
              <Text style={[s.sectionLabel, { color: colors.textPrimary }]}>
                {t('feedback.form.typeLabel')}
              </Text>
              <View style={s.typeRow}>
                {FEEDBACK_TYPES.map((ft) => {
                  const selected = feedbackType === ft.id;
                  const grad = isDark ? ft.gradientDark : ft.gradient;
                  const border = isDark ? ft.borderColorDark : ft.borderColor;
                  const labelColor = selected
                    ? (isDark ? ft.accentColorDark : ft.accentColor)
                    : colors.textSecondary;
                  return (
                    <Pressable
                      key={ft.id}
                      onPress={() => {
                        setFeedbackType(ft.id);
                        Haptics.selectionAsync();
                      }}
                      style={s.typeChipWrap}
                    >
                      {selected ? (
                        <LinearGradient
                          colors={grad}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[s.typeChip, { borderColor: border, borderWidth: 2 }]}
                        >
                          <Text style={s.typeChipIcon}>{ft.icon}</Text>
                          <Text style={[s.typeChipLabel, { color: labelColor, fontWeight: '700' }]}>
                            {t(`feedback.type.${ft.id}.label`)}
                          </Text>
                        </LinearGradient>
                      ) : (
                        <View style={[s.typeChip, {
                          backgroundColor: isDark ? colors.surfaceSoft : 'rgba(245,242,252,0.85)',
                          borderColor: isDark ? colors.borderSubtle : 'rgba(220,215,235,0.7)',
                          borderWidth: 1.5,
                        }]}>
                          <Text style={[s.typeChipIcon, { opacity: 0.55 }]}>{ft.icon}</Text>
                          <Text style={[s.typeChipLabel, { color: colors.textMuted }]}>
                            {t(`feedback.type.${ft.id}.label`)}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* Message */}
              <Text style={[s.sectionLabel, { color: colors.textPrimary }]}>
                {t('feedback.form.messageLabel')}{' '}
                <Text style={{ color: '#FF6B6B' }}>*</Text>
              </Text>
              <View style={[s.textAreaWrap, {
                borderColor: isReady ? 'rgba(201,229,233,0.6)' : (isDark ? colors.borderSubtle : 'rgba(230,223,239,0.45)'),
                backgroundColor: colors.inputBg,
              }]}>
                <TextInput
                  value={message}
                  onChangeText={(v) => setMessage(v.slice(0, 500))}
                  placeholder={t(`feedback.form.messagePlaceholder.${feedbackType}`)}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={4}
                  style={[s.textArea, { color: colors.textPrimary }]}
                  textAlignVertical="top"
                />
                {isReady && (
                  <View style={s.sparkleWrap}>
                    <Sparkles size={16} color="#34A853" />
                  </View>
                )}
              </View>
              <View style={s.charRow}>
                <Text style={{ fontSize: 12, color: isReady ? '#34A853' : colors.textMuted }}>
                  {isReady ? `✓ ${t('feedback.form.characterCountSuccess')}` : `${t('feedback.form.characterCount')} (${message.length}/10)`}
                </Text>
                <Text style={{ fontSize: 12, color: message.length > 450 ? '#FF6B6B' : colors.textMuted }}>
                  {message.length}/500
                </Text>
              </View>

              {/* Email */}
              <Text style={[s.sectionLabel, { color: colors.textPrimary }]}>
                {t('feedback.form.emailLabel')}{' '}
                <Text style={{ fontSize: 12, color: colors.textMuted }}>
                  {t('feedback.form.emailHint')}
                </Text>
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={[s.emailInput, {
                  backgroundColor: colors.inputBg,
                  borderColor: isDark ? colors.borderSubtle : 'rgba(230,223,239,0.45)',
                  color: colors.textPrimary,
                }]}
              />

              {/* Error */}
              {!!error && (
                <View style={s.errorBox}>
                  <AlertCircle size={16} color="#E67E73" />
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}
            </>
          )}
        </ScrollView>

        {/* Submit — always visible at bottom */}
        {!isSuccess && (
          <View style={[s.submitBar, { backgroundColor: isDark ? colors.bg : '#FAFAFA', borderTopColor: isDark ? colors.borderSubtle : 'rgba(220,215,235,0.5)' }]}>
            <Pressable
              onPress={handleSubmit}
              disabled={!isReady || isSubmitting}
              style={({ pressed }) => [
                s.submitBtn,
                { opacity: (!isReady || isSubmitting) ? 0.45 : pressed ? 0.85 : 1 },
              ]}
            >
              {isReady && !isSubmitting ? (
                <LinearGradient
                  colors={isDark ? selectedType.gradientDark : selectedType.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.submitInner}
                >
                  <Text style={[s.submitText, { color: isDark ? selectedType.accentColorDark : selectedType.accentColor }]}>
                    {t('feedback.form.submit')}
                  </Text>
                  <Send size={16} color={isDark ? selectedType.accentColorDark : selectedType.accentColor} />
                </LinearGradient>
              ) : (
                <View style={[s.submitInner, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : '#E0E0E0' }]}>
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color={colors.textSecondary} />
                  ) : (
                    <>
                      <Text style={[s.submitText, { color: colors.textMuted }]}>
                        {t('feedback.form.submit')}
                      </Text>
                      <Send size={16} color={colors.textMuted} />
                    </>
                  )}
                </View>
              )}
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 24, gap: 14 },

  header: { alignItems: 'center', gap: 6, marginBottom: 4 },
  headerEmoji: { fontSize: 44 },
  headerTitle: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 20,
    textAlign: 'center',
  },
  headerSubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },

  sectionLabel: { fontSize: 14, fontWeight: '600', marginBottom: -6 },

  // Compact horizontal chips
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChipWrap: { flex: 1 },
  typeChip: {
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
  },
  typeChipIcon: { fontSize: 22 },
  typeChipLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center' },

  textAreaWrap: {
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 14,
    position: 'relative',
    minHeight: 100,
  },
  textArea: { fontSize: 15, lineHeight: 22, minHeight: 72 },
  sparkleWrap: { position: 'absolute', top: 12, right: 12 },
  charRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 },

  emailInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(230,100,100,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(230,100,100,0.2)',
    borderRadius: 12,
    padding: 14,
  },
  errorText: { fontSize: 14, color: '#E67E73', flex: 1, lineHeight: 20 },

  // Fixed submit bar at bottom
  submitBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    borderTopWidth: 1,
  },
  submitBtn: { borderRadius: 14, overflow: 'hidden' },
  submitInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 14,
  },
  submitText: { fontSize: 16, fontWeight: '600' },

  successBox: { alignItems: 'center', gap: 16, paddingTop: 60 },
  successEmoji: { fontSize: 64 },
  successTitle: {
    fontFamily: 'Lora_600SemiBold',
    fontSize: 24,
    textAlign: 'center',
    fontWeight: '600',
  },
  successBody: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
});
