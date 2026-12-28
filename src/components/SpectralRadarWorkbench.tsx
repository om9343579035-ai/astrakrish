import { useMemo, useState } from 'react';
import { SlidersHorizontal, Radar, Sparkles, Flame } from 'lucide-react';
import { computeDualPolRadarMetrics } from '../utils/radarPhysics';

interface BandState {
  b02: number; // Blue (490 nm)
  b03: number; // Green (560 nm)
  b04: number; // Red (665 nm)
  b08: number; // NIR (842 nm)
  b8a: number; // Narrow NIR (865 nm)
  b11: number; // SWIR1 (1610 nm)
  b12: number; // SWIR2 (2190 nm)
  vvDb: number;
  vhDb: number;
}

const PRESETS: { id: string; label: string; values: BandState }[] = [
  {
    id: 'healthy',
    label: 'Healthy Wheat',
    values: { b02: 0.04, b03: 0.07, b04: 0.05, b08: 0.48, b8a: 0.5, b11: 0.21, b12: 0.11, vvDb: -10.5, vhDb: -17.0 },
  },
  {
    id: 'stressed',
    label: 'Water-Stressed',
    values: { b02: 0.07, b03: 0.09, b04: 0.14, b08: 0.31, b8a: 0.33, b11: 0.32, b12: 0.22, vvDb: -12.6, vhDb: -20.2 },
  },
  {
    id: 'paddy',
    label: 'Flooded Paddy',
    values: { b02: 0.05, b03: 0.09, b04: 0.07, b08: 0.29, b8a: 0.31, b11: 0.11, b12: 0.06, vvDb: -8.0, vhDb: -17.0 },
  },
  {
    id: 'burn',
    label: 'Stubble Burn',
    values: { b02: 0.06, b03: 0.07, b04: 0.11, b08: 0.16, b8a: 0.17, b11: 0.26, b12: 0.31, vvDb: -14.8, vhDb: -23.5 },
  },
];

function safeRatio(num: number, den: number): number {
  return Math.abs(den) < 1e-6 ? 0 : num / den;
}

export default function SpectralRadarWorkbench() {
  const [bands, setBands] = useState<BandState>(PRESETS[0].values);

  const setBand = (key: keyof BandState, value: number) => {
    setBands((prev) => {
      if (key === 'vvDb') {
        // Physically valid agricultural cross-pol regime: VH <= VV - 1.0 dB
        const maxValidVh = Number((value - 1.0).toFixed(1));
        return {
          ...prev,
          vvDb: value,
          vhDb: prev.vhDb > maxValidVh ? maxValidVh : prev.vhDb,
        };
      }
      if (key === 'vhDb') {
        const maxValidVh = Number((prev.vvDb - 1.0).toFixed(1));
        return {
          ...prev,
          vhDb: Math.min(value, maxValidVh),
        };
      }
      return { ...prev, [key]: value };
    });
  };

  const results = useMemo(() => {
    const ndvi = safeRatio(bands.b08 - bands.b04, bands.b08 + bands.b04);
    const evi = 2.5 * safeRatio(bands.b08 - bands.b04, bands.b08 + 6 * bands.b04 - 7.5 * bands.b02 + 1);
    const savi = safeRatio(bands.b08 - bands.b04, bands.b08 + bands.b04 + 0.5) * 1.5;
    // Gao (1996) NDWI using Narrow NIR (B8A) and SWIR1 (B11)
    const ndwiGao = safeRatio(bands.b8a - bands.b11, bands.b8a + bands.b11);
    const ndmi = safeRatio(bands.b08 - bands.b11, bands.b08 + bands.b11);
    const nbr = safeRatio(bands.b08 - bands.b12, bands.b08 + bands.b12);

    const radar = computeDualPolRadarMetrics(bands.vvDb, bands.vhDb);

    // Automated physical scattering mechanism interpretation
    let mechanism = 'Volume Scattering (Dense Canopy)';
    let mechDetail =
      'High cross-polarized VH return and elevated DpRVI indicate depolarizing multi-layer vegetation biomass.';
    let mechColor =
      'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50 dark:text-[#86EFAC]';

    if (bands.vvDb >= -8.0 && radar.crossPolDiffDb <= -8.5) {
      mechanism = 'Double-Bounce Scattering (Flooded / Vertical Stems)';
      mechDetail =
        'Strong co-polarized VV enhancement relative to VH is characteristic of water–stem dihedral reflection (e.g., flooded paddy).';
      mechColor =
        'border-[#0284C7]/35 bg-[#F0F9FF] text-[#0369A1] dark:border-[#38BDF8]/40 dark:bg-[#0C4A6E]/45 dark:text-[#7DD3FC]';
    } else if (radar.rvi < 0.48 || bands.vhDb <= -20.5) {
      mechanism = 'Surface Scattering (Bare Soil / Sparse Canopy)';
      mechDetail =
        'Low VH backscatter and low DpRVI reflect single-bounce surface scattering from fallow soil, burned residue, or early emergence.';
      mechColor =
        'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]';
    }

    const burnStatus =
      nbr < -0.1
        ? { label: 'High Burn / Stubble Ash Signal', tone: 'text-[#B91C1C] dark:text-[#FCA5A5]' }
        : nbr < 0.15
          ? { label: 'Dry Residue / Bare Soil', tone: 'text-[#B45309] dark:text-[#FCD34D]' }
          : { label: 'Healthy Unburned Canopy', tone: 'text-[#15803D] dark:text-[#86EFAC]' };

    return {
      ndvi: ndvi.toFixed(3),
      evi: evi.toFixed(3),
      savi: savi.toFixed(3),
      ndwiGao: ndwiGao.toFixed(3),
      ndmi: ndmi.toFixed(3),
      nbr: nbr.toFixed(3),
      radar,
      mechanism,
      mechDetail,
      mechColor,
      burnStatus,
    };
  }, [bands]);

  const opticalControls: { key: keyof BandState; label: string; nm: string }[] = [
    { key: 'b02', label: 'B02 Blue', nm: '490 nm' },
    { key: 'b03', label: 'B03 Green', nm: '560 nm' },
    { key: 'b04', label: 'B04 Red', nm: '665 nm' },
    { key: 'b08', label: 'B08 NIR', nm: '842 nm' },
    { key: 'b8a', label: 'B8A Red-Edge NIR', nm: '865 nm' },
    { key: 'b11', label: 'B11 SWIR1', nm: '1610 nm' },
    { key: 'b12', label: 'B12 SWIR2', nm: '2190 nm' },
  ];

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            <SlidersHorizontal className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
            Interactive Spectral &amp; Radar Physics Workbench
          </h2>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            Adjust Sentinel-2 L2A surface reflectance bands and EOS-04 / Sentinel-1 backscatter to
            inspect live indices, linear SAR physics, and scattering mechanisms.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setBands(p.values)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F2A4A] transition hover:border-[#0F2A4A] hover:bg-[#0F2A4A] hover:text-white dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Band & Backscatter Sliders */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#0B1120]">
            <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">
              <Sparkles className="h-3.5 w-3.5" /> Sentinel-2 Surface Reflectance (0.00 – 1.00)
            </p>
            <div className="space-y-2.5">
              {opticalControls.map((ctrl) => (
                <div key={ctrl.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <label className="col-span-5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {ctrl.label}{' '}
                    <span className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      ({ctrl.nm})
                    </span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={bands[ctrl.key]}
                    onChange={(e) => setBand(ctrl.key, Number(e.target.value))}
                    className="col-span-5 accent-[#15803D] dark:accent-[#22C55E]"
                  />
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    value={bands[ctrl.key]}
                    onChange={(e) =>
                      setBand(ctrl.key, Math.min(1, Math.max(0, Number(e.target.value) || 0)))
                    }
                    className="col-span-2 rounded border border-[#CBD5E1] bg-[#FFFFFF] px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#111827] dark:text-[#F1F5F9]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] p-4 dark:border-[#38BDF8]/25 dark:bg-[#0B1120]">
            <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              <Radar className="h-3.5 w-3.5" /> EOS-04 / Sentinel-1 C-Band Backscatter (dB)
            </p>
            <div className="space-y-3">
              {[
                { key: 'vvDb' as const, label: 'σ⁰ VV (Co-Pol)', min: -24, max: -2 },
                {
                  key: 'vhDb' as const,
                  label: `σ⁰ VH (≤ ${(bands.vvDb - 1.0).toFixed(1)} dB)`,
                  min: -28,
                  max: Number((bands.vvDb - 1.0).toFixed(1)),
                },
              ].map((ctrl) => (
                <div key={ctrl.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <label className="col-span-5 font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {ctrl.label}
                  </label>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step="0.1"
                    value={bands[ctrl.key]}
                    onChange={(e) => setBand(ctrl.key, Number(e.target.value))}
                    className="col-span-5 accent-[#0F2A4A] dark:accent-[#38BDF8]"
                  />
                  <input
                    type="number"
                    min={ctrl.min}
                    max={ctrl.max}
                    step="0.1"
                    value={bands[ctrl.key]}
                    onChange={(e) =>
                      setBand(ctrl.key, Math.min(ctrl.max, Math.max(ctrl.min, Number(e.target.value) || ctrl.min)))
                    }
                    className="col-span-2 rounded border border-[#CBD5E1] bg-[#FFFFFF] px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#111827] dark:text-[#F1F5F9]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Computed Indices & Interpretation */}
        <div className="space-y-4 lg:col-span-6">
          {/* Optical Output Cards */}
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">
              Computed Optical Spectral Indices
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 text-xs">
              {[
                { name: 'NDVI', val: results.ndvi, eq: '(B08−B04)/(B08+B04)' },
                { name: 'EVI', val: results.evi, eq: '2.5(NIR−R)/(NIR+6R−7.5B+1)' },
                { name: 'SAVI', val: results.savi, eq: '1.5(B08−B04)/(B08+B04+0.5)' },
                { name: 'NDWI (Gao)', val: results.ndwiGao, eq: '(B8A−B11)/(B8A+B11)' },
                { name: 'NDMI', val: results.ndmi, eq: '(B08−B11)/(B08+B11)' },
                { name: 'NBR (Burn)', val: results.nbr, eq: '(B08−B12)/(B08+B12)' },
              ].map((idx) => (
                <div
                  key={idx.name}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#1E293B] dark:bg-[#0B1120]"
                >
                  <p className="text-[10px] font-bold text-[#475569] dark:text-[#94A3B8]">
                    {idx.name}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {idx.val}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[9px] text-[#64748B] dark:text-[#94A3B8]">
                    {idx.eq}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] dark:border-[#1E293B] dark:bg-[#0B1120]">
              <Flame className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
              <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                Residue / Stubble Burn Check:
              </span>
              <span className={`font-bold ${results.burnStatus.tone}`}>
                {results.burnStatus.label}
              </span>
            </div>
          </div>

          {/* Radar Output Cards */}
          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              Dual-Pol RVI (GRD RVI4 Proxy, inspired by Mandal et al., 2020)
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs font-mono">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                <span className="block font-sans text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  σ⁰ VV (Linear)
                </span>
                <span className="text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {results.radar.sigmaVvLin.toFixed(4)}
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                <span className="block font-sans text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  σ⁰ VH (Linear)
                </span>
                <span className="text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {results.radar.sigmaVhLin.toFixed(4)}
                </span>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                <span className="block font-sans text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                  VH_lin / VV_lin
                </span>
                <span className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  {results.radar.linearVhVvRatio.toFixed(3)}
                </span>
              </div>
              <div className="rounded-xl border border-[#15803D]/30 bg-[#F0FDF4] p-2.5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/50">
                <span className="block font-sans text-[10px] font-semibold text-[#15803D] dark:text-[#86EFAC]">
                  GRD RVI4 [0–1]
                </span>
                <span className="text-sm font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                  {results.radar.rvi.toFixed(3)}
                </span>
              </div>
            </div>
            {results.radar.crossPolSaturated && (
              <div className="mt-2 rounded-lg border border-[#D97706]/45 bg-[#FFFBEB] px-3 py-1.5 text-[11px] font-semibold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/55 dark:text-[#FCD34D]">
                Cross-pol saturation reached (VH − VV = {results.radar.crossPolDiffDb} dB &gt; −4.77 dB):
                GRD RVI4 clamped to 1.000 (raw {results.radar.rawRvi4.toFixed(3)}). True SLC DpRVI (1 − m·β) is strictly bounded in [0, 1].
              </div>
            )}
            <p className="mt-1.5 text-[10px] text-[#475569] dark:text-[#94A3B8]">
              Note: True SLC DpRVI (1 − m·β) requires complex C2 covariance and is strictly bounded in [0, 1].
              GRD RVI4 = 4·VH_lin/(VV_lin + VH_lin) is displayed clamped to [0, 1].
            </p>
          </div>

          {/* Scattering Mechanism Interpretation */}
          <div className={`rounded-xl border p-3.5 text-xs ${results.mechColor}`}>
            <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
              Scattering Mechanism Interpretation
            </p>
            <p className="mt-1 text-sm font-extrabold">{results.mechanism}</p>
            <p className="mt-1 leading-relaxed opacity-90">{results.mechDetail}</p>
            <p className="mt-1.5 font-mono text-[10px] opacity-80">
              Cross-pol diff (VH − VV): {results.radar.crossPolDiffDb} dB • Linear conversion:
              σ⁰_lin = 10^(dB/10)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
