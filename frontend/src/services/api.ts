import type { AnalysisSession, UserProfile, SportId } from '../types';

const TOKEN_KEY = 'posey-auth-token';
const DEMO_SESSIONS_KEY = 'posey-demo-sessions';
const DEMO_PROFILE_KEY = 'posey-demo-profile';
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || '';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const json = await res.json();
      if (json?.detail) detail = typeof json.detail === 'string' ? json.detail : JSON.stringify(json.detail);
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; privacy_mode: string }>('/api/health'),

  register: (payload: {
    email: string;
    password: string;
    name: string;
    age?: number | null;
    preferred_sport: SportId;
    playing_level: string;
  }) =>
    request<{ access_token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<UserProfile>('/api/auth/me'),

  updateProfile: (payload: Partial<Pick<UserProfile, 'name' | 'age' | 'preferred_sport' | 'playing_level' | 'avatar_data'>>) =>
    request<UserProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  listSessions: (includeSeries = false) =>
    request<AnalysisSession[]>(`/api/sessions?include_series=${includeSeries}`),

  getSession: (id: string) => request<AnalysisSession>(`/api/sessions/${encodeURIComponent(id)}`),

  createSession: (session: Omit<AnalysisSession, 'user_id' | 'created_at'>) =>
    request<AnalysisSession>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(session),
    }),

  deleteSession: (id: string) =>
    request<void>(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  deleteAllSessions: () => request<void>('/api/sessions', { method: 'DELETE' }),
};

// Local demo storage (only used in explicit Demo Mode, never fabricates fake records)
export const demoStorage = {
  getSessions(): AnalysisSession[] {
    try {
      const raw = localStorage.getItem(DEMO_SESSIONS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  saveSession(session: AnalysisSession) {
    const existing = demoStorage.getSessions().filter((s) => s.id !== session.id);
    const next = [session, ...existing];
    try {
      localStorage.setItem(DEMO_SESSIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  },
  deleteSession(id: string) {
    const next = demoStorage.getSessions().filter((s) => s.id !== id);
    try {
      localStorage.setItem(DEMO_SESSIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  },
  clearAll() {
    try {
      localStorage.removeItem(DEMO_SESSIONS_KEY);
    } catch {
      // ignore
    }
  },
  getProfile(): UserProfile {
    try {
      const raw = localStorage.getItem(DEMO_PROFILE_KEY);
      if (raw) return JSON.parse(raw) as UserProfile;
    } catch {
      // ignore
    }
    return {
      id: 0,
      email: 'judge-demo@posey.local',
      name: 'Guest Athlete (Demo)',
      age: null,
      preferred_sport: 'general_fitness',
      playing_level: 'Evaluation Mode',
      avatar_data: null,
      created_at: new Date().toISOString(),
    };
  },
  saveProfile(profile: UserProfile) {
    try {
      localStorage.setItem(DEMO_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  },
};

export async function listUserSessions(isDemo: boolean, includeSeries = false): Promise<AnalysisSession[]> {
  if (isDemo) return demoStorage.getSessions();
  return api.listSessions(includeSeries);
}

export async function getUserSession(isDemo: boolean, id: string): Promise<AnalysisSession | null> {
  if (isDemo) return demoStorage.getSessions().find((s) => s.id === id) || null;
  return api.getSession(id);
}

export async function saveUserSession(isDemo: boolean, session: AnalysisSession): Promise<AnalysisSession> {
  if (isDemo) {
    demoStorage.saveSession(session);
    return session;
  }
  return api.createSession(session);
}

export async function deleteUserSession(isDemo: boolean, id: string): Promise<void> {
  if (isDemo) {
    demoStorage.deleteSession(id);
    return;
  }
  await api.deleteSession(id);
}

export async function deleteAllUserSessions(isDemo: boolean): Promise<void> {
  if (isDemo) {
    demoStorage.clearAll();
    return;
  }
  await api.deleteAllSessions();
}
