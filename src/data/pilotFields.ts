export type CropType = 'Wheat' | 'Soybean' | 'Paddy' | 'Gram';
export type GrowthStage = 'Sowing' | 'Vegetative' | 'Flowering / Peak' | 'Maturity';
export type StressLevel = 'Optimal' | 'Moderate' | 'Critical';

export interface TemporalPoint {
  date: string;
  ndvi: number;
  ndmi: number;
  sarVhDb: number;
  sarVvDb: number;
  cloudPct: number;
}

export interface PilotField {
  id: string;
  name: string;
  district: string;
  canalZone: string;
  areaHa: number;
  crop: CropType;
  growthStage: GrowthStage;
  kc: number; // FAO-56 Crop Coefficient
  center: [number, number];
  polygon: [number, number][];
  ndvi: number;
  evi: number;
  ndmi: number;
  sarVvDb: number;
  sarVhDb: number;
  vhVvRatio: number;
  vci: number; // Vegetation Condition Index (0-100)
  smi: number; // Soil Moisture Index (0-100)
  cloudCoverPct: number;
  stressLevel: StressLevel;
  earlyAlertDays: number;
  series: TemporalPoint[];
}

export const PILOT_CENTER: [number, number] = [22.742, 77.528];

export const PILOT_FIELDS: PilotField[] = [
  {
    id: 'MP-TAWA-01',
    name: 'Plot A1 — Tawa Left Bank',
    district: 'Narmadapuram (MP)',
    canalZone: 'Tawa Canal Command — Minor 4',
    areaHa: 18.4,
    crop: 'Wheat',
    growthStage: 'Flowering / Peak',
    kc: 1.15,
    center: [22.752, 77.515],
    polygon: [
      [22.757, 77.508],
      [22.757, 77.522],
      [22.747, 77.522],
      [22.747, 77.508],
    ],
    ndvi: 0.74,
    evi: 0.61,
    ndmi: 0.14,
    sarVvDb: -11.8,
    sarVhDb: -18.6,
    vhVvRatio: 0.63,
    vci: 64,
    smi: 32,
    cloudCoverPct: 78,
    stressLevel: 'Critical',
    earlyAlertDays: 11,
    series: [
      { date: 'Oct 15', ndvi: 0.24, ndmi: 0.18, sarVhDb: -21.2, sarVvDb: -13.9, cloudPct: 20 },
      { date: 'Nov 01', ndvi: 0.43, ndmi: 0.29, sarVhDb: -19.8, sarVvDb: -12.6, cloudPct: 35 },
      { date: 'Nov 15', ndvi: 0.61, ndmi: 0.34, sarVhDb: -17.9, sarVvDb: -11.4, cloudPct: 62 },
      { date: 'Dec 01', ndvi: 0.72, ndmi: 0.24, sarVhDb: -18.1, sarVvDb: -11.5, cloudPct: 84 },
      { date: 'Dec 15', ndvi: 0.74, ndmi: 0.14, sarVhDb: -18.6, sarVvDb: -11.8, cloudPct: 78 },
    ],
  },
  {
    id: 'MP-SEHORE-02',
    name: 'Plot B2 — Sehore Malwa Block',
    district: 'Sehore (MP)',
    canalZone: 'Kolar Right Distributary',
    areaHa: 24.2,
    crop: 'Soybean',
    growthStage: 'Vegetative',
    kc: 0.85,
    center: [22.762, 77.548],
    polygon: [
      [22.768, 77.539],
      [22.768, 77.557],
      [22.756, 77.557],
      [22.756, 77.539],
    ],
    ndvi: 0.68,
    evi: 0.54,
    ndmi: 0.38,
    sarVvDb: -9.4,
    sarVhDb: -15.2,
    vhVvRatio: 0.62,
    vci: 83,
    smi: 74,
    cloudCoverPct: 86,
    stressLevel: 'Optimal',
    earlyAlertDays: 0,
    series: [
      { date: 'Oct 15', ndvi: 0.21, ndmi: 0.22, sarVhDb: -20.5, sarVvDb: -13.1, cloudPct: 45 },
      { date: 'Nov 01', ndvi: 0.39, ndmi: 0.31, sarVhDb: -18.4, sarVvDb: -11.8, cloudPct: 70 },
      { date: 'Nov 15', ndvi: 0.55, ndmi: 0.36, sarVhDb: -16.9, sarVvDb: -10.5, cloudPct: 90 },
      { date: 'Dec 01', ndvi: 0.64, ndmi: 0.39, sarVhDb: -15.7, sarVvDb: -9.8, cloudPct: 82 },
      { date: 'Dec 15', ndvi: 0.68, ndmi: 0.38, sarVhDb: -15.2, sarVvDb: -9.4, cloudPct: 86 },
    ],
  },
  {
    id: 'MP-PATAN-03',
    name: 'Plot C3 — Patan Command Paddy',
    district: 'Jabalpur (MP)',
    canalZone: 'Bargi / Patan Command — Paddy Reach',
    areaHa: 15.6,
    crop: 'Paddy',
    growthStage: 'Flowering / Peak',
    kc: 1.2,
    center: [23.22, 79.68],
    polygon: [
      [23.226, 79.672],
      [23.226, 79.688],
      [23.214, 79.688],
      [23.214, 79.672],
    ],
    ndvi: 0.79,
    evi: 0.66,
    ndmi: 0.23,
    sarVvDb: -10.6,
    sarVhDb: -17.1,
    vhVvRatio: 0.62,
    vci: 71,
    smi: 48,
    cloudCoverPct: 68,
    stressLevel: 'Moderate',
    earlyAlertDays: 8,
    series: [
      { date: 'Oct 15', ndvi: 0.28, ndmi: 0.35, sarVhDb: -19.5, sarVvDb: -12.4, cloudPct: 50 },
      { date: 'Nov 01', ndvi: 0.49, ndmi: 0.41, sarVhDb: -17.6, sarVvDb: -11.0, cloudPct: 65 },
      { date: 'Nov 15', ndvi: 0.69, ndmi: 0.38, sarVhDb: -16.4, sarVvDb: -10.1, cloudPct: 74 },
      { date: 'Dec 01', ndvi: 0.77, ndmi: 0.29, sarVhDb: -16.8, sarVvDb: -10.4, cloudPct: 61 },
      { date: 'Dec 15', ndvi: 0.79, ndmi: 0.23, sarVhDb: -17.1, sarVvDb: -10.6, cloudPct: 68 },
    ],
  },
  {
    id: 'MP-BUDHNI-04',
    name: 'Plot D4 — Budhni Gram Cluster',
    district: 'Sehore (MP)',
    canalZone: 'Narmada Lift Irrigation Sector',
    areaHa: 13.6,
    crop: 'Gram',
    growthStage: 'Maturity',
    kc: 0.65,
    center: [22.731, 77.503],
    polygon: [
      [22.737, 77.496],
      [22.737, 77.510],
      [22.725, 77.510],
      [22.725, 77.496],
    ],
    ndvi: 0.51,
    evi: 0.41,
    ndmi: 0.27,
    sarVvDb: -10.9,
    sarVhDb: -16.5,
    vhVvRatio: 0.66,
    vci: 79,
    smi: 62,
    cloudCoverPct: 42,
    stressLevel: 'Optimal',
    earlyAlertDays: 0,
    series: [
      { date: 'Oct 15', ndvi: 0.31, ndmi: 0.25, sarVhDb: -19.2, sarVvDb: -12.5, cloudPct: 25 },
      { date: 'Nov 01', ndvi: 0.52, ndmi: 0.33, sarVhDb: -17.4, sarVvDb: -11.2, cloudPct: 30 },
      { date: 'Nov 15', ndvi: 0.66, ndmi: 0.35, sarVhDb: -16.1, sarVvDb: -10.3, cloudPct: 48 },
      { date: 'Dec 01', ndvi: 0.59, ndmi: 0.30, sarVhDb: -16.3, sarVvDb: -10.6, cloudPct: 38 },
      { date: 'Dec 15', ndvi: 0.51, ndmi: 0.27, sarVhDb: -16.5, sarVvDb: -10.9, cloudPct: 42 },
    ],
  },
];

export const MODEL_VALIDATION = {
  studyArea: 'Tawa–Sehore Pilot Command Area, Madhya Pradesh',
  sensors: 'Sentinel-1 GRD (C-Band SAR) + Sentinel-2 L2A (Optical MSI) + Open-Meteo ET₀',
  models: [
    { name: 'Optical-Only Random Forest', overallAcc: 78.4, kappa: 0.72, cloudResilience: 'Low (Blocked)' },
    { name: 'SAR-Only Random Forest', overallAcc: 82.1, kappa: 0.77, cloudResilience: 'High (All-Weather)' },
    { name: 'Optical + SAR Fusion (RF + XGBoost)', overallAcc: 88.6, kappa: 0.85, cloudResilience: 'High (All-Weather)' },
    { name: 'Optical + SAR Temporal CNN-LSTM', overallAcc: 91.2, kappa: 0.88, cloudResilience: 'High (All-Weather)' },
  ],
  confusionMatrix: [
    { actual: 'Wheat', Wheat: 94, Soybean: 3, Paddy: 2, Gram: 1 },
    { actual: 'Soybean', Wheat: 2, Soybean: 91, Paddy: 4, Gram: 3 },
    { actual: 'Paddy', Wheat: 2, Soybean: 3, Paddy: 93, Gram: 2 },
    { actual: 'Gram', Wheat: 4, Soybean: 5, Paddy: 1, Gram: 90 },
  ],
};