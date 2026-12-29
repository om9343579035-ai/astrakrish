import type { LanguageCode } from '../types';
import type { FarmerMapDoctorPack } from './mapDoctorTypes';
import { EN_MAP_DOCTOR, HI_MAP_DOCTOR, HINGLISH_MAP_DOCTOR, BI_MAP_DOCTOR } from './mapDoctorEnHi';
import { MR_MAP_DOCTOR, PA_MAP_DOCTOR, GU_MAP_DOCTOR } from './mapDoctorRegional1';
import { TA_MAP_DOCTOR, TE_MAP_DOCTOR, BN_MAP_DOCTOR } from './mapDoctorRegional2';

const PACKS: Record<LanguageCode, FarmerMapDoctorPack> = {
  en: EN_MAP_DOCTOR,
  hi: HI_MAP_DOCTOR,
  hinglish: HINGLISH_MAP_DOCTOR,
  bi: BI_MAP_DOCTOR,
  mr: MR_MAP_DOCTOR,
  pa: PA_MAP_DOCTOR,
  ta: TA_MAP_DOCTOR,
  te: TE_MAP_DOCTOR,
  gu: GU_MAP_DOCTOR,
  bn: BN_MAP_DOCTOR,
};

export function getFarmerMapDoctorPack(code: LanguageCode): FarmerMapDoctorPack {
  return PACKS[code] ?? EN_MAP_DOCTOR;
}

export function localizeForecastDate(dateStr: string, shortMonths: Record<string, string>): string {
  return dateStr.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m) => shortMonths[m] ?? m);
}

export function localizeWmoCondition(
  code: number | undefined,
  mapUi: FarmerMapDoctorPack['map']
): string {
  if (code === 0) return mapUi.weatherClear;
  if (code === 1 || code === 2) return mapUi.weatherPartly;
  if (code === 3) return mapUi.weatherOvercast;
  if (code === 45 || code === 48) return mapUi.weatherFog;
  if (code !== undefined && code >= 51 && code <= 57) return mapUi.weatherDrizzle;
  if (code !== undefined && code >= 61 && code <= 67) return mapUi.weatherRain;
  if (code !== undefined && code >= 80 && code <= 82) return mapUi.weatherShowers;
  if (code !== undefined && code >= 95) return mapUi.weatherStorm;
  return mapUi.weatherFair;
}
