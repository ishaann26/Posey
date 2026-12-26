import React, { createContext, useContext, useState } from 'react';
import type { SportId, AppSettings } from '../types';

const SPORT_KEY = 'posey-active-sport';
const SETTINGS_KEY = 'posey-settings';

const DEFAULT_SETTINGS: AppSettings = {
  mirrorDefault: true,
  showAngleLabels: true,
  minConfidence: 0.5,
  smoothingAlpha: 0.35,
  autoPrivacyNotice: true,
  recordLowConfidenceFrames: false,
};

interface SportContextValue {
  sport: SportId;
  setSport: (s: SportId) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

const SportContext = createContext<SportContextValue | null>(null);

export function SportProvider({ children }: { children: React.ReactNode }) {
  const [sport, setSportState] = useState<SportId>(() => {
    try {
      const saved = localStorage.getItem(SPORT_KEY);
      if (saved === 'cricket' || saved === 'volleyball' || saved === 'athletics' || saved === 'general_fitness') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'general_fitness';
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const setSport = (s: SportId) => {
    setSportState(s);
    try {
      localStorage.setItem(SPORT_KEY, s);
    } catch {
      // ignore
    }
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      // ignore
    }
  };

  return (
    <SportContext.Provider value={{ sport, setSport, settings, updateSettings, resetSettings }}>
      {children}
    </SportContext.Provider>
  );
}

export function useSport() {
  const ctx = useContext(SportContext);
  if (!ctx) throw new Error('useSport must be used inside SportProvider');
  return ctx;
}
