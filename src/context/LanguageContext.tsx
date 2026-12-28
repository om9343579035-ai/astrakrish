import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type TranslationDict } from '../i18n/translations';
import { LANGUAGE_META, type LanguageCode, type LanguageMeta } from '../i18n/types';
import { useAppMode } from './ModeContext';

export const LANGUAGE_STORAGE_KEY = 'astrakrish_language_v1';

const VALID_CODES = new Set<LanguageCode>([
  'en',
  'hi',
  'hinglish',
  'bi',
  'mr',
  'pa',
  'ta',
  'te',
  'bn',
  'gu',
]);

function readInitialLanguage(): { code: LanguageCode; chosen: boolean } {
  if (typeof window === 'undefined') return { code: 'en', chosen: true };
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) as LanguageCode | null;
    if (saved && VALID_CODES.has(saved)) {
      return { code: saved, chosen: true };
    }
  } catch {
    // ignore storage errors
  }
  return { code: 'en', chosen: false };
}

interface LanguageContextValue {
  language: LanguageCode;
  meta: LanguageMeta;
  hasChosenLanguage: boolean;
  setLanguage: (code: LanguageCode, persistChosen?: boolean) => void;
  t: (key: keyof TranslationDict, vars?: Record<string, string>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { isScientist } = useAppMode();
  const initial = readInitialLanguage();
  const [language, setLanguageState] = useState<LanguageCode>(initial.code);
  const [hasChosenLanguage, setHasChosenLanguage] = useState<boolean>(initial.chosen);

  // Force effective language to 'en' in Scientist Mode without overwriting saved Farmer language
  const effectiveLanguage: LanguageCode = isScientist ? 'en' : language;

  const setLanguage = useCallback((code: LanguageCode, persistChosen = true) => {
    if (!VALID_CODES.has(code)) return;
    setLanguageState(code);
    if (persistChosen) {
      setHasChosenLanguage(true);
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const t = useCallback(
    (key: keyof TranslationDict, vars?: Record<string, string>): string => {
      const dict = TRANSLATIONS[effectiveLanguage] ?? TRANSLATIONS.en;
      let text = dict[key] || TRANSLATIONS.en[key] || String(key);
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        }
      }
      return text;
    },
    [effectiveLanguage]
  );

  return (
    <LanguageContext.Provider
      value={{
        language: effectiveLanguage,
        meta: LANGUAGE_META[effectiveLanguage],
        hasChosenLanguage,
        setLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
