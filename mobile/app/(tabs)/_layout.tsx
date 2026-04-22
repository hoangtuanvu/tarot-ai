import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform, Animated, Easing } from 'react-native';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../constants/ThemeContext';
import { AccentGradient } from '../../constants/theme';
import { BookOpen, Heart, Home, Sparkles, User, type LucideIcon } from 'lucide-react-native';

function TabIcon({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return (
    <Icon
      size={24}
      color={focused ? colors.accent : colors.textMuted}
      strokeWidth={focused ? 1 : 1.6}
      fill={focused ? colors.accent : 'none'}
    />
  );
}

function TarotPillIcon({ focused }: { focused: boolean }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (focused) {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      pulseLoop.current.start();
      return () => {
        pulseLoop.current?.stop();
      };
    }
    pulseLoop.current?.stop();
    pulse.setValue(0);
    return undefined;
  }, [focused, pulse]);

  const auraScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });

  const auraOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.16, 0.34],
  });

  return (
    <View style={styles.tarotWrap}>
      {focused && (
        <>
          <Animated.View
            style={[
              styles.tarotAura,
              {
                backgroundColor: colors.roseGlow,
                opacity: auraOpacity,
                transform: [{ scale: auraScale }],
              },
            ]}
          />
          <LinearGradient
            colors={AccentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.tarotIndicator}
          />
        </>
      )}
      {focused ? (
        <LinearGradient
          colors={AccentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tarotPill}
        >
          <Sparkles color="#FFFFFF" size={20} strokeWidth={2.1} />
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.tarotPill,
            {
              backgroundColor: colors.accentSubtle,
              borderColor: 'rgba(162,152,210,0.22)',
            },
          ]}
        >
          <Sparkles color={colors.textMuted} size={20} strokeWidth={1.8} />
        </View>
      )}
    </View>
  );
}

function EnhancedTabButton({ children, onPress, ...rest }: any) {
  const handlePress = (e: any) => {
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      Haptics.selectionAsync();
    }
    onPress?.(e);
  };
  return (
    <TouchableOpacity {...rest} onPress={handlePress} activeOpacity={0.7}>
      {children}
    </TouchableOpacity>
  );
}

export default function TabsLayout() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView intensity={85} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.tabBarBg }]} />
          ),
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 74,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 12,
          position: 'absolute',
          shadowColor: colors.accent,
          shadowOpacity: isDark ? 0.2 : 0.12,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -2 },
          elevation: 10,
        },
        tabBarItemStyle: { paddingTop: 4, paddingBottom: 1 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Home} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: t('tabs.journal'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={BookOpen} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="tarot"
        options={{
          title: t('tabs.tarot'),
          tabBarIcon: ({ focused }) => <TarotPillIcon focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="gratitude"
        options={{
          title: t('tabs.gratitude'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={Heart} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ focused }) => <TabIcon Icon={User} focused={focused} />,
          tabBarButton: (props) => <EnhancedTabButton {...props} />,
        }}
      />
      <Tabs.Screen name="reflect" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    position: 'relative',
  },
  activeDot: {
    position: 'absolute',
    bottom: -5,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  tarotWrap: {
    width: 62,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarotAura: {
    position: 'absolute',
    width: 62,
    height: 44,
    borderRadius: 22,
  },
  tarotIndicator: {
    position: 'absolute',
    top: 7,
    width: 28,
    height: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  tarotPill: {
    width: 60,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    shadowColor: '#E47A9B',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
});
