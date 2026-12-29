import type { LanguageCode } from '../types';
import type { FarmerUiPack } from './types';
import { EN_FARMER } from './en';
import { HI_FARMER } from './hi';
import { HINGLISH_FARMER } from './hinglish';
import { BI_FARMER } from './bi';
import { MR_FARMER } from './mr';
import { PA_FARMER } from './pa';
import { TA_FARMER } from './ta';
import { TE_FARMER } from './te';
import { GU_FARMER } from './gu';
import { BN_FARMER } from './bn';

const FARMER_PACKS: Record<LanguageCode, FarmerUiPack> = {
  en: EN_FARMER,
  hi: HI_FARMER,
  hinglish: HINGLISH_FARMER,
  bi: BI_FARMER,
  mr: MR_FARMER,
  pa: PA_FARMER,
  ta: TA_FARMER,
  te: TE_FARMER,
  gu: GU_FARMER,
  bn: BN_FARMER,
};

export function getFarmerUiPack(language: LanguageCode): FarmerUiPack {
  return FARMER_PACKS[language] ?? EN_FARMER;
}
