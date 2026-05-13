import React, { createContext, useContext, useState, useEffect } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, DarkColors, Gradients, DarkGradients } from './theme';

type ThemeMode = 'light' | 'dark' | 'auto';

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: typeof Colors;
  gradients: typeof Gradients | typeof DarkGradients;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'auto',
  isDark: false,
  colors: Colors,
  gradients: Gradients,
  setMode: () => {},
});

const THEME_KEY = 'theme_mode';

/**
 * Force native iOS userInterfaceStyle to match the JS theme.
 *
 * EN: Without this, when the user picks "Dark" manually but the system is in
 *     Light mode, iOS native chrome (modal sheets, status bar, keyboard,
 *     action sheets) stays light while the app renders dark — causing a
 *     visible mismatch vs. "Auto + system=dark".
 * VI: Nếu không gọi, khi người dùng chọn "Tối" thủ công nhưng hệ thống đang
 *     ở chế độ Sáng, các thành phần iOS native (sheet, status bar, bàn phím,
 *     action sheet) vẫn sáng trong khi app tối — gây khác biệt rõ rệt so với
 *     "Tự động + hệ thống tối".
 */
function applyNativeColorScheme(mode: ThemeMode) {
  // `setColorScheme` is available on RN 0.71+. null = follow system.
  const setColorScheme = (Appearance as unknown as {
    setColorScheme?: (scheme: 'light' | 'dark' | null) => void;
  }).setColorScheme;
  if (typeof setColorScheme === 'function') {
    setColorScheme(mode === 'auto' ? null : mode);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('auto');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((stored) => {
      if (stored === 'light' || stored === 'dark' || stored === 'auto') {
        setModeState(stored);
        applyNativeColorScheme(stored);
      } else {
        applyNativeColorScheme('auto');
      }
    });
  }, []);

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
    applyNativeColorScheme(newMode);
    AsyncStorage.setItem(THEME_KEY, newMode);
  };

  const isDark = mode === 'dark' || (mode === 'auto' && systemScheme === 'dark');
  const colors = isDark ? DarkColors : Colors;
  const gradients = isDark ? DarkGradients : Gradients;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, gradients, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
