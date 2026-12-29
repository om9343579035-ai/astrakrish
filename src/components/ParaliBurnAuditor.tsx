import { useMemo, useState } from 'react';
import { Flame, Leaf, ShieldCheck, IndianRupee, CheckCircle2 } from 'lucide-react';
import { useActiveLocation } from '../context/LocationContext';

interface ParaliPreset {
  id: string;
  label: string;
  b8aPre: number;
  b12Pre: number;
  b8aPost: number;
  b12Post: number;
  note: string;
}

const PRESETS: ParaliPreset[] = [
  {
    id: 'happy-seeder',
    label: 'Zero-Till / Happy Seeder — Unburned',
    b8aPre: 0.34,
    b12Pre: 0.19,
    b8aPost: 0.32,
    b12Post: 0.19,
    note: 'In-situ straw retention keeps NIR-SWIR contrast stable; zero char signature.',
  },
  {
    id: 'partial-burn',
    label: 'Partial Residue Burn',
    b8aPre: 0.36,
    b12Pre: 0.18,
    b8aPost: 0.26,
    b12Post: 0.29,
    note: 'Moderate post-harvest char patch reduces B8A reflectance and elevates SWIR B12.',
  },
  {
    id: 'severe-burn',
    label: 'Severe Stubble Burn — Punjab/Haryana',
    b8aPre: 0.38,
    b12Pre: 0.15,
    b8aPost: 0.17,
    b12Post: 0.41,
    note: 'Heavy black ash/char produces strong NIR drop and sharp SWIR reflectance spike.',
  },
];

// Standardized IPCC Tier-1 / Verra indicative carbon benchmark across ASTRAKRISH
const CARBON_RATE_INR_PER_TCO2E = 1350;

// ICAR / IARI reference values per hectare for ~5.5 t/ha paddy straw residue
const STRAW_T_PER_HA = 5.5;
const N_LOSS_KG_HA = 30;
const P_LOSS_KG_HA = 12;
const K_LOSS_KG_HA = 110;
const OC_LOSS_T_HA = 2.2; // Organic carbon loss (~40% C content of 5.5 t straw)
const CO2E_EMIT_T_HA = 8.0; // Approx CO2e emissions if completely burned

function classifyUsgsDnbr(dnbr: number): {
  label: string;
  range: string;
  badgeClass: string;
  burnFraction: number;
} {
  if (dnbr < 0.1) {
    return {
      label: 'Unburned',
      range: '< 0.10',
      badgeClass:
        'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]',
      burnFraction: 0,
    };
  }
  if (dnbr < 0.27) {
    return {
      label: 'Low Severity',
      range: '0.10 – 0.27',
      badgeClass:
        'border-[#0284C7]/35 bg-[#F0F9FF] text-[#0369A1] dark:border-[#38BDF8]/40 dark:bg-[#0C4A6E]/50 dark:text-[#7DD3FC]',
      burnFraction: 0.25,
    };
  }
  if (dnbr < 0.44) {
    return {
      label: 'Moderate-Low Severity',
      range: '0.27 – 0.44',
      badgeClass:
        'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/55 dark:text-[#FCD34D]',
      burnFraction: 0.55,
    };
  }
  if (dnbr < 0.66) {
    return {
      label: 'Moderate-High Severity',
      range: '0.44 – 0.66',
      badgeClass:
        'border-[#EA580C]/40 bg-[#FFF7ED] text-[#C2410C] dark:border-[#FB923C]/40 dark:bg-[#431407]/55 dark:text-[#FDBA74]',
      burnFraction: 0.8,
    };
  }
  return {
    label: 'High Severity',
    range: '> 0.66',
    badgeClass:
      'border-[#DC2626]/40 bg-[#FEF2F2] text-[#DC2626] dark:border-[#EF4444]/40 dark:bg-[#450A0A]/55 dark:text-[#FCA5A5]',
    burnFraction: 1.0,
  };
}

function calcNbr(b8a: number, b12: number): number {
  const denom = b8a + b12;
  return denom <= 0 ? 0 : (b8a - b12) / denom;
}

interface ParaliBurnAuditorProps {
  defaultAreaHa?: number;
}

export default function ParaliBurnAuditor({ defaultAreaHa }: ParaliBurnAuditorProps = {}) {
  const { location } = useActiveLocation();
  const [presetId, setPresetId] = useState<string>('severe-burn');
  const [b8aPre, setB8aPre] = useState<number>(0.38);
  const [b12Pre, setB12Pre] = useState<number>(0.15);
  const [b8aPost, setB8aPost] = useState<number>(0.17);
  const [b12Post, setB12Post] = useState<number>(0.41);
  const [areaHaInput, setAreaHaInput] = useState<string>(() =>
    defaultAreaHa && defaultAreaHa >= 0.1
      ? defaultAreaHa.toFixed(2)
      : location.drawnAreaHa && location.drawnAreaHa >= 0.1
        ? location.drawnAreaHa.toFixed(2)
        : '1.00'
  );

  const areaHa = Math.max(0.1, Math.min(500, Number(areaHaInput) || 1.0));

  const applyPreset = (p: ParaliPreset) => {
    setPresetId(p.id);
    setB8aPre(p.b8aPre);
    setB12Pre(p.b12Pre);
    setB8aPost(p.b8aPost);
    setB12Post(p.b12Post);
  };

  const metrics = useMemo(() => {
    const nbrPre = calcNbr(b8aPre, b12Pre);
    const nbrPost = calcNbr(b8aPost, b12Post);
    const dnbr = nbrPre - nbrPost;
    const severity = classifyUsgsDnbr(dnbr);

    const effFactor = areaHa * severity.burnFraction;
    const nLostKg = N_LOSS_KG_HA * effFactor;
    const pLostKg = P_LOSS_KG_HA * effFactor;
    const kLostKg = K_LOSS_KG_HA * effFactor;
    const ocLostT = OC_LOSS_T_HA * effFactor;
    const co2eBurnedT = CO2E_EMIT_T_HA * effFactor;

    const fullPotentialCo2eT = CO2E_EMIT_T_HA * areaHa;
    const carbonRevenueInr = Math.round(fullPotentialCo2eT * CARBON_RATE_INR_PER_TCO2E);

    return {
      nbrPre,
      nbrPost,
      dnbr,
      severity,
      strawT: STRAW_T_PER_HA * areaHa,
      nLostKg,
      pLostKg,
      kLostKg,
      ocLostT,
      co2eBurnedT,
      fullPotentialCo2eT,
      carbonRevenueInr,
      nSavedKg: N_LOSS_KG_HA * areaHa,
      pSavedKg: P_LOSS_KG_HA * areaHa,
      kSavedKg: K_LOSS_KG_HA * areaHa,
      ocSavedT: OC_LOSS_T_HA * areaHa,
    };
  }, [b8aPre, b12Pre, b8aPost, b12Post, areaHa]);

  const activePreset = PRESETS.find((p) => p.id === presetId);

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#DC2626] dark:text-[#FCA5A5]" />
            <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              Parali Burn Severity (dNBR) &amp; Carbon MRV Auditor
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            Sentinel-2 SWIR Normalized Burn Ratio (NBR = (B8A − B12) / (B8A + B12), dNBR = NBR<sub>pre</sub> − NBR<sub>post</sub>) with official USGS burn severity classes and ICAR/IARI residue loss accounting.
          </p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${metrics.severity.badgeClass}`}>
          {metrics.severity.label} (dNBR {metrics.dnbr.toFixed(3)})
        </span>
      </div>

      {/* Presets & Area Scaler */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                presetId === p.id
                  ? 'border-[#0F2A4A] bg-[#0F2A4A] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="parali-area" className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            Plot Area (ha):
          </label>
          <input
            id="parali-area"
            type="number"
            min={0.1}
            max={500}
            step={0.1}
            value={areaHaInput}
            onChange={(e) => setAreaHaInput(e.target.value)}
            className="w-24 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
          />
          {location.drawnAreaHa && location.drawnAreaHa >= 0.1 && (
            <button
              type="button"
              onClick={() => setAreaHaInput(location.drawnAreaHa!.toFixed(2))}
              className="rounded-lg border border-[#15803D]/30 bg-[#F0FDF4] px-2 py-1 text-[10px] font-bold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/50 dark:text-[#86EFAC]"
            >
              Sync Drawn ({location.drawnAreaHa.toFixed(2)} ha)
            </button>
          )}
        </div>
      </div>

      {activePreset && (
        <p className="mt-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">{activePreset.note}</p>
      )}

      {/* Pre / Post SWIR Sliders */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
            <p className="text-xs font-extrabold text-[#15803D] dark:text-[#22C55E]">
              Pre-Burn Reflectance (NBR<sub>pre</sub> = {metrics.nbrPre.toFixed(3)})
            </p>
            <div className="mt-2.5 space-y-2.5 text-[11px]">
              <label className="block">
                <span className="flex justify-between font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <span>B8A (Narrow NIR, 865 nm)</span>
                  <span className="font-mono">{b8aPre.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.65}
                  step={0.01}
                  value={b8aPre}
                  onChange={(e) => {
                    setPresetId('custom');
                    setB8aPre(Number(e.target.value));
                  }}
                  className="mt-1 w-full accent-[#15803D]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <span>B12 (SWIR-2, 2190 nm)</span>
                  <span className="font-mono">{b12Pre.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.6}
                  step={0.01}
                  value={b12Pre}
                  onChange={(e) => {
                    setPresetId('custom');
                    setB12Pre(Number(e.target.value));
                  }}
                  className="mt-1 w-full accent-[#15803D]"
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
            <p className="text-xs font-extrabold text-[#DC2626] dark:text-[#FCA5A5]">
              Post-Burn Reflectance (NBR<sub>post</sub> = {metrics.nbrPost.toFixed(3)})
            </p>
            <div className="mt-2.5 space-y-2.5 text-[11px]">
              <label className="block">
                <span className="flex justify-between font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <span>B8A (Narrow NIR, 865 nm)</span>
                  <span className="font-mono">{b8aPost.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.65}
                  step={0.01}
                  value={b8aPost}
                  onChange={(e) => {
                    setPresetId('custom');
                    setB8aPost(Number(e.target.value));
                  }}
                  className="mt-1 w-full accent-[#DC2626]"
                />
              </label>
              <label className="block">
                <span className="flex justify-between font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  <span>B12 (SWIR-2, 2190 nm)</span>
                  <span className="font-mono">{b12Post.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={0.6}
                  step={0.01}
                  value={b12Post}
                  onChange={(e) => {
                    setPresetId('custom');
                    setB12Post(Number(e.target.value));
                  }}
                  className="mt-1 w-full accent-[#DC2626]"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Comparison Cards: Burning Loss vs Happy Seeder Carbon MRV */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
          <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2]/70 p-3.5 dark:border-[#EF4444]/35 dark:bg-[#450A0A]/25">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#DC2626] dark:text-[#FCA5A5]">
              <Flame className="h-3.5 w-3.5" />
              <span>Estimated Residue Burn Losses ({areaHa.toFixed(2)} ha)</span>
            </div>
            <p className="mt-0.5 text-[10px] text-[#475569] dark:text-[#CBD5E1]">
              Severity factor: {Math.round(metrics.severity.burnFraction * 100)}% of {metrics.strawT.toFixed(1)} t paddy straw
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-[#FFFFFF]/80 p-2 dark:bg-[#111827]/80">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Nitrogen (N)</span>
                <b className="font-mono text-[#DC2626] dark:text-[#FCA5A5]">{metrics.nLostKg.toFixed(1)} kg</b>
              </div>
              <div className="rounded-lg bg-[#FFFFFF]/80 p-2 dark:bg-[#111827]/80">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Phosphorus (P)</span>
                <b className="font-mono text-[#DC2626] dark:text-[#FCA5A5]">{metrics.pLostKg.toFixed(1)} kg</b>
              </div>
              <div className="rounded-lg bg-[#FFFFFF]/80 p-2 dark:bg-[#111827]/80">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Potassium (K)</span>
                <b className="font-mono text-[#DC2626] dark:text-[#FCA5A5]">{metrics.kLostKg.toFixed(1)} kg</b>
              </div>
              <div className="rounded-lg bg-[#FFFFFF]/80 p-2 dark:bg-[#111827]/80">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">OC / GHG Loss</span>
                <b className="font-mono text-[#DC2626] dark:text-[#FCA5A5]">
                  {metrics.ocLostT.toFixed(2)} tC / {metrics.co2eBurnedT.toFixed(1)} tCO₂e
                </b>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#15803D]/30 bg-[#F0FDF4]/80 p-3.5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/30">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#15803D] dark:text-[#86EFAC]">
              <Leaf className="h-3.5 w-3.5" />
              <span>Happy Seeder / In-Situ MRV Benefit</span>
            </div>
            <p className="mt-0.5 text-[10px] text-[#475569] dark:text-[#CBD5E1]">
              Full nutrient retention + avoided emissions ({metrics.fullPotentialCo2eT.toFixed(1)} tCO₂e)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-[#FFFFFF]/85 p-2 dark:bg-[#111827]/85">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">NPK Retained</span>
                <b className="font-mono text-[#15803D] dark:text-[#86EFAC]">
                  {metrics.nSavedKg.toFixed(0)}/{metrics.pSavedKg.toFixed(0)}/{metrics.kSavedKg.toFixed(0)} kg
                </b>
              </div>
              <div className="rounded-lg bg-[#FFFFFF]/85 p-2 dark:bg-[#111827]/85">
                <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Organic Carbon</span>
                <b className="font-mono text-[#15803D] dark:text-[#86EFAC]">{metrics.ocSavedT.toFixed(2)} tC</b>
              </div>
              <div className="col-span-2 flex items-center justify-between rounded-lg border border-[#15803D]/25 bg-[#FFFFFF] px-3 py-2 dark:border-[#22C55E]/30 dark:bg-[#111827]">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                  <IndianRupee className="h-3 w-3" />
                  Indicative Carbon Credit (₹1,350/tCO₂e)
                </span>
                <b className="font-mono text-sm text-[#15803D] dark:text-[#22C55E]">
                  ₹{metrics.carbonRevenueInr.toLocaleString('en-IN')}
                </b>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* USGS Severity Scale Bar */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 text-[10px] font-bold sm:grid-cols-5">
        {[
          { label: 'Unburned', range: '< 0.10', cls: 'bg-[#F0FDF4] text-[#15803D] border-[#15803D]/30 dark:bg-[#052E16]/40 dark:text-[#86EFAC]' },
          { label: 'Low', range: '0.10 – 0.27', cls: 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]/30 dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]' },
          { label: 'Moderate-Low', range: '0.27 – 0.44', cls: 'bg-[#FFFBEB] text-[#B45309] border-[#D97706]/30 dark:bg-[#451A03]/40 dark:text-[#FCD34D]' },
          { label: 'Moderate-High', range: '0.44 – 0.66', cls: 'bg-[#FFF7ED] text-[#C2410C] border-[#EA580C]/30 dark:bg-[#431407]/40 dark:text-[#FDBA74]' },
          { label: 'High Severity', range: '> 0.66', cls: 'bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/30 dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]' },
        ].map((band) => {
          const isActive = metrics.severity.label.toLowerCase().startsWith(band.label.toLowerCase());
          return (
            <div
              key={band.label}
              className={`flex items-center justify-between rounded-lg border px-2 py-1.5 ${band.cls} ${
                isActive ? 'ring-2 ring-[#0F2A4A] dark:ring-[#38BDF8]' : 'opacity-80'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                {isActive && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                {band.label}
              </span>
              <span className="font-mono text-[9px]">{band.range}</span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F2A4A] dark:text-[#38BDF8]" />
        <span>
          Methodology Note: USGS FireMon dNBR thresholds applied to Sentinel-2 L2A bands B8A &amp; B12. Residue emission/nutrient factors are ICAR/IARI-referenced paddy straw (~5.5 t/ha) estimates (N 30 kg, P 12 kg, K 110 kg, OC ~2.2 tC, ~8.0 tCO₂e/ha) with indicative IPCC Tier-1 / Verra carbon valuation at ₹1,350/tCO₂e.
        </span>
      </p>
    </section>
  );
}
