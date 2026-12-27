import { Satellite, CloudOff, Layers } from 'lucide-react';

interface FleetSensor {
  id: string;
  mission: string;
  band: string;
  wavelength: string;
  depthPct: number;
  depthLabel: string;
  cloudResilience: string;
  bestUse: string;
  barColor: string;
}

const SENSORS: FleetSensor[] = [
  {
    id: 'optical',
    mission: 'Resourcesat-2A / Sentinel-2',
    band: 'Optical (VNIR–SWIR)',
    wavelength: '0.4 – 2.5 µm',
    depthPct: 18,
    depthLabel: 'Top Leaf Surface',
    cloudResilience: 'Blocked by Clouds',
    bestUse: 'Chlorophyll, NDVI, NDMI, Red-Edge stress, crop residue NBR',
    barColor: 'bg-[#15803D] dark:bg-[#22C55E]',
  },
  {
    id: 'cband',
    mission: 'EOS-04 (RISAT-1A) / Sentinel-1',
    band: 'C-Band SAR',
    wavelength: '5.5 cm (~5.4 GHz)',
    depthPct: 48,
    depthLabel: 'Upper Canopy + Topsoil',
    cloudResilience: 'All-Weather (100%)',
    bestUse: 'Monsoon paddy, wheat structure, topsoil moisture (0–5 cm)',
    barColor: 'bg-[#0284C7] dark:bg-[#38BDF8]',
  },
  {
    id: 'sband',
    mission: 'NASA–ISRO NISAR (ISRO Payload)',
    band: 'S-Band SAR',
    wavelength: '9.4 cm (~3.2 GHz)',
    depthPct: 72,
    depthLabel: 'Mid-to-Full Crop Canopy',
    cloudResilience: 'All-Weather (100%)',
    bestUse: 'Dense kharif canopy biomass, lodging & coastal marsh mapping',
    barColor: 'bg-[#0F2A4A] dark:bg-[#60A5FA]',
  },
  {
    id: 'lband',
    mission: 'NASA–ISRO NISAR (NASA Payload)',
    band: 'L-Band SAR',
    wavelength: '24 cm (~1.25 GHz)',
    depthPct: 95,
    depthLabel: 'Deep Canopy & Root Zone',
    cloudResilience: 'All-Weather (100%)',
    bestUse: 'Orchards, sugarcane, forest biomass, deeper soil moisture (5–15 cm)',
    barColor: 'bg-[#D97706] dark:bg-[#FBBF24]',
  },
];

export default function MultiFrequencyFleetCard() {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded bg-[#0F2A4A]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
            <Satellite className="h-3 w-3" />
            ISRO Multi-Frequency Fleet Readiness
          </span>
          <h2 className="mt-1.5 text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            Wavelength &amp; Canopy Penetration Comparison (Optical → L-Band)
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Longer microwave wavelengths penetrate deeper through monsoon clouds, dense foliage, and
            surface soil layers for complete crop &amp; root-zone observability.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#15803D]/30 bg-[#F0FDF4] px-2.5 py-1 text-[10px] font-bold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
          <CloudOff className="h-3 w-3" /> NISAR L+S Joint Readiness
        </span>
      </div>

      {/* Visual Penetration Depth Bars */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        {SENSORS.map((s) => (
          <div
            key={s.id}
            className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]"
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="rounded bg-[#FFFFFF] px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0F2A4A] shadow-xs dark:bg-[#111827] dark:text-[#38BDF8]">
                  {s.wavelength}
                </span>
                <span
                  className={`text-[9px] font-bold uppercase ${
                    s.id === 'optical'
                      ? 'text-[#B45309] dark:text-[#FCD34D]'
                      : 'text-[#15803D] dark:text-[#86EFAC]'
                  }`}
                >
                  {s.cloudResilience}
                </span>
              </div>
              <p className="mt-2 font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">{s.band}</p>
              <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                {s.mission}
              </p>

              {/* Vertical-inspired Canopy Depth Gauge */}
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3 w-3" /> Sensing Depth
                  </span>
                  <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {s.depthLabel}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                  <div
                    className={`h-full rounded-full transition-all ${s.barColor}`}
                    style={{ width: `${s.depthPct}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[9px] text-[#64748B] dark:text-[#94A3B8]">
                  <span>Leaf</span>
                  <span>Canopy</span>
                  <span>Soil</span>
                </div>
              </div>
            </div>

            <p className="mt-3 border-t border-[#E2E8F0] pt-2 text-[10px] leading-relaxed text-[#475569] dark:border-[#1E293B] dark:text-[#CBD5E1]">
              <b>Best for:</b> {s.bestUse}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
