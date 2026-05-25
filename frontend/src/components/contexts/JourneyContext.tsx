import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../../services/api';

export interface JourneyState {
  feel: boolean;
  reflect: boolean;
  heal: boolean;
}

interface JourneyContextType {
  journeyProgress: JourneyState;
  updateStep: (step: 'feel' | 'reflect' | 'heal', completed: boolean) => Promise<void>;
  resetDaily: () => void;
  completedSteps: number;
}

const JourneyContext = createContext<JourneyContextType | undefined>(undefined);

function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

const EMPTY: JourneyState = { feel: false, reflect: false, heal: false };

export function JourneyProvider({ children }: { children: React.ReactNode }) {
  const [journeyProgress, setJourneyProgress] = useState<JourneyState>(EMPTY);

  // Load journey progress on mount — server is the sole authoritative source.
  // No localStorage fallback: the web app is always assumed to be online.
  // / Tải tiến trình hành trình khi mount — server là nguồn duy nhất và chính xác.
  // Không dùng localStorage fallback: web app luôn được giả định có kết nối mạng.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await apiClient.get<{ date: string; feel: boolean; heal: boolean; reflect: boolean }>('/journey/today');
        if (!cancelled) {
          setJourneyProgress({ feel: data.feel, heal: data.heal, reflect: data.reflect });
        }
      } catch {
        // Unauthenticated or server error — show empty state.
        // / Chưa xác thực hoặc lỗi server — hiển thị trạng thái trống.
        if (!cancelled) {
          setJourneyProgress(EMPTY);
        }
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const updateStep = async (step: 'feel' | 'reflect' | 'heal', completed: boolean) => {
    if (!completed) return; // Only support marking complete (not un-marking)

    // Optimistic in-memory update
    // / Cập nhật tạm trong bộ nhớ
    const newProgress = { ...journeyProgress, [step]: true };
    setJourneyProgress(newProgress);

    // Sync to server (best-effort)
    // / Đồng bộ lên server (cố gắng tốt nhất)
    try {
      const data = await apiClient.post<{ date: string; feel: boolean; heal: boolean; reflect: boolean }>(
        `/journey/complete/${step}`,
        {}
      );
      setJourneyProgress({ feel: data.feel, heal: data.heal, reflect: data.reflect });
    } catch {
      // Keep optimistic state if server unreachable
    }
  };

  const resetDaily = () => {
    setJourneyProgress(EMPTY);
  };

  const completedSteps = Object.values(journeyProgress).filter(Boolean).length;

  return (
    <JourneyContext.Provider value={{ journeyProgress, updateStep, resetDaily, completedSteps }}>
      {children}
    </JourneyContext.Provider>
  );
}

export function useJourneyProgress() {
  const context = useContext(JourneyContext);
  if (!context) {
    throw new Error('useJourneyProgress must be used within JourneyProvider');
  }
  return context;
}
