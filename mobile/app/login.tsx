import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../constants/ThemeContext';
import { GOOGLE_SIGNIN_ERROR_CODES } from '../services/googleSignIn';
import { Sparkles } from 'lucide-react-native';

// Conditionally import Apple Authentication (not available in Expo Go)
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
        Alert.alert(
          t('login.errorTitle'),
          'Google Sign-In requires a development build. Please build the app with EAS or use a simulator.'
        );
        return;
      }
      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleAppleLogin = async () => {
    if (!AppleAuthentication) {
      Alert.alert(
        t('login.errorTitle'),
        'Apple Sign-In requires a development build. Please build the app with EAS or use a simulator.'
      );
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
        ? [credential.fullName.givenName, credential.fullName.familyName].filter(Boolean).join(' ')
        : undefined;

      await loginWithApple(credential.identityToken, credential.email, fullName || undefined);
      router.replace('/(tabs)/home');
    } catch (err: any) {
      if (err.code === 'ERR_REQUEST_CANCELED') return;
      const message = err?.response?.data?.detail || err?.message || t('login.genericError');
      Alert.alert(t('login.loginFailed'), message);
    }
  };

  const handleDevLogin = async () => {
    try {
      await loginAsDev();
      router.replace('/(tabs)/home');
    } catch (err: any) {
      Alert.alert('Dev Login Failed', err?.message || 'Unknown error');
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.bg }]}>
      <View style={s.header}>
        <Sparkles size={64} color={colors.accent} strokeWidth={1.5} />
        <Text style={[s.title, { color: colors.textPrimary }]}>{t('login.title')}</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{t('login.subtitle')}</Text>
      </View>

      <View style={[s.card, { backgroundColor: colors.cardBg }]}>
        {/* Google Sign-In */}
        <TouchableOpacity
          style={[s.googleBtn, { borderColor: colors.borderMed }, isLoading && s.disabled]}
          onPress={handleGoogleLogin}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <>
              <Text style={s.googleIcon}>G</Text>
              <Text style={[s.btnText, { color: colors.textPrimary }]}>
                {t('login.continueWithGoogle')}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View style={s.divider}>
          <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[s.dividerText, { color: colors.textMuted }]}>{t('login.orDivider')}</Text>
          <View style={[s.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Apple Sign-In */}
        {Platform.OS === 'ios' && AppleAuthentication && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={
              isDark
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={12}
            style={s.appleBtn}
            onPress={handleAppleLogin}
          />
        )}
        
        {/* Fallback for Expo Go */}
        {Platform.OS === 'ios' && !AppleAuthentication && (
          <TouchableOpacity
            style={[s.appleBtn, s.googleBtn, { borderColor: colors.borderMed, backgroundColor: isDark ? '#fff' : '#000' }]}
            onPress={handleAppleLogin}
            activeOpacity={0.8}
          >
            <Text style={[s.btnText, { color: isDark ? '#000' : '#fff' }]}>
              {t('login.continueWithApple')}
            </Text>
          </TouchableOpacity>
        )}

        {/* Dev Mode Skip Auth Button */}
        {process.env.EXPO_PUBLIC_BYPASS_AUTH === 'true' && (
          <TouchableOpacity
            style={[s.devBtn, { backgroundColor: colors.accent }]}
            onPress={handleDevLogin}
            disabled={isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[s.devBtnText, { color: '#fff' }]}>
                🔧 {t('login.skipAuthDev')}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  title: { fontSize: 28, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  subtitle: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: 20 },
  card: { borderRadius: 24, padding: 24 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  googleIcon: { fontSize: 20, fontWeight: '700', color: '#4285F4' },
  btnText: { fontSize: 15, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { paddingHorizontal: 12, fontSize: 13 },
  appleBtn: { width: '100%', height: 52 },
  disabled: { opacity: 0.5 },
  devBtn: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    alignItems: 'center',
  },
  devBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
