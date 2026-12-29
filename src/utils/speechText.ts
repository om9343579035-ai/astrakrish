/**
 * Speech/TTS Text Preprocessor for ASTRAKRISH.
 * - Normalizes numeric ranges (e.g., "2–3" -> "2 se 3" / "2 to 3") so TTS never reads "223".
 * - In Farmer Mode, strips redundant parenthetical English/Latin scientific terms
 *   (e.g., "(Wheat)", "(Puccinia striiformis)", "(CRI)") to prevent stuttering.
 * - Expands technical units (°C, mm, %, m³/ha, km/h) and brand name cleanly.
 * - Sends clean text directly to native Neural TTS voices (hi-IN-SwaraNeural handles
 *   Hindi, Hinglish, Hindi+English, and Punjabi transliterated cleanly on the backend).
 */

const SE_RANGE_LANGS = new Set([
  'hi',
  'hinglish',
  'bi',
  'hi-en',
  'mr',
  'pa',
  'bn',
  'hindi',
  'hindi + english',
  'marathi',
  'punjabi',
  'bengali',
]);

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

  // 1. Strip any residual markdown/LaTeX markers
  out = out
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$([\s\S]*?)\$\$/g, ' $1 ')
    .replace(/\$([^$]+)\$/g, ' $1 ')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 divided by $2')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/^\s*([-*_]){3,}\s*$/gm, ' ')
    .replace(/[*#_`{}^]/g, ' ');

  // 2. In Farmer Mode, strip redundant parenthetical English/Latin scientific terms
  //    like (Wheat), (Puccinia striiformis), (CRI) to avoid stuttering.
  if (mode === 'farmer') {
    out = out.replace(/\(\s*[A-Za-z][A-Za-z\s.\-/,']{1,45}\s*\)/g, ' ');
  }

  // 3. Brand & technical unit expansions
  out = out
    .replace(/\bASTRAKRISH\b/gi, 'Astra Krish')
    .replace(/m³\s*\/\s*ha/gi, `cubic meter ${perWord} hectare`)
    .replace(/m3\s*\/\s*ha/gi, `cubic meter ${per_word(perWord)} hectare`)
    .replace(/\bml\s*\/\s*l(?:iter|itre)?\b/gi, `milliliter ${perWord} liter`)
    .replace(/\bg\s*\/\s*l(?:iter|itre)?\b/gi, `gram ${perWord} liter`)
    .replace(/\bkg\s*\/\s*ha\b/gi, `kilogram ${perWord} hectare`)
    .replace(/\bkm\/h\b/gi, `kilometer ${perWord} hour`)
    .replace(/\b(\d+(?:\.\d+)?)\s*mm\b/gi, '$1 millimeter')
    .replace(/(\d+(?:\.\d+)?)\s*%/g, '$1 percent')
    .replace(/°\s*C\b/gi, ' degree Celsius')
    .replace(/℃/g, ' degree Celsius');

  // 4. Normalize numeric ranges ("2–3" -> "2 se 3" / "2 to 3")
  out = normalizeSpeechRanges(out, langCodeOrName);

  return out.replace(/\s{2,}/g, ' ').trim();
}

function per_word(w: string): string {
  return w;
}

/**
 * Splits cleaned text into <= maxLen character chunks on natural sentence boundaries
 * (period, Devanagari danda, exclamation, question mark, newline) so Chrome's
 * window.speechSynthesis never truncates or silently drops utterances.
 */
export function splitSpeechChunks(text: string, maxLen = 140): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  const rawParts = cleaned
    .split(/(?<=[।.!?])\s+|\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length <= maxLen) {
      chunks.push(part);
      continue;
    }
    const words = part.split(/\s+/);
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxLen && current) {
        chunks.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

/**
 * Reliable chunked browser speechSynthesis playback queue with cancel() + 60ms delay
 * to prevent Chrome from cutting off utterances after the first word.
 */
export function speakChunksWithQueue(options: {
  text: string;
  locale: string;
  rate?: number;
  shouldContinue: () => boolean;
  onStart?: () => void;
  onDone?: () => void;
}): number | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onDone?.();
    return null;
  }
  const chunks = splitSpeechChunks(options.text, 140);
  if (chunks.length === 0) {
    options.onDone?.();
    return null;
  }

  window.speechSynthesis.cancel();
  const timerId = window.setTimeout(() => {
    if (!options.shouldContinue()) return;
    const voices = window.speechSynthesis.getVoices();
    const langPrefix = options.locale.split('-')[0].toLowerCase();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === options.locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
      null;

    options.onStart?.();
    let idx = 0;
    const playNext = () => {
      if (!options.shouldContinue()) return;
      if (idx >= chunks.length) {
        options.onDone?.();
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx++]);
      utter.lang = options.locale;
      if (matchingVoice) utter.voice = matchingVoice;
      utter.rate = options.rate ?? 0.92;
      utter.onend = playNext;
      utter.onerror = () => {
        if (options.shouldContinue()) options.onDone?.();
      };
      window.speechSynthesis.speak(utter);
    };
    playNext();
  }, 60);

  return timerId;
}
