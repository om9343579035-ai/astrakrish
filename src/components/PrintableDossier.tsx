import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getFarmerUiPack } from '../i18n/farmer';
import type { IrrigationSummary } from '../services/weatherService';
import { compute5DayDiseaseRadar } from '../utils/diseaseRisk';
import { computeUsdaScsEffectiveRain, computeNetIrrigation } from '../utils/agronomicPhysics';

export interface PrintableDossierProps {
  mode: 'farmer' | 'scientist';
  locationLabel: string;
  sublabel: string;
  stateName: string;
  lat: number;
  lon: number;
  activeLayerLabel?: string;
  basemapLabel?: string;
  waterData: IrrigationSummary | null;
  areaM2: number;
  perimeterM: number;
  vertexCount: number;
  telemetry: {
    ndvi: number;
    evi: number;
    ndmi: number;
    vvDb: number;
    vhDb: number;
    vvLin: number;
    vhLin: number;
    vhMinusVvDb: number;
    vhVvLinearRatio: number;
    rvi: number;
    smi: number;
    vci: number;
    stressLevel: string;
  };
  vpdKpa: string;
}

export default function PrintableDossier({
  mode,
  locationLabel,
  sublabel,
  stateName,
  lat,
  lon,
  activeLayerLabel,
  basemapLabel,
  waterData,
  areaM2,
  perimeterM,
  vertexCount,
  telemetry,
  vpdKpa,
}: PrintableDossierProps) {
  const { language } = useLanguage();
  const farmerPack = getFarmerUiPack(language);
  const p = farmerPack.pdf;
  const dText = farmerPack.disease;

  const radar = useMemo(
    () => compute5DayDiseaseRadar(waterData?.daily ?? [], waterData?.current ?? null, 10),
    [waterData]
  );

  const exactPEff = waterData
    ? computeUsdaScsEffectiveRain(waterData.totalRainMm, waterData.daily.length || 8)
    : 0;
  const wb = waterData ? computeNetIrrigation(waterData.totalEtcMm, exactPEff) : null;

  const hasPolygon = vertexCount >= 3 && areaM2 > 0;
  const areaHa = areaM2 / 10000;
  const areaAcres = areaM2 / 4046.856;
  const areaBigha = areaHa * 4; // standard approx: 1 bigha ≈ 0.25 ha
  const areaGuntha = areaM2 / 101.17; // 1 guntha = 101.17 m² (40 guntha = 1 acre)
  const generatedAt = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  if (mode === 'farmer') {
    const badgeFor = (lvl: 'Low' | 'Moderate' | 'High') =>
      lvl === 'High' ? p.badgeHigh : lvl === 'Moderate' ? p.badgeMod : p.badgeLow;

    const diseaseRowText = (item: (typeof radar.items)[number]) => {
      if (item.id === 'yellow_rust') {
        return {
          title: dText.yellowRust,
          tip: item.level === 'High' ? dText.tipRustHigh : item.level === 'Moderate' ? dText.tipRustMod : dText.tipRustLow,
        };
      }
      if (item.id === 'late_blight') {
        return {
          title: dText.lateBlight,
          tip: item.level === 'High' ? dText.tipBlightHigh : item.level === 'Moderate' ? dText.tipBlightMod : dText.tipBlightLow,
        };
      }
      if (item.id === 'paddy_blast') {
        return {
          title: dText.paddyBlast,
          tip: item.level === 'High' ? dText.tipBlastHigh : item.level === 'Moderate' ? dText.tipBlastMod : dText.tipBlastLow,
        };
      }
      return {
        title: item.thermalKind === 'frost' ? dText.frostAlert : item.thermalKind === 'heat' ? dText.heatAlert : dText.thermalOk,
        tip: item.thermalKind === 'frost' ? dText.tipFrost : item.thermalKind === 'heat' ? dText.tipHeat : dText.tipThermalOk,
      };
    };

    const localizedAdvisory =
      language === 'hi' || language === 'bi'
        ? waterData?.hindiAdvisory ?? '—'
        : waterData?.englishAdvisory ?? '—';

    return (
      <div className="hidden print:block bg-white p-6 text-[#0F172A]">
        <div className="flex items-start justify-between border-b-2 border-[#15803D] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
              {p.cardTag}
            </p>
            <h1 className="text-xl font-extrabold text-[#0F172A]">{locationLabel}</h1>
            <p className="text-xs text-[#475569]">
              {sublabel} ({lat.toFixed(4)}°N, {lon.toFixed(4)}°E)
            </p>
          </div>
          <div className="text-right text-[11px] text-[#475569]">
            <p className="font-bold text-[#0F2A4A]">{p.generatedLabel}: {generatedAt}</p>
            <p>{p.helplineLabel}: 1800-180-1551</p>
            <p>{p.kvkPortalLabel}: icar.org.in</p>
          </div>
        </div>

        {/* Section 1: Field Area & Water */}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#CBD5E1] p-3">
            <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
              {p.measuredAreaHeading}
            </h2>
            {hasPolygon ? (
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div><b>{areaHa.toFixed(2)}</b> {p.hectares}</div>
                <div><b>{areaAcres.toFixed(2)}</b> {p.acres}</div>
                <div><b>{areaBigha.toFixed(2)}</b> {p.bigha}</div>
                <div><b>{areaGuntha.toFixed(1)}</b> {p.guntha}</div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#475569]">{p.noBoundaryNote}</p>
            )}
          </div>

          <div className="rounded-lg border border-[#CBD5E1] p-3">
            <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
              {p.waterHeading}
            </h2>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
              <div>{p.etcLabel}: <b>{wb ? `${wb.etcRoundedMm} mm` : '—'}</b></div>
              <div>{p.peffLabel}: <b>{wb ? `${wb.pEffRoundedMm} mm` : '—'}</b></div>
              <div>{p.netIrrigLabel}: <b>{wb ? `${wb.netDepthMm} mm` : '—'}</b></div>
              <div>{p.rain48hLabel}: <b>{waterData ? `${waterData.next48hRainProb}%` : '—'}</b></div>
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-[#15803D]">
              {p.advisoryLabel}: {localizedAdvisory}
            </p>
          </div>
        </div>

        {/* Section 2: 5-Day Disease Early Warning */}
        <div className="mt-4 rounded-lg border border-[#CBD5E1] p-3">
          <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
            {p.diseaseHeading}
          </h2>
          <table className="mt-2 w-full border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-[#CBD5E1] text-[#475569]">
                <th className="py-1.5 pr-2">{p.colThreat}</th>
                <th className="px-2 py-1.5">{p.colRisk}</th>
                <th className="px-2 py-1.5">{p.colPeakDay}</th>
                <th className="py-1.5 pl-2">{p.colAction}</th>
              </tr>
            </thead>
            <tbody>
              {radar.items.map((item) => {
                const row = diseaseRowText(item);
                return (
                  <tr key={item.id} className="border-b border-[#E2E8F0]">
                    <td className="py-1.5 pr-2 font-bold">{row.title}</td>
                    <td className="px-2 py-1.5 font-semibold">
                      {badgeFor(item.level)} ({item.score}%)
                    </td>
                    <td className="px-2 py-1.5">{item.peakDay}</td>
                    <td className="py-1.5 pl-2">{row.tip}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer & KVK Support */}
        <div className="mt-4 space-y-1 border-t border-[#CBD5E1] pt-3 text-[10px] text-[#475569]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#0F2A4A]">{p.supportHeading}</p>
              <p>{p.supportLine}</p>
            </div>
            <p className="text-right">ASTRAKRISH • Hariom Gupta</p>
          </div>
          <p className="text-[9px] text-[#64748B]">{p.disclaimer}</p>
        </div>
      </div>
    );
  }

  // Scientist Mode: ISRO-Grade EO Technical Brief
  return (
    <div className="hidden print:block bg-white p-6 text-[#0F172A]">
      <div className="flex items-start justify-between border-b-2 border-[#0F2A4A] pb-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2A4A]">
            ASTRAKRISH • ISRO-Grade EO Technical Brief
          </p>
          <h1 className="text-xl font-extrabold text-[#0F172A]">{locationLabel}</h1>
          <p className="text-xs text-[#475569]">
            {sublabel} • State: {stateName} • AOI: {lat.toFixed(5)}°N, {lon.toFixed(5)}°E
          </p>
        </div>
        <div className="text-right text-[10px] text-[#475569]">
          <p className="font-bold text-[#0F2A4A]">Timestamp: {generatedAt}</p>
          <p>Basemap: {basemapLabel ?? 'Satellite'} • Layer: {activeLayerLabel ?? 'Stress'}</p>
          <p>CRS: EPSG:4326 (WGS 84)</p>
        </div>
      </div>

      {/* FAO-56 & SAR Telemetry Grid */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#CBD5E1] p-3">
          <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
            FAO-56 Water Balance (8-Day)
          </h2>
          <table className="mt-2 w-full text-[11px]">
            <tbody>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">Reference ET₀ (8d)</td>
                <td className="py-1 text-right font-mono font-bold">{waterData?.totalEt0Mm ?? '—'} mm</td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">Crop ETc (8d)</td>
                <td className="py-1 text-right font-mono font-bold">{wb?.etcRoundedMm ?? '—'} mm</td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">USDA-SCS Effective Rain (P<sub>eff</sub>)</td>
                <td className="py-1 text-right font-mono font-bold">{wb?.pEffRoundedMm ?? '—'} mm</td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">Net Irrigation (Depth / Volume)</td>
                <td className="py-1 text-right font-mono font-bold">
                  {wb ? `${wb.netDepthMm} mm (${wb.volumeM3PerHa.toLocaleString('en-IN')} m³/ha)` : '—'}
                </td>
              </tr>
              <tr>
                <td className="py-1 text-[#475569]">VPD / 5d GDD (T<sub>base</sub>=10°C)</td>
                <td className="py-1 text-right font-mono font-bold">
                  {vpdKpa} kPa / {radar.totalGdd5d}°C·d
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-[#CBD5E1] p-3">
          <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
            Linear C-Band SAR &amp; Optical Telemetry
          </h2>
          <table className="mt-2 w-full text-[11px]">
            <tbody>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">NDVI / EVI / NDMI</td>
                <td className="py-1 text-right font-mono font-bold">
                  {telemetry.ndvi.toFixed(2)} / {telemetry.evi.toFixed(2)} / {telemetry.ndmi.toFixed(2)}
                </td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">σ⁰<sub>VV</sub> / σ⁰<sub>VH</sub> (dB)</td>
                <td className="py-1 text-right font-mono font-bold">
                  {telemetry.vvDb.toFixed(1)} / {telemetry.vhDb.toFixed(1)} dB
                </td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">Linear Power σ⁰<sub>VV</sub> / σ⁰<sub>VH</sub></td>
                <td className="py-1 text-right font-mono font-bold">
                  {telemetry.vvLin.toFixed(4)} / {telemetry.vhLin.toFixed(4)}
                </td>
              </tr>
              <tr className="border-b border-[#E2E8F0]">
                <td className="py-1 text-[#475569]">VH−VV (dB) / Linear VH/VV</td>
                <td className="py-1 text-right font-mono font-bold">
                  {telemetry.vhMinusVvDb.toFixed(2)} dB / {telemetry.vhVvLinearRatio.toFixed(3)}
                </td>
              </tr>
              <tr>
                <td className="py-1 text-[#475569]">Dual-Pol RVI4 / SMI / VCI</td>
                <td className="py-1 text-right font-mono font-bold">
                  {telemetry.rvi.toFixed(3)} / {telemetry.smi}% / {telemetry.vci}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Optional Polygon Summary */}
      {hasPolygon && (
        <div className="mt-3 rounded-lg border border-[#CBD5E1] p-2.5 text-[11px]">
          <b className="text-[#0F2A4A]">Digitized Polygon AOI ({vertexCount} vertices):</b>{' '}
          Area {areaHa.toFixed(2)} ha ({areaAcres.toFixed(2)} acres) • Perimeter {perimeterM.toFixed(1)} m •
          Required Irrigation Volume:{' '}
          <b>{wb ? `${(wb.netDepthMm * 10 * areaHa).toFixed(0)} m³` : '—'}</b>
        </div>
      )}

      {/* Disease & Thermal Risk */}
      <div className="mt-3 rounded-lg border border-[#CBD5E1] p-3">
        <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
          5-Day Agro-Meteorological Disease &amp; Thermal Risk (Mean T<sub>d</sub>: {radar.meanDewPointC.toFixed(1)}°C, Min T−T<sub>d</sub>: {radar.minDewSpreadC.toFixed(1)}°C)
        </h2>
        <table className="mt-2 w-full border-collapse text-left text-[10px]">
          <thead>
            <tr className="border-b border-[#CBD5E1] text-[#475569]">
              <th className="py-1 pr-2">Pathogen / Stress</th>
              <th className="px-2 py-1">Index</th>
              <th className="px-2 py-1">Trigger</th>
              <th className="py-1 pl-2">Peak</th>
            </tr>
          </thead>
          <tbody>
            {radar.items.map((item) => (
              <tr key={item.id} className="border-b border-[#E2E8F0]">
                <td className="py-1 pr-2 font-bold">{item.nameEn}</td>
                <td className="px-2 py-1 font-mono font-bold">{item.level} ({item.score}%)</td>
                <td className="px-2 py-1">{item.triggerSummaryEn}</td>
                <td className="py-1 pl-2">{item.peakDay}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Data Provenance Table */}
      <div className="mt-3 rounded-lg border border-[#CBD5E1] p-3">
        <h2 className="text-xs font-extrabold uppercase text-[#0F2A4A]">
          Data Provenance &amp; Calibration Matrix
        </h2>
        <table className="mt-1.5 w-full border-collapse text-left text-[10px]">
          <thead>
            <tr className="border-b border-[#CBD5E1] text-[#475569]">
              <th className="py-1 pr-2">Parameter Group</th>
              <th className="px-2 py-1">Source</th>
              <th className="py-1 pl-2">Classification</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#E2E8F0]">
              <td className="py-1 pr-2">Tmax/Tmin, RH, Rain, ET₀, Wind</td>
              <td className="px-2 py-1">Open-Meteo Forecast API (Asia/Kolkata)</td>
              <td className="py-1 pl-2 font-semibold text-[#15803D]">Live Measured / NWP</td>
            </tr>
            <tr className="border-b border-[#E2E8F0]">
              <td className="py-1 pr-2">P<sub>eff</sub>, VPD, T<sub>d</sub>, GDD, Geodesic Area</td>
              <td className="px-2 py-1">USDA-SCS / Magnus / Spherical Math</td>
              <td className="py-1 pl-2 font-semibold text-[#0F2A4A]">Deterministic Physics</td>
            </tr>
            <tr className="border-b border-[#E2E8F0]">
              <td className="py-1 pr-2">NDVI, EVI, NDMI, σ⁰<sub>VV/VH</sub>, RVI4</td>
              <td className="px-2 py-1">Sentinel-1/2 &amp; EOS-04 Regional Priors</td>
              <td className="py-1 pl-2 font-semibold text-[#B45309]">Calibrated EO Baseline</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#CBD5E1] pt-2 text-[10px] text-[#475569]">
        <span>ASTRAKRISH EO Platform • Stress Class: {telemetry.stressLevel}</span>
        <span>Engineered by Hariom Gupta • B.Tech AIML, LNCTE Bhopal</span>
      </div>
    </div>
  );
}
