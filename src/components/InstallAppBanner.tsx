import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'astrakrish_pwa_banner_dismissed_v1';

export default function InstallAppBanner() {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="no-print fixed bottom-4 right-4 z-[1400] flex max-w-xs items-center gap-3 rounded-2xl border border-[#0F2A4A]/20 bg-[#FFFFFF] p-3.5 shadow-xl dark:border-[#38BDF8]/30 dark:bg-[#111827]">
      <img
        src="/icons/icon-192.png"
        alt="ASTRAKRISH"
        className="h-10 w-10 shrink-0 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
          {t('installAppTitle')}
        </p>
        <p className="truncate text-[10px] text-[#475569] dark:text-[#94A3B8]">
          {t('installAppSub')}
        </p>
      </div>
      <button
        type="button"
        onClick={() => void handleInstall()}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
      >
        <Download className="h-3.5 w-3.5" />
        {t('installAppBtn')}
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t('dismiss')}
        className="rounded-lg p-1 text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
