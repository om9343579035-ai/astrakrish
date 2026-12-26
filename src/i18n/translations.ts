import { BI_DICT, EN_DICT, HI_DICT, HINGLISH_DICT, type TranslationDict } from './enHiDict';
import { BN_DICT, GU_DICT, MR_DICT, PA_DICT, TA_DICT, TE_DICT } from './regionalDict';
import type { LanguageCode } from './types';

export type { TranslationDict };

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: EN_DICT,
  hi: HI_DICT,
  hinglish: HINGLISH_DICT,
  bi: BI_DICT,
  mr: MR_DICT,
  pa: PA_DICT,
  ta: TA_DICT,
  te: TE_DICT,
  bn: BN_DICT,
  gu: GU_DICT,
};
