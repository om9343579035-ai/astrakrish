import { useState } from 'react';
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
import { Activity, Award, CheckCircle2, Layers, Cpu } from 'lucide-react';
import { PILOT_FIELDS, MODEL_VALIDATION } from '../data/pilotFields';
import type { GrowthStage, PilotField } from '../data/pilotFields';
import { useTheme } from '../context/ThemeContext';
import { computeDualPolRadarMetrics } from '../utils/radarPhysics';

const PHENOLOGY_STAGES: GrowthStage[] = [
  'Sowing',
  'Vegetative',
  'Flowering / Peak',
  'Maturity',
];

export default function Analytics() {
  const { isDark } = useTheme();
  const [selectedField, setSelectedField] = useState<PilotField>(PILOT_FIELDS[0]);
  const currentStageIdx = PHENOLOGY_STAGES.indexOf(selectedField.growthStage);
  const radarMetrics = computeDualPolRadarMetrics(selectedField.sarVvDb, selectedField.sarVhDb);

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
          {PILOT_FIELDS.map((field) => (
            <button
              key={field.id}
              type="button"
              onClick={() => setSelectedField(field)}
              className={`min-w-0 max-w-full whitespace-normal break-words rounded-lg border px-3 py-1.5 text-left text-xs font-semibold leading-snug transition ${
                selectedField.id === field.id
                  ? 'border-[#0F2A4A] bg-[#0F2A4A] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#0F2A4A]/40 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              {field.id} ({field.crop})
            </button>
          ))}
        </div>
      </div>

      {/* Phenology Stage Tracker */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Phenological Growth-Stage Detection — {selectedField.name} ({selectedField.crop})
          </h2>
          <span className="rounded-full border border-[#15803D]/25 bg-[#F0FDF4] px-3 py-1 text-xs font-bold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/60 dark:text-[#86EFAC]">
            Active Stage: {selectedField.growthStage} • FAO-56 Kc = {selectedField.kc}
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
                Linear Power Domain Physics (Mandal et al., 2020 — Dual-Pol RVI)
              </span>
              <span className="font-mono text-[10px] text-[#475569] dark:text-[#94A3B8]">
                σ⁰_lin = 10^(dB/10)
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
                <span className="block text-[9px] font-sans font-semibold text-[#15803D] dark:text-[#86EFAC]">Dual-Pol RVI</span>
                <span className="font-extrabold text-[#15803D] dark:text-[#86EFAC]">{radarMetrics.rvi.toFixed(3)}</span>
              </div>
            </div>
            <p className="mt-1.5 text-[10px] text-[#475569] dark:text-[#94A3B8]">
              RVI = 4·VH_lin / (VV_lin + VH_lin). Negative dB values are never divided directly.
              Cite: Mandal et al. (2020), <i>Remote Sensing of Environment</i> 247:111954.
            </p>
          </div>
        </div>
      </div>

      {/* ML Validation Benchmark & Confusion Matrix */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-7 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                <Cpu className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                Crop Classification Model Benchmark (ISRO Target: &gt;85%)
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{MODEL_VALIDATION.studyArea}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/30 bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
              <Award className="h-3.5 w-3.5" /> Best: 91.2% • κ = 0.88
            </span>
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
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            <Layers className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
            Pilot Validation Confusion Matrix (%)
          </h3>
          <p className="mb-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            Row = Ground Truth Crop, Column = Fusion Model Prediction (Temporal CNN-LSTM).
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
    </div>
  );
}
