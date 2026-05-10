import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { streakApi, insightsApi } from '../services/api';
import type { Badge } from '../services/api';
import { queryClient } from '../utils/queryClient';

export type JourneyKey = 'feel' | 'heal' | 'reflect';

interface PersistedJourney {
  completedSteps: Record<JourneyKey, boolean>;
  lastResetDate: string;
  allCompleteTriggeredDate: string | null;
}

interface JourneyState {
  completedSteps: Record<JourneyKey, boolean>;
  lastResetDate: string;
  allCompleteTriggeredDate: string | null;
  newlyEarnedBadges: Badge[];
  pendingStreakMilestone: number | null;
  markComplete: (step: JourneyKey) => Promise<void>;
  triggerAllCompleteIfNeeded: () => Promise<void>;
  clearStreakMilestone: () => void;
  loadJourney: () => Promise<void>;
  reset: () => Promise<void>;
}

const STORAGE_KEY = 'journey_progress_v1';

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

function persist(data: PersistedJourney): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export const useJourneyStore = create<JourneyState>((set, get) => ({
  completedSteps: { feel: false, heal: false, reflect: false },
  lastResetDate: todayString(),
  allCompleteTriggeredDate: null,
  newlyEarnedBadges: [],
  pendingStreakMilestone: null,

  markComplete: async (step: JourneyKey) => {
    const today = todayString();
    const state = get();
    const newSteps = { ...state.completedSteps, [step]: true };
    await persist({ completedSteps: newSteps, lastResetDate: today, allCompleteTriggeredDate: state.allCompleteTriggeredDate });
    set({ completedSteps: newSteps, lastResetDate: today });
    await get().triggerAllCompleteIfNeeded();
  },

  triggerAllCompleteIfNeeded: async () => {
    const today = todayString();
    const state = get();
    const { feel, heal, reflect } = state.completedSteps;

    if (!feel || !heal || !reflect) return;
    if (state.allCompleteTriggeredDate === today) return;

    set({ allCompleteTriggeredDate: today });
    await persist({ completedSteps: state.completedSteps, lastResetDate: state.lastResetDate, allCompleteTriggeredDate: today });

    try {
      const [pingResult] = await Promise.all([
        streakApi.ping(),
        insightsApi.generateDaily(),
      ]);

      // Insight is now generated — invalidate cache so home + insights screens refresh
      await queryClient.invalidateQueries({ queryKey: ['insights', 'today'] });

      const STREAK_MILESTONE_BADGES: Record<string, number> = {
        streak_7: 7,
        streak_30: 30,
        streak_100: 100,
      };

      const earnedBadges = pingResult.newly_earned_badges ?? [];
      const milestoneBadge = earnedBadges.find(
        (b: Badge) => b.badge_type in STREAK_MILESTONE_BADGES
      );

      if (earnedBadges.length > 0) {
        set({
          newlyEarnedBadges: earnedBadges,
          ...(milestoneBadge ? { pendingStreakMilestone: STREAK_MILESTONE_BADGES[milestoneBadge.badge_type] } : {}),
        });
      }
    } catch (e) {
      // Revert gate so it can retry on next call
      set({ allCompleteTriggeredDate: null });
      const s = get();
      await persist({ completedSteps: s.completedSteps, lastResetDate: s.lastResetDate, allCompleteTriggeredDate: null });
      console.error('Failed to trigger all-complete actions:', e);
    }
  },

  clearStreakMilestone: () => {
    set({ pendingStreakMilestone: null });
  },

  loadJourney: async () => {
    const today = todayString();
    const blank = { completedSteps: { feel: false, heal: false, reflect: false } as Record<JourneyKey, boolean>, lastResetDate: today, allCompleteTriggeredDate: null, newlyEarnedBadges: [] };
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // No stored data — ensure in-memory state is clean (covers fresh install or post-delete/logout)
        set(blank);
        return;
      }
      const saved = JSON.parse(raw) as PersistedJourney;
      if (saved.lastResetDate !== today) {
        await AsyncStorage.removeItem(STORAGE_KEY);
        set(blank);
      } else {
        set({ completedSteps: saved.completedSteps, lastResetDate: today, allCompleteTriggeredDate: saved.allCompleteTriggeredDate ?? null });
      }
    } catch {
      // ignore — use defaults
    }
  },

  reset: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    set({ completedSteps: { feel: false, heal: false, reflect: false }, lastResetDate: todayString(), allCompleteTriggeredDate: null, newlyEarnedBadges: [] });
  },
}));
