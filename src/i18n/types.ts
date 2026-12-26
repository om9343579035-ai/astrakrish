export type LanguageCode =
  | 'en'
  | 'hi'
  | 'hinglish'
  | 'bi'
  | 'mr'
  | 'pa'
  | 'ta'
  | 'te'
  | 'bn'
  | 'gu';

export type BackendLanguageName =
  | 'English'
  | 'Hindi'
  | 'Hinglish'
  | 'Hindi + English'
  | 'Marathi'
  | 'Punjabi'
  | 'Tamil'
  | 'Telugu'
  | 'Bengali'
  | 'Gujarati';

export interface LanguageMeta {
  code: LanguageCode;
  nativeLabel: string;
  englishLabel: string;
  shortLabel: string;
  backendName: BackendLanguageName;
  speechLocale: string;
  subtitle: string;
}

export const LANGUAGE_LIST: LanguageMeta[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', shortLabel: 'EN', backendName: 'English', speechLocale: 'en-IN', subtitle: 'Pure English interface & voice' },
  { code: 'hi', nativeLabel: 'हिंदी', englishLabel: 'Hindi', shortLabel: 'हिंदी', backendName: 'Hindi', speechLocale: 'hi-IN', subtitle: 'शुद्ध देवनागरी हिंदी' },
  { code: 'hinglish', nativeLabel: 'Hinglish', englishLabel: 'Hinglish', shortLabel: 'Hi-En', backendName: 'Hinglish', speechLocale: 'en-IN', subtitle: 'Roman Hindi + English (easy)' },
  { code: 'bi', nativeLabel: 'हिंदी + English', englishLabel: 'Bilingual', shortLabel: 'द्वि/Bi', backendName: 'Hindi + English', speechLocale: 'hi-IN', subtitle: 'Dual Hindi & English labels' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', shortLabel: 'मराठी', backendName: 'Marathi', speechLocale: 'mr-IN', subtitle: 'महाराष्ट्रासाठी मराठी' },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi', shortLabel: 'ਪੰਜਾਬੀ', backendName: 'Punjabi', speechLocale: 'pa-IN', subtitle: 'ਪੰਜਾਬ ਲਈ ਪੰਜਾਬੀ' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', shortLabel: 'தமிழ்', backendName: 'Tamil', speechLocale: 'ta-IN', subtitle: 'தமிழ்நாட்டிற்கான தமிழ்' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', shortLabel: 'తెలుగు', backendName: 'Telugu', speechLocale: 'te-IN', subtitle: 'తెలంగాణ & ఆంధ్ర కోసం తెలుగు' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', shortLabel: 'বাংলা', backendName: 'Bengali', speechLocale: 'bn-IN', subtitle: 'পশ্চিমবঙ্গের জন্য বাংলা' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', shortLabel: 'ગુજરાતી', backendName: 'Gujarati', speechLocale: 'gu-IN', subtitle: 'ગુજરાત માટે ગુજરાતી' },
];

export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = LANGUAGE_LIST.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LanguageCode, LanguageMeta>
);

export const STATE_TO_LANGUAGE: Record<string, LanguageCode> = {
  Maharashtra: 'mr',
  Punjab: 'pa',
  'Tamil Nadu': 'ta',
  Telangana: 'te',
  'Andhra Pradesh': 'te',
  'West Bengal': 'bn',
  Gujarat: 'gu',
};
