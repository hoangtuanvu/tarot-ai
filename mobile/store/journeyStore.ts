import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { streakApi, insightsApi, journeyApi } from '../services/api';
import type { Badge } from '../services/api';
import { queryClient } from '../utils/queryClient';

export type JourneyKey = 'feel' | 'heal' | 'reflect';

// Only the all-complete trigger gate is persisted locally.
// Journey step progress lives on the server — no local caching needed.
// / Chỉ lưu cổng trigger all-complete cục bộ.
// Các bước hành trình được lưu trên server — không cần cache cục bộ.
interface PersistedTrigger {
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

const STORAGE_KEY = 'journey_trigger_v2';
const LEGACY_STORAGE_KEY = 'journey_progress_v1'; // cleaned up on first load

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

function persist(data: PersistedTrigger): Promise<void> {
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

    // Optimistic in-memory update (no local cache — server is authoritative)
    // / Cập nhật tạm trong bộ nhớ (không cache cục bộ — server là nguồn chính)
    const newSteps = { ...state.completedSteps, [step]: true };
    set({ completedSteps: newSteps, lastResetDate: today });

    // Sync to server (authoritative source)
    // / Đồng bộ lên server (nguồn chính xác)
    try {
      const serverData = await journeyApi.completeStep(step);
      // Reconcile with server response
      set({
        completedSteps: {
          feel: serverData.feel,
          heal: serverData.heal,
          reflect: serverData.reflect,
        },
        lastResetDate: serverData.date,
      });
    } catch {
      // Keep optimistic state if offline — will resync on next loadJourney
    }

    await get().triggerAllCompleteIfNeeded();
  },

  triggerAllCompleteIfNeeded: async () => {
    const today = todayString();
    const state = get();
    const { feel, heal, reflect } = state.completedSteps;

    if (!feel || !heal || !reflect) return;
    if (state.allCompleteTriggeredDate === today) return;

    set({ allCompleteTriggeredDate: today });
    await persist({ allCompleteTriggeredDate: today });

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
      // / Hoàn tác cổng để có thể thử lại lần sau
      set({ allCompleteTriggeredDate: null });
      await persist({ allCompleteTriggeredDate: null });
      console.error('Failed to trigger all-complete actions:', e);
    }
  },

  clearStreakMilestone: () => {
    set({ pendingStreakMilestone: null });
  },

  loadJourney: async () => {
    const today = todayString();

    // One-time cleanup of the legacy cache key (journey_progress_v1).
    // / Dọn dẹp một lần key cache cũ (journey_progress_v1).
    AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {});

    // Read only the all-complete trigger guard (local-only — not on server).
    // / Chỉ đọc cổng trigger all-complete (chỉ cục bộ — không có trên server).
    let localAllCompleteTriggeredDate: string | null = null;
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as PersistedTrigger;
        localAllCompleteTriggeredDate = saved.allCompleteTriggeredDate ?? null;
      }
    } catch {
      // ignore
    }

    // Fetch from server (single authoritative source for step progress).
    // / Lấy từ server (nguồn duy nhất và chính xác cho tiến trình các bước).
    try {
      const serverData = await journeyApi.getToday();
      const steps = { feel: serverData.feel, heal: serverData.heal, reflect: serverData.reflect };
      set({
        completedSteps: steps,
        lastResetDate: serverData.date,
        allCompleteTriggeredDate: localAllCompleteTriggeredDate,
      });

      // If all steps are already done but the local trigger hasn't fired today,
      // fire it now (handles the case where the user completed on another device).
      // / Nếu tất cả các bước đã hoàn thành nhưng trigger cục bộ chưa chạy hôm nay,
      // kích hoạt ngay (xử lý trường hợp hoàn thành trên thiết bị khác).
      if (serverData.all_done && localAllCompleteTriggeredDate !== today) {
        await get().triggerAllCompleteIfNeeded();
      }
      return;
    } catch {
      // Offline — show blank state. Steps will reload when connection returns.
      // / Offline — hiển thị trạng thái trống. Các bước sẽ tải lại khi có mạng.
      set({
        completedSteps: { feel: false, heal: false, reflect: false },
        lastResetDate: today,
        allCompleteTriggeredDate: localAllCompleteTriggeredDate,
      });
    }
  },

  reset: async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    AsyncStorage.removeItem(LEGACY_STORAGE_KEY).catch(() => {});
    set({ completedSteps: { feel: false, heal: false, reflect: false }, lastResetDate: todayString(), allCompleteTriggeredDate: null, newlyEarnedBadges: [] });
  },
}));

