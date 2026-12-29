import type { AppMode } from '../context/ModeContext';
import type { LanguageCode } from '../i18n/types';
import { API_BASE_URL } from './apiConfig';

export { API_BASE_URL };

export type ThemeMode = 'light' | 'dark';

export const TOKEN_STORAGE_KEY = 'astrakrish_jwt_token';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  preferred_mode: AppMode;
  preferred_theme: ThemeMode;
  preferred_language?: LanguageCode;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface BackendSavedFarm {
  id: number;
  name: string;
  state: string;
  district: string;
  lat: number;
  lng: number;
  is_pinned: boolean;
  khasra_number?: string;
  area_acres?: number | null;
  polygon_json?: string | null;
  created_at: string;
}

export interface BackendChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thumbnails?: string[] | null;
  meta?: { label?: string } | null;
  created_at?: string;
}

export interface BackendChatSession {
  id: string;
  title: string;
  location_name: string;
  language: string;
  mode: AppMode;
  updated_at?: string;
  messages: BackendChatMessage[];
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string };
    if (data?.detail) return data.detail;
  } catch {
    // ignore
  }
  return `Request failed (${res.status})`;
}

export interface ApiFetchRetryOptions {
  retries?: number;
  onWakingUp?: (attempt: number) => void;
}

function isRetryableStatus(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  retryOpts: ApiFetchRetryOptions = {}
): Promise<T> {
  const maxRetries = retryOpts.retries ?? 0;
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35000);
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        signal: options.signal ?? controller.signal,
      });
      if (!res.ok) {
        if (attempt < maxRetries && isRetryableStatus(res.status)) {
          retryOpts.onWakingUp?.(attempt + 1);
          await sleepMs(2500 * (attempt + 1));
          continue;
        }
        throw new Error(await parseError(res));
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const isNetworkErr =
        err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(String(err));
      if (attempt < maxRetries && (isTimeout || isNetworkErr)) {
        retryOpts.onWakingUp?.(attempt + 1);
        await sleepMs(2500 * (attempt + 1));
        continue;
      }
      if (isTimeout || isNetworkErr) {
        throw new Error('NETWORK_COLD_START', { cause: err });
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('NETWORK_COLD_START');
}

export const authApi = {
  register: (
    payload: { name: string; email: string; password: string },
    onWakingUp?: (attempt: number) => void
  ) =>
    apiFetch<AuthResponse>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      null,
      { retries: 2, onWakingUp }
    ),
  login: (
    payload: { email: string; password: string },
    onWakingUp?: (attempt: number) => void
  ) =>
    apiFetch<AuthResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      null,
      { retries: 2, onWakingUp }
    ),
  me: (token: string) =>
    apiFetch<{ user: UserProfile }>('/api/auth/me', { method: 'GET' }, token, { retries: 1 }),
  updatePreferences: (
    token: string,
    payload: {
      preferred_mode?: AppMode;
      preferred_theme?: ThemeMode;
      preferred_language?: LanguageCode;
    }
  ) =>
    apiFetch<{ user: UserProfile }>(
      '/api/auth/preferences',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),
};

export const farmsApi = {
  list: (token: string) =>
    apiFetch<{ farms: BackendSavedFarm[] }>('/api/user/farms', { method: 'GET' }, token),
  create: (
    token: string,
    payload: {
      name: string;
      state: string;
      district?: string;
      lat: number;
      lng: number;
      is_pinned?: boolean;
      khasra_number?: string;
      area_acres?: number | null;
      polygon_json?: string | null;
    }
  ) =>
    apiFetch<{ farm: BackendSavedFarm }>(
      '/api/user/farms',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),
  remove: (token: string, farmId: number) =>
    apiFetch<{ deleted: boolean; id: number }>(
      `/api/user/farms/${farmId}`,
      { method: 'DELETE' },
      token
    ),
};

export const chatsApi = {
  list: (token: string) =>
    apiFetch<{ sessions: BackendChatSession[] }>('/api/user/chats', { method: 'GET' }, token),
  upsert: (token: string, session: BackendChatSession) =>
    apiFetch<{ saved: boolean; id: string; updated_at: string }>(
      '/api/user/chats',
      { method: 'POST', body: JSON.stringify(session) },
      token
    ),
  remove: (token: string, sessionId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/user/chats/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
      token
    ),
};
