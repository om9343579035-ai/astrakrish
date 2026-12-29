import { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Satellite,
  Home,
  Map,
  CalendarRange,
  Stethoscope,
  FlaskConical,
  ShieldCheck,
  Sprout,
  Radar,
  Sun,
  Moon,
  LogIn,
  LogOut,
  ChevronDown,
  Globe,
} from 'lucide-react';
import { useAppMode, type AppMode } from '../context/ModeContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_LIST, type LanguageCode } from '../i18n/types';

export default function Navbar() {
  const { mode, setMode } = useAppMode();
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout, updatePreferences } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems =
    mode === 'scientist'
      ? [
          { to: '/', label: t('navHome'), icon: Home, end: true },
          { to: '/map', label: t('navScientistMap'), icon: Map, end: false },
          { to: '/planner', label: t('navPlanner'), icon: CalendarRange, end: false },
          { to: '/doctor', label: t('navEoCopilot'), icon: Stethoscope, end: false },
          { to: '/science', label: t('navScience'), icon: FlaskConical, end: false },
        ]
      : [
          { to: '/', label: t('navHome'), icon: Home, end: true },
          { to: '/map', label: t('navFarmerMap'), icon: Map, end: false },
          { to: '/planner', label: t('navPlanner'), icon: CalendarRange, end: false },
          { to: '/doctor', label: t('navDoctor'), icon: Stethoscope, end: false },
          { to: '/schemes', label: t('navSchemes'), icon: ShieldCheck, end: false },
        ];

  const handleLanguageChange = (nextLang: LanguageCode) => {
    setLanguage(nextLang, true);
    if (isAuthenticated) {
      void updatePreferences({ preferred_language: nextLang });
    }
  };

  const handleModeSwitch = (next: AppMode) => {
    setMode(next);
    if (isAuthenticated) {
      void updatePreferences({ preferred_mode: next });
    }
    // Redirect off Farmer-only /schemes when switching to Scientist Mode
    if (next === 'scientist' && location.pathname === '/schemes') {
      navigate('/map');
    }
    // Redirect off Scientist-only /science when switching to Farmer Mode
    if (next === 'farmer' && location.pathname === '/science') {
      navigate('/map');
    }
  };

  const handleThemeToggle = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    toggleTheme();
    if (isAuthenticated) {
      void updatePreferences({ preferred_theme: nextTheme });
    }
  };

  return (
    <header className="sticky top-0 z-[1000] border-b border-[#E2E8F0] bg-[#FFFFFF]/95 backdrop-blur-md dark:border-[#1E293B] dark:bg-[#111827]/95">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-2 lg:flex-nowrap lg:px-4">
        {/* Brand */}
        <NavLink to="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F2A4A] text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#0B1120]">
            <Satellite className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-[#0F2A4A] lg:text-base dark:text-[#F1F5F9]">
                ASTRAKRISH
              </span>
              <span className="shrink-0 whitespace-nowrap rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]">
                {mode === 'scientist' ? 'ISRO GIS' : t('modeFarmer')}
              </span>
            </div>
            <p className="hidden truncate text-[9px] font-medium text-[#475569] xl:block dark:text-[#94A3B8]">
              {t('brandSubtitle')}
            </p>
          </div>
        </NavLink>

        {/* Strictly Mode-Aware 5 Links (single horizontal row on desktop, compact spacing for TA/TE at 1366px) */}
        <nav className="flex flex-wrap items-center gap-0.5 lg:flex-nowrap lg:gap-0.5">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[10.5px] font-semibold transition xl:gap-1 xl:px-2 xl:text-[11.5px] ${
                  isActive
                    ? mode === 'scientist'
                      ? 'bg-[#0F2A4A]/10 text-[#0F2A4A] ring-1 ring-[#0F2A4A]/20 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8] dark:ring-[#38BDF8]/30'
                      : 'bg-[#15803D]/10 text-[#15803D] ring-1 ring-[#15803D]/25 dark:bg-[#22C55E]/15 dark:text-[#22C55E] dark:ring-[#22C55E]/30'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] dark:hover:text-[#F1F5F9]'
                }`
              }
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right Controls: Mode Switch + Language + Theme Toggle + User Menu */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:flex-nowrap">
          <div
            role="group"
            aria-label="Application Mode"
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[11px] dark:border-[#1E293B] dark:bg-[#0B1120]"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch('farmer')}
              className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 font-semibold transition ${
                mode === 'farmer'
                  ? 'bg-[#15803D] text-white shadow-sm dark:bg-[#22C55E] dark:text-[#0B1120]'
                  : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Sprout className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('modeFarmer')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('scientist')}
              className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 font-semibold transition ${
                mode === 'scientist'
                  ? 'bg-[#0F2A4A] text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Radar className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{t('modeScientist')}</span>
            </button>
          </div>

          {mode === 'scientist' ? (
            <div
              className="inline-flex items-center gap-1 rounded-lg border border-[#0F2A4A]/25 bg-[#0F2A4A]/5 px-2.5 py-1.5 text-[11px] font-bold text-[#0F2A4A] dark:border-[#38BDF8]/35 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
              title="Scientist Mode uses standardized technical English terminology"
            >
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Technical English</span>
              <span className="sm:hidden">EN (Tech)</span>
            </div>
          ) : (
            <div
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] dark:border-[#1E293B] dark:bg-[#0B1120]"
              title="Global Language"
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#0F2A4A] dark:text-[#38BDF8]" />
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                aria-label="Select application language"
                className="max-w-[92px] cursor-pointer bg-transparent text-[11px] font-bold text-[#0F172A] focus:outline-none dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              >
                {LANGUAGE_LIST.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={isDark ? t('lightTheme') : t('darkTheme')}
            title={isDark ? t('lightTheme') : t('darkTheme')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#FBBF24] dark:hover:bg-[#1E293B]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold text-[#0F172A] transition hover:bg-[#E2E8F0]/50 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#15803D] text-[10px] font-extrabold text-white dark:bg-[#22C55E] dark:text-[#0B1120]">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[90px] truncate md:inline">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="h-3 w-3 text-[#64748B]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full z-[1200] mt-1.5 w-52 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-2 shadow-xl dark:border-[#1E293B] dark:bg-[#111827]">
                  <div className="border-b border-[#E2E8F0] px-2 pb-2 dark:border-[#1E293B]">
                    <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {user.name}
                    </p>
                    <p className="truncate text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      {user.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                    className="mt-1.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2] dark:text-[#FCA5A5] dark:hover:bg-[#450A0A]/50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t('signOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F2A4A]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t('login')}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
