import type { LanguageCode } from '../types';
import type { SchemesPack } from './schemesTypes';
import { EN_SCHEMES, HI_SCHEMES, HINGLISH_SCHEMES, BI_SCHEMES } from './schemesEnHi';
import { MR_SCHEMES, PA_SCHEMES, GU_SCHEMES } from './schemesReg1';
import { TA_SCHEMES, TE_SCHEMES, BN_SCHEMES } from './schemesReg2';

const PACKS: Record<LanguageCode, SchemesPack> = {
  en: EN_SCHEMES,
  hi: HI_SCHEMES,
  hinglish: HINGLISH_SCHEMES,
  bi: BI_SCHEMES,
  mr: MR_SCHEMES,
  pa: PA_SCHEMES,
  ta: TA_SCHEMES,
  te: TE_SCHEMES,
  gu: GU_SCHEMES,
  bn: BN_SCHEMES,
};

export function getSchemesPack(code: LanguageCode): SchemesPack {
  return PACKS[code] ?? EN_SCHEMES;
}
