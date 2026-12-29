import { useMemo, useState } from 'react';
import { ThermometerSun, Droplets, CloudRain, Sun, Wind } from 'lucide-react';
import type { IrrigationSummary } from '../services/weatherService';
import {
  CROP_TBASE_PRESETS,
  computeDailyGdd,
  computeNetIrrigation,
  computeTetensVpdKpa,
  computeUsdaScsEffectiveRain,
} from '../utils/agronomicPhysics';

// Canonical FAO-56 mid-season Kc values per crop preset so switching Crop Kc Basis recomputes ETc live
const CROP_KC_MAP: Record<string, number> = {
  wheat: 1.15,
  gram: 0.65,
  paddy: 1.2,
  soybean: 0.85,
  cotton: 1.05,
};

interface AgronomicPhysicsPanelProps {
  waterData: IrrigationSummary | null;
  locationLabel: string;
  initialPresetId?: string;
}

export default function AgronomicPhysicsPanel({
  waterData,
  locationLabel,
  initialPresetId = 'wheat',
}: AgronomicPhysicsPanelProps) {
  const [presetId, setPresetId] = useState<string>(initialPresetId);
  const activePreset =
    CROP_TBASE_PRESETS.find((p) => p.id === presetId) ?? CROP_TBASE_PRESETS[0];
  const activeKc = CROP_KC_MAP[activePreset.id] ?? 1.0;

  const metrics = useMemo(() => {
    const day0 = waterData?.daily[0];
    const tmax = day0?.tmaxC ?? (waterData?.current.temperatureC ?? 27) + 5;
    const tmin = day0?.tminC ?? (waterData?.current.temperatureC ?? 27) - 5;
    const rh = waterData?.current.humidityPct ?? 54;
    const windKmh = waterData?.current.windKmh ?? 8.5;
    const radMj = day0?.shortwaveMjM2 ?? 18.4;

    const vpd = computeTetensVpdKpa(tmax, tmin, rh);

    const dailyDays = waterData?.daily ?? [];
    const gddToday = computeDailyGdd(tmax, tmin, activePreset.tBaseC);
    const gdd8d =
      dailyDays.length > 0
        ? Number(
            dailyDays
              .reduce(
                (sum, d) =>
                  sum + computeDailyGdd(d.tmaxC ?? tmax, d.tminC ?? tmin, activePreset.tBaseC),
                0
              )
              .toFixed(1)
          )
        : Number((gddToday * 8).toFixed(1));

    const totalRain8d = waterData?.totalRainMm ?? 0;
    const totalEt08d = waterData?.totalEt0Mm ?? 28;
    // Dynamically recompute ETc (8d) = ET0 × Kc and Net Irrigation = max(0, ETc - Peff)
    const dynamicEtc8d = Number((totalEt08d * activeKc).toFixed(1));
    const pEff8d = computeUsdaScsEffectiveRain(totalRain8d, dailyDays.length || 8);
    const irrig = computeNetIrrigation(dynamicEtc8d, pEff8d);

    return {
      tmax: Number(tmax.toFixed(1)),
      tmin: Number(tmin.toFixed(1)),
      rh,
      windMs: (windKmh / 3.6).toFixed(2),
      radMj: Number(radMj.toFixed(1)),
      vpd,
      gddToday,
      gdd8d,
      totalRain8d,
      totalEt08d,
      dynamicEtc8d,
      pEff8d,
      irrig,
    };
  }, [waterData, activePreset.tBaseC, activeKc]);

  return (
    <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded bg-[#0F2A4A]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
            Live FAO-56 Penman-Monteith Physics
          </span>
          <h3 className="mt-1 text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            Agronomic Energy &amp; Water Balance — {locationLabel}
          </h3>
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Source: {waterData?.source ?? 'Loading Open-Meteo…'} • ET₀(8d) {metrics.totalEt08d.toFixed(1)} mm × Kc {activeKc.toFixed(2)} = ETc {metrics.dynamicEtc8d.toFixed(1)} mm • Tmax {metrics.tmax}°C / Tmin{' '}
            {metrics.tmin}°C • RH {metrics.rh}% • u₂ {metrics.windMs} m/s • Rₛ {metrics.radMj}{' '}
            MJ/m²/d
          </p>
        </div>

        <label className="text-[11px]">
          <span className="mr-1.5 font-bold text-[#475569] dark:text-[#94A3B8]">
            Crop Kc Basis:
          </span>
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 font-bold text-[#0F172A] focus:border-[#0F2A4A] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
          >
            {CROP_TBASE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} • Kc {(CROP_KC_MAP[p.id] ?? 1.0).toFixed(2)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {/* VPD */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0284C7] dark:text-[#38BDF8]">
            <Wind className="h-3.5 w-3.5" /> Tetens VPD
          </p>
          <p className="mt-1 font-mono text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.vpd.vpdKpa} <span className="text-xs font-semibold">kPa</span>
          </p>
          <p className="mt-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            eₛ {metrics.vpd.esKpa} − eₐ {metrics.vpd.eaKpa} kPa
          </p>
          <p className="mt-1 font-mono text-[9px] text-[#64748B] dark:text-[#94A3B8]">
            eₛ = 0.6108·exp(17.27T/(T+237.3))
          </p>
        </div>

        {/* GDD */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D97706] dark:text-[#FBBF24]">
            <ThermometerSun className="h-3.5 w-3.5" /> Thermal Time (GDD)
          </p>
          <p className="mt-1 font-mono text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.gddToday} <span className="text-xs font-semibold">°C·d/day</span>
          </p>
          <p className="mt-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            8-day cumulative: <b>{metrics.gdd8d} °C·d</b>
          </p>
          <p className="mt-1 font-mono text-[9px] text-[#64748B] dark:text-[#94A3B8]">
            max(0, (Tmax+Tmin)/2 − {activePreset.tBaseC}°C)
          </p>
        </div>

        {/* USDA-SCS Effective Rain */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
            <CloudRain className="h-3.5 w-3.5" /> USDA-SCS P_eff (8d)
          </p>
          <p className="mt-1 font-mono text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.irrig.pEffRoundedMm.toFixed(1)} <span className="text-xs font-semibold">mm</span>
          </p>
          <p className="mt-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
            Raw 8d rain: {metrics.totalRain8d.toFixed(1)} mm (monthly-scaled SCS)
          </p>
          <p className="mt-1 font-mono text-[9px] text-[#64748B] dark:text-[#94A3B8]">
            Pₘ(125 − 0.2Pₘ)/125 (Pₘ≤250)
          </p>
        </div>

        {/* Net Irrigation Depth & Volume */}
        <div className="rounded-xl border border-[#15803D]/30 bg-[#F0FDF4] p-3.5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/45">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC]">
            <Droplets className="h-3.5 w-3.5" /> Net Irrigation (8d)
          </p>
          <p className="mt-1 font-mono text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {metrics.irrig.netDepthMm.toFixed(1)} <span className="text-xs font-semibold">mm</span>
          </p>
          <p className="mt-1 text-[10px] font-bold text-[#15803D] dark:text-[#86EFAC]">
            Volume: {metrics.irrig.volumeM3PerHa.toLocaleString('en-IN')} m³/ha
          </p>
          <p className="mt-1 font-mono text-[9px] text-[#475569] dark:text-[#CBD5E1]">
            max(0, ETc {metrics.irrig.etcRoundedMm.toFixed(1)} − P_eff {metrics.irrig.pEffRoundedMm.toFixed(1)}) = {metrics.irrig.netDepthMm.toFixed(1)} mm
          </p>
        </div>
      </div>

      <p className="mt-2.5 flex items-center gap-1.5 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
        <Sun className="h-3 w-3 shrink-0 text-[#D97706]" />
        FAO-56 standard reference: Allen et al. (1998). Shortwave radiation (Rₛ) and ET₀ fetched
        live from Open-Meteo API.
      </p>
    </div>
  );
}
