import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  authApi,
  getStoredToken,
  setStoredToken,
  type ThemeMode,
  type UserProfile,
} from '../services/api';
import { useAppMode, type AppMode } from './ModeContext';
import { useTheme } from './ThemeContext';
import { useLanguage } from './LanguageContext';
import type { LanguageCode } from '../i18n/types';

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string, onWakingUp?: (attempt: number) => void) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    onWakingUp?: (attempt: number) => void
  ) => Promise<void>;
  logout: () => void;
  updatePreferences: (prefs: {
    preferred_mode?: AppMode;
    preferred_theme?: ThemeMode;
    preferred_language?: LanguageCode;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(getStoredToken);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  const { setMode } = useAppMode();
  const { setTheme } = useTheme();
  const { setLanguage } = useLanguage();

  const applyUserPrefs = useCallback(
    (profile: UserProfile) => {
      if (profile.preferred_mode === 'farmer' || profile.preferred_mode === 'scientist') {
        setMode(profile.preferred_mode);
      }
      if (profile.preferred_theme === 'light' || profile.preferred_theme === 'dark') {
        setTheme(profile.preferred_theme);
      }
      if (profile.preferred_language) {
        setLanguage(profile.preferred_language, true);
      }
    },
    [setMode, setTheme, setLanguage]
  );

  // Verify existing JWT on app load via /api/auth/me
  useEffect(() => {
    const existing = getStoredToken();
    if (!existing) return;

    let cancelled = false;
    void authApi
      .me(existing)
      .then((res) => {
        if (cancelled) return;
        setToken(existing);
        setUser(res.user);
        applyUserPrefs(res.user);
      })
      .catch(() => {
        if (cancelled) return;
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applyUserPrefs]);

  const login = useCallback(
    async (email: string, password: string, onWakingUp?: (attempt: number) => void) => {
      const res = await authApi.login({ email, password }, onWakingUp);
      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      applyUserPrefs(res.user);
    },
    [applyUserPrefs]
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      onWakingUp?: (attempt: number) => void
    ) => {
      const res = await authApi.register({ name, email, password }, onWakingUp);
      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const updatePreferences = useCallback(
    async (prefs: {
      preferred_mode?: AppMode;
      preferred_theme?: ThemeMode;
      preferred_language?: LanguageCode;
    }) => {
      if (!token) return;
      try {
        const res = await authApi.updatePreferences(token, prefs);
        setUser(res.user);
      } catch {
        // Silently ignore preference sync errors when backend is momentarily offline
      }
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        loading,
        login,
        register,
        logout,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
