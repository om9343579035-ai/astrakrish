import type { LanguageCode } from '../types';
import type { KvkEntry } from '../../data/kvkDirectory';
import { KVK_STATE_LABELS } from './states';
import { KVK_HI, KVK_MR, KVK_PA, type KvkLocEntry } from './entriesA';
import { KVK_TA, KVK_TE } from './entriesB';
import { KVK_GU, KVK_BN } from './entriesC';

const BY_LANG: Partial<Record<LanguageCode, Record<string, KvkLocEntry>>> = {
  hi: KVK_HI,
  mr: KVK_MR,
  pa: KVK_PA,
  ta: KVK_TA,
  te: KVK_TE,
  gu: KVK_GU,
  bn: KVK_BN,
};

export function localizeKvkState(state: string, lang: LanguageCode): string {
  return KVK_STATE_LABELS[lang]?.[state] ?? state;
}

export function localizeKvkEntry(kvk: KvkEntry, lang: LanguageCode): {
  state: string;
  district: string;
  name: string;
  address: string;
  specialty: string;
} {
  const loc = BY_LANG[lang]?.[kvk.id];
  if (!loc) {
    return {
      state: localizeKvkState(kvk.state, lang),
      district: kvk.district,
      name: kvk.name,
      address: kvk.address,
      specialty: kvk.specialty,
    };
  }
  return {
    state: localizeKvkState(kvk.state, lang),
    district: loc.district,
    name: loc.name,
    address: loc.address,
    specialty: loc.specialty,
  };
}
