import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Satellite,
  Mail,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getFarmerUiPack } from '../i18n/farmer';

export default function Auth() {
  const { t, language } = useLanguage();
  const a = getFarmerUiPack(language).auth;
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [wakingStatus, setWakingStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { login, register, isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (tab === 'register' && name.trim().length < 2) {
      setError(a.errName);
      return;
    }
    if (!email.includes('@')) {
      setError(a.errEmail);
      return;
    }
    if (password.length < 8) {
      setError(a.errPassword);
      return;
    }

    setSubmitting(true);
    setWakingStatus(null);
    const onWakingUp = () => setWakingStatus(a.wakingUpMsg);
    try {
      if (tab === 'login') {
        await login(email.trim(), password, onWakingUp);
      } else {
        await register(name.trim(), email.trim(), password, onWakingUp);
      }
      navigate('/map');
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (raw === 'NETWORK_COLD_START' || /failed to fetch|networkerror/i.test(raw)) {
        setError(a.wakingUpMsg);
      } else {
        setError(raw || a.errGeneric);
      }
    } finally {
      setSubmitting(false);
      setWakingStatus(null);
    }
  };

  if (isAuthenticated && user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14">
        <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 text-center shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {a.signedInAs}: {user.name}
          </h1>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">{user.email}</p>
          <p className="mt-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            {a.syncedNote}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/map"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120] dark:hover:bg-[#16A34A]"
            >
              {t('navFarmerMap')}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-xs font-bold text-[#475569] transition hover:border-[#DC2626]/40 hover:text-[#DC2626] dark:border-[#1E293B] dark:text-[#CBD5E1]"
            >
              {t('signOut')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-7 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2A4A] text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#0B1120]">
            <Satellite className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {t('authTitle')}
          </h1>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
            {t('authSubtitle')}
          </p>
        </div>

        {/* Tab Switch */}
        <div className="mt-6 grid grid-cols-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-lg py-2 font-bold transition ${
              tab === 'login'
                ? 'bg-[#FFFFFF] text-[#0F2A4A] shadow-sm dark:bg-[#1E293B] dark:text-[#F1F5F9]'
                : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t('authLoginTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-lg py-2 font-bold transition ${
              tab === 'register'
                ? 'bg-[#FFFFFF] text-[#0F2A4A] shadow-sm dark:bg-[#1E293B] dark:text-[#F1F5F9]'
                : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {t('authRegisterTab')}
          </button>
        </div>

        {wakingStatus && !error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#D97706]/35 bg-[#FFFBEB] p-3 text-xs font-semibold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span>{wakingStatus}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] dark:border-[#EF4444]/40 dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {tab === 'register' && (
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {t('authNameLabel')}
              </span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Hariom Gupta"
                  required
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
                />
              </div>
            </label>
          )}

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
              {t('authEmailLabel')}
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
              />
            </div>
          </label>

          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
              {t('authPasswordLabel')}
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={8}
                required
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#166534] disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1120] dark:hover:bg-[#16A34A]"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            <span>{tab === 'login' ? t('authSignInBtn') : t('authCreateBtn')}</span>
          </button>
        </form>

        <div className="mt-5 border-t border-[#E2E8F0] pt-4 text-center dark:border-[#1E293B]">
          <button
            type="button"
            onClick={() => navigate('/map')}
            className="text-xs font-bold text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
          >
            {t('authGuestBtn')}
          </button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]" />
          {a.securityNote}
        </p>
      </div>
    </div>
  );
}
