import React, { createContext, useContext, useEffect, useState } from 'react';

export interface JourneyState {
  feel: boolean;
  reflect: boolean;
  heal: boolean;
}

interface JourneyContextType {
  journeyProgress: JourneyState;
  updateStep: (step: 'feel' | 'reflect' | 'heal', completed: boolean) => void;
  resetDaily: () => void;
  completedSteps: number;
}

const JourneyContext = createContext<JourneyContextType | undefined>(undefined);

export function JourneyProvider({ children }: { children: React.ReactNode }) {
  const [journeyProgress, setJourneyProgress] = useState<JourneyState>({
    feel: false,
    reflect: false,
    heal: false
  });

  // Load journey progress on mount
  useEffect(() => {
    loadJourneyProgress();
  }, []);

  // Listen for storage changes from other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'journeyProgress') {
        loadJourneyProgress();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const loadJourneyProgress = () => {
    const today = new Date().toISOString().split('T')[0];
    const storedData = localStorage.getItem('journeyProgress');

    if (storedData) {
      const data = JSON.parse(storedData);
      // Check if data is from today
      if (data.date === today) {
        setJourneyProgress(data.progress);
        return;
      }
    }

    // Reset for new day
    const resetProgress = { feel: false, reflect: false, heal: false };
    saveJourneyProgress(resetProgress);
  };

  const saveJourneyProgress = (progress: JourneyState) => {
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('journeyProgress', JSON.stringify({
      date: today,
      progress,
      lastUpdated: new Date().toISOString()
    }));
    
    // Dispatch event for real-time updates
    window.dispatchEvent(new CustomEvent('journeyProgressUpdated', { detail: progress }));
  };

  const updateStep = (step: 'feel' | 'reflect' | 'heal', completed: boolean) => {
    const newProgress = { ...journeyProgress, [step]: completed };
    setJourneyProgress(newProgress);
    saveJourneyProgress(newProgress);
  };

  const resetDaily = () => {
    const resetProgress = { feel: false, reflect: false, heal: false };
    setJourneyProgress(resetProgress);
    saveJourneyProgress(resetProgress);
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