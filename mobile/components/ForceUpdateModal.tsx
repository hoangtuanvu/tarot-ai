/**
 * ForceUpdateModal
 *
 * Full-screen, non-dismissable modal shown when the running app version is
 * below the server-configured minimum_version.  The user MUST update before
 * they can continue using the app.
 *
 * Design: HealingLinh healing / celestial aesthetic — warm beige background
 * with subtle teal gradient overlays, decorative ring circles, Sparkles icon
 * in a teal gradient badge, Lora serif title, gradient CTA button.
 * No back gesture, no "Later" button.
 *
 * / Màn hình bắt buộc cập nhật — không thể bỏ qua. Hiện khi phiên bản app
 * thấp hơn minimum_version từ server. Thiết kế: nền beige ấm, gradient teal
 * nhẹ, vòng trang trí, icon Sparkles trong badge gradient, tiêu đề Lora serif.
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
  BackHandler,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { Colors } from '../constants/theme';

interface ForceUpdateModalProps {
  visible: boolean;
  storeUrl: string | null;
}

export function ForceUpdateModal({ visible, storeUrl }: ForceUpdateModalProps) {
  const { t } = useTranslation();

  // Disable the Android hardware back button — user must update.
  // / Tắt nút back phần cứng Android — bắt buộc cập nhật.
  React.useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible]);

  const handleUpdate = () => {
    if (storeUrl) {
      Linking.openURL(storeUrl).catch(() => {
        // Fallback: if the custom URL fails, open the default store for the
        // platform. Silently ignore if that also fails.
        // / Fallback: mở store mặc định nếu URL tuỳ chỉnh thất bại.
        const fallback =
          Platform.OS === 'ios'
            ? 'https://apps.apple.com/app/healinglinh/id6766048466'
            : 'https://play.google.com/store';
        Linking.openURL(fallback).catch(() => {});
      });
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.container}>
        {/* Decorative top teal gradient wash */}
        <LinearGradient
          colors={[Colors.accentLight, 'transparent']}
          style={styles.topGradient}
          pointerEvents="none"
        />

        {/* Decorative bottom gradient wash */}
        <LinearGradient
          colors={['transparent', Colors.accentMid]}
          style={styles.bottomGradient}
          pointerEvents="none"
        />

        {/* Decorative rings — celestial feel */}
        <View style={[styles.ring, styles.ringTopRight]} pointerEvents="none" />
        <View style={[styles.ring, styles.ringBottomLeft]} pointerEvents="none" />

        {/* Main content */}
        <View style={styles.content}>
          {/* Icon badge */}
          <View style={styles.iconWrap}>
            <LinearGradient
              colors={[Colors.accentTeal, Colors.accentDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconCircle}
            >
              <Sparkles size={38} color={Colors.white} strokeWidth={1.6} />
            </LinearGradient>
          </View>

          <Text style={styles.title}>{t('appUpdate.forceTitle')}</Text>
          <Text style={styles.body}>{t('appUpdate.forceBody')}</Text>

          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={handleUpdate}
            accessibilityRole="button"
            accessibilityLabel={t('appUpdate.forceButton')}
          >
            <LinearGradient
              colors={[Colors.accentTeal, Colors.accentDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>{t('appUpdate.forceButton')}</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  ring: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1,
  },
  ringTopRight: {
    width: 320,
    height: 320,
    top: -80,
    right: -90,
    borderColor: Colors.accentLight,
  },
  ringBottomLeft: {
    width: 260,
    height: 260,
    bottom: -40,
    left: -80,
    borderColor: Colors.accentTealSubtle,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 36,
    zIndex: 1,
  },
  iconWrap: {
    marginBottom: 36,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 10,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Lora_700Bold',
    fontSize: 28,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 36,
  },
  body: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 16,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 44,
  },
  button: {
    alignSelf: 'stretch',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonPressed: {
    opacity: 0.86,
  },
  buttonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  buttonText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    color: Colors.white,
    letterSpacing: 0.4,
  },
});
