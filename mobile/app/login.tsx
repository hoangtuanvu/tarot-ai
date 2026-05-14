/**
 * login.tsx — Healing Tarot · Auth screen v2 (Modern Celestial)
 *
 * Design highlights:
 *  • Full-bleed welcome hero with decorative star glyphs + brand orb
 *  • Animated floating-label inputs (label slides up on focus/fill)
 *  • Step transitions: slide-from-below + spring physics (not just fade)
 *  • Pill progress indicator for the 3-step signup flow
 *  • Auto-submit OTP when 6th digit is typed
 *  • Shake animation on wrong OTP code
 *  • Premium frosted-glass card panels (adapts to dark mode)
 *  • Google button styled as proper white card (not an outline ghost)
 *  • Compact EN ↔ VI language toggle pill (persisted via settingsStore)
 *  • Fully bilingual: en.ts / vi.ts
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Eye, EyeOff, Globe, Mail } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { GradientScreen } from '../components/GradientScreen';
import { HealingButton } from '../components/HealingButton';
import { useTheme } from '../constants/ThemeContext';
import { GOOGLE_SIGNIN_ERROR_CODES } from '../services/googleSignIn';
import { authApi } from '../services/api';
import { analytics } from '../services/analytics';
import { EmailLoginError, useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { type SupportedLanguage } from '../i18n';

// expo-apple-authentication uses a native iOS-only framework.
// Require conditionally so Android bundles are not affected.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const AppleAuth: typeof import('expo-apple-authentication') | null =
  Platform.OS === 'ios' ? require('expo-apple-authentication') : null;

// ── Constants ─────────────────────────────────────────────────────────────────
const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (pw.length < 6) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) || /[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  return Math.min(score, 3) as 0 | 1 | 2 | 3;
}

type Step =
  | 'welcome'
  | 'login-email'
  | 'login-password'
  | 'signup-email'
  | 'signup-password'
  | 'signup-otp'
  | 'forgot-password-otp'
  | 'forgot-password-new';

// ── FloatingInput ─────────────────────────────────────────────────────────────
interface FloatingInputProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: React.ComponentProps<typeof TextInput>['keyboardType'];
  autoCapitalize?: React.ComponentProps<typeof TextInput>['autoCapitalize'];
  autoComplete?: React.ComponentProps<typeof TextInput>['autoComplete'];
  autoFocus?: boolean;
  returnKeyType?: React.ComponentProps<typeof TextInput>['returnKeyType'];
  onSubmitEditing?: () => void;
  rightSlot?: React.ReactNode;
  inputRef?: React.RefObject<TextInput>;
  colors: ReturnType<typeof useTheme>['colors'];
  isDark: boolean;
}

function FloatingInput({
  label,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  autoComplete,
  autoFocus,
  returnKeyType,
  onSubmitEditing,
  rightSlot,
  inputRef,
  colors,
  isDark,
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const floatAnim = useRef(new Animated.Value(value.length > 0 ? 1 : 0)).current;
  const isFloated = focused || value.length > 0;

  useEffect(() => {
    Animated.timing(floatAnim, {
      toValue: isFloated ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [isFloated, floatAnim]);

  const labelTop = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [17, 7] });
  const labelSize = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [15, 11] });

  return (
    <View
      style={[
        fi.wrap,
        {
          backgroundColor: isDark
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(132,121,200,0.07)',
          borderColor: focused
            ? colors.accent
            : isDark
              ? 'rgba(255,255,255,0.12)'
              : 'rgba(132,121,200,0.20)',
          borderWidth: focused ? 1.5 : 1,
          shadowColor: focused ? colors.accent : 'transparent',
          shadowOpacity: focused ? 0.18 : 0,
          shadowRadius: focused ? 8 : 0,
          shadowOffset: { width: 0, height: 0 },
        },
      ]}
    >
      <Animated.Text
        style={[
          fi.label,
          {
            top: labelTop,
            fontSize: labelSize,
            color: focused ? colors.accent : colors.textMuted,
            fontFamily: 'PlusJakartaSans_500Medium',
          },
        ]}
      >
        {label}
      </Animated.Text>
      <TextInput
        ref={inputRef}
        style={[
          fi.input,
          {
            color: colors.textPrimary,
            paddingRight: rightSlot ? 48 : 16,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
      />
      {rightSlot ? <View style={fi.right}>{rightSlot}</View> : null}
    </View>
  );
}

const fi = StyleSheet.create({
  wrap: {
    height: 60,
    borderRadius: 16,
    justifyContent: 'flex-end',
    paddingBottom: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  label: {
    position: 'absolute',
    left: 16,
  },
  input: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_500Medium',
    paddingLeft: 16,
    height: 26,
    includeFontPadding: false,
  },
  right: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});

// ── Main screen ───────────────────────────────────────────────────────────────
export default function LoginScreen() {
  const { t } = useTranslation();
  const { colors, gradients, isDark } = useTheme();
  const { language, setLanguage } = useSettingsStore();
  const {
    loginWithGoogle,
    loginWithApple,
    loginWithEmail,
    registerWithEmail,
    verifyOtp,
    resendOtp,
    resetPassword,
    isLoading,
  } = useAuthStore();

  // ── Step & animation ─────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('welcome');
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // ── Form state ───────────────────────────────────────────────────────────
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // ── OTP state ────────────────────────────────────────────────────────────
  const [otpDigits, setOtpDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill(''),
  );
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const otpRefs = useRef<Array<TextInput | null>>(Array(OTP_LENGTH).fill(null));
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // ── Forgot-password / reset state ────────────────────────────────────────
  const [resetOtpDigits, setResetOtpDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill(''),
  );
  const [resetOtpError, setResetOtpError] = useState('');
  const [resetOtpCode, setResetOtpCode] = useState(''); // confirmed code carried into new-password step
  const resetOtpRefs = useRef<Array<TextInput | null>>(Array(OTP_LENGTH).fill(null));
  const shakeResetAnim = useRef(new Animated.Value(0)).current;
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // ── Resend timer ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const id = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [resendCountdown]);

  // ── Transitions (slide-from-below + spring) ──────────────────────────────
  function transitionTo(next: Step) {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 110,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -14,
        duration: 110,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setStep(next);
      setFormError('');
      slideAnim.setValue(30);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          damping: 20,
          stiffness: 300,
        }),
      ]).start();
    });
  }

  function goBack() {
    const previous: Partial<Record<Step, Step>> = {
      'login-email': 'welcome',
      'login-password': 'login-email',
      'signup-email': 'welcome',
      'signup-password': 'signup-email',
      'signup-otp': 'signup-password',
      'forgot-password-otp': 'login-password',
      'forgot-password-new': 'forgot-password-otp',
    };
    const target = previous[step];
    if (!target) return;
    setPassword('');
    setShowPassword(false);
    setOtpDigits(Array(OTP_LENGTH).fill(''));
    setOtpError('');
    setResetOtpDigits(Array(OTP_LENGTH).fill(''));
    setResetOtpError('');
    setNewPassword('');
    setConfirmPassword('');
    setResetError('');
    transitionTo(target);
  }

  const toggleLanguage = () => {
    setLanguage((language === 'vi' ? 'en' : 'vi') as SupportedLanguage);
  };

  // ── OTP shake ────────────────────────────────────────────────────────────
  function shakeOtp() {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: 9,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -9,
        duration: 55,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 6,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -6,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 35,
        useNativeDriver: true,
      }),
    ]).start();
  }

  // ── Apple ───────────────────────────────────────────────────────────────
  const handleAppleLogin = async () => {
    try {
      await loginWithApple();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      // User cancelled — do nothing
      if (err?.code === '1001') return;
      // Module not registered (Expo Go / non-development build)
      if (
        err?.message?.includes('not found') ||
        err?.message?.includes('native module') ||
        err?.message?.includes('not available')
      ) {
        Alert.alert(t('login.errorTitle'), t('login.appleDevelopmentBuildRequired'));
        return;
      }
      Alert.alert(t('login.loginFailed'), t('login.genericError'));
    }
  };

  // ── Google ───────────────────────────────────────────────────────────────
  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err?.code === GOOGLE_SIGNIN_ERROR_CODES.CANCELLED) return;
      if (err?.code === GOOGLE_SIGNIN_ERROR_CODES.UNAVAILABLE) {
        Alert.alert(t('login.errorTitle'), t('login.googleNativeUnavailable'));
        return;
      }
      if (err?.code === GOOGLE_SIGNIN_ERROR_CODES.MODULE_NOT_AVAILABLE) {
        Alert.alert(
          t('login.errorTitle'),
          t('login.googleDevelopmentBuildRequired'),
        );
        return;
      }
      const msg =
        t('login.genericError');
      Alert.alert(t('login.loginFailed'), msg);
    }
  };

  // ── Email helpers ─────────────────────────────────────────────────────────
  const emailIsValid = EMAIL_RE.test(email.trim());
  const pwStrength = passwordStrength(password);

  const handleEmailContinue = () => {
    if (!emailIsValid) {
      setFormError(t('login.emailInvalid'));
      return;
    }
    setFormError('');
    transitionTo(
      step === 'signup-email' ? 'signup-password' : 'login-password',
    );
  };

  const handleSignUp = async () => {
    if (password.length < 8) {
      setFormError(t('login.passwordMinLength'));
      return;
    }
    setFormError('');
    setFormLoading(true);
    try {
      await registerWithEmail(email.trim(), password, name.trim() || undefined);
      analytics.registered('email');
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setOtpError('');
      setResendCountdown(RESEND_COOLDOWN_SECONDS);
      transitionTo('signup-otp');
    } catch (err: any) {
      if (err instanceof EmailLoginError && err.reason === 'email_taken') {
        setFormError(t('login.emailAlreadyExists'));
      } else if (err instanceof EmailLoginError && err.reason === 'email_send_failed') {
        setFormError(t('login.emailSendFailed'));
      } else {
        setFormError(t('login.genericError'));
      }
    } finally {
      setFormLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!password.trim()) {
      setFormError(t('login.passwordRequired'));
      return;
    }
    setFormError('');
    setFormLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      analytics.loginSuccess('email');
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err instanceof EmailLoginError) {
        if (err.reason === 'unverified') {
          setFormError('');
          setResendCountdown(RESEND_COOLDOWN_SECONDS);
          setOtpDigits(Array(OTP_LENGTH).fill(''));
          setOtpError('');
          transitionTo('signup-otp');
          return;
        }
        analytics.loginFailed('email', err.reason);
        setFormError(t('login.invalidCredentials'));
        return;
      }
      analytics.loginFailed('email', 'unknown');
      setFormError(
        t('login.genericError'),
      );
    } finally {
      setFormLoading(false);
    }
  };

  // ── OTP helpers ───────────────────────────────────────────────────────────
  const handleVerifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join('');
    if (code.length < OTP_LENGTH) {
      setOtpError(t('login.otpIncomplete'));
      return;
    }
    setOtpError('');
    setOtpLoading(true);
    try {
      await verifyOtp(email.trim(), code);
      analytics.loginSuccess('email');
      router.replace('/(tabs)/home');
    } catch (err: any) {
      shakeOtp();
      if (err instanceof EmailLoginError && err.reason === 'otp_invalid') {
        setOtpError(t('login.otpIncorrect'));
      } else {
        setOtpError(t('login.genericError'));
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits.length > 1) {
      // paste
      const next = digits.slice(0, OTP_LENGTH).split('');
      while (next.length < OTP_LENGTH) next.push('');
      setOtpDigits(next);
      const focusIndex = Math.min(digits.length, OTP_LENGTH - 1);
      otpRefs.current[focusIndex]?.focus();
      if (next.every(Boolean)) {
        handleVerifyOtp(next.join(''));
      }
      return;
    }
    const next = [...otpDigits];
    next[index] = digits;
    setOtpDigits(next);
    setOtpError('');
    if (digits && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
    if (digits && index === OTP_LENGTH - 1 && next.every(Boolean)) {
      handleVerifyOtp(next.join(''));
    }
  };

  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      const next = [...otpDigits];
      next[index - 1] = '';
      setOtpDigits(next);
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleResendOtp = async () => {
    if (resendCountdown > 0) return;
    try {
      await resendOtp(email.trim());
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setOtpError('');
      setResendCountdown(RESEND_COOLDOWN_SECONDS);
    } catch (err: any) {
      Alert.alert(
        t('login.errorTitle'),
        t('login.genericError'),
      );
    }
  };

  const handleForgotPassword = async () => {
    if (!emailIsValid) {
      setFormError(t('login.forgotPasswordEmailRequired'));
      return;
    }
    try {
      await authApi.forgotPassword(email.trim());
    } catch {
      // Always transition regardless — never leak registered addresses.
    }
    setResetOtpDigits(Array(OTP_LENGTH).fill(''));
    setResetOtpError('');
    setResetOtpCode('');
    transitionTo('forgot-password-otp');
  };

  function shakeReset() {
    shakeResetAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeResetAnim, { toValue: 9, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeResetAnim, { toValue: -9, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeResetAnim, { toValue: 6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeResetAnim, { toValue: -6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeResetAnim, { toValue: 0, duration: 35, useNativeDriver: true }),
    ]).start();
  }

  const handleResetOtpChange = (index: number, raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (digits.length > 1) {
      const next = digits.slice(0, OTP_LENGTH).split('');
      while (next.length < OTP_LENGTH) next.push('');
      setResetOtpDigits(next);
      const focusIndex = Math.min(digits.length, OTP_LENGTH - 1);
      resetOtpRefs.current[focusIndex]?.focus();
      if (next.every(Boolean)) handleResetOtpContinue(next.join(''));
      return;
    }
    const next = [...resetOtpDigits];
    next[index] = digits;
    setResetOtpDigits(next);
    setResetOtpError('');
    if (digits && index < OTP_LENGTH - 1) resetOtpRefs.current[index + 1]?.focus();
    if (digits && index === OTP_LENGTH - 1 && next.every(Boolean)) {
      handleResetOtpContinue(next.join(''));
    }
  };

  const handleResetOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !resetOtpDigits[index] && index > 0) {
      const next = [...resetOtpDigits];
      next[index - 1] = '';
      setResetOtpDigits(next);
      resetOtpRefs.current[index - 1]?.focus();
    }
  };

  const handleResetOtpContinue = (codeOverride?: string) => {
    const code = codeOverride ?? resetOtpDigits.join('');
    if (code.length < OTP_LENGTH) {
      setResetOtpError(t('login.otpIncomplete'));
      return;
    }
    setResetOtpCode(code);
    setNewPassword('');
    setConfirmPassword('');
    setResetError('');
    transitionTo('forgot-password-new');
  };

  const handleResendResetOtp = async () => {
    if (resendCountdown > 0) return;
    try {
      await authApi.forgotPassword(email.trim());
    } catch {
      // silent
    }
    setResetOtpDigits(Array(OTP_LENGTH).fill(''));
    setResetOtpError('');
    setResendCountdown(RESEND_COOLDOWN_SECONDS);
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 8) {
      setResetError(t('login.passwordMinLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError(t('login.passwordsDoNotMatch'));
      return;
    }
    setResetError('');
    setResetLoading(true);
    try {
      await resetPassword(email.trim(), resetOtpCode, newPassword);
      router.replace('/(tabs)/home');
    } catch (err: any) {
      shakeReset();
      if (err instanceof EmailLoginError && err.reason === 'reset_invalid') {
        setResetError(t('login.resetInvalidCode'));
      } else {
        setResetError(t('login.genericError'));
      }
    } finally {
      setResetLoading(false);
    }
  };

  // ── Derived values ────────────────────────────────────────────────────────
  // Signup flow progress dots: step index in [signup-email, signup-password, signup-otp]
  const SIGNUP_STEPS: Step[] = ['signup-email', 'signup-password', 'signup-otp'];
  const signupProgress = SIGNUP_STEPS.indexOf(step);

  const pwStrengthColors = ['#F87171', '#FB923C', '#34D399'] as const;
  const pwStrengthColor =
    pwStrength > 0 ? pwStrengthColors[pwStrength - 1] : 'transparent';
  const pwLabels = [
    t('login.strengthWeak'),
    t('login.strengthFair'),
    t('login.strengthGood'),
    t('login.strengthStrong'),
  ];

  // Card surface tokens
  const cardBg = isDark
    ? 'rgba(22,22,22,0.90)'
    : 'rgba(255,255,255,0.88)';
  const cardBorder = isDark
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(132,121,200,0.16)';
  const dividerColor = isDark
    ? 'rgba(255,255,255,0.10)'
    : 'rgba(132,121,200,0.18)';

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <GradientScreen colors={gradients.tarot}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            }}
          >
            {/* ── Top bar ───────────────────────────────────────── */}
            <View style={s.topBar}>
              {step !== 'welcome' ? (
                <Pressable
                  onPress={goBack}
                  style={s.backBtn}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.back')}
                >
                  <ArrowLeft
                    size={20}
                    color={colors.textPrimary}
                    strokeWidth={2}
                  />
                </Pressable>
              ) : (
                <View style={s.backBtnPlaceholder} />
              )}

              <Pressable
                onPress={toggleLanguage}
                style={[
                  s.langPill,
                  {
                    borderColor: colors.accent + '60',
                    backgroundColor: colors.accentLight,
                  },
                ]}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t('login.switchLanguage')}
              >
                <Globe size={12} color={colors.accent} strokeWidth={2.2} />
                <Text style={[s.langActive, { color: colors.accent }]}>
                  {language.toUpperCase()}
                </Text>
              </Pressable>
            </View>

            {/* ══════════════════════════════════════════════════════
                WELCOME SCREEN
            ══════════════════════════════════════════════════════ */}
            {step === 'welcome' ? (
              <View style={s.welcomeWrap}>
                {/* Decorative celestial backdrop */}
                <View style={s.starsArea} pointerEvents="none">
                  <Text
                    style={[
                      s.starLg,
                      {
                        color: colors.accent + 'CC',
                        top: 4,
                        left: 22,
                      },
                    ]}
                  >
                    ✦
                  </Text>
                  <Text
                    style={[
                      s.starMd,
                      {
                        color: colors.accentTeal + 'BB',
                        top: 20,
                        left: '62%',
                      },
                    ]}
                  >
                    ✧
                  </Text>
                  <Text
                    style={[
                      s.starLg,
                      {
                        color: colors.accent + 'AA',
                        top: 6,
                        right: 30,
                      },
                    ]}
                  >
                    ⊹
                  </Text>
                  <Text
                    style={[
                      s.starSm,
                      {
                        color: colors.accentTeal + 'AA',
                        top: 52,
                        left: 8,
                      },
                    ]}
                  >
                    ✦
                  </Text>
                  <Text
                    style={[
                      s.starLg,
                      {
                        color: colors.accent + '55',
                        top: 44,
                        right: 16,
                      },
                    ]}
                  >
                    ✺
                  </Text>
                </View>

                {/* Brand orb + title */}
                <View style={s.brandArea}>
                  <LinearGradient
                    colors={[colors.accentLight, colors.accentMid]}
                    style={[
                      s.brandOrb,
                      {
                        shadowColor: colors.accent,
                        shadowOpacity: 0.30,
                        shadowRadius: 24,
                        shadowOffset: { width: 0, height: 8 },
                        elevation: 8,
                      },
                    ]}
                  >
                    <Text style={[s.brandGlyph, { color: colors.accent }]}>
                      ☽
                    </Text>
                  </LinearGradient>

                  <Text
                    style={[s.brandTitle, { color: colors.textPrimary }]}
                  >
                    {t('login.title')}
                  </Text>
                  <Text
                    style={[s.brandSubtitle, { color: colors.textSecondary }]}
                  >
                    {t('login.subtitle')}
                  </Text>
                </View>

                {/* Action card */}
                <View
                  style={[
                    s.welcomeCard,
                    { backgroundColor: cardBg, borderColor: cardBorder },
                  ]}
                >
                  <HealingButton
                    title={t('login.signUpWithEmail')}
                    variant="primary"
                    size="md"
                    onPress={() => transitionTo('signup-email')}
                    leftSlot={
                      <Mail size={17} color="#fff" strokeWidth={2} />
                    }
                  />

                  {/* Divider */}
                  <View style={s.divRow}>
                    <View
                      style={[s.divLine, { backgroundColor: dividerColor }]}
                    />
                    <Text
                      style={[s.divText, { color: colors.textMuted }]}
                    >
                      {t('login.orDivider')}
                    </Text>
                    <View
                      style={[s.divLine, { backgroundColor: dividerColor }]}
                    />
                  </View>

                  {/* Apple button — iOS only, custom Pressable so text follows app language */}
                  {AppleAuth ? (
                    <Pressable
                      onPress={handleAppleLogin}
                      disabled={isLoading}
                      accessibilityRole="button"
                      accessibilityLabel={t('login.continueWithApple')}
                      style={({ pressed }) => [
                        s.appleBtn,
                        {
                          backgroundColor: isDark ? '#FFFFFF' : '#000000',
                          opacity: pressed ? 0.82 : 1,
                        },
                      ]}
                    >
                      <Svg
                        width={19}
                        height={19}
                        viewBox="0 0 24 24"
                        fill={isDark ? '#000000' : '#FFFFFF'}
                      >
                        <Path d="M14.94 5.19A4.38 4.38 0 0 0 16 2a4.44 4.44 0 0 0-3 1.52 4.17 4.17 0 0 0-1 3.09 3.69 3.69 0 0 0 2.94-1.42zM17.46 12.63a4.51 4.51 0 0 1 2.16-3.81 4.66 4.66 0 0 0-3.66-2c-1.56-.16-3 .91-3.83.91s-2-.89-3.3-.87a4.92 4.92 0 0 0-4.14 2.53C2.64 12.38 4 17.33 6 20.58c.94 1.6 2 3.44 3.5 3.38 1.4-.06 1.91-.9 3.58-.9s2.14.9 3.59.84 2.5-1.64 3.42-3.28A10.67 10.67 0 0 0 22 17a4.44 4.44 0 0 1-4.54-4.37z" />
                      </Svg>
                      <Text style={[s.appleLabel, { color: isDark ? '#000000' : '#FFFFFF' }]}>
                        {t('login.continueWithApple')}
                      </Text>
                    </Pressable>
                  ) : null}

                  {/* Google button */}
                  <Pressable
                    onPress={handleGoogleLogin}
                    disabled={isLoading}
                    accessibilityRole="button"
                    accessibilityLabel={t('login.continueWithGoogle')}
                    style={({ pressed }) => [
                      s.googleBtn,
                      {
                        backgroundColor: isDark
                          ? 'rgba(255,255,255,0.08)'
                          : '#FFFFFF',
                        borderColor: isDark
                          ? 'rgba(255,255,255,0.14)'
                          : 'rgba(0,0,0,0.10)',
                        opacity: pressed ? 0.78 : 1,
                        shadowColor: isDark ? 'transparent' : '#000',
                      },
                    ]}
                  >
                    <Text style={s.googleG}>G</Text>
                    <Text
                      style={[
                        s.googleLabel,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t('login.continueWithGoogle')}
                    </Text>
                  </Pressable>

                  {/* Login link */}
                  <View style={s.alreadyRow}>
                    <Text
                      style={[
                        s.alreadyTxt,
                        { color: colors.textMuted },
                      ]}
                    >
                      {t('login.alreadyHaveAccount')}
                    </Text>
                    <Pressable
                      onPress={() => transitionTo('login-email')}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          s.alreadyLink,
                          { color: colors.accent },
                        ]}
                      >
                        {t('login.logIn')}
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Text
                  style={[s.termsText, { color: colors.textMuted }]}
                >
                  {t('login.termsNote')}
                </Text>
              </View>
            ) : null}

            {/* ══════════════════════════════════════════════════════
                FORM STEPS (all non-welcome steps share this card)
            ══════════════════════════════════════════════════════ */}
            {step !== 'welcome' ? (
              <View
                style={[
                  s.formCard,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                {/* Progress dots — only for signup flow */}
                {signupProgress >= 0 ? (
                  <View style={s.dotsRow}>
                    {SIGNUP_STEPS.map((_, i) => (
                      <View
                        key={i}
                        style={[
                          s.dot,
                          {
                            backgroundColor:
                              i <= signupProgress
                                ? colors.accent
                                : isDark
                                  ? 'rgba(255,255,255,0.15)'
                                  : 'rgba(132,121,200,0.20)',
                            width: i === signupProgress ? 22 : 6,
                          },
                        ]}
                      />
                    ))}
                  </View>
                ) : null}

                {/* Step title */}
                <Text
                  style={[s.stepTitle, { color: colors.textPrimary }]}
                >
                  {step === 'login-email' || step === 'login-password'
                    ? t('login.welcomeBackTitle')
                    : step === 'signup-otp'
                      ? t('login.verifyTitle')
                      : step === 'forgot-password-otp'
                        ? t('login.forgotPassword')
                        : step === 'forgot-password-new'
                          ? t('login.forgotPasswordNewTitle')
                          : t('login.createAccountTitle')}
                </Text>

                {/* Email chip (shown on password steps) */}
                {step === 'signup-password' || step === 'login-password' ||
                 step === 'forgot-password-otp' || step === 'forgot-password-new' ? (
                  <View
                    style={[
                      s.emailChip,
                      {
                        backgroundColor: colors.accentSubtle,
                        borderColor: colors.accentLight,
                      },
                    ]}
                  >
                    <Mail
                      size={12}
                      color={colors.textMuted}
                      strokeWidth={1.8}
                    />
                    <Text
                      style={[
                        s.emailChipTxt,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {email}
                    </Text>
                  </View>
                ) : null}

                {/* ── login-email ──────────────────────────────── */}
                {step === 'login-email' ? (
                  <>
                    <FloatingInput
                      label={t('login.emailLabel')}
                      value={email}
                      onChangeText={(v) => {
                        setEmail(v);
                        setFormError('');
                      }}
                      keyboardType="email-address"
                      autoComplete="email"
                      autoFocus
                      returnKeyType="next"
                      onSubmitEditing={handleEmailContinue}
                      colors={colors}
                      isDark={isDark}
                    />
                    {formError ? (
                      <Text
                        style={[
                          s.errorTxt,
                          { color: colors.error },
                        ]}
                      >
                        {formError}
                      </Text>
                    ) : null}
                    <HealingButton
                      title={t('login.continueBtn')}
                      variant="primary"
                      size="md"
                      onPress={handleEmailContinue}
                      disabled={!emailIsValid}
                    />
                  </>
                ) : null}

                {/* ── login-password ───────────────────────────── */}
                {step === 'login-password' ? (
                  <>
                    <FloatingInput
                      label={t('login.passwordLabel')}
                      value={password}
                      onChangeText={(v) => {
                        setPassword(v);
                        setFormError('');
                      }}
                      secureTextEntry={!showPassword}
                      autoComplete="current-password"
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
                      colors={colors}
                      isDark={isDark}
                      rightSlot={
                        <Pressable
                          onPress={() => setShowPassword((v) => !v)}
                          hitSlop={8}
                          accessibilityLabel={
                            showPassword
                              ? t('login.hidePassword')
                              : t('login.showPassword')
                          }
                        >
                          {showPassword ? (
                            <EyeOff
                              size={19}
                              color={colors.textMuted}
                            />
                          ) : (
                            <Eye size={19} color={colors.textMuted} />
                          )}
                        </Pressable>
                      }
                    />
                    <Pressable
                      onPress={handleForgotPassword}
                      style={s.forgotRow}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          s.forgotTxt,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {t('login.forgotPassword')}
                      </Text>
                    </Pressable>
                    {formError ? (
                      <Text
                        style={[
                          s.errorTxt,
                          { color: colors.error },
                        ]}
                      >
                        {formError}
                      </Text>
                    ) : null}
                    <HealingButton
                      title={t('login.signIn')}
                      variant="primary"
                      size="md"
                      onPress={handleLogin}
                      loading={formLoading || isLoading}
                    />
                  </>
                ) : null}

                {/* ── signup-email ─────────────────────────────── */}
                {step === 'signup-email' ? (
                  <>
                    <FloatingInput
                      label={t('login.emailLabel')}
                      value={email}
                      onChangeText={(v) => {
                        setEmail(v);
                        setFormError('');
                      }}
                      keyboardType="email-address"
                      autoComplete="email"
                      autoFocus
                      returnKeyType="next"
                      onSubmitEditing={handleEmailContinue}
                      colors={colors}
                      isDark={isDark}
                    />
                    {formError ? (
                      <Text
                        style={[
                          s.errorTxt,
                          { color: colors.error },
                        ]}
                      >
                        {formError}
                      </Text>
                    ) : null}
                    <HealingButton
                      title={t('login.continueBtn')}
                      variant="primary"
                      size="md"
                      onPress={handleEmailContinue}
                      disabled={!emailIsValid}
                    />
                  </>
                ) : null}

                {/* ── signup-password ──────────────────────────── */}
                {step === 'signup-password' ? (
                  <>
                    <FloatingInput
                      label={t('login.nameLabel')}
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                      autoComplete="name"
                      returnKeyType="next"
                      colors={colors}
                      isDark={isDark}
                    />
                    <FloatingInput
                      label={t('login.passwordLabel')}
                      value={password}
                      onChangeText={(v) => {
                        setPassword(v);
                        setFormError('');
                      }}
                      secureTextEntry={!showPassword}
                      autoComplete="new-password"
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={handleSignUp}
                      colors={colors}
                      isDark={isDark}
                      rightSlot={
                        <Pressable
                          onPress={() => setShowPassword((v) => !v)}
                          hitSlop={8}
                          accessibilityLabel={
                            showPassword
                              ? t('login.hidePassword')
                              : t('login.showPassword')
                          }
                        >
                          {showPassword ? (
                            <EyeOff
                              size={19}
                              color={colors.textMuted}
                            />
                          ) : (
                            <Eye size={19} color={colors.textMuted} />
                          )}
                        </Pressable>
                      }
                    />

                    {/* Password strength */}
                    {password.length > 0 ? (
                      <View style={s.strengthRow}>
                        {([1, 2, 3] as const).map((lvl) => (
                          <View
                            key={lvl}
                            style={[
                              s.strengthBar,
                              {
                                backgroundColor:
                                  pwStrength >= lvl
                                    ? pwStrengthColor
                                    : isDark
                                      ? 'rgba(255,255,255,0.10)'
                                      : 'rgba(132,121,200,0.15)',
                              },
                            ]}
                          />
                        ))}
                        <Text
                          style={[
                            s.strengthLbl,
                            {
                              color:
                                pwStrengthColor === 'transparent'
                                  ? colors.textMuted
                                  : pwStrengthColor,
                            },
                          ]}
                        >
                          {pwLabels[pwStrength]}
                        </Text>
                      </View>
                    ) : null}

                    <Text
                      style={[s.helperTxt, { color: colors.textMuted }]}
                    >
                      {t('login.passwordHelper')}
                    </Text>
                    {formError ? (
                      <Text
                        style={[
                          s.errorTxt,
                          { color: colors.error },
                        ]}
                      >
                        {formError}
                      </Text>
                    ) : null}
                    <HealingButton
                      title={t('login.createAccount')}
                      variant="primary"
                      size="md"
                      onPress={handleSignUp}
                      loading={formLoading || isLoading}
                    />
                  </>
                ) : null}

                {/* ── signup-otp ───────────────────────────────── */}
                {step === 'signup-otp' ? (
                  <>
                    <Text
                      style={[
                        s.otpSubtitle,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t('login.checkInboxSubtitle', {
                        email: email.trim(),
                      })}
                    </Text>

                    <Animated.View
                      style={[
                        s.otpRow,
                        { transform: [{ translateX: shakeAnim }] },
                      ]}
                    >
                      {otpDigits.map((digit, i) => (
                        <TextInput
                          key={i}
                          ref={(r) => {
                            otpRefs.current[i] = r;
                          }}
                          style={[
                            s.otpBox,
                            {
                              backgroundColor: digit
                                ? isDark
                                  ? 'rgba(132,121,200,0.22)'
                                  : 'rgba(132,121,200,0.12)'
                                : isDark
                                  ? 'rgba(255,255,255,0.06)'
                                  : 'rgba(132,121,200,0.06)',
                              color: colors.textPrimary,
                              borderColor: digit
                                ? colors.accent
                                : isDark
                                  ? 'rgba(255,255,255,0.16)'
                                  : 'rgba(132,121,200,0.24)',
                            },
                          ]}
                          value={digit}
                          onChangeText={(v) => handleOtpChange(i, v)}
                          onKeyPress={({ nativeEvent }) =>
                            handleOtpKeyPress(i, nativeEvent.key)
                          }
                          keyboardType="number-pad"
                          maxLength={OTP_LENGTH}
                          textAlign="center"
                          selectTextOnFocus
                          autoFocus={i === 0}
                        />
                      ))}
                    </Animated.View>

                    {otpError ? (
                      <Text
                        style={[
                          s.errorTxt,
                          {
                            color: colors.error,
                            textAlign: 'center',
                          },
                        ]}
                      >
                        {otpError}
                      </Text>
                    ) : null}

                    <HealingButton
                      title={t('login.verifyCode')}
                      variant="primary"
                      size="md"
                      onPress={() => handleVerifyOtp()}
                      loading={otpLoading || isLoading}
                      disabled={otpDigits.join('').length < OTP_LENGTH}
                    />

                    <Pressable
                      onPress={handleResendOtp}
                      disabled={resendCountdown > 0}
                      style={[
                        s.resendBtn,
                        resendCountdown > 0 && { opacity: 0.45 },
                      ]}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          s.resendTxt,
                          {
                            color:
                              resendCountdown > 0
                                ? colors.textMuted
                                : colors.accent,
                          },
                        ]}
                      >
                        {resendCountdown > 0
                          ? t('login.resendIn', {
                              seconds: resendCountdown,
                            })
                          : t('login.resendCode')}
                      </Text>
                    </Pressable>
                  </>
                ) : null}

                {/* ── forgot-password-otp ──────────────────────── */}
                {step === 'forgot-password-otp' ? (
                  <>
                    <Text style={[s.otpSubtitle, { color: colors.textSecondary }]}>
                      {t('login.forgotPasswordOtpSubtitle', { email: email.trim() })}
                    </Text>

                    <Animated.View
                      style={[
                        s.otpRow,
                        { transform: [{ translateX: shakeResetAnim }] },
                      ]}
                    >
                      {resetOtpDigits.map((digit, i) => (
                        <TextInput
                          key={i}
                          ref={(r) => { resetOtpRefs.current[i] = r; }}
                          style={[
                            s.otpBox,
                            {
                              backgroundColor: digit
                                ? isDark ? 'rgba(132,121,200,0.22)' : 'rgba(132,121,200,0.12)'
                                : isDark ? 'rgba(255,255,255,0.06)' : 'rgba(132,121,200,0.06)',
                              color: colors.textPrimary,
                              borderColor: digit
                                ? colors.accent
                                : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(132,121,200,0.24)',
                            },
                          ]}
                          value={digit}
                          onChangeText={(v) => handleResetOtpChange(i, v)}
                          onKeyPress={({ nativeEvent }) => handleResetOtpKeyPress(i, nativeEvent.key)}
                          keyboardType="number-pad"
                          maxLength={OTP_LENGTH}
                          textAlign="center"
                          selectTextOnFocus
                          autoFocus={i === 0}
                        />
                      ))}
                    </Animated.View>

                    {resetOtpError ? (
                      <Text style={[s.errorTxt, { color: colors.error, textAlign: 'center' }]}>
                        {resetOtpError}
                      </Text>
                    ) : null}

                    <HealingButton
                      title={t('login.continueBtn')}
                      variant="primary"
                      size="md"
                      onPress={() => handleResetOtpContinue()}
                      disabled={resetOtpDigits.join('').length < OTP_LENGTH}
                    />

                    <Pressable
                      onPress={handleResendResetOtp}
                      disabled={resendCountdown > 0}
                      style={[s.resendBtn, resendCountdown > 0 && { opacity: 0.45 }]}
                      hitSlop={8}
                    >
                      <Text
                        style={[
                          s.resendTxt,
                          { color: resendCountdown > 0 ? colors.textMuted : colors.accent },
                        ]}
                      >
                        {resendCountdown > 0
                          ? t('login.resendIn', { seconds: resendCountdown })
                          : t('login.resendCode')}
                      </Text>
                    </Pressable>
                  </>
                ) : null}

                {/* ── forgot-password-new ──────────────────────── */}
                {step === 'forgot-password-new' ? (
                  <>
                    <Text style={[s.otpSubtitle, { color: colors.textSecondary }]}>
                      {t('login.forgotPasswordNewSubtitle')}
                    </Text>

                    <FloatingInput
                      label={t('login.newPasswordPlaceholder')}
                      value={newPassword}
                      onChangeText={(v) => { setNewPassword(v); setResetError(''); }}
                      secureTextEntry={!showNewPassword}
                      autoComplete="new-password"
                      autoFocus
                      returnKeyType="next"
                      colors={colors}
                      isDark={isDark}
                      rightSlot={
                        <Pressable
                          onPress={() => setShowNewPassword((v) => !v)}
                          hitSlop={8}
                          accessibilityLabel={showNewPassword ? t('login.hidePassword') : t('login.showPassword')}
                        >
                          {showNewPassword ? (
                            <EyeOff size={19} color={colors.textMuted} />
                          ) : (
                            <Eye size={19} color={colors.textMuted} />
                          )}
                        </Pressable>
                      }
                    />

                    <FloatingInput
                      label={t('login.confirmPasswordPlaceholder')}
                      value={confirmPassword}
                      onChangeText={(v) => { setConfirmPassword(v); setResetError(''); }}
                      secureTextEntry={!showConfirmPassword}
                      autoComplete="new-password"
                      returnKeyType="done"
                      onSubmitEditing={handleResetPassword}
                      colors={colors}
                      isDark={isDark}
                      rightSlot={
                        <Pressable
                          onPress={() => setShowConfirmPassword((v) => !v)}
                          hitSlop={8}
                          accessibilityLabel={showConfirmPassword ? t('login.hidePassword') : t('login.showPassword')}
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={19} color={colors.textMuted} />
                          ) : (
                            <Eye size={19} color={colors.textMuted} />
                          )}
                        </Pressable>
                      }
                    />

                    {resetError ? (
                      <Text style={[s.errorTxt, { color: colors.error }]}>
                        {resetError}
                      </Text>
                    ) : null}

                    <HealingButton
                      title={t('login.resetPasswordBtn')}
                      variant="primary"
                      size="md"
                      onPress={handleResetPassword}
                      loading={resetLoading || isLoading}
                      disabled={newPassword.length < 8 || !confirmPassword}
                    />
                  </>
                ) : null}
              </View>
            ) : null}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientScreen>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    justifyContent: 'center',
  },

  // ── Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: 4,
  },
  backBtn: { padding: 8, marginLeft: -8, minWidth: 40 },
  backBtnPlaceholder: { width: 40 },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  langActive: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: 0.5,
  },

  // ── Welcome
  welcomeWrap: { gap: 0 },
  starsArea: { height: 72, position: 'relative' },
  starLg: { position: 'absolute', fontSize: 22 },
  starMd: { position: 'absolute', fontSize: 16 },
  starSm: { position: 'absolute', fontSize: 12 },

  brandArea: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  brandOrb: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  brandGlyph: { fontSize: 38 },
  brandTitle: {
    fontSize: 34,
    fontFamily: 'Lora_700Bold',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_400Regular',
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 23,
  },

  welcomeCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  divRow: { flexDirection: 'row', alignItems: 'center' },
  divLine: { flex: 1, height: 1 },
  divText: {
    paddingHorizontal: 12,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  googleG: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#4285F4',
  },
  googleLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  appleBtn: {
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  appleLabel: {
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: 0.1,
  },
  alreadyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  alreadyTxt: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  alreadyLink: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  termsText: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 17,
    fontFamily: 'PlusJakartaSans_400Regular',
    opacity: 0.65,
  },

  // ── Form card
  formCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  dot: { height: 6, borderRadius: 3 },
  stepTitle: {
    fontSize: 26,
    fontFamily: 'Lora_700Bold',
    letterSpacing: -0.3,
    marginBottom: 2,
  },
  emailChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginTop: -6,
    marginBottom: 2,
  },
  emailChipTxt: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    maxWidth: 220,
  },
  errorTxt: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_500Medium',
    marginTop: -4,
  },
  forgotRow: { alignSelf: 'flex-end', marginTop: -4 },
  forgotTxt: { fontSize: 13, fontFamily: 'PlusJakartaSans_500Medium' },

  // Password strength
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -4,
  },
  strengthBar: { flex: 1, height: 3, borderRadius: 2 },
  strengthLbl: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    minWidth: 44,
  },
  helperTxt: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_400Regular',
    lineHeight: 18,
    marginTop: -6,
  },

  // OTP
  otpSubtitle: {
    fontSize: 14,
    fontFamily: 'PlusJakartaSans_400Regular',
    lineHeight: 22,
    marginBottom: 4,
  },
  otpRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  otpBox: {
    flex: 1,
    height: 58,
    maxWidth: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  resendBtn: { alignItems: 'center', paddingVertical: 2 },
  resendTxt: { fontSize: 14, fontFamily: 'PlusJakartaSans_500Medium' },
});
