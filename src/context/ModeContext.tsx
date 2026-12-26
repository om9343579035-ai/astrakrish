import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export type AppMode = 'farmer' | 'scientist';

interface ModeContextValue {
  mode: AppMode;
  isFarmer: boolean;
  isScientist: boolean;
  setMode: (mode: AppMode) => void;
  toggleMode: () => void;
}

const STORAGE_KEY = 'astrakrish_app_mode';

function readInitialMode(): AppMode {
  if (typeof window === 'undefined') return 'farmer';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'farmer' || saved === 'scientist') return saved;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return 'farmer';
}

const ModeContext = createContext<ModeContextValue | undefined>(undefined);

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AppMode>(readInitialMode);

  const setMode = useCallback((next: AppMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: AppMode = prev === 'farmer' ? 'scientist' : 'farmer';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <ModeContext.Provider
      value={{
        mode,
        isFarmer: mode === 'farmer',
        isScientist: mode === 'scientist',
        setMode,
        toggleMode,
      }}
    >
      {children}
    </ModeContext.Provider>
  );
}

export function useAppMode(): ModeContextValue {
  const ctx = useContext(ModeContext);
  if (!ctx) {
    throw new Error('useAppMode must be used within a ModeProvider');
  }
  return ctx;
}
