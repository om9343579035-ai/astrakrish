import { Globe, Check } from 'lucide-react';
import { LANGUAGE_LIST, type LanguageCode } from '../i18n/types';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function LanguageWelcomeModal() {
  const { language, hasChosenLanguage, setLanguage, t } = useLanguage();
  const { isAuthenticated, updatePreferences } = useAuth();

  if (hasChosenLanguage) return null;

  const handleSelect = (code: LanguageCode) => {
    setLanguage(code, true);
    if (isAuthenticated) {
      void updatePreferences({ preferred_language: code });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose your language"
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-2xl sm:p-8 dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F2A4A] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]">
            <Globe className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {t('welcomeTitle')}
          </h2>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('welcomeSubtitle')}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {LANGUAGE_LIST.map((item) => {
            const selected = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelect(item.code)}
                className={`group relative flex flex-col items-center rounded-2xl border p-3 text-center transition hover:border-[#15803D] hover:bg-[#F0FDF4] dark:hover:border-[#22C55E] dark:hover:bg-[#052E16]/45 ${
                  selected
                    ? 'border-[#15803D] bg-[#F0FDF4] dark:border-[#22C55E] dark:bg-[#052E16]/50'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1120]'
                }`}
              >
                {selected && (
                  <span className="absolute right-2 top-2 rounded-full bg-[#15803D] p-0.5 text-white dark:bg-[#22C55E] dark:text-[#0B1120]">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
                <span className="text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {item.nativeLabel}
                </span>
                <span className="mt-0.5 text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  {item.englishLabel}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          {t('welcomeChangeLater')}
        </p>
      </div>
    </div>
  );
}
