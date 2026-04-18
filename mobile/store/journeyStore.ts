import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type JourneyKey = 'feel' | 'heal' | 'reflect';

interface JourneyState {
  completedSteps: Record<JourneyKey, boolean>;
  lastResetDate: string;
  markComplete: (step: JourneyKey) => Promise<void>;
  loadJourney: () => Promise<void>;
}

const STORAGE_KEY = 'journey_progress_v1';

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

export const useJourneyStore = create<JourneyState>((set, get) => ({
  completedSteps: { feel: false, heal: false, reflect: false },
  lastResetDate: todayString(),

  markComplete: async (step: JourneyKey) => {
    const today = todayString();
    const newSteps = { ...get().completedSteps, [step]: true };
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completedSteps: newSteps, lastResetDate: today }),
    );
    set({ completedSteps: newSteps, lastResetDate: today });
  },

  loadJourney: async () => {
    const today = todayString();
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { completedSteps: Record<JourneyKey, boolean>; lastResetDate: string };
      if (saved.lastResetDate !== today) {
        await AsyncStorage.removeItem(STORAGE_KEY);
        set({ completedSteps: { feel: false, heal: false, reflect: false }, lastResetDate: today });
      } else {
        set({ completedSteps: saved.completedSteps, lastResetDate: today });
      }
    } catch {
      // ignore — use defaults
    }
  },
}));
