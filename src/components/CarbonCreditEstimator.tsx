import { useMemo, useState } from 'react';
import { Leaf, CheckCircle2, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getSchemesPack } from '../i18n/part2/schemesIndex';

interface CarbonCreditEstimatorProps {
  compact?: boolean;
  defaultAreaAcres?: number;
}

// Indicative IPCC/ICAR annual CO2e sequestration factors (tonnes CO2e / hectare / year)
const PRACTICE_FACTORS = {
  noTill: 0.45,
  drip: 0.35,
  mulching: 0.5,
  organic: 0.6,
};

// Standardized indicative voluntary Indian green/carbon credit price (₹ per tonne CO2e)
// Methodology: IPCC Tier-1 / Verra indicative estimate
const INDICATIVE_RATE_INR_PER_TCO2 = 1350;

const MAX_CARBON_AREA = 10000;

export default function CarbonCreditEstimator({
  compact = false,
  defaultAreaAcres = 2.5,
}: CarbonCreditEstimatorProps) {
  const { language } = useLanguage();
  const sp = getSchemesPack(language);
  const [area, setArea] = useState<string>(String(defaultAreaAcres));
  const [manualAreaEdited, setManualAreaEdited] = useState(false);
  const [unit, setUnit] = useState<'acres' | 'hectares'>('acres');
  const [practices, setPractices] = useState({
    noTill: true,
    drip: false,
    mulching: true,
    organic: false,
  });

  const activeAreaStr = manualAreaEdited ? area : String(defaultAreaAcres);
  const parsedRaw = Number(activeAreaStr);
  const areaError =
    activeAreaStr.trim() === '' || !Number.isFinite(parsedRaw)
      ? language === 'hi'
        ? 'सही क्षेत्रफल दर्ज करें।'
        : 'Enter a valid area.'
      : parsedRaw < 0
        ? language === 'hi'
          ? 'क्षेत्रफल ऋणात्मक नहीं हो सकता।'
          : 'Area cannot be negative.'
        : parsedRaw > MAX_CARBON_AREA
          ? language === 'hi'
            ? `अधिकतम ${MAX_CARBON_AREA.toLocaleString('en-IN')} अनुमत है।`
            : `Max ${MAX_CARBON_AREA.toLocaleString('en-IN')} allowed.`
          : null;

  const estimate = useMemo(() => {
    const safeRaw = areaError ? 0 : Math.min(MAX_CARBON_AREA, Math.max(0, parsedRaw));
    const ha = unit === 'hectares' ? safeRaw : safeRaw * 0.404686;
    const perHa =
      (practices.noTill ? PRACTICE_FACTORS.noTill : 0) +
      (practices.drip ? PRACTICE_FACTORS.drip : 0) +
      (practices.mulching ? PRACTICE_FACTORS.mulching : 0) +
      (practices.organic ? PRACTICE_FACTORS.organic : 0);
    // Round displayed tCO2e FIRST so (displayed tCO2e × ₹1,350) matches ₹/yr to the exact rupee
    const annualTonnesNum = Number((ha * perHa).toFixed(2));
    const annualInr = Math.round(annualTonnesNum * INDICATIVE_RATE_INR_PER_TCO2);
    return {
      ha: ha.toFixed(2),
      annualTonnes: annualTonnesNum.toFixed(2),
      annualInr,
      activeCount: Object.values(practices).filter(Boolean).length,
    };
  }, [areaError, parsedRaw, unit, practices]);

  const toggle = (key: keyof typeof practices) => {
    setPractices((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (compact) {
    return (
      <div className="print-reset rounded-2xl border border-[#15803D]/25 bg-[#FFFFFF] p-4 shadow-sm dark:border-[#22C55E]/30 dark:bg-[#111827]">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">
          <Leaf className="h-4 w-4" />
          <span>Carbon Credit Benchmark (₹1,350 / tCO₂e)</span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-center text-xs">
          <div className="rounded-xl bg-[#F0FDF4] p-2 dark:bg-[#052E16]/50">
            <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              Annual Sequestration
            </span>
            <span className="text-base font-extrabold text-[#15803D] dark:text-[#86EFAC]">
              {estimate.annualTonnes} tCO₂e
            </span>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] p-2 dark:bg-[#0B1120]">
            <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              Indicative Value
            </span>
            <span className="text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              ₹{estimate.annualInr.toLocaleString('en-IN')}/yr
            </span>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
          Methodology: IPCC Tier-1 / Verra indicative estimate at ₹1,350 per tCO₂e (not certified
          MRV credits).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#15803D] dark:text-[#22C55E]">
            <Leaf className="h-5 w-5" />
            {sp.carbonTitle}
          </h2>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">{sp.carbonSub}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <label className="block">
              <span className="mb-1 block font-bold text-[#0F172A] dark:text-[#E2E8F0]">
                {sp.carbonAreaLabel}
              </span>
              <input
                type="number"
                min="0"
                max={MAX_CARBON_AREA}
                step="0.1"
                value={activeAreaStr}
                onChange={(e) => {
                  setManualAreaEdited(true);
                  setArea(e.target.value);
                }}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm font-bold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              />
              {areaError && (
                <span className="mt-1 block text-[10px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                  {areaError}
                </span>
              )}
            </label>
            <label className="block">
              <span className="mb-1 block font-bold text-[#0F172A] dark:text-[#E2E8F0]">
                {sp.carbonUnitLabel}
              </span>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'acres' | 'hectares')}
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              >
                <option value="acres">{sp.acres}</option>
                <option value="hectares">{sp.hectares}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                ['noTill', sp.carbonNoTill, `+0.45 tCO₂e/${sp.haShort}/${language === 'en' ? 'yr' : ''}`.replace(/\/$/, '')],
                ['drip', sp.carbonDrip, `+0.35 tCO₂e/${sp.haShort}/${language === 'en' ? 'yr' : ''}`.replace(/\/$/, '')],
                ['mulching', sp.carbonMulching, `+0.50 tCO₂e/${sp.haShort}/${language === 'en' ? 'yr' : ''}`.replace(/\/$/, '')],
                ['organic', sp.carbonOrganic, `+0.60 tCO₂e/${sp.haShort}/${language === 'en' ? 'yr' : ''}`.replace(/\/$/, '')],
              ] as [keyof typeof practices, string, string][]
            ).map(([key, label, factor]) => {
              const active = practices[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggle(key)}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-xs transition ${
                    active
                      ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E] dark:bg-[#052E16]/55 dark:text-[#86EFAC]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#15803D]/40 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                  }`}
                >
                  <div>
                    <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{label}</p>
                    <p className="mt-0.5 text-[10px] opacity-80">{factor}</p>
                  </div>
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${active ? 'opacity-100' : 'opacity-25'}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#15803D]/25 bg-[#F0FDF4] p-5 lg:col-span-5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/40">
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC]">
                {sp.carbonSequestration}
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {estimate.annualTonnes}{' '}
                <span className="text-sm font-bold text-[#475569] dark:text-[#94A3B8]">
                  tCO₂e / yr
                </span>
              </p>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {estimate.ha} {sp.haShort} • {estimate.activeCount}/4 {sp.carbonPracticesActive}
              </p>
            </div>

            <div className="border-t border-[#15803D]/20 pt-3 dark:border-[#22C55E]/25">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                {sp.carbonValueLabel}
              </p>
              <p className="mt-1 text-3xl font-extrabold text-[#15803D] dark:text-[#22C55E]">
                ₹{estimate.annualInr.toLocaleString('en-IN')}
                <span className="text-sm font-bold text-[#475569] dark:text-[#94A3B8]"> / yr</span>
              </p>
            </div>
          </div>

          <p className="flex items-start gap-1.5 rounded-xl bg-[#FFFFFF]/80 p-2.5 text-[10px] leading-relaxed text-[#475569] dark:bg-[#0B1120]/70 dark:text-[#94A3B8]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F2A4A] dark:text-[#38BDF8]" />
            <span>
              {sp.carbonDisclaimer} {sp.carbonBenchmarkNote}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
