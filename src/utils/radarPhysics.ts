/**
 * Dual-Polarization C-Band SAR Radar Physics Utilities.
 * Always converts logarithmic backscatter sigma0 (dB) to linear power
 * before computing ratios or vegetation indices (never divide negative dB values).
 *
 * Reference:
 *   Mandal, D., Kumar, V., Ratha, D., Dey, S., Bhattacharya, A., Lopez-Sanchez, J. M.,
 *   McNairn, H., & Rao, Y. S. (2020). Dual polarimetric radar vegetation index for crop
 *   growth monitoring using sentinel-1 SAR data. Remote Sensing of Environment, 247, 111954.
 */

export interface DualPolRadarMetrics {
  /** Linear VV backscatter power: sigma0_VV = 10^(VV_dB / 10) */
  sigmaVvLin: number;
  /** Linear VH backscatter power: sigma0_VH = 10^(VH_dB / 10) */
  sigmaVhLin: number;
  /** Difference in decibels: VH_dB - VV_dB (equivalent to 10 * log10(VH_lin / VV_lin)) */
  crossPolDiffDb: number;
  /** Linear cross-polarization ratio: sigma0_VH / sigma0_VV */
  linearVhVvRatio: number;
  /** Dual-Pol Radar Vegetation Index (Mandal et al., 2020): 4 * VH_lin / (VV_lin + VH_lin) */
  rvi: number;
}

/** Convert backscatter sigma0 from decibels (dB) to linear power scale. */
export function dbToLinear(db: number): number {
  return Math.pow(10, db / 10);
}

/**
 * Compute physically accurate Sentinel-1 / EOS-04 Dual-Pol SAR metrics
 * strictly in linear power domain after converting from dB.
 */
export function computeDualPolRadarMetrics(vvDb: number, vhDb: number): DualPolRadarMetrics {
  const sigmaVvLin = dbToLinear(vvDb);
  const sigmaVhLin = dbToLinear(vhDb);
  const denom = sigmaVvLin + sigmaVhLin;
  const crossPolDiffDb = Number((vhDb - vvDb).toFixed(2));
  const linearVhVvRatio = Number((sigmaVvLin > 0 ? sigmaVhLin / sigmaVvLin : 0).toFixed(3));
  const rvi = Number((denom > 0 ? (4 * sigmaVhLin) / denom : 0).toFixed(3));

  return {
    sigmaVvLin,
    sigmaVhLin,
    crossPolDiffDb,
    linearVhVvRatio,
    rvi,
  };
}
