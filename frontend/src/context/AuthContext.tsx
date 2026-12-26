import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, demoStorage, getStoredToken, setStoredToken } from '../services/api';
import type { UserProfile, SportId } from '../types';

const DEMO_FLAG_KEY = 'posey-demo-mode';

interface AuthContextValue {
  user: UserProfile | null;
  isDemo: boolean;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    password: string;
    name: string;
    age?: number | null;
    preferred_sport: SportId;
    playing_level: string;
  }) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'age' | 'preferred_sport' | 'playing_level' | 'avatar_data'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isDemo, setIsDemo] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const token = getStoredToken();
      if (token) {
        try {
          const me = await api.me();
          if (active) {
            setUser(me);
            setIsDemo(false);
          }
          setLoading(false);
          return;
        } catch {
          setStoredToken(null);
        }
      }
      try {
        if (localStorage.getItem(DEMO_FLAG_KEY) === '1' && active) {
          setUser(demoStorage.getProfile());
          setIsDemo(true);
        }
      } catch {
        // ignore
      }
      if (active) setLoading(false);
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setStoredToken(res.access_token);
    try {
      localStorage.removeItem(DEMO_FLAG_KEY);
    } catch {
      // ignore
    }
    setUser(res.user);
    setIsDemo(false);
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      password: string;
      name: string;
      age?: number | null;
      preferred_sport: SportId;
      playing_level: string;
    }) => {
      const res = await api.register(payload);
      setStoredToken(res.access_token);
      try {
        localStorage.removeItem(DEMO_FLAG_KEY);
      } catch {
        // ignore
      }
      setUser(res.user);
      setIsDemo(false);
    },
    [],
  );

  const enterDemoMode = useCallback(() => {
    setStoredToken(null);
    try {
      localStorage.setItem(DEMO_FLAG_KEY, '1');
    } catch {
      // ignore
    }
    setUser(demoStorage.getProfile());
    setIsDemo(true);
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    try {
      localStorage.removeItem(DEMO_FLAG_KEY);
    } catch {
      // ignore
    }
    setUser(null);
    setIsDemo(false);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'name' | 'age' | 'preferred_sport' | 'playing_level' | 'avatar_data'>>) => {
      if (isDemo) {
        const next: UserProfile = { ...(user || demoStorage.getProfile()), ...patch };
        demoStorage.saveProfile(next);
        setUser(next);
        return;
      }
      const updated = await api.updateProfile(patch);
      setUser(updated);
    },
    [isDemo, user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemo,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        enterDemoMode,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
