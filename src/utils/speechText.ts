/**
 * Normalizes numeric ranges (e.g., "2–3" or "2-3") so TTS engines pronounce them naturally
 * instead of collapsing digits into "223".
 */
const SE_RANGE_LANGS = new Set(['hi', 'hinglish', 'mr', 'pa', 'bn', 'hindi', 'marathi', 'punjabi', 'bengali']);

export function normalizeSpeechRanges(text: string, langCodeOrName: string): string {
  const key = langCodeOrName.trim().toLowerCase();
  const useSe = SE_RANGE_LANGS.has(key);
  const joinWord = useSe ? 'se' : 'to';

  return text
    .replace(/(\d+)\s*[–—-]\s*(\d+)/g, `$1 ${joinWord} $2`)
    .replace(/℃/g, ' degree Celsius ');
}
