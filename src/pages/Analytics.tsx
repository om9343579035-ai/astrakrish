import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
} from 'recharts';
import { Activity, Award, CheckCircle2, Layers, Cpu, MapPin } from 'lucide-react';
import { PILOT_FIELDS, MODEL_VALIDATION } from '../data/pilotFields';
import type { GrowthStage, PilotField } from '../data/pilotFields';
import { useTheme } from '../context/ThemeContext';
import { useActiveLocation } from '../context/LocationContext';
import { computeDualPolRadarMetrics } from '../utils/radarPhysics';
import { fetch8DayWaterBalance, type IrrigationSummary } from '../services/weatherService';
import AgronomicPhysicsPanel from '../components/AgronomicPhysicsPanel';
import SpectralRadarWorkbench from '../components/SpectralRadarWorkbench';
import MultiFrequencyFleetCard from '../components/MultiFrequencyFleetCard';
import ParaliBurnAuditor from '../components/ParaliBurnAuditor';

const PHENOLOGY_STAGES: GrowthStage[] = [
  'Sowing',
  'Vegetative',
  'Flowering / Peak',
  'Maturity',
];

export default function Analytics() {
  const { isDark } = useTheme();
  const { location } = useActiveLocation();
  // Strict stable string ID selection (never numeric array index)
  const [selectedId, setSelectedId] = useState<string>('ACTIVE-USER-AOI');
  const [weatherState, setWeatherState] = useState<{
    plotId: string;
    data: IrrigationSummary;
  } | null>(null);

  const activeUserAoi = useMemo<Omit<PilotField, 'crop'> & { crop: string }>(() => {
    const matchedPilot = PILOT_FIELDS.find(
      (f) =>
        f.name.toLowerCase() === location.name.toLowerCase() ||
        (Math.abs(f.center[0] - location.lat) < 0.005 &&
          Math.abs(f.center[1] - location.lon) < 0.005)
    );
    if (matchedPilot) {
      return {
        ...matchedPilot,
        id: 'ACTIVE-USER-AOI',
        name: `${matchedPilot.name} (Active AOI)`,
      };
    }

    const baseNdvi = location.ndvi ?? 0.68;
    const baseSmi = location.smi ?? 52;
    const baseNdmi = Number(((baseSmi - 22) / 150).toFixed(2));
    const baseVv = Number((-12.2 + (baseSmi / 100) * 2.4).toFixed(1));
    const baseVh = Number((-19.2 + baseNdvi * 4.5).toFixed(1));
    const linearRatio = computeDualPolRadarMetrics(baseVv, baseVh).linearVhVvRatio;
    return {
      id: 'ACTIVE-USER-AOI',
      name: `${location.name} (${location.state})`,
      district: location.state,
      canalZone: 'Active User AOI',
      crop: 'Active AOI Baseline',
      areaHa: 1.0,
      stressLevel: baseSmi < 40 ? 'Critical' : baseSmi < 60 ? 'Moderate' : 'Optimal',
      growthStage: 'Vegetative',
      center: [location.lat, location.lon],
      ndvi: baseNdvi,
      evi: Number((baseNdvi * 0.78).toFixed(2)),
      ndmi: baseNdmi,
      sarVvDb: baseVv,
      sarVhDb: baseVh,
      vhVvRatio: linearRatio,
      vci: Math.min(96, Math.max(15, Math.round(baseSmi * 1.1))),
      smi: baseSmi,
      kc: 0.95,
      cloudCoverPct: location.rainProb48h ?? 35,
      earlyAlertDays: 7,
      polygon: [],
      series: [
        { date: 'T-5w', ndvi: Number((baseNdvi * 0.56).toFixed(2)), ndmi: Number((baseNdmi * 0.72).toFixed(2)), sarVvDb: Number((baseVv - 1.4).toFixed(1)), sarVhDb: Number((baseVh - 1.6).toFixed(1)), cloudPct: 22 },
        { date: 'T-4w', ndvi: Number((baseNdvi * 0.68).toFixed(2)), ndmi: Number((baseNdmi * 0.85).toFixed(2)), sarVvDb: Number((baseVv - 0.9).toFixed(1)), sarVhDb: Number((baseVh - 1.1).toFixed(1)), cloudPct: 40 },
        { date: 'T-3w', ndvi: Number((baseNdvi * 0.8).toFixed(2)), ndmi: Number((baseNdmi * 0.92).toFixed(2)), sarVvDb: Number((baseVv - 0.4).toFixed(1)), sarVhDb: Number((baseVh - 0.6).toFixed(1)), cloudPct: 68 },
        { date: 'T-2w', ndvi: Number((baseNdvi * 0.91).toFixed(2)), ndmi: Number((baseNdmi * 0.96).toFixed(2)), sarVvDb: Number((baseVv - 0.2).toFixed(1)), sarVhDb: Number((baseVh - 0.2).toFixed(1)), cloudPct: 54 },
        { date: 'T-1w', ndvi: Number((baseNdvi * 0.97).toFixed(2)), ndmi: Number((baseNdmi * 0.99).toFixed(2)), sarVvDb: baseVv, sarVhDb: baseVh, cloudPct: location.rainProb48h ?? 35 },
        { date: 'Now', ndvi: baseNdvi, ndmi: baseNdmi, sarVvDb: baseVv, sarVhDb: baseVh, cloudPct: location.rainProb48h ?? 35 },
      ],
    };
  }, [location]);

  const allPlots = useMemo<(Omit<PilotField, 'crop'> & { crop: string })[]>(
    () => [activeUserAoi, ...PILOT_FIELDS],
    [activeUserAoi]
  );
  const selectedField = allPlots.find((p) => p.id === selectedId) ?? activeUserAoi;
  const currentStageIdx = PHENOLOGY_STAGES.indexOf(selectedField.growthStage);
  // Compute Dual-Pol RVI dynamically from the LATEST point of the selected plot's SAR series
  const latestSarPoint =
    selectedField.series.length > 0
      ? selectedField.series[selectedField.series.length - 1]
      : {
          date: 'Latest',
          sarVvDb: selectedField.sarVvDb,
          sarVhDb: selectedField.sarVhDb,
        };
  const radarMetrics = computeDualPolRadarMetrics(
    latestSarPoint.sarVvDb,
    latestSarPoint.sarVhDb
  );

  const selectedLat = selectedField.center[0];
  const selectedLon = selectedField.center[1];
  const aoiWeather = weatherState?.plotId === selectedField.id ? weatherState.data : null;

  useEffect(() => {
    let cancelled = false;
    const plotId = selectedField.id;
    void fetch8DayWaterBalance(selectedLat, selectedLon, selectedField.kc, selectedField.smi).then(
      (res) => {
        if (!cancelled) setWeatherState({ plotId, data: res });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [selectedField.id, selectedLat, selectedLon, selectedField.kc, selectedField.smi]);

  const axisColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#FFFFFF',
    borderColor: isDark ? '#1E293B' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            <Activity className="h-5 w-5 text-[#15803D] dark:text-[#22C55E]" />
            Temporal Phenology &amp; ML Model Validation
          </h1>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
            Multi-temporal Optical (NDVI/NDMI) vs Microwave SAR (VH Backscatter) trajectories and supervised classification benchmarks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {allPlots.map((field) => {
            const isUserAoi = field.id === 'ACTIVE-USER-AOI';
            return (
              <button
                key={field.id}
                type="button"
                onClick={() => setSelectedId(field.id)}
                className={`inline-flex min-w-0 max-w-full items-center gap-1 whitespace-normal break-words rounded-lg border px-3 py-1.5 text-left text-xs font-semibold leading-snug transition ${
                  selectedField.id === field.id
                    ? 'border-[#0F2A4A] bg-[#0F2A4A] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]'
                    : isUserAoi
                      ? 'border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D] hover:border-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#0F2A4A]/40 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                }`}
              >
                {isUserAoi && <MapPin className="h-3.5 w-3.5 shrink-0" />}
                <span>
                  {isUserAoi ? `Active User AOI: ${location.name}` : `${field.id} (${field.crop})`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Phenology Stage Tracker */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Phenological Growth-Stage Detection — {selectedField.name} ({selectedField.crop})
          </h2>
          <span className="rounded-full border border-[#15803D]/25 bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/60 dark:text-[#86EFAC]">
            Active Stage: {selectedField.growthStage} • NDVI: {selectedField.ndvi.toFixed(2)} • RVI4: {radarMetrics.rvi.toFixed(2)} • Kc: {selectedField.kc}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {PHENOLOGY_STAGES.map((stage, idx) => {
            const done = idx < currentStageIdx;
            const active = idx === currentStageIdx;
            return (
              <div
                key={stage}
                className={`rounded-xl border p-3.5 ${
                  active
                    ? 'border-[#0F2A4A] bg-[#0F2A4A]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                    : done
                      ? 'border-[#15803D]/35 bg-[#F0FDF4] dark:border-[#22C55E]/35 dark:bg-[#052E16]/45'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B1120]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#475569] dark:text-[#94A3B8]">Stage 0{idx + 1}</span>
                  {(done || active) && (
                    <CheckCircle2
                      className={`h-4 w-4 ${
                        active
                          ? 'text-[#0F2A4A] dark:text-[#38BDF8]'
                          : 'text-[#15803D] dark:text-[#22C55E]'
                      }`}
                    />
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{stage}</p>
                <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {active ? 'Current satellite phase' : done ? 'Completed' : 'Upcoming phase'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dual Temporal Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            Optical Vegetation &amp; Moisture Curve (NDVI vs NDMI) + Cloud Cover
          </h3>
          <p className="mb-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            NDMI drops ahead of NDVI when early water stress begins, plotted alongside monsoon cloud cover %.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={selectedField.series}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="date" stroke={axisColor} fontSize={11} />
                <YAxis yAxisId="left" stroke={axisColor} fontSize={11} domain={[0, 1]} />
                <YAxis yAxisId="right" orientation="right" stroke={axisColor} fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar yAxisId="right" dataKey="cloudPct" name="Cloud Cover (%)" fill={isDark ? '#334155' : '#CBD5E1'} radius={[4, 4, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="ndvi" name="NDVI (Vigour)" stroke={isDark ? '#22C55E' : '#15803D'} strokeWidth={2.5} dot={{ r: 4 }} />
                <Line yAxisId="left" type="monotone" dataKey="ndmi" name="NDMI (Moisture)" stroke={isDark ? '#38BDF8' : '#0F2A4A'} strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            All-Weather Sentinel-1 SAR Backscatter (VV &amp; VH in dB)
          </h3>
          <p className="mb-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            C-Band radar backscatter tracks canopy biomass and dielectric soil moisture even at 80%+ cloud cover.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={selectedField.series}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="date" stroke={axisColor} fontSize={11} />
                <YAxis stroke={axisColor} fontSize={11} domain={[-24, -8]} unit=" dB" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="sarVvDb" name="SAR VV (dB)" stroke="#D97706" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="sarVhDb" name="SAR VH (dB)" stroke={isDark ? '#38BDF8' : '#0F2A4A'} strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 rounded-xl border border-[#0F2A4A]/15 bg-[#F8FAFC] p-3 text-[11px] dark:border-[#38BDF8]/25 dark:bg-[#0B1120]">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                Dual-Pol RVI (GRD RVI4 Proxy, inspired by Mandal et al., 2020)
              </span>
              <span className="font-mono text-[10px] text-[#475569] dark:text-[#94A3B8]">
                {latestSarPoint.date}: VV {latestSarPoint.sarVvDb} dB / VH {latestSarPoint.sarVhDb} dB
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
              <div className="rounded-lg bg-[#FFFFFF] p-2 dark:bg-[#111827]">
                <span className="block text-[9px] font-sans font-semibold text-[#475569] dark:text-[#94A3B8]">VV Linear</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{radarMetrics.sigmaVvLin.toFixed(4)}</span>
              </div>
              <div className="rounded-lg bg-[#FFFFFF] p-2 dark:bg-[#111827]">
                <span className="block text-[9px] font-sans font-semibold text-[#475569] dark:text-[#94A3B8]">VH Linear</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{radarMetrics.sigmaVhLin.toFixed(4)}</span>
              </div>
              <div className="rounded-lg bg-[#FFFFFF] p-2 dark:bg-[#111827]">
                <span className="block text-[9px] font-sans font-semibold text-[#475569] dark:text-[#94A3B8]">VH_lin / VV_lin</span>
                <span className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">{radarMetrics.linearVhVvRatio.toFixed(3)}</span>
              </div>
              <div className="rounded-lg bg-[#F0FDF4] p-2 dark:bg-[#052E16]/50">
                <span className="block text-[9px] font-sans font-semibold text-[#15803D] dark:text-[#86EFAC]">GRD RVI4 [0–1]</span>
                <span className="font-extrabold text-[#15803D] dark:text-[#86EFAC]">{radarMetrics.rvi.toFixed(3)}</span>
              </div>
            </div>
            {radarMetrics.crossPolSaturated && (
              <p className="mt-1.5 rounded bg-[#FFFBEB] px-2 py-1 text-[10px] font-semibold text-[#B45309] dark:bg-[#451A03]/55 dark:text-[#FCD34D]">
                Cross-pol saturation (VH − VV &gt; −4.77 dB): GRD RVI4 clamped to 1.000.
              </p>
            )}
            <p className="mt-1.5 text-[10px] text-[#475569] dark:text-[#94A3B8]">
              RVI4 = clamp(4·VH_lin / (VV_lin + VH_lin), 0, 1). True SLC DpRVI (1 − m·β) is strictly bounded in [0, 1].
              Ref: Mandal et al. (2020), <i>Remote Sensing of Environment</i> 247:111954.
            </p>
          </div>
        </div>
      </div>

      {/* ML Validation Benchmark & Confusion Matrix */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-7 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                <Cpu className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
                Published Literature Reference Benchmarks (ISRO-SAC / Sentinel-1+2 Studies — Target ML Architecture)
              </h3>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                Reference metrics from published SAR–optical fusion studies ({MODEL_VALIDATION.studyArea}) — target architecture, not locally trained production model weights.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#0F2A4A] dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]">
                Literature Reference
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
                <Award className="h-3.5 w-3.5" /> Ref Best: 91.2% • κ = 0.88
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MODEL_VALIDATION.models} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis type="number" domain={[60, 100]} stroke={axisColor} fontSize={11} unit="%" />
                <YAxis type="category" dataKey="name" width={190} stroke={isDark ? '#F1F5F9' : '#0F172A'} fontSize={10.5} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="overallAcc" name="Overall Accuracy (%)" fill={isDark ? '#38BDF8' : '#0F2A4A'} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-[#1E293B] dark:text-[#94A3B8]">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Model Architecture</th>
                  <th className="px-3 py-2 font-semibold">Accuracy</th>
                  <th className="px-3 py-2 font-semibold">Kappa (κ)</th>
                  <th className="py-2 pl-3 font-semibold">Cloud Resilience</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {MODEL_VALIDATION.models.map((m) => (
                  <tr key={m.name}>
                    <td className="py-2.5 pr-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{m.name}</td>
                    <td className="px-3 py-2.5 font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">{m.overallAcc}%</td>
                    <td className="px-3 py-2.5 font-bold text-[#15803D] dark:text-[#22C55E]">{m.kappa.toFixed(2)}</td>
                    <td className="py-2.5 pl-3 text-[#475569] dark:text-[#94A3B8]">{m.cloudResilience}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Confusion Matrix */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-5 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
              <Layers className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
              Literature Reference Confusion Matrix (%)
            </h3>
            <span className="rounded-full border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0F2A4A] dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]">
              Target Model Ref
            </span>
          </div>
          <p className="mb-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            Illustrative published benchmark (Row = Ground Truth Crop, Column = Target Temporal CNN-LSTM Fusion Prediction) — not locally trained production weights.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#475569] dark:border-[#1E293B] dark:text-[#94A3B8]">
                  <th className="p-2 text-left font-semibold">Actual \ Pred</th>
                  <th className="p-2 font-semibold">Wheat</th>
                  <th className="p-2 font-semibold">Soybean</th>
                  <th className="p-2 font-semibold">Paddy</th>
                  <th className="p-2 font-semibold">Gram</th>
                </tr>
              </thead>
              <tbody>
                {MODEL_VALIDATION.confusionMatrix.map((row) => (
                  <tr key={row.actual} className="border-b border-[#E2E8F0] dark:border-[#1E293B]">
                    <td className="p-2 text-left font-bold text-[#0F172A] dark:text-[#F1F5F9]">{row.actual}</td>
                    {(['Wheat', 'Soybean', 'Paddy', 'Gram'] as const).map((col) => {
                      const val = row[col];
                      const isDiag = row.actual === col;
                      return (
                        <td
                          key={col}
                          className={`p-2 font-semibold ${
                            isDiag
                              ? 'bg-[#F0FDF4] text-[#15803D] dark:bg-[#052E16]/60 dark:text-[#86EFAC]'
                              : 'text-[#64748B] dark:text-[#94A3B8]'
                          }`}
                        >
                          {val}%
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#94A3B8]">
            <p className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">Feature Stack Used for Validation:</p>
            <p className="mt-1 leading-relaxed">
              NDVI, EVI, NDMI (Sentinel-2 L2A) + VV, VH, VH−VV (dB), Linear VH/VV &amp; Dual-Pol RVI (Sentinel-1 GRD with Refined Lee speckle filter) + Phenology metrics (SOS, Peak, Length of Growing Period).
            </p>
          </div>
        </div>
      </div>

      {/* Phase 2: Live FAO-56 Physics Panel + Interactive Spectral/Radar Workbench + Multi-Frequency Fleet */}
      <AgronomicPhysicsPanel
        key={`${selectedField.id}-${selectedField.crop}`}
        waterData={aoiWeather}
        locationLabel={selectedField.name}
        initialPresetId={
          selectedField.crop.toLowerCase().includes('gram')
            ? 'gram'
            : selectedField.crop.toLowerCase().includes('paddy') || selectedField.crop.toLowerCase().includes('rice')
              ? 'paddy'
              : selectedField.crop.toLowerCase().includes('soy') || selectedField.crop.toLowerCase().includes('maize')
                ? 'soybean'
                : 'wheat'
        }
      />
      <SpectralRadarWorkbench />
      <MultiFrequencyFleetCard />
      <ParaliBurnAuditor
        key={`parali-${selectedField.id}`}
        defaultAreaHa={
          selectedField.id === 'ACTIVE-USER-AOI' && location.drawnAreaHa
            ? location.drawnAreaHa
            : selectedField.areaHa
        }
      />
    </div>
  );
}
