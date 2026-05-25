/**
 * SoftUpdateBanner
 *
 * Dismissable bottom card shown when the running app version is below the
 * server-configured latest_version but still above minimum_version. The
 * user can tap "Update" to go to the store, or "Later" to dismiss for the
 * rest of the session.
 *
 * Design: HealingLinh healing / celestial aesthetic — warm white card with
 * teal gradient accent stripe, Lora serif title, Sparkles icon, gradient CTA.
 * Slides up from the bottom; plays exit animation before unmounting.
 *
 * / Banner gợi ý cập nhật — có thể bỏ qua. Hiện khi phiên bản app thấp hơn
 * latest_version nhưng vẫn cao hơn minimum_version. Card trượt lên từ phía
 * dưới; có hiệu ứng thoát trước khi ẩn.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { Colors } from '../constants/theme';

interface SoftUpdateBannerProps {
  visible: boolean;
  storeUrl: string | null;
}

export function SoftUpdateBanner({ visible, storeUrl }: SoftUpdateBannerProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [dismissed, setDismissed] = useState(false);
  // shouldRender stays true during the exit animation so the card stays
  // mounted long enough to slide down before being removed from the tree.
  // / shouldRender ở true trong suốt hiệu ứng thoát để card không bị unmount
  // quá sớm trước khi kết thúc animation.
  const [shouldRender, setShouldRender] = useState(false);

  const translateY = useRef(new Animated.Value(260)).current;

  const shouldShow = visible && !dismissed;

  useEffect(() => {
    if (shouldShow) {
      setShouldRender(true);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 55,
        friction: 11,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: 260,
        duration: 280,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setShouldRender(false);
      });
    }
  }, [shouldShow, translateY]);

  if (!shouldRender) return null;

  const handleUpdate = () => {
    if (storeUrl) {
      Linking.openURL(storeUrl).catch(() => {
        const fallback =
          Platform.OS === 'ios'
            ? 'https://apps.apple.com/app/healinglinh/id6766048466'
            : 'https://play.google.com/store';
        Linking.openURL(fallback).catch(() => {});
      });
    }
    setDismissed(true);
  };

  const handleDismiss = () => setDismissed(true);

  return (
    <Animated.View
      style={[
        styles.container,
        { bottom: insets.bottom + 20 },
        { transform: [{ translateY }] },
      ]}
    >
      {/* Teal gradient top stripe */}
      <LinearGradient
        colors={[Colors.accentTeal, Colors.accent]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topStripe}
      />

      <View style={styles.card}>
        {/* Icon + text */}
        <View style={styles.iconRow}>
          <View style={styles.iconBadge}>
            <Sparkles size={20} color={Colors.accent} strokeWidth={1.8} />
          </View>
          <View style={styles.textGroup}>
            <Text style={styles.title}>{t('appUpdate.softTitle')}</Text>
            <Text style={styles.body} numberOfLines={2}>
              {t('appUpdate.softBody')}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [styles.updateBtn, pressed && styles.updateBtnPressed]}
            onPress={handleUpdate}
            accessibilityRole="button"
            accessibilityLabel={t('appUpdate.softUpdate')}
          >
            <LinearGradient
              colors={[Colors.accentTeal, Colors.accentDark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.updateBtnGradient}
            >
              <Text style={styles.updateBtnText}>{t('appUpdate.softUpdate')}</Text>
            </LinearGradient>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.laterBtn, pressed && styles.laterBtnPressed]}
            onPress={handleDismiss}
            accessibilityRole="button"
            accessibilityLabel={t('appUpdate.softLater')}
          >
            <Text style={styles.laterBtnText}>{t('appUpdate.softLater')}</Text>
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: Colors.accentDark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.20,
    shadowRadius: 24,
  },
  topStripe: {
    height: 3,
  },
  card: {
    backgroundColor: Colors.white,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    gap: 16,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: Colors.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textGroup: {
    flex: 1,
    paddingTop: 2,
  },
  title: {
    fontFamily: 'Lora_700Bold',
    fontSize: 15,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  body: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  updateBtn: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  updateBtnPressed: {
    opacity: 0.84,
  },
  updateBtnGradient: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  updateBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    color: Colors.white,
    letterSpacing: 0.2,
  },
  laterBtn: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  laterBtnPressed: {
    backgroundColor: Colors.accentSubtle,
  },
  laterBtnText: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 14,
    color: Colors.textMuted,
  },
});
