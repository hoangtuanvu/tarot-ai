import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { SupportedLanguage } from '../i18n';
import { setApiLanguage } from '../services/api';

const LANGUAGE_KEY = 'app_language';
const AUTO_ADVANCE_ENABLED_KEY = 'auto_advance_enabled';
const AUTO_ADVANCE_DURATION_KEY = 'auto_advance_duration';

export const AUTO_ADVANCE_DEFAULT_DURATION = 15; // seconds
export const AUTO_ADVANCE_MIN_DURATION = 5;
export const AUTO_ADVANCE_MAX_DURATION = 60;

interface SettingsState {
  language: SupportedLanguage;
  isLoaded: boolean;
  autoAdvanceEnabled: boolean;
  autoAdvanceDuration: number; // seconds
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  loadSettings: () => Promise<void>;
  setAutoAdvanceEnabled: (enabled: boolean) => Promise<void>;
  setAutoAdvanceDuration: (seconds: number) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  language: 'en',
  isLoaded: false,
  autoAdvanceEnabled: true,
  autoAdvanceDuration: AUTO_ADVANCE_DEFAULT_DURATION,

  setLanguage: async (lang: SupportedLanguage) => {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    setApiLanguage(lang);
    i18n.changeLanguage(lang);
    set({ language: lang });
  },

  setAutoAdvanceEnabled: async (enabled: boolean) => {
    await AsyncStorage.setItem(AUTO_ADVANCE_ENABLED_KEY, JSON.stringify(enabled));
    set({ autoAdvanceEnabled: enabled });
  },

  setAutoAdvanceDuration: async (seconds: number) => {
    const clamped = Math.max(AUTO_ADVANCE_MIN_DURATION, Math.min(AUTO_ADVANCE_MAX_DURATION, Math.round(seconds)));
    await AsyncStorage.setItem(AUTO_ADVANCE_DURATION_KEY, String(clamped));
    set({ autoAdvanceDuration: clamped });
  },

  loadSettings: async () => {
    try {
      const [storedLang, storedEnabled, storedDuration] = await AsyncStorage.multiGet([
        LANGUAGE_KEY,
        AUTO_ADVANCE_ENABLED_KEY,
        AUTO_ADVANCE_DURATION_KEY,
      ]);
      const lang = storedLang[1] as SupportedLanguage;
      const enabled = storedEnabled[1];
      const duration = storedDuration[1];

      const updates: Partial<SettingsState> = { isLoaded: true };

      if (lang && (lang === 'en' || lang === 'vi')) {
        setApiLanguage(lang);
        i18n.changeLanguage(lang);
        updates.language = lang;
      } else {
        setApiLanguage('en');
      }

      if (enabled !== null) {
        updates.autoAdvanceEnabled = JSON.parse(enabled) !== false;
      }

      if (duration !== null) {
        const parsed = parseInt(duration, 10);
        if (!isNaN(parsed)) {
          updates.autoAdvanceDuration = Math.max(AUTO_ADVANCE_MIN_DURATION, Math.min(AUTO_ADVANCE_MAX_DURATION, parsed));
        }
      }

      set(updates);
    } catch {
      set({ isLoaded: true });
    }
  },
}));
