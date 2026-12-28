/**
 * Speech/TTS Text Preprocessor for ASTRAKRISH.
 * - Normalizes numeric ranges (e.g., "2–3" -> "2 se 3" / "2 to 3") so TTS never reads "223".
 * - In Farmer Mode, strips redundant parenthetical English/Latin scientific terms
 *   (e.g., "(Wheat)", "(Puccinia striiformis)", "(CRI)") to prevent stuttering.
 * - Expands technical units and brand name cleanly.
 * - For Hinglish mode spoken via hi-IN neural voice, maps common Romanized Hindi agri words
 *   into exact Devanagari script ONLY inside the spoken string so hi-IN pronounces them naturally.
 */

const SE_RANGE_LANGS = new Set([
  'hi',
  'hinglish',
  'bi',
  'mr',
  'pa',
  'bn',
  'hindi',
  'hindi + english',
  'marathi',
  'punjabi',
  'bengali',
]);

const HINGLISH_PHONETIC_MAP: Array<[RegExp, string]> = [
  [/\bpatton\b/gi, 'पत्तों'],
  [/\bpattiyon\b/gi, 'पत्तियों'],
  [/\bpatti\b/gi, 'पत्ती'],
  [/\bpeeli\b/gi, 'पीली'],
  [/\bpeela\b/gi, 'पीला'],
  [/\bdhaariyan\b/gi, 'धारियां'],
  [/\bdhariyan\b/gi, 'धारियां'],
  [/\bjaithari\b/gi, 'जैतहरी'],
  [/\bfasal\b/gi, 'फसल'],
  [/\bgehun\b/gi, 'गेहूं'],
  [/\bgehu\b/gi, 'गेहूं'],
  [/\bdhaan\b/gi, 'धान'],
  [/\bdhan\b/gi, 'धान'],
  [/\bsinchai\b/gi, 'सिंचाई'],
  [/\bchhidkav\b/gi, 'छिड़काव'],
  [/\bchhidkaav\b/gi, 'छिड़काव'],
  [/\bdawai\b/gi, 'दवाई'],
  [/\bdawa\b/gi, 'दवा'],
  [/\bkhet\b/gi, 'खेत'],
  [/\bmitti\b/gi, 'मिट्टी'],
  [/\bnami\b/gi, 'नमी'],
  [/\bkisan\b/gi, 'किसान'],
  [/\bmausam\b/gi, 'मौसम'],
  [/\bbimari\b/gi, 'बीमारी'],
  [/\bbarish\b/gi, 'बारिश'],
  [/\bpaani\b/gi, 'पानी'],
  [/\bpani\b/gi, 'पानी'],
  [/\bkeet\b/gi, 'कीट'],
  [/\brog\b/gi, 'रोग'],
  [/\bsalah\b/gi, 'सलाह'],
  [/\bsubah\b/gi, 'सुबह'],
  [/\bshaam\b/gi, 'शाम'],
  [/\bhawa\b/gi, 'हवा'],
  [/\bbeej\b/gi, 'बीज'],
  [/\bkhad\b/gi, 'खाद'],
  [/\bupaj\b/gi, 'उपज'],
  [/\bsukhi\b/gi, 'सूखी'],
  [/\bacchi\b/gi, 'अच्छी'],
  [/\bparyapt\b/gi, 'पर्याप्त'],
  [/\bzaroori\b/gi, 'ज़रूरी'],
  [/\bhalki\b/gi, 'हल्की'],
  [/\brokein\b/gi, 'रोकें'],
  [/\brok\b/gi, 'रोक'],
  [/\bghante\b/gi, 'घंटे'],
  [/\btaapmaan\b/gi, 'तापमान'],
  [/\btaapman\b/gi, 'तापमान'],
  [/\bsavdhan\b/gi, 'सावधान'],
  [/\bsurakshit\b/gi, 'सुरक्षित'],
  [/\bprati\b/gi, 'प्रति'],
  [/\bprabhavit\b/gi, 'प्रभावित'],
  [/\bnigrani\b/gi, 'निगरानी'],
  [/\bjaanch\b/gi, 'जांच'],
  [/\bbachav\b/gi, 'बचाव'],
  [/\bupay\b/gi, 'उपाय'],
  [/\bkarna\b/gi, 'करना'],
  [/\bkarein\b/gi, 'करें'],
  [/\bchahiye\b/gi, 'चाहिए'],
  [/\bzyada\b/gi, 'ज़्यादा'],
  [/\bkam\b/gi, 'कम'],
  [/\btheek\b/gi, 'ठीक'],
  [/\baaj\b/gi, 'आज'],
  [/\bagle\b/gi, 'अगले'],
  [/\babhi\b/gi, 'अभी'],
  [/\bdin\b/gi, 'दिन'],
  [/\bmein\b/gi, 'में'],
  [/\bhain\b/gi, 'हैं'],
  [/\bhai\b/gi, 'है'],
  [/\baur\b/gi, 'और'],
  [/\bnahi\b/gi, 'नहीं'],
  [/\bki\b/gi, 'की'],
  [/\bka\b/gi, 'का'],
  [/\bke\b/gi, 'के'],
];

export function normalizeSpeechRanges(text: string, langCodeOrName: string): string {
  const key = langCodeOrName.trim().toLowerCase();
  const useSe = SE_RANGE_LANGS.has(key);
  const joinWord = useSe ? 'se' : 'to';

  return text
    .replace(/(\d+)\s*[–—-]\s*(\d+)/g, `$1 ${joinWord} $2`)
    .replace(/℃/g, ' degree Celsius ');
}

export function prepareTextForSpeech(
  rawText: string,
  langCodeOrName: string,
  mode: 'farmer' | 'scientist' = 'farmer'
): string {
  const key = langCodeOrName.trim().toLowerCase();
  const isIndic = SE_RANGE_LANGS.has(key) || ['ta', 'te', 'gu', 'tamil', 'telugu', 'gujarati'].includes(key);
  const perWord = isIndic ? 'prati' : 'per';

  let out = rawText;

  // 1. In Farmer Mode, strip redundant parenthetical English/Latin scientific terms
  //    like (Wheat), (Puccinia striiformis), (CRI) to avoid stuttering.
  if (mode === 'farmer') {
    out = out.replace(/\(\s*[A-Za-z][A-Za-z\s.\-/,']{1,45}\s*\)/g, ' ');
  }

  // 2. Brand & technical unit expansions
  out = out
    .replace(/\bASTRAKRISH\b/gi, 'Astra Krish')
    .replace(/m³\s*\/\s*ha/gi, `cubic meter ${perWord} hectare`)
    .replace(/m3\s*\/\s*ha/gi, `cubic meter ${perWord} hectare`)
    .replace(/\bml\s*\/\s*l(?:iter|itre)?\b/gi, `milliliter ${perWord} liter`)
    .replace(/\bg\s*\/\s*l(?:iter|itre)?\b/gi, `gram ${perWord} liter`)
    .replace(/\bkg\s*\/\s*ha\b/gi, `kilogram ${perWord} hectare`)
    .replace(/\b(\d+(?:\.\d+)?)\s*mm\b/gi, '$1 millimeter')
    .replace(/°\s*C\b/gi, ' degree celsius')
    .replace(/℃/g, ' degree celsius');

  // 3. Normalize numeric ranges ("2–3" -> "2 se 3" / "2 to 3")
  out = normalizeSpeechRanges(out, langCodeOrName);

  // 4. Hinglish Romanized Hindi -> Devanagari phonetics ONLY for spoken string
  if (key === 'hinglish') {
    for (const [pattern, replacement] of HINGLISH_PHONETIC_MAP) {
      out = out.replace(pattern, replacement);
    }
  }

  return out.replace(/\s{2,}/g, ' ').trim();
}
