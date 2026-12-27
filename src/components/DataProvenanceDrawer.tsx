import { useState } from 'react';
import { Database, Radio, Satellite, ChevronDown, ChevronUp, Info } from 'lucide-react';

interface DataProvenanceDrawerProps {
  defaultOpen?: boolean;
  activeModel?: string;
}

export default function DataProvenanceDrawer({
  defaultOpen = false,
  activeModel = 'Gemini Multimodal',
}: DataProvenanceDrawerProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="print-reset rounded-2xl border border-[#0F2A4A]/20 bg-[#FFFFFF] shadow-sm dark:border-[#38BDF8]/25 dark:bg-[#111827]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#F8FAFC] dark:hover:bg-[#0B1120]/60"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F2A4A]/10 text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
            <Database className="h-4 w-4" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
            Data Provenance &amp; Sources
          </span>
          <span className="rounded-full border border-[#15803D]/30 bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-bold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
            Live APIs + Calibrated Baselines
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
          {open ? 'Hide' : 'Inspect'}
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {open && (
        <div className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] p-4 md:grid-cols-2 dark:border-[#1E293B]">
          {/* (a) Live Measured / Real-Time APIs */}
          <div className="rounded-xl border border-[#15803D]/25 bg-[#F0FDF4]/60 p-3.5 text-xs dark:border-[#22C55E]/30 dark:bg-[#052E16]/35">
            <h4 className="flex items-center gap-1.5 font-extrabold text-[#15803D] dark:text-[#86EFAC]">
              <Radio className="h-3.5 w-3.5" />
              (a) Live Measured / Real-Time APIs
            </h4>
            <ul className="mt-2 space-y-1.5 leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
              <li>
                <b>Open-Meteo FAO-56 Meteorology:</b> Live 2m temperature, relative humidity,
                10m wind speed, precipitation, and daily ET₀ (8-day forecast, Asia/Kolkata).
              </li>
              <li>
                <b>Real-Time Solar Ephemeris Math:</b> Client-side astronomical calculation of
                Solar Zenith, Azimuth, and daylight duration from exact lat/lon &amp; UTC clock.
              </li>
              <li>
                <b>All-India Geocoding Proxy:</b> 3-tier lookup across Open-Meteo Geocoding,
                Photon Komoot, Nominatim, and India Post pincode API (with BigDataCloud reverse).
              </li>
              <li>
                <b>EO Research Copilot AI:</b> Live {activeModel} multimodal inference via
                FastAPI backend (falls back clearly to offline technical baseline if unreachable).
              </li>
            </ul>
          </div>

          {/* (b) Calibrated EO Baselines / Simulations */}
          <div className="rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] p-3.5 text-xs dark:border-[#38BDF8]/25 dark:bg-[#0B1120]">
            <h4 className="flex items-center gap-1.5 font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              <Satellite className="h-3.5 w-3.5" />
              (b) Calibrated EO Baselines / Simulations
            </h4>
            <ul className="mt-2 space-y-1.5 leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
              <li>
                <b>Sentinel-1/2 &amp; EOS-04 Regional Priors:</b> Pilot plot trajectories
                (Tawa–Sehore command area) and All-India baseline NDVI/NDMI/VV/VH values derived
                from calibrated seasonal phenology priors.
              </li>
              <li>
                <b>Monsoon Cloud-Cover &amp; SAR Simulation:</b> Interactive cloud-obscuration
                overlay demonstrating C-Band microwave penetration versus optical reflectance loss.
              </li>
              <li>
                <b>Linear Dual-Pol Radar Metrics:</b> Computed strictly in linear power domain
                (`10^(dB/10)`) following Mandal et al. (2020) Dual-Pol RVI methodology.
              </li>
              <li>
                <b>Indicative Carbon Valuation:</b> Standardized at <b>₹1,350 / tCO₂e</b> using
                IPCC Tier-1 / Verra indicative sequestration benchmarks (not certified MRV credits).
              </li>
            </ul>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] text-[#475569] md:col-span-2 dark:text-[#94A3B8]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F2A4A] dark:text-[#38BDF8]" />
            <span>
              Transparency notice: ASTRAKRISH does not claim live access to private ISRO gridded
              weather feeds or uncalibrated real-time SAR swath downloads. Basemap attribution
              dynamically matches the active tile service (Esri World Imagery / ISRO Bhuvan NRSC
              WMS fallback / OpenStreetMap).
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
