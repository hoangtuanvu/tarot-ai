import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MoonStar, Sparkles } from 'lucide-react-native';

import { GradientScreen } from '../components/GradientScreen';
import { HealingButton } from '../components/HealingButton';
import { HealingCard } from '../components/HealingCard';
import { SectionHeader } from '../components/SectionHeader';
import { Gradients } from '../constants/theme';
import { useTheme } from '../constants/ThemeContext';
import { GOOGLE_SIGNIN_ERROR_CODES } from '../services/googleSignIn';
import { useAuthStore } from '../store/authStore';

let AppleAuthentication: any = null;
try {
  AppleAuthentication = require('expo-apple-authentication');
} catch (e) {
  console.warn('Apple Authentication not available (requires development build)');
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { loginWithGoogle, loginWithApple, loginAsDev, isLoading } = useAuthStore();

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
        Alert.alert(t('login.errorTitle'), t('login.googleDevelopmentBuildRequired'));
        return;
      }

      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleAppleLogin = async () => {
    if (!AppleAuthentication) {
      Alert.alert(t('login.errorTitle'), t('login.appleDevelopmentBuildRequired'));
      return;
    }

    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        Alert.alert(t('login.errorTitle'), t('login.genericError'));
        return;
      }

      const fullName = credential.fullName
        ? [credential.fullName.givenName, credential.fullName.familyName]
            .filter(Boolean)
            .join(' ')
        : undefined;

      await loginWithApple(credential.identityToken, credential.email, fullName || undefined);
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err?.code === 'ERR_REQUEST_CANCELED') return;
      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleDevLogin = async () => {
    try {
      await loginAsDev();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      Alert.alert(t('login.devLoginFailed'), err?.message || t('common.unknownError'));
    }
  };

  return (
    <GradientScreen colors={Gradients.tarot}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.hero}>
          <View
            style={[
              s.badge,
              { backgroundColor: colors.accentLight, borderColor: colors.border },
            ]}
          >
            <MoonStar size={16} color={colors.accent} strokeWidth={1.8} />
            <Text style={[s.badgeText, { color: colors.accent }]}>{t('login.welcomeEyebrow')}</Text>
          </View>

          <Sparkles size={58} color={colors.accent} strokeWidth={1.6} />
          <Text style={[s.title, { color: colors.textPrimary }]}>{t('login.title')}</Text>
          <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('login.subtitle')}</Text>
        </View>

        <HealingCard variant="elevated" style={s.card}>
          <SectionHeader title={t('login.inviteTitle')} />
          <Text style={[s.body, { color: colors.textSecondary }]}>{t('login.inviteBody')}</Text>

          <HealingButton
            title={t('login.continueWithGoogle')}
            variant="outline"
            onPress={handleGoogleLogin}
            loading={isLoading}
            leftSlot={<Text style={s.googleIcon}>G</Text>}
          />

          <View style={s.divider}>
            <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[s.dividerText, { color: colors.textMuted }]}>{t('login.orDivider')}</Text>
            <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {Platform.OS === 'ios' && AppleAuthentication ? (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={
                isDark
                  ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                  : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
              }
              cornerRadius={14}
              style={s.appleBtn}
              onPress={handleAppleLogin}
            />
          ) : null}

          {Platform.OS === 'ios' && !AppleAuthentication ? (
            <HealingButton
              title={t('login.continueWithApple')}
              onPress={handleAppleLogin}
              style={{
                backgroundColor: isDark ? '#FFFFFF' : '#111111',
                borderColor: isDark ? '#FFFFFF' : '#111111',
              }}
              textStyle={{ color: isDark ? '#111111' : '#FFFFFF' }}
            />
          ) : null}

          {process.env.EXPO_PUBLIC_BYPASS_AUTH === 'true' ? (
            <HealingButton
              title={t('login.skipAuthDev')}
              variant="primary"
              onPress={handleDevLogin}
              loading={isLoading}
            />
          ) : null}
        </HealingCard>
      </ScrollView>
    </GradientScreen>
  );
}

const s = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 18,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 30,
    marginTop: 14,
    marginBottom: 8,
    fontFamily: 'Lora_700Bold',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 280,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  card: {
    borderRadius: 28,
    padding: 20,
    gap: 14,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: 'PlusJakartaSans_400Regular',
  },
  googleIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4285F4',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  appleBtn: {
    width: '100%',
    height: 52,
  },
});
