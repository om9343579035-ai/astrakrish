import type { AppMode } from '../context/ModeContext';
import type { SharedLocationContext } from '../context/LocationContext';
import type { BackendLanguageName } from '../i18n/types';
import { API_BASE_URL } from './apiConfig';

export type SupportedLanguage = BackendLanguageName;

export interface LanguageOption {
  code: SupportedLanguage;
  nativeLabel: string;
  locale: string;
  placeholder: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'English',
    nativeLabel: 'English',
    locale: 'en-IN',
    placeholder: 'Ask about leaf spots, pests, irrigation, or upload a photo/video…',
  },
  {
    code: 'Hindi',
    nativeLabel: 'हिंदी (Hindi)',
    locale: 'hi-IN',
    placeholder: 'पत्तों के रोग, कीट, सिंचाई पूछें या फोटो/वीडियो अपलोड करें…',
  },
  {
    code: 'Hinglish',
    nativeLabel: 'Hinglish',
    locale: 'hi-IN',
    placeholder: 'Pattiyon ke rog, keet, sinchai poochhein ya photo/video upload karein…',
  },
  {
    code: 'Hindi + English',
    nativeLabel: 'हिंदी + English',
    locale: 'hi-IN',
    placeholder: 'Ask in English or Hindi / हिंदी या English में पूछें…',
  },
  {
    code: 'Marathi',
    nativeLabel: 'मराठी (Marathi)',
    locale: 'mr-IN',
    placeholder: 'पानांवरील रोग, कीड किंवा सिंचनाबद्दल विचारा…',
  },
  {
    code: 'Punjabi',
    nativeLabel: 'ਪੰਜਾਬੀ (Punjabi)',
    locale: 'pa-IN',
    placeholder: 'ਪੱਤਿਆਂ ਦੀ ਬਿਮਾਰੀ, ਕੀੜੇ ਜਾਂ ਸਿੰਚਾਈ ਬਾਰੇ ਪੁੱਛੋ…',
  },
  {
    code: 'Tamil',
    nativeLabel: 'தமிழ் (Tamil)',
    locale: 'ta-IN',
    placeholder: 'இலை நோய், பூச்சி அல்லது நீர்ப்பாசனம் குறித்து கேளுங்கள்…',
  },
  {
    code: 'Telugu',
    nativeLabel: 'తెలుగు (Telugu)',
    locale: 'te-IN',
    placeholder: 'ఆకు మచ్చలు, పురుగులు లేదా నీటిపారుదల గురించి అడగండి…',
  },
  {
    code: 'Bengali',
    nativeLabel: 'বাংলা (Bengali)',
    locale: 'bn-IN',
    placeholder: 'পাতার রোগ, পোকামাকড় বা সেচ সম্পর্কে জিজ্ঞাসা করুন…',
  },
  {
    code: 'Gujarati',
    nativeLabel: 'ગુજરાતી (Gujarati)',
    locale: 'gu-IN',
    placeholder: 'પાંદડાના રોગ, જીવાત અથવા સિંચાઈ વિશે પૂછો…',
  },
];

export interface ExtractedFrame {
  id: string;
  blob: Blob;
  previewUrl: string;
  label: string;
}

export interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface BackendHealthStatus {
  reachable: boolean;
  geminiConfigured: boolean;
  model?: string;
}

export interface CropDoctorApiResult {
  reply: string;
  source: 'Live Gemini Multimodal API' | 'Local Demo Mode' | 'Backend Error';
  confidence: string;
  imagesAnalyzed: number;
  modelLabel: string;
  isError?: boolean;
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  const tryFetch = async (timeoutMs: number): Promise<BackendHealthStatus | null> => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`, {
        signal: controller.signal,
      });
      if (!res.ok) return { reachable: false, geminiConfigured: false };
      const data = (await res.json()) as {
        gemini_configured?: boolean;
        model?: string;
      };
      return {
        reachable: true,
        geminiConfigured: Boolean(data.gemini_configured),
        model: data.model,
      };
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  };

  // Allow enough time for Render free-tier cold start (~12s first try, 1 quick retry)
  const first = await tryFetch(12000);
  if (first) return first;
  const second = await tryFetch(20000);
  return second ?? { reachable: false, geminiConfigured: false };
}

/**
 * Extracts up to `frameCount` clear JPEG frames in the browser using HTML5 <video> + <canvas>.
 */
export async function extractVideoFrames(
  videoFile: File,
  frameCount = 3
): Promise<ExtractedFrame[]> {
  const objectUrl = URL.createObjectURL(videoFile);

  try {
    const video = document.createElement('video');
    video.src = objectUrl;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Could not read uploaded video file.'));
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 3;
    const fractions = frameCount === 3 ? [0.2, 0.5, 0.8] : Array.from({ length: frameCount }, (_, i) => (i + 1) / (frameCount + 1));

    const maxWidth = 960;
    const scale = video.videoWidth > maxWidth ? maxWidth / video.videoWidth : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(320, Math.round((video.videoWidth || 640) * scale));
    canvas.height = Math.max(180, Math.round((video.videoHeight || 360) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    const frames: ExtractedFrame[] = [];

    for (let i = 0; i < fractions.length; i++) {
      const targetTime = Math.min(Math.max(0.05, duration * fractions[i]), Math.max(0.05, duration - 0.05));
      await new Promise<void>((resolve) => {
        const handleSeeked = () => {
          video.removeEventListener('seeked', handleSeeked);
          resolve();
        };
        video.addEventListener('seeked', handleSeeked);
        video.currentTime = targetTime;
      });

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const previewUrl = canvas.toDataURL('image/jpeg', 0.7);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Frame encoding failed.'))),
          'image/jpeg',
          0.7
        );
      });

      frames.push({
        id: `frame-${Date.now()}-${i}`,
        blob,
        previewUrl,
        label: `Video Frame ${i + 1} (${targetTime.toFixed(1)}s)`,
      });
    }

    return frames;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function buildLocalFallbackReply(
  message: string,
  language: SupportedLanguage,
  mode: AppMode,
  location: SharedLocationContext,
  imageCount: number
): string {
  const rain = location.rainProb48h ?? 20;
  const smi = location.smi ?? 48;
  const deficit = location.deficit8dMm ?? 18;
  const ndvi = location.ndvi ?? 0.68;
  const place = location.name;
  const hasMedia = imageCount > 0;
  const lower = message.toLowerCase();
  const isPest = lower.includes('pest') || lower.includes('insect') || lower.includes('कीट') || lower.includes('spotted') || lower.includes('yellow');

  // Scientist Mode ALWAYS uses crisp technical English regardless of selected Farmer UI language
  if (mode === 'scientist') {
    const vvDb = -10.8;
    const vhDb = -17.2;
    const vvLin = Math.pow(10, vvDb / 10);
    const vhLin = Math.pow(10, vhDb / 10);
    const rvi = ((4 * vhLin) / (vvLin + vhLin)).toFixed(3);
    const ratio = (vhLin / vvLin).toFixed(3);
    return (
      `[Offline EO Baseline — ${place}] **Open-Meteo FAO-56 / Baseline Summary:** SMI ${smi}%, NDVI ${ndvi}, 48h P(rain) ${rain}%, 8-day ETc deficit ${deficit} mm.` +
      (hasMedia ? ` (${imageCount} image/frame(s) queued — connect FastAPI + Gemini API for live pathology inference.)` : '') +
      `\n\n- **Dual-Pol C-Band SAR Physics (Mandal et al., 2020):** Convert sigma0 from dB to linear power first ($\\sigma^0_{lin} = 10^{\\sigma^0_{dB}/10}$). Example baseline VV ${vvDb} dB / VH ${vhDb} dB yields linear \`VH/VV = ${ratio}\` and Dual-Pol \`RVI = 4·σVH / (σVV + σVH) = ${rvi}\`.` +
      `\n- **Agronomic Action:** ${isPest ? 'Differentiate fungal blight lesions from piercing-sucking vectors; assess red-edge NDRE/NDVI drawdown prior to FRAC-rotated active intervention.' : 'Schedule precision irrigation to offset net FAO-56 deficit (`max(0, ETc − 0.8·P)`) and monitor NDMI before visible chlorosis.'}` +
      `\n- **Source Attribution:** Meteorology from Open-Meteo FAO-56; spectral baselines from Sentinel-1/2 & EOS-04 regional priors.`
    );
  }

  const templates: Record<SupportedLanguage, string> = {
    English:
      `[Local Demo Mode — ${place}] Current soil moisture is ${smi}% and 48h rain chance is ${rain}% (8-day water gap: ${deficit} mm).${hasMedia ? ` You attached ${imageCount} crop photo/frame(s). Start the FastAPI backend with your Gemini API key for live photo diagnosis.` : ''} Tip: Inspect leaf undersides early in the morning. Spray neem oil (3 ml/L) for mild pests and irrigate lightly in the evening only if rain chance stays low. Confidence: Medium (Weather-based).`,
    Hindi:
      `[लोकल डेमो मोड — ${place}] मिट्टी की नमी ${smi}%, अगले 48 घंटे बारिश की संभावना ${rain}% और 8-दिन की पानी की कमी ${deficit} mm है।${hasMedia ? ` आपने ${imageCount} फोटो/फ्रेम जोड़े हैं — लाइव फोटो जाँच के लिए FastAPI बैकएंड और Gemini API कुंजी चालू करें।` : ''} सलाह: सुबह पत्तियों की निचली सतह देखें। शुरुआती कीट या धब्बों के लिए नीम तेल (3 ml/लीटर) का छिड़काव करें और बारिश न होने पर शाम को हल्की सिंचाई करें।`,
    Hinglish:
      `[Local Demo Mode — ${place}] Mitti ki nami ${smi}%, agle 48 ghante barish ka chance ${rain}% aur 8-din ki paani ki kami ${deficit} mm hai.${hasMedia ? ` Aapne ${imageCount} photo/frame jode hain — live photo jaanch ke liye FastAPI backend aur Gemini API key chalu karein.` : ''} Salah: Subah pattiyon ke neeche dekhein. Halki keet ya dhabbon ke liye neem oil (3 ml/L) spray karein aur barish kam hone par shaam ko halki sinchai karein.`,
    'Hindi + English':
      `[Local Demo / लोकल डेमो — ${place}] Soil Moisture / मिट्टी की नमी: ${smi}% • 48h Rain / बारिश: ${rain}% • 8d Deficit / पानी की कमी: ${deficit} mm.${hasMedia ? ` ${imageCount} photo/frame attached — start FastAPI + Gemini API for live diagnosis.` : ''} Tip / सलाह: Inspect leaf undersides in morning. Apply neem oil (3 ml/L) for mild pests / हल्के कीट के लिए नीम तेल (3 ml/लीटर) का छिड़काव करें।`,
    Marathi:
      `[लोकल डेमो मोड — ${place}] मातीतील ओलावा ${smi}%, पुढील 48 तासांत पावसाची शक्यता ${rain}% आणि 8 दिवसांची पाण्याची तूट ${deficit} mm आहे.${hasMedia ? ` आपण ${imageCount} फोटो/फ्रेम जोडले आहेत — थेट तपासणीसाठी FastAPI बॅकएंड सुरू करा.` : ''} सल्ला: सकाळी पानांची तपासणी करा. सौम्य किडींसाठी निंबोळी तेल (3 ml/लिटर) फवारा आणि पावसाची शक्यता कमी असल्यासच संध्याकाळी हलके पाणी द्या.`,
    Punjabi:
      `[ਲੋਕਲ ਡੈਮੋ ਮੋਡ — ${place}] ਮਿੱਟੀ ਦੀ ਨਮੀ ${smi}%, ਅਗਲੇ 48 ਘੰਟੇ ਮੀਂਹ ਦੀ ਸੰਭਾਵਨਾ ${rain}% ਅਤੇ 8 ਦਿਨਾਂ ਦੀ ਪਾਣੀ ਦੀ ਘਾਟ ${deficit} mm ਹੈ।${hasMedia ? ` ਤੁਸੀਂ ${imageCount} ਫੋਟੋ/ਫ੍ਰੇਮ ਜੋੜੇ ਹਨ — ਲਾਈਵ ਜਾਂਚ ਲਈ FastAPI ਬੈਕਐਂਡ ਚਾਲੂ ਕਰੋ।` : ''} ਸਲਾਹ: ਸਵੇਰੇ ਪੱਤਿਆਂ ਦੀ ਜਾਂਚ ਕਰੋ। ਹਲਕੇ ਕੀੜਿਆਂ ਲਈ ਨਿੰਮ ਦਾ ਤੇਲ (3 ml/ਲੀਟਰ) ਛਿੜਕੋ ਅਤੇ ਸ਼ਾਮ ਨੂੰ ਹਲਕੀ ਸਿੰਚਾਈ ਕਰੋ।`,
    Tamil:
      `[லோக்கல் டெமோ முறை — ${place}] மண் ஈரப்பதம் ${smi}%, அடுத்த 48 மணி நேர மழை வாய்ப்பு ${rain}%, 8 நாள் நீர் பற்றாக்குறை ${deficit} mm.${hasMedia ? ` ${imageCount} படம்/பிரேம் இணைக்கப்பட்டுள்ளது — நேரடி பரிசோதனைக்கு FastAPI backend-ஐ இயக்கவும்.` : ''} ஆலோசனை: இலைகளின் அடிப்பகுதியை காலையில் கவனிக்கவும். ஆரம்ப பூச்சி தாக்குதலுக்கு வேப்ப எண்ணெய் (3 ml/L) தெளிக்கவும்.`,
    Telugu:
      `[లోకల్ డెమో మోడ్ — ${place}] నేల తేమ ${smi}%, రాబోయే 48 గంటల్లో వర్షం అవకాశం ${rain}%, 8 రోజుల నీటి లోటు ${deficit} mm.${hasMedia ? ` ${imageCount} ఫోటో/ఫ్రేమ్‌లు జతచేశారు — లైవ్ పరీక్ష కోసం FastAPI బ్యాకెండ్ ప్రారంభించండి.` : ''} సలహా: ఉదయం ఆకుల కింద పరిశీలించండి. ప్రాథమిక పురుగులకు వేప నూనె (3 ml/L) పిచికారీ చేయండి.`,
    Bengali:
      `[লোকাল ডেমো মোড — ${place}] মাটির আর্দ্রতা ${smi}%, আগামী ৪৮ ঘণ্টায় বৃষ্টির সম্ভাবনা ${rain}% এবং ৮ দিনের জলের ঘাটতি ${deficit} mm।${hasMedia ? ` আপনি ${imageCount}টি ছবি/ফ্রেম যুক্ত করেছেন — লাইভ রোগ নির্ণয়ের জন্য FastAPI ব্যাকএন্ড চালু করুন।` : ''} পরামর্শ: সকালে পাতার নিচের দিক দেখুন। প্রাথমিক পোকামাকড়ের জন্য নিম তেল (৩ মি.লি./লিটার) স্প্রে করুন।`,
    Gujarati:
      `[લોકલ ડેમો મોડ — ${place}] જમીનમાં ભેજ ${smi}%, આગામી 48 કલાકમાં વરસાદની શક્યતા ${rain}% અને 8 દિવસની પાણીની ઘટ ${deficit} mm છે.${hasMedia ? ` તમે ${imageCount} ફોટો/ફ્રેમ ઉમેર્યા છે — લાઇવ ચકાસણી માટે FastAPI બેકએન્ડ શરૂ કરો.` : ''} સલાહ: સવારે પાંદડાની નીચે તપાસ કરો. હળવી જીવાત માટે લીમડાનું તેલ (3 ml/લિટર) છાંટો.`,
  };

  return templates[language];
}

/**
 * Resizes and compresses an uploaded crop photo client-side using HTML5 <canvas>
 * (max width 1024px, JPEG quality 0.7) so uploads stay well below server body limits (no 413).
 */
export async function compressImageForUpload(
  file: Blob,
  maxWidth = 1024,
  quality = 0.7
): Promise<{ blob: Blob; previewUrl: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });

    const naturalW = img.naturalWidth || img.width || maxWidth;
    const naturalH = img.naturalHeight || img.height || maxWidth;
    const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    // Fill white background so transparent PNGs encode cleanly as JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image compression failed'))),
        'image/jpeg',
        quality
      );
    });
    const previewUrl = URL.createObjectURL(blob);
    return { blob, previewUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses an image Blob to a compact JPEG data URL (~240px max side, quality 0.6)
 * so chat thumbnails can be persisted safely in localStorage without hitting quota errors.
 */
export async function compressImageToThumbnail(
  blob: Blob,
  maxSize = 240,
  quality = 0.6
): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(40, Math.round((img.width || maxSize) * scale));
    const height = Math.max(40, Math.round((img.height || maxSize) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function askCropDoctor(params: {
  message: string;
  language: SupportedLanguage;
  mode: AppMode;
  location: SharedLocationContext;
  mediaBlobs: Blob[];
  history?: HistoryTurn[];
}): Promise<CropDoctorApiResult> {
  const { message, language, mode, location, mediaBlobs, history = [] } = params;

  const formData = new FormData();
  formData.append('message', message);
  formData.append('language', language);
  formData.append('mode', mode);
  formData.append('location_context', JSON.stringify(location));
  if (history.length > 0) {
    formData.append('history', JSON.stringify(history.slice(-10)));
  }

  mediaBlobs.slice(0, 3).forEach((blob, idx) => {
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    formData.append('images', blob, `crop_frame_${idx + 1}.${ext}`);
  });

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 35000);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api/crop-doctor`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    if (isAbort) {
      return {
        reply:
          language === 'Hindi'
            ? '⏱️ AI सर्वर को जवाब देने में 35 सेकंड से अधिक समय लगा (ट्रैफ़िक या कोल्ड स्टार्ट)। कृपया नीचे **Retry / दोबारा भेजें** दबाएँ।'
            : language === 'Hinglish'
              ? '⏱️ AI server ne 35 second mein jawab nahi diya (cold start ya high load). Kripya neeche **Retry / Dobara Bhejein** button dabayein.'
              : '⏱️ The AI server timed out after 35 seconds (likely cold start or temporary RPM spike). Please click **Retry / Dobara Bhejein** below.',
        source: 'Backend Error',
        confidence: 'N/A',
        imagesAnalyzed: 0,
        modelLabel: 'Timeout (35s)',
        isError: true,
      };
    }
    // Only fall back to Local Demo Mode on genuine network/offline errors
    return {
      reply: buildLocalFallbackReply(message, language, mode, location, mediaBlobs.length),
      source: 'Local Demo Mode',
      confidence: 'Medium (Weather-based Local Fallback)',
      imagesAnalyzed: mediaBlobs.length,
      modelLabel: 'Offline Demo Fallback',
    };
  } finally {
    window.clearTimeout(timer);
  }

  // Surface real HTTP 4xx / 5xx backend errors instead of silently masking them as Local Demo Mode
  if (!res.ok) {
    let detail = `Server returned HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // Keep status fallback message
    }
    return {
      reply: `⚠️ **Server Error (${res.status}):** ${detail}\n\nPlease try again in a moment, or check the uploaded image format/size.`,
      source: 'Backend Error',
      confidence: 'N/A',
      imagesAnalyzed: 0,
      modelLabel: `HTTP ${res.status}`,
      isError: true,
    };
  }

  const data = (await res.json()) as {
    reply: string;
    source?: string;
    confidence?: string;
    images_analyzed?: number;
    model?: string;
  };
  return {
    reply: data.reply,
    source: 'Live Gemini Multimodal API',
    confidence: data.confidence || 'High',
    imagesAnalyzed: data.images_analyzed ?? mediaBlobs.length,
    modelLabel: data.model || 'gemini-3.5-flash-lite',
  };
}

/**
 * Fetches MP3 audio blob URL from FastAPI neural TTS endpoint (edge-tts + gTTS fallback).
 * Throws if backend is unreachable or returns non-OK so caller can fall back to chunked speechSynthesis.
 */
export async function fetchTtsAudioUrl(
  text: string,
  language: SupportedLanguage
): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) {
    throw new Error(`TTS endpoint responded with ${res.status}`);
  }
  const blob = await res.blob();
  if (!blob || blob.size === 0) {
    throw new Error('TTS returned empty audio.');
  }
  return URL.createObjectURL(blob);
}
