/**
 * Dual-Polarization C-Band SAR Radar Physics Utilities.
 * Always converts logarithmic backscatter sigma0 (dB) to linear power
 * before computing ratios or vegetation indices (never divide negative dB values).
 *
 * Note on GRD RVI4 Proxy vs true SLC DpRVI:
 *   True SLC Dual-Pol Radar Vegetation Index (DpRVI = 1 - m * beta) requires complex
 *   covariance matrix (C2) elements and is strictly bounded in [0, 1].
 *   For GRD intensity products, RVI4 = 4 * VH_lin / (VV_lin + VH_lin) is a widely used
 *   proxy that saturates at 1.0 when (VH - VV) >= 10 * log10(1/3) ≈ -4.77 dB.
 *
 * Reference (inspired by):
 *   Mandal, D., Kumar, V., Ratha, D., Dey, S., Bhattacharya, A., Lopez-Sanchez, J. M.,
 *   McNairn, H., & Rao, Y. S. (2020). Dual polarimetric radar vegetation index for crop
 *   growth monitoring using sentinel-1 SAR data. Remote Sensing of Environment, 247, 111954.
 */

export const CROSS_POL_SATURATION_DB = -4.77;

export interface DualPolRadarMetrics {
  /** Linear VV backscatter power: sigma0_VV = 10^(VV_dB / 10) */
  sigmaVvLin: number;
  /** Linear VH backscatter power: sigma0_VH = 10^(VH_dB / 10) */
  sigmaVhLin: number;
  /** Difference in decibels: VH_dB - VV_dB (equivalent to 10 * log10(VH_lin / VV_lin)) */
  crossPolDiffDb: number;
  /** Linear cross-polarization ratio: sigma0_VH / sigma0_VV */
  linearVhVvRatio: number;
  /** Raw unclamped GRD RVI4 value: 4 * VH_lin / (VV_lin + VH_lin) */
  rawRvi4: number;
  /** Bounded GRD RVI4 proxy strictly clamped to [0, 1.0] */
  rvi: number;
  /** True when (VH - VV) > -4.77 dB (cross-pol saturation regime where raw RVI4 > 1.0) */
  crossPolSaturated: boolean;
}

/** Convert backscatter sigma0 from decibels (dB) to linear power scale. */
export function dbToLinear(db: number): number {
  return Math.pow(10, db / 10);
}

/**
 * Compute physically valid Sentinel-1 / EOS-04 Dual-Pol SAR metrics
 * strictly in linear power domain after converting from dB.
 */
export function computeDualPolRadarMetrics(vvDb: number, vhDb: number): DualPolRadarMetrics {
  const sigmaVvLin = dbToLinear(vvDb);
  const sigmaVhLin = dbToLinear(vhDb);
  const denom = sigmaVvLin + sigmaVhLin;
  const crossPolDiffDb = Number((vhDb - vvDb).toFixed(2));
  const linearVhVvRatio = Number((sigmaVvLin > 0 ? sigmaVhLin / sigmaVvLin : 0).toFixed(3));
  const rawRvi4 = denom > 0 ? (4 * sigmaVhLin) / denom : 0;
  const rvi = Number(Math.min(1, Math.max(0, rawRvi4)).toFixed(3));
  const crossPolSaturated = crossPolDiffDb > CROSS_POL_SATURATION_DB;

  return {
    sigmaVvLin,
    sigmaVhLin,
    crossPolDiffDb,
    linearVhVvRatio,
    rawRvi4: Number(rawRvi4.toFixed(3)),
    rvi,
    crossPolSaturated,
  };
}
