import type { CropEntry } from '../../data/cropCatalog';
import type { LanguageCode } from '../types';
import type { CropLocaleMap, LocalizedCropData, PlannerUiPack } from './types';
import { PLANNER_UI_PACKS } from './uiPacks';
import { HI_CROPS } from './hi';
import { MR_CROPS } from './mr';
import { PA_CROPS } from './pa';
import { TA_CROPS } from './ta';
import { TE_CROPS } from './te';
import { GU_CROPS } from './gu';
import { BN_CROPS } from './bn';
import { HINGLISH_CROPS } from './hinglish';

const CROP_MAPS: Partial<Record<LanguageCode, CropLocaleMap>> = {
  hi: HI_CROPS,
  mr: MR_CROPS,
  pa: PA_CROPS,
  ta: TA_CROPS,
  te: TE_CROPS,
  gu: GU_CROPS,
  bn: BN_CROPS,
  hinglish: HINGLISH_CROPS,
};

export function getPlannerUiPack(language: LanguageCode): PlannerUiPack {
  return PLANNER_UI_PACKS[language] ?? PLANNER_UI_PACKS.en;
}

export function getLocalizedCrop(
  crop: CropEntry,
  language: LanguageCode
): LocalizedCropData {
  if (language === 'en') {
    return {
      name: crop.name,
      sowingWindow: crop.sowingWindow,
      waterNeed: crop.waterRequirementMm,
      duration: crop.harvestDurationDays,
      irrigationGuide: crop.stageIrrigationGuide,
      npkGuide: crop.npkGuide,
      farmerTip: crop.farmerTipEn,
    };
  }

  if (language === 'bi') {
    const hi = HI_CROPS[crop.id];
    if (!hi) {
      return {
        name: `${crop.name} (${crop.hindiName})`,
        sowingWindow: crop.sowingWindow,
        waterNeed: crop.waterRequirementMm,
        duration: crop.harvestDurationDays,
        irrigationGuide: crop.stageIrrigationGuide,
        npkGuide: crop.npkGuide,
        farmerTip: `${crop.farmerTipEn}\n${crop.farmerTipHi}`,
      };
    }
    return {
      name: `${crop.name} (${hi.name})`,
      sowingWindow: `${crop.sowingWindow} / ${hi.sowingWindow}`,
      waterNeed: `${crop.waterRequirementMm} (${hi.waterNeed})`,
      duration: `${crop.harvestDurationDays} / ${hi.duration}`,
      irrigationGuide: `${crop.stageIrrigationGuide} | ${hi.irrigationGuide}`,
      npkGuide: `${crop.npkGuide} | ${hi.npkGuide}`,
      farmerTip: `${crop.farmerTipEn} — ${hi.farmerTip}`,
    };
  }

  const localeData = CROP_MAPS[language]?.[crop.id];
  if (localeData) return localeData;

  return {
    name: crop.name,
    sowingWindow: crop.sowingWindow,
    waterNeed: crop.waterRequirementMm,
    duration: crop.harvestDurationDays,
    irrigationGuide: crop.stageIrrigationGuide,
    npkGuide: crop.npkGuide,
    farmerTip: crop.farmerTipEn,
  };
}
