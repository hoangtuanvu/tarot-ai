import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { SupportedLanguage } from '../i18n';
import { setApiLanguage } from '../services/api';

const LANGUAGE_KEY = 'app_language';

interface SettingsState {
  language: SupportedLanguage;
  isLoaded: boolean;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  loadSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  language: 'en',
  isLoaded: false,

  setLanguage: async (lang: SupportedLanguage) => {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
    setApiLanguage(lang);
    i18n.changeLanguage(lang);
    set({ language: lang });
  },

  loadSettings: async () => {
    try {
      const storedLang = await AsyncStorage.getItem(LANGUAGE_KEY);
      const lang = storedLang as SupportedLanguage;

      if (lang && (lang === 'en' || lang === 'vi')) {
        setApiLanguage(lang);
        i18n.changeLanguage(lang);
        set({ language: lang, isLoaded: true });
      } else {
        setApiLanguage('en');
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },
}));
