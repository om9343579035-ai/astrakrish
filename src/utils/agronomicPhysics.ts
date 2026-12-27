/**
 * FAO-56 Penman-Monteith & Agronomic Physics Utilities.
 *
 * References:
 *   - Allen, R. G., Pereira, L. S., Raes, D., & Smith, M. (1998). Crop evapotranspiration
 *     (FAO Irrigation and Drainage Paper 56).
 *   - USDA Soil Conservation Service (SCS) effective rainfall estimation method.
 */

export interface CropBaseTempPreset {
  id: string;
  label: string;
  tBaseC: number;
}

export const CROP_TBASE_PRESETS: CropBaseTempPreset[] = [
  { id: 'wheat', label: 'Wheat / Barley (4.5°C)', tBaseC: 4.5 },
  { id: 'gram', label: 'Chickpea / Mustard (5.0°C)', tBaseC: 5.0 },
  { id: 'paddy', label: 'Paddy / Rice (10.0°C)', tBaseC: 10.0 },
  { id: 'soybean', label: 'Soybean / Maize (10.0°C)', tBaseC: 10.0 },
  { id: 'cotton', label: 'Cotton / Sugarcane (15.0°C)', tBaseC: 15.0 },
];

/** Saturation vapor pressure e_s (kPa) via Tetens equation (FAO-56 Eq. 11). */
export function tetensSaturationVaporPressure(tempC: number): number {
  return 0.6108 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

/**
 * Vapor Pressure Deficit (kPa) using mean of e_s(Tmax) & e_s(Tmin) when available,
 * minus actual vapor pressure e_a = e_s(Tmean) * (RH / 100).
 */
export function computeTetensVpdKpa(
  tmaxC: number,
  tminC: number,
  rhPct: number
): { esKpa: number; eaKpa: number; vpdKpa: number } {
  const esMax = tetensSaturationVaporPressure(tmaxC);
  const esMin = tetensSaturationVaporPressure(tminC);
  const esMean = (esMax + esMin) / 2;
  const clampedRh = Math.min(100, Math.max(0, rhPct));
  const eaKpa = esMean * (clampedRh / 100);
  const vpdKpa = Math.max(0, esMean - eaKpa);
  return {
    esKpa: Number(esMean.toFixed(2)),
    eaKpa: Number(eaKpa.toFixed(2)),
    vpdKpa: Number(vpdKpa.toFixed(2)),
  };
}

/** Daily Growing Degree Days (GDD, °C·day) = max(0, (Tmax + Tmin)/2 - T_base). */
export function computeDailyGdd(tmaxC: number, tminC: number, tBaseC: number): number {
  return Number(Math.max(0, (tmaxC + tminC) / 2 - tBaseC).toFixed(2));
}

/**
 * Effective Rainfall (P_eff, mm) via the USDA-SCS method (monthly-scaled).
 * Scales period rainfall to monthly equivalent P_m = P * (30 / periodDays):
 *   - If P_m <= 250 mm: P_eff_m = P_m * (125 - 0.2 * P_m) / 125
 *   - If P_m >  250 mm: P_eff_m = 125 + 0.1 * P_m
 * Returns P_eff scaled back to the requested period.
 */
export function computeUsdaScsEffectiveRain(
  totalPrecipMm: number,
  periodDays = 8
): number {
  const safeP = Math.max(0, totalPrecipMm);
  const safeDays = Math.max(1, periodDays);
  if (safeP === 0) return 0;

  const pMonth = safeP * (30 / safeDays);
  const pEffMonth =
    pMonth <= 250
      ? (pMonth * (125 - 0.2 * pMonth)) / 125
      : 125 + 0.1 * pMonth;
  const pEffPeriod = Math.min(safeP, Math.max(0, pEffMonth * (safeDays / 30)));
  return Number(pEffPeriod.toFixed(2));
}

/**
 * Net irrigation depth (mm) and required water volume per hectare (m³/ha).
 * Rounds displayed ETc and P_eff to 1 decimal first so:
 *   displayed_netDepth === max(0, displayed_ETc - displayed_P_eff)
 * with zero rounding mismatch.
 * Note: 1 mm over 1 ha = 10 m³/ha.
 */
export function computeNetIrrigation(
  etcMm: number,
  pEffMm: number
): { etcRoundedMm: number; pEffRoundedMm: number; netDepthMm: number; volumeM3PerHa: number } {
  const etcRoundedMm = Number(Math.max(0, etcMm).toFixed(1));
  const pEffRoundedMm = Number(Math.max(0, pEffMm).toFixed(1));
  const netDepthMm = Number(Math.max(0, etcRoundedMm - pEffRoundedMm).toFixed(1));
  return {
    etcRoundedMm,
    pEffRoundedMm,
    netDepthMm,
    volumeM3PerHa: Math.round(netDepthMm * 10),
  };
}
