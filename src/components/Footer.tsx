import { Droplets } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { HOME_FOOTER_PACKS } from '../i18n/part2/homeFooterPacks';

export default function Footer() {
  const { language } = useLanguage();
  const fp = HOME_FOOTER_PACKS[language];
  return (
    <footer className="no-print mt-10 border-t border-[#E2E8F0] bg-[#FFFFFF] dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#475569] dark:text-[#94A3B8]">
        <p className="flex items-center gap-2 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
            <Droplets className="h-3.5 w-3.5" />
          </span>
          <span>{fp.footerAttribution}</span>
        </p>
        <p>{fp.footerSubline}</p>
      </div>
    </footer>
  );
}
