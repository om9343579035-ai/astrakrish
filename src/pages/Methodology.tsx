import { Satellite, Cpu, Database, Droplets, CheckCircle2, User } from 'lucide-react';

export default function Methodology() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <span className="inline-block rounded-md bg-[#0F2A4A]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
          ISRO Earth Observation Architecture
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Optical + Microwave SAR Fusion Methodology &amp; Scientific Formulation
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          AI-driven automated crop type classification, growth-stage moisture stress detection, and
          8-day precision irrigation advisory across Indian canal command areas using multi-sensor
          Earth Observation data.
        </p>
      </div>

      {/* 4-Stage Pipeline */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {[
          {
            step: '01',
            title: 'Data Pre-Processing',
            icon: Satellite,
            items: [
              'Optical atmospheric correction (Sen2Cor / L2A)',
              'SAR Refined Lee speckle filtering (Sentinel-1 / EOS-04)',
              'Weekly / fortnightly cloud-free temporal compositing',
            ],
          },
          {
            step: '02',
            title: 'Feature Extraction',
            icon: Database,
            items: [
              'Optical: NDVI, EVI, NDMI / NDWI',
              'SAR: VV, VH (dB), VH−VV, linear VH/VV, Dual-Pol RVI',
              'Phenology: SOS, Peak Growth, Length of Growing Period',
            ],
          },
          {
            step: '03',
            title: 'AI / ML Modeling',
            icon: Cpu,
            items: [
              'Random Forest & XGBoost multi-temporal classifier',
              'Temporal CNN + LSTM crop dynamics (>85% accuracy)',
              'Stage-wise stress indices: VCI & Soil Moisture Index (SMI)',
            ],
          },
          {
            step: '04',
            title: '8-Day Irrigation Engine',
            icon: Droplets,
            items: [
              'FAO-56 Crop Water Demand: ETc = Kc × ET₀',
              'Water Deficit = max(0, ETc − 0.8 × Rainfall)',
              'Color-coded advisory + 10-mode multilingual neural voice copilot',
            ],
          },
        ].map((stage) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.step}
              className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  STAGE {stage.step}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <h2 className="mt-3 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {stage.title}
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                {stage.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Mathematical Equations */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <h2 className="text-base font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
          Core Remote Sensing &amp; Hydrological Equations
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {[
            { name: 'NDVI (Vegetation Vigour)', eq: 'NDVI = (NIR − Red) / (NIR + Red)' },
            { name: 'NDMI (Canopy Water Content)', eq: 'NDMI = (NIR − SWIR1) / (NIR + SWIR1)' },
            {
              name: 'Dual-Pol RVI (GRD RVI4 Proxy, inspired by Mandal et al., 2020)',
              eq: 'σ⁰_lin = 10^(σ⁰_dB/10) | RVI4 = clamp(4·VH_lin/(VV_lin+VH_lin), 0, 1) | True SLC DpRVI = 1 − m·β ∈ [0,1]',
            },
            { name: 'FAO-56 Crop Water Balance (8-Day)', eq: 'ETc = Kc(stage) × ET₀   |   Deficit = max(0, ETc − 0.8 × Rain)' },
          ].map((f) => (
            <div
              key={f.name}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#0B1120]"
            >
              <p className="text-xs font-bold text-[#0F2A4A] dark:text-[#38BDF8]">{f.name}</p>
              <p className="mt-1.5 font-mono text-xs font-semibold text-[#15803D] dark:text-[#22C55E]">
                {f.eq}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Satellite Fleet & Solo Attribution */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            Indigenous &amp; International Satellite Fleet
          </h3>
          <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            <p>
              • <b className="text-[#0F172A] dark:text-[#F1F5F9]">Optical Fleet:</b> ISRO
              Resourcesat LISS-III / AWiFS (Bhuvan &amp; Bhoonidhi), ESA Sentinel-2 MSI, NASA
              Landsat &amp; MODIS.
            </p>
            <p>
              • <b className="text-[#0F172A] dark:text-[#F1F5F9]">Microwave SAR Fleet:</b> ISRO
              EOS-04 (RISAT-1A), ESA Sentinel-1 C-Band GRD, and upcoming NASA–ISRO NISAR L/S-Band
              SAR.
            </p>
            <p>
              • <b className="text-[#0F172A] dark:text-[#F1F5F9]">Meteorological Data:</b> Live
              Open-Meteo FAO-56 ET₀ &amp; precipitation API (IMD-compatible schema).
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            <User className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
            Solo Project Developer
          </h3>
          <div className="mt-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
            <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">Hariom Gupta</p>
            <p className="mt-1 font-semibold text-[#15803D] dark:text-[#22C55E]">
              Engineered by Hariom Gupta • B.Tech CSE (AIML), LNCTE Bhopal
            </p>
            <p className="mt-1.5 text-[#475569] dark:text-[#94A3B8]">
              Full-Stack AI, Remote Sensing &amp; Precision Agri-Tech Architecture
            </p>
            <p className="text-[#475569] dark:text-[#94A3B8]">
              Lakshmi Narain College of Technology Excellence (LNCTE), Bhopal (M.P.)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
