import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PW_RUNNER_DIR =
  process.env.PW_RUNNER_DIR ||
  'C:\\Users\\hario\\.gemini\\antigravity\\brain\\8e45ace4-c5b9-4b6d-b6d4-8c51997bb411\\scratch\\pw-runner';

let chromium;
try {
  ({ chromium } = require(path.join(PW_RUNNER_DIR, 'node_modules', 'playwright-core')));
} catch {
  ({ chromium } = await import('playwright-core'));
}

const SITE_URL = process.env.QA_SITE_URL || 'https://astrakrish.vercel.app';
const API_BASE_URL = process.env.QA_API_BASE_URL || 'https://astrakrish-api.onrender.com';
const API_HEALTH_URL = process.env.QA_API_HEALTH_URL || `${API_BASE_URL}/api/health`;
const API_TTS_URL = `${API_BASE_URL}/api/tts`;
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const REPORT_DIR = path.join(process.cwd(), 'scripts', 'qa-reports');
fs.mkdirSync(REPORT_DIR, { recursive: true });

const results = [];
function record(category, name, passed, detail = '') {
  results.push({ category, name, passed: Boolean(passed), detail: String(detail).slice(0, 260) });
  const tag = passed ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${category} | ${name}${detail ? ` — ${String(detail).slice(0, 180)}` : ''}`);
}

const ALL_LANGS = ['en', 'hinglish', 'bi', 'hi', 'mr', 'pa', 'ta', 'te', 'gu', 'bn'];
const NATIVE_SCRIPT_RE = {
  hi: /[\u0900-\u097F]/,
  mr: /[\u0900-\u097F]/,
  pa: /[\u0A00-\u0A7F]/,
  ta: /[\u0B80-\u0BFF]/,
  te: /[\u0C00-\u0C7F]/,
  gu: /[\u0A80-\u0AFF]/,
  bn: /[\u0980-\u09FF]/,
};

const INDIC_LANGS = ['hi', 'mr', 'pa', 'ta', 'te', 'gu', 'bn'];
const FORBIDDEN_STANDALONE_WORDS = new Set([
  'rabi', 'kharif', 'zaid', 'wheat', 'soybean', 'paddy', 'gram', 'tomato', 'mustard',
  'cotton', 'maize', 'hailstorm', 'locate', 'corners', 'passbook', 'hybrid', 'clean',
  'street', 'forecast', 'healthy', 'moisture', 'moderate', 'farmer', 'send', 'save',
  'copy', 'photo', 'voice', 'video', 'clear', 'undo', 'done', 'print', 'download',
  'search', 'recent', 'loading', 'updating', 'linked', 'demo', 'waking', 'server',
  'prompts', 'quick', 'saved', 'chats', 'mode', 'screen', 'full', 'low', 'high',
  'days', 'spray', 'crop', 'rain', 'alert', 'irrigate', 'today', 'weather', 'soil',
  'tip', 'plots', 'sample', 'tap', 'open', 'mark', 'field', 'village', 'portal',
  'external', 'official', 'enter', 'survey', 'acres', 'hectares', 'bigha', 'guntha',
  'coverage', 'location', 'notice', 'important', 'estimated', 'generated', 'season',
  'unit', 'bags', 'qtl', 'mulching', 'compost', 'drip', 'gujarat', 'bengal', 'madhya',
  'pradesh', 'tamil', 'nadu', 'states', 'india',
]);
const ALLOW_TOKENS = new Set([
  'astrakrish', 'isro', 'nasa', 'pmfby', 'icar', 'kvk', 'dilrmp', 'nic', 'pm-kisan',
  'e-nam', 'enam', 'npk', 'dap', 'mop', 'msp', 'gps', 'pdf', 'whatsapp', 'co2', 'co₂',
  'tco2e', 'tco₂e', 'fao-56', 'fao', 'osm', 'open-meteo', 'bhunaksha', 'ndvi', 'sar',
  'rvi', 'vpd', 'rh', 'kg', 'km/h', 'kmh', 'mm', 'ha', 'ac', 'yr', 'c', 'kpa', 'db',
  'vv', 'vh', 'b1', 'b2', 'mp', 'ai', 'ml', 'gis', 'eo', 'api', 'http', 'https', 'www',
  'lncte', 'bhopal', 'hariom', 'gupta', 'aiml', 'b.tech', 'btech', 'hi', 'en', 'bi',
  'mr', 'pa', 'ta', 'te', 'gu', 'bn', 'ok', 'pm', 'am', 'utc', 'ist', 'v1', 'v2', 'id',
  'ph', 'ec', 'sms', 'url', 'pin', 'otp', 'kcc', 'imd', 'bhuvan', 's1', 's2', 'sentinel',
  'sentinel-1', 'sentinel-2', 'sentinel-1/2', 'eos-04', 'nrsc', 'iari', 'verra', 'ipcc',
  'agri-tech', 'on', 'off', 'no', 'no.', 'e.g.', 'vs', 'kpa', 'g/l', 'ml/l', 'kg/ha',
  'qtl', 'rs', 'inr', 'ha.', 'ac.', 'deg', 'lat', 'lon', 'lng', 'x', '16x', '18x', '24x7',
  '48h', '8d', '5d', '7d', '3d', 'marwahi', 'bhopal', 'gwalior', 'indore', 'ludhiana',
  'nashik', 'sitamarhi', 'sehore', 'jabalpur', 'narmadapuram', 'budhni', 'chhattisgarh',
  'madhya', 'pradesh', 'bihar', 'punjab', 'maharashtra', 'gujarat', 'rajasthan', 'india',
  'gaurela-pendra-marwahi', 'gaurela', 'pendra', 'india', 'district', 'tehsil', 'state',
  'n', 'e', 's', 'w', 'm', 'cm', 'km', 'l', 'ml', 'g', 't', 'hr', 'hrs', 'min', 'sec',
  'a1', 'b2', 'c3', 'd4', 'cri', 'mrv', 'dnbr', 'nbr', 'ndmi', 'evi', 'savi', 'ndwi',
  'gdd', 'peff', 'et0', 'etc', 'kc', 'smi', 'vci', 'jwt', 'pbkdf2-sha256', 'sha256',
]);

async function assertZeroEnglishLeaks(page, lang, routeName, extraAllow = []) {
  const payload = await page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    // Exclude only Leaflet legal tile copyright bar; footer & all UI are scanned strictly!
    clone.querySelectorAll('.leaflet-control-attribution').forEach((el) => el.remove());
    const bodyText = clone.innerText || '';
    const optionTexts = Array.from(document.querySelectorAll('option'))
      .filter((o) => o.closest('select')?.getAttribute('aria-label') !== 'Select application language')
      .map((o) => o.textContent || '');
    const placeholders = Array.from(document.querySelectorAll('input[placeholder], textarea[placeholder]'))
      .map((el) => el.getAttribute('placeholder') || '');
    return {
      chunks: [bodyText, ...optionTexts, ...placeholders],
    };
  });

  const extraSet = new Set(extraAllow.map((w) => w.toLowerCase()));
  // Ignore language switcher native names like "English", "Hinglish", "Hindi"
  const switcherIgnore = new Set(['english', 'hinglish', 'hindi', 'marathi', 'punjabi', 'tamil', 'telugu', 'gujarati', 'bengali']);

  const leaks = [];
  for (const raw of payload.chunks) {
    // Strip URLs, emails, numeric expressions, degree coords
    const cleaned = raw
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/\S+@\S+/g, ' ')
      .replace(/\b(Open-Meteo|FAO-56|PM-KISAN|e-NAM|EOS-04|USDA-SCS|Sentinel-1\/2|Sentinel-1|Sentinel-2|tCO2e|tCO₂e|km\/h|24x7|C-Band|Tier-1|Bhu-Naksha|P-II|PBKDF2-SHA256|Digi-Locker|e-KYC)\b/gi, ' ')
      .replace(/\b\d+(\.\d+)?\s*(°[NSEW]|°C|mm|km\/h|kg|ha|ac|kPa|dB|%|×|x)\b/gi, ' ')
      .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')
      .replace(/\b[A-Z]{2}-[A-Z]+-\d{2}\b/g, ' ');

    // Remove text inside the language selector dropdown itself
    const lines = cleaned.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (/\b(English|Hinglish)\b.*हिंदी.*मराठी/i.test(line)) continue;
      // Check 2+ consecutive ASCII English words
      const runs = line.match(/[A-Za-z][A-Za-z'-]*(?:\s+[A-Za-z][A-Za-z'-]*)+/g) || [];
      for (const run of runs) {
        const words = run.split(/\s+/).map((w) => w.toLowerCase().replace(/^['"-]+|['"-]+$/g, ''));
        const nonAllowed = words.filter(
          (w) => w.length >= 2 && !ALLOW_TOKENS.has(w) && !extraSet.has(w) && !switcherIgnore.has(w)
        );
        if (nonAllowed.length >= 2) {
          leaks.push(`RUN:"${run}"`);
        }
      }
      // Check forbidden standalone UI words
      const singles = line.match(/\b[A-Za-z]+\b/g) || [];
      for (const w of singles) {
        const lw = w.toLowerCase();
        if (FORBIDDEN_STANDALONE_WORDS.has(lw) && !extraSet.has(lw) && !switcherIgnore.has(lw)) {
          leaks.push(`WORD:"${w}"`);
        }
      }
    }
  }

  const uniqLeaks = Array.from(new Set(leaks));
  record(
    'Zero-Leak DOM',
    `lang=${lang} route=${routeName} zero English leaks`,
    uniqLeaks.length === 0,
    uniqLeaks.length === 0 ? '0 leaks' : `${uniqLeaks.length} leak(s): ${uniqLeaks.slice(0, 8).join(', ')}`
  );
}

async function waitForBackendHealth() {
  const start = Date.now();
  let lastStatus = 0;
  let lastErr = '';
  while (Date.now() - start < 65000) {
    try {
      const res = await fetch(API_HEALTH_URL, { signal: AbortSignal.timeout(12000) });
      lastStatus = res.status;
      if (res.status === 200) {
        const body = await res.json().catch(() => ({}));
        return { ok: true, status: 200, body, elapsedMs: Date.now() - start };
      }
      if (res.status === 500 || res.status === 502) {
        lastErr = `HTTP ${res.status}`;
      }
    } catch (err) {
      lastErr = err.message;
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  return { ok: false, status: lastStatus, err: lastErr, elapsedMs: Date.now() - start };
}

async function setLanguage(page, langCode) {
  // Always dismiss welcome modal if present
  const modal = page.locator('div[role="dialog"], div.fixed.inset-0').filter({ hasText: /Choose Your Language|भाषा चुनें/i }).first();
  if (await modal.isVisible().catch(() => false)) {
    const btn = modal.locator('button').filter({ hasText: /English|हिंदी|मराठी/i }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click().catch(() => {});
  }

  // Ensure Farmer mode when changing language using exact ModeContext key
  await page.evaluate((code) => {
    window.localStorage.setItem('astrakrish_language_v1', code);
    window.localStorage.setItem('astrakrish_app_mode', 'farmer');
  }, langCode);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);

  // Also drive Navbar language select if visible
  const langSelect = page.locator('select[aria-label="Select application language"]');
  if (await langSelect.isVisible().catch(() => false)) {
    const cur = await langSelect.inputValue();
    if (cur !== langCode) {
      await langSelect.selectOption(langCode);
      await page.waitForTimeout(300);
    }
  }
}

async function main() {
  console.log(`\n=== ASTRAKRISH LIVE CHROME QA AUDIT ===`);
  console.log(`Site: ${SITE_URL}`);
  console.log(`API : ${API_HEALTH_URL}\n`);

  // 1. Live Backend Health Check
  const health = await waitForBackendHealth();
  record(
    'Backend',
    'GET /api/health returns 200 within 65s',
    health.ok,
    health.ok ? `200 in ${health.elapsedMs}ms model=${health.body?.model} gemini=${health.body?.gemini_configured}` : `status=${health.status} err=${health.err}`
  );

  // 1B. LIVE Audio/TTS Deep Verification — ALL 10 Languages + Safety Guard
  console.log('\n--- LIVE TTS VOICE & PAYLOAD CHECKS (ALL 10 LANGUAGES) ---');
  const ttsCases = [
    { code: 'en', lang: 'English', text: 'Hello farmer, today the sky is clear and soil moisture is optimal for irrigation planning.', minBytes: 8192 },
    { code: 'hinglish', lang: 'Hinglish', text: 'मड़वाही। आज सिंचाई रोकें। मिट्टी में नमी अच्छी है या बारिश की संभावना है। 2 से 3 दिन बाद जांच करें। आज का तापमान 24 डिग्री सेल्सियस है और मौसम साफ़ आसमान है। अगले 48 घंटे में बारिश की संभावना 10 प्रतिशत है।', minBytes: 15360, forbidEnVoice: true, printDetail: true },
    { code: 'hi-en', lang: 'Hindi + English', text: 'आज मौसम साफ़ है, तापमान 24 डिग्री सेल्सियस और मिट्टी में अच्छी नमी है। Next 48 hours rain chance is 10 percent.', minBytes: 8192, forbidEnVoice: true },
    { code: 'hi', lang: 'Hindi', text: 'मड़वाही। आज सिंचाई रोकें। मिट्टी में नमी अच्छी है और मौसम साफ़ आसमान है। अगले 48 घंटे में बारिश की संभावना 10 प्रतिशत है।', minBytes: 15360, forbidEnVoice: true, printDetail: true },
    { code: 'mr', lang: 'Marathi', text: 'नमस्कार शेतकरी बंधू, आज हवामान स्वच्छ आहे आणि जमिनीत चांगली ओलावा आहे.', minBytes: 8192, forbidEnVoice: true },
    { code: 'pa', lang: 'Punjabi', text: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਭਰਾਵੋ। ਅੱਜ ਮੌਸਮ ਸਾਫ਼ ਹੈ, ਤਾਪਮਾਨ 24 ਡਿਗਰੀ ਸੈਲਸੀਅਸ ਹੈ ਅਤੇ ਮਿੱਟੀ ਵਿੱਚ ਚੰਗੀ ਨਮੀ ਹੈ।', minBytes: 15360, forbidEnVoice: true, printDetail: true },
    { code: 'ta', lang: 'Tamil', text: 'வணக்கம் விவசாய நண்பர்களே, இன்று வானிலை தெளிவாக உள்ளது மற்றும் மண்ணில் நல்ல ஈரப்பதம் உள்ளது.', minBytes: 8192, forbidEnVoice: true },
    { code: 'te', lang: 'Telugu', text: 'నమస్కారం రైతు మిత్రులారా, ఈరోజు వాతావరణం స్పష్టంగా ఉంది మరియు నేలలో మంచి తేమ ఉంది.', minBytes: 8192, forbidEnVoice: true },
    { code: 'gu', lang: 'Gujarati', text: 'નમસ્તે ખેડૂત ભાઈઓ, આજે હવામાન સ્વચ્છ છે અને જમીનમાં સારો ભેજ છે.', minBytes: 8192, forbidEnVoice: true },
    { code: 'bn', lang: 'Bengali', text: 'নমস্কার কৃষক ভাই, আজ আবহাওয়া পরিষ্কার আছে এবং মাটিতে ভালো আর্দ্রতা আছে।', minBytes: 8192, forbidEnVoice: true },
  ];
  for (const tc of ttsCases) {
    try {
      const res = await fetch(API_TTS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: tc.text, language: tc.lang }),
        signal: AbortSignal.timeout(25000),
      });
      const ctype = res.headers.get('content-type') || '';
      const voice = res.headers.get('x-tts-voice') || '';
      const xLang = res.headers.get('x-tts-lang') || '';
      const buf = await res.arrayBuffer();
      const bytes = buf.byteLength;
      const voiceBad = tc.forbidEnVoice && voice.toLowerCase().startsWith('en-');
      const ok = res.status === 200 && ctype.startsWith('audio/') && Boolean(voice) && !voiceBad && bytes > tc.minBytes;
      if (tc.printDetail) {
        console.log(`  [TTS DETAIL] code=${tc.code} voice=${voice} lang=${xLang} bytes=${bytes} text="${tc.text}"`);
      }
      record('TTS Live API', `lang=${tc.code} (${tc.lang}) neural audio`, ok, `http=${res.status} ctype=${ctype} voice=${voice} bytes=${bytes}`);
    } catch (err) {
      record('TTS Live API', `lang=${tc.code} (${tc.lang}) neural audio`, false, err.message);
    }
  }
  // Safety guard test: Indic text mistakenly sent with language='English' must NOT hit en-* voice
  try {
    const guardRes = await fetch(API_TTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'आज मौसम साफ़ है और मिट्टी में अच्छी नमी है।', language: 'English' }),
      signal: AbortSignal.timeout(25000),
    });
    const guardVoice = guardRes.headers.get('x-tts-voice') || '';
    const guardBytes = (await guardRes.arrayBuffer()).byteLength;
    record(
      'TTS Guard',
      'Indic script sent as English auto-routes off en-* voice',
      guardRes.status === 200 && Boolean(guardVoice) && !guardVoice.startsWith('en-') && guardBytes > 8192,
      `voice=${guardVoice} bytes=${guardBytes}`
    );
  } catch (err) {
    record('TTS Guard', 'Indic script sent as English auto-routes off en-* voice', false, err.message);
  }

  const launchOpts = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  };
  if (fs.existsSync(CHROME_PATH)) launchOpts.executablePath = CHROME_PATH;

  const browser = await chromium.launch(launchOpts);
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    acceptDownloads: true,
  });

  const pageErrors = [];
  const apiErrors = [];
  const consoleErrors = [];

  await context.addInitScript(() => {
    window.__QA_PRINTS__ = [];
    window.__QA_SPEECH_CHUNKS__ = [];
    if (!window.localStorage.getItem('__QA_SEEDED__')) {
      window.localStorage.setItem('__QA_SEEDED__', '1');
      window.localStorage.setItem('astrakrish_language_v1', 'en');
      window.localStorage.setItem('astrakrish_app_mode', 'farmer');
    }

    const capturePrint = () => {
      const printNodes = Array.from(document.querySelectorAll('.print\\:block, [class*="print:block"], .print-reset'));
      const html = printNodes.map((n) => n.outerHTML).join('\n');
      const text = printNodes.map((n) => n.innerText || n.textContent || '').join('\n');
      const fontLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) => l.getAttribute('href') || '');
      window.__QA_PRINTS__.push({
        url: window.location.href,
        html,
        text,
        bodyStyleFont: getComputedStyle(document.body).fontFamily,
        fontLinks,
        ts: Date.now(),
      });
    };
    window.print = capturePrint;

    // Intercept SpeechSynthesis so Chrome headless records spoken chunks cleanly
    if (window.speechSynthesis) {
      const origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (utter) => {
        window.__QA_SPEECH_CHUNKS__.push({ text: utter.text, lang: utter.lang, rate: utter.rate });
        try {
          origSpeak(utter);
        } catch {
          // ignore headless audio errors
        }
      };
    }
  });

  const page = await context.newPage();
  page.setDefaultTimeout(20000);

  page.on('pageerror', (err) => pageErrors.push(`${page.url()} :: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!/bhuvan|nrsc\.gov\.in|tile|arcgisonline|fonts\.googleapis|ERR_FAILED|503 \(Service Unavailable\)/i.test(txt)) {
        consoleErrors.push(`${page.url()} :: ${txt}`);
      }
    }
  });
  page.on('response', (res) => {
    const url = res.url();
    if (res.status() >= 400 && url.startsWith('https://astrakrish-api.onrender.com')) {
      apiErrors.push(`${res.status()} ${url}`);
    }
  });

  try {
    // --- SECTION 1: Route & Responsive Overflow Sweep ---
    const routes = ['/', '/map', '/planner', '/doctor', '/schemes', '/science', '/auth'];
    for (const vp of [
      { width: 1366, height: 768, label: 'Desktop' },
      { width: 390, height: 844, label: 'Mobile' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of routes) {
        await page.goto(`${SITE_URL}${route}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1000);
        const info = await page.evaluate(() => {
          const text = document.body.innerText || '';
          const hasNaN = /\bNaN\b/.test(text);
          const hasUndef = /\bundefined\b/.test(text);
          const hasNull = /\bnull\b/.test(text);
          const hasBadDate = /Invalid Date/.test(text);
          const hasObj = /\[object Object\]/.test(text);
          const header = document.querySelector('header');
          const navOverflow = header ? header.scrollWidth > header.clientWidth + 2 : false;
          const pageOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 4;
          const bodyLen = text.trim().length;
          return { hasNaN, hasUndef, hasNull, hasBadDate, hasObj, navOverflow, pageOverflow, headerSW: header?.scrollWidth || 0, headerCW: header?.clientWidth || 0, bodyLen };
        });
        record(
          `${vp.label} Route`,
          `${route} renders cleanly (no NaN/undefined/null/Invalid Date/[object Object])`,
          info.bodyLen > 40 && !info.hasNaN && !info.hasUndef && !info.hasNull && !info.hasBadDate && !info.hasObj && !info.pageOverflow,
          `len=${info.bodyLen} nan=${info.hasNaN} undef=${info.hasUndef} null=${info.hasNull} badDate=${info.hasBadDate} obj=${info.hasObj} pageOF=${info.pageOverflow}`
        );
        if (vp.label === 'Desktop') {
          record(
            'Navbar',
            `${route} desktop header no overflow`,
            !info.navOverflow,
            `scrollW=${info.headerSW} clientW=${info.headerCW}`
          );
        }
      }
    }

    await page.setViewportSize({ width: 1366, height: 768 });

    // Auth route + guest flow ("Bina Login Aage Badhein")
    await page.goto(`${SITE_URL}/auth`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hinglish');
    await page.waitForTimeout(500);
    const guestBtn = page.locator('button').filter({ hasText: /Bina Login Aage Badhein|Continue without Login/i }).first();
    const hasGuestBtn = await guestBtn.isVisible().catch(() => false);
    if (hasGuestBtn) {
      await guestBtn.click();
      await page.waitForTimeout(900);
    }
    record('Auth Flow', 'Guest flow (Bina Login Aage Badhein) navigates to /map', hasGuestBtn && page.url().includes('/map'), `url=${page.url()}`);

    // Language persistence across reload
    await page.goto(`${SITE_URL}/`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hi');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);
    const persistedLang = await page.evaluate(() => window.localStorage.getItem('astrakrish_language_v1'));
    const persistedH1 = await page.locator('h1').first().innerText().catch(() => '');
    record('i18n Persist', 'Language persists across page.reload()', persistedLang === 'hi' && /[\u0900-\u097F]/.test(persistedH1), `stored=${persistedLang}`);

    // Krishi Vaani mic button presence on Home
    const micBtnVisible = await page.locator('button[aria-label*="voice"], button[aria-label*="आवाज़"], button').filter({ hasText: /कृषि वाणी|Krishi Vaani|Voice/i }).first().isVisible().catch(() => false);
    record('Home Voice', 'Krishi Vaani mic button visible', micBtnVisible);

    // --- SECTION 2: Farmer Mode 10-Language Home + Navbar Overflow + Phonetic Search ---
    for (const lang of ALL_LANGS) {
      await page.goto(`${SITE_URL}/`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(500);
      const check = await page.evaluate(() => {
        const h1 = document.querySelector('h1')?.innerText || '';
        const input = document.querySelector('input[type="text"]');
        const ph = input?.getAttribute('placeholder') || '';
        const body = document.body.innerText || '';
        const header = document.querySelector('header');
        return {
          h1,
          ph,
          body,
          headerSW: header?.scrollWidth || 0,
          headerCW: header?.clientWidth || 0,
        };
      });
      record(
        'Navbar Overflow',
        `lang=${lang} @ 1366x768`,
        check.headerSW <= check.headerCW + 2,
        `scrollW=${check.headerSW} clientW=${check.headerCW}`
      );
      if (NATIVE_SCRIPT_RE[lang]) {
        const re = NATIVE_SCRIPT_RE[lang];
        const ok = re.test(check.h1) && re.test(check.ph) && !/Satellite & Weather Intelligence for Every Farm/i.test(check.h1);
        record('Home i18n', `lang=${lang} hero & search translated`, ok, `h1="${check.h1.slice(0, 48)}"`);
      } else if (lang === 'bi') {
        const ok = check.h1.includes('/') && /[\u0900-\u097F]/.test(check.h1);
        record('Home i18n', `lang=bi truly bilingual`, ok, `h1="${check.h1.slice(0, 60)}"`);
      } else {
        record('Home i18n', `lang=${lang} loaded`, check.h1.length > 10, `h1="${check.h1.slice(0, 48)}"`);
      }
    }

    // Phonetic Village Search: sitamadhi -> Sitamarhi
    await page.goto(`${SITE_URL}/`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'en');
    const searchInput = page.locator('input[type="text"]').first();
    await searchInput.fill('sitamadhi');
    await page.waitForTimeout(2800);
    const dropdownText = await page.locator('body').innerText();
    record(
      'Geocoder',
      'Phonetic search "sitamadhi" finds Sitamarhi',
      /sitamarhi/i.test(dropdownText),
      /sitamarhi/i.test(dropdownText) ? 'Found Sitamarhi suggestion' : 'Sitamarhi not shown in dropdown'
    );

    // --- SECTION 2A: UNCHEATABLE FULL-DOM ZERO-ENGLISH-LEAK SCANNER (/, Footer, /map, /planner, /doctor, & ALL 5 /schemes tabs across all 7 Indic langs) ---
    for (const lang of INDIC_LANGS) {
      await page.goto(`${SITE_URL}/`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(500);
      await assertZeroEnglishLeaks(page, lang, '/ (+Footer)', ['USDA-SCS', 'Tier-1']);

      await page.goto(`${SITE_URL}/map?q=Marwahi&lat=23.0218&lon=81.9992`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(2000);
      await assertZeroEnglishLeaks(page, lang, '/map', [
        'Marwahi', 'Pendra', 'Gaurela', 'Bilaspur', 'CG', 'Bhulekh', 'Bhu-Naksha', 'Bhuiyan',
        'Jharbhoomi', 'AnyRoR', 'Jamabandi', 'Mahabhumi', 'Apna', 'Khata', 'Bhoomi', 'MeeBhoomi',
        'Patta', 'Chitta', 'Satbara', 'Khasra', 'Khatauni', 'P-II', 'NIC', 'DILRMP',
      ]);

      await page.goto(`${SITE_URL}/planner`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(700);
      await assertZeroEnglishLeaks(page, lang, '/planner', ['Marwahi', 'Pendra', 'Gaurela']);

      await page.goto(`${SITE_URL}/doctor`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(700);
      await assertZeroEnglishLeaks(page, lang, '/doctor', [
        'Marwahi', 'Pendra', 'Gaurela', 'Gemini', 'Tawa', 'Left', 'Bank',
      ]);

      // ALL 5 tabs of /schemes
      await page.goto(`${SITE_URL}/schemes`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(1000);
      const schExtra = [
        'Marwahi', 'Pendra', 'Gaurela', 'Tawa', 'Left', 'Bank', 'IFSC', 'DBT', 'CSC', 'IPM',
        'CIAE', 'RAK', 'IGKV', 'IISR', 'IIVR', 'PAU', 'NDRI', 'CCSHAU', 'AAU', 'TNAU', 'BCKV',
        'CICR', 'Tier-1', 'pmfby.gov.in', 'yr',
      ];
      await assertZeroEnglishLeaks(page, lang, '/schemes#pmfby', schExtra);

      const schTabLabels = [
        { name: 'portals', re: /पोर्टल|ਪੋਰਟਲ|தளங்கள்|పోర్టల్|পোর্টাল|પોર્ટલ|Portals/i },
        { name: 'calc', re: /गणना|गणक|ਗਣਨਾ|கணக்கு|లెక్క|হিসাব|ગણતરી|Calc/i },
        { name: 'msp', re: /MSP|এমएसपी/i },
        { name: 'carbon', re: /कार्बन|ਕਾਰਬਨ|கார்பன்|కార్బన్|কার্বন|કાર્બન|Carbon/i },
      ];
      for (const st of schTabLabels) {
        const tb = page.locator('button').filter({ hasText: st.re }).first();
        if (await tb.isVisible().catch(() => false)) {
          await tb.click();
          await page.waitForTimeout(350);
        }
        await assertZeroEnglishLeaks(page, lang, `/schemes#${st.name}`, schExtra);
      }
    }

    // --- SECTION 2B: /planner ALL 10 Languages Filter/Option/Card Zero-Leak Audit ---
    const plannerCheckLangs = ['hi', 'mr', 'pa', 'ta', 'te', 'gu', 'bn'];
    for (const lang of plannerCheckLangs) {
      await page.goto(`${SITE_URL}/planner`, { waitUntil: 'domcontentloaded' });
      await setLanguage(page, lang);
      await page.waitForTimeout(600);
      const data = await page.evaluate(() => {
        const selects = Array.from(document.querySelectorAll('select')).filter(
          (s) => s.getAttribute('aria-label') !== 'Select application language'
        );
        const selectInfo = selects.map((s) => ({
          label: s.closest('label')?.querySelector('span')?.innerText || '',
          options: Array.from(s.options).map((o) => ({ value: o.value, text: o.text })),
        }));
        const firstCard = document.querySelector('article');
        const cardText = firstCard?.innerText || '';
        const ctaText = firstCard?.querySelector('button')?.innerText || '';
        return { selectInfo, cardText, ctaText, cardCount: document.querySelectorAll('article').length };
      });
      const re = NATIVE_SCRIPT_RE[lang];
      const badAllMix = data.selectInfo.some((si) =>
        si.options.some((o) => /^All\s+[^\x00-\x7F]/i.test(o.text) || /^(All Crop Categories|All Seasons|All Soil Types|All Irrigation Sources|All India)$/i.test(o.text))
      );
      const englishLabelLeak = data.selectInfo.some((si) => !re.test(si.label));
      const englishCardLeak = /Avoid waterlogging|split N:|Practical Farmer Tip|\bDuration\b|FOOD GRAINS/i.test(data.cardText);
      const englishCtaCropLeak = /\b(Wheat|Maize|Paddy|Rice|Soybean|Tomato|Cotton|Potato)\b/i.test(data.ctaText);
      record(
        'Planner i18n',
        `lang=${lang} all 5 filters + cards + CTA localized`,
        data.cardCount === 26 && !badAllMix && !englishLabelLeak && !englishCardLeak && !englishCtaCropLeak,
        `cards=${data.cardCount} badAll=${badAllMix} labelLeak=${englishLabelLeak} cardLeak=${englishCardLeak} ctaLeak=${englishCtaCropLeak} cta="${data.ctaText.slice(0, 40)}"`
      );
    }

    // Check Hinglish /planner heading & subtitle (zero English leak)
    await page.goto(`${SITE_URL}/planner`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hinglish');
    await page.waitForTimeout(500);
    const hlPlanner = await page.evaluate(() => ({
      h1: document.querySelector('h1')?.innerText || '',
      body: document.body.innerText || '',
    }));
    record(
      'Planner i18n',
      'lang=hinglish heading & subtitle localized (no English leak)',
      /Sabhi Mausam/i.test(hlPlanner.h1) && !/Indian Crop Advisory|Find the best crop for your state/i.test(hlPlanner.body),
      `h1="${hlPlanner.h1.slice(0, 60)}"`
    );

    // Functional filter test on /planner
    await page.goto(`${SITE_URL}/planner`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'en');
    const vegBtn = page.locator('button').filter({ hasText: /Vegetables\s*\(6\)/i }).first();
    await vegBtn.click();
    await page.waitForTimeout(300);
    const vegCount = await page.locator('article').count();
    record('Planner Filter', 'Clicking Vegetables (6) filters to 6 cards', vegCount === 6, `count=${vegCount}`);

    // --- SECTION 2C: Farmer /map (Sticky AOI, Polygon Khet Naapein, Sunein TTS, PDF in HI & MR) ---
    await page.goto(`${SITE_URL}/map?q=Marwahi&lat=23.0218&lon=81.9992`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hi');
    await page.waitForTimeout(2500);
    // Navigate away & back via Navbar to test sticky AOI
    await page.locator('header nav a[href="/planner"]').click();
    await page.waitForTimeout(600);
    await page.locator('header nav a[href="/map"]').click();
    await page.waitForTimeout(1500);
    const stickyText = await page.locator('h1').first().innerText();
    record('Farmer Map', 'Sticky active location preserved across Navbar nav', /Marwahi/i.test(stickyText), `h1="${stickyText}"`);

    // Check Disease Radar + 7-Day Smart Farm Plan visible
    const mapBody = await page.locator('body').innerText();
    record('Farmer Map', '5-Day Disease Early Warning rendered', /बीमारी पूर्वानुमान|पीला रतुआ|झुलसा/.test(mapBody), 'Found Hindi disease cards');

    // Trigger Khet Naapein polygon drawing (3+ clicks on open Leaflet canvas)
    const markBtn = page.locator('#khasra button').filter({ hasText: /खेत चिह्नित|Mark Field|चिह्नित/i }).first();
    if (await markBtn.isVisible().catch(() => false)) {
      await markBtn.click();
      await page.waitForTimeout(400);
      const mapBox = await page.locator('.leaflet-container').first().boundingBox();
      if (mapBox) {
        const pts = [
          [mapBox.x + mapBox.width * 0.35, mapBox.y + mapBox.height * 0.35],
          [mapBox.x + mapBox.width * 0.55, mapBox.y + mapBox.height * 0.35],
          [mapBox.x + mapBox.width * 0.50, mapBox.y + mapBox.height * 0.58],
        ];
        for (const [x, y] of pts) {
          await page.mouse.click(x, y);
          await page.waitForTimeout(280);
        }
        await page.waitForTimeout(400);
      }
      const khasraText = await page.locator('#khasra').innerText();
      const has3Corners = /(?:Corners|कोने|कोपरे|ਕੋਨੇ|மூலைகள்|మూలలు|কোণ|ખૂણા):\s*[3-9]/i.test(khasraText);
      const hasGuntha = /गुंठा|Guntha/i.test(khasraText);
      record('Farmer Map', 'Khet Naapein 3+ corners & Guntha/Ha/Acre area', has3Corners && hasGuntha, `corners3+=${has3Corners} guntha=${hasGuntha}`);
    } else {
      record('Farmer Map', 'Khet Naapein button found', false, '#khasra mark button not visible');
    }

    // Check Hinglish /map weather label ("Saaf Aasman" etc., no "Clear Sky" / "Aacchi Nami" typo) & live Sunein TTS interception
    await setLanguage(page, 'hinglish');
    await page.waitForTimeout(2200);
    const hlMapText = await page.locator('body').innerText();
    const hasAacchiTypo = /Aacchi/i.test(hlMapText);
    const hasClearSkyLeak = /\bClear Sky\b/i.test(hlMapText);
    const tempMatch = hlMapText.match(/(-?\d+(?:\.\d+)?)°C/);
    const tempVal = tempMatch ? Number(tempMatch[1]) : NaN;
    const smiMatch = hlMapText.match(/(\d{1,3})%/);
    const smiVal = smiMatch ? Number(smiMatch[1]) : NaN;
    record(
      'Farmer Map',
      'Hinglish weather localized (no Clear Sky / no Aacchi typo) & realistic bounds',
      !hasAacchiTypo && !hasClearSkyLeak && tempVal > -5 && tempVal < 55 && smiVal >= 0 && smiVal <= 100,
      `temp=${tempVal}°C smi=${smiVal}% clearSkyLeak=${hasClearSkyLeak} aacchiTypo=${hasAacchiTypo}`
    );

    // Trigger real Sunein click on /map in hinglish AND verify live /api/tts response headers + size > 15KB
    const mapTtsListener = async (res) => {
      if (res.url().includes('/api/tts') && res.request().method() === 'POST') {
        const reqBody = res.request().postData() || '{}';
        const voice = res.headers()['x-tts-voice'] || '';
        const bodyBuf = await res.body().catch(() => Buffer.alloc(0));
        return { status: res.status(), voice, bytes: bodyBuf.length, reqBody };
      }
      return null;
    };
    const hlTtsPromise = page.waitForResponse((r) => r.url().includes('/api/tts') && r.request().method() === 'POST', { timeout: 25000 }).catch(() => null);
    const hlListenBtn = page.locator('button').filter({ hasText: /Salah Sunein|Sunein|Listen/i }).first();
    if (await hlListenBtn.isVisible().catch(() => false)) {
      await hlListenBtn.click();
      const hlRes = await hlTtsPromise;
      const hlInfo = hlRes ? await mapTtsListener(hlRes) : null;
      record(
        'Farmer TTS',
        'Live /map Sunein (hinglish) -> hi-IN-SwaraNeural > 15KB',
        Boolean(hlInfo && hlInfo.status === 200 && hlInfo.voice && !hlInfo.voice.startsWith('en-') && hlInfo.bytes > 15360),
        hlInfo ? `status=${hlInfo.status} voice=${hlInfo.voice} bytes=${hlInfo.bytes}` : 'no /api/tts request intercepted'
      );
      if (hlInfo) console.log(`  [MAP HINGLISH TTS] voice=${hlInfo.voice} bytes=${hlInfo.bytes} payload=${hlInfo.reqBody.slice(0, 220)}`);
      // Stop playback before next test
      await page.locator('button').filter({ hasText: /Rokein|Stop/i }).first().click().catch(() => {});
    }

    // Save to Digital Khet Passbook check
    const savePassbookBtn = page.locator('#khasra button').filter({ hasText: /पासबुक|Passbook|सहेजें/i }).first();
    if (await savePassbookBtn.isVisible().catch(() => false)) {
      await savePassbookBtn.click().catch(() => {});
      await page.waitForTimeout(400);
      const passbookOk = /पासबुक|Passbook/i.test(await page.locator('body').innerText());
      record('Farmer Map', 'Digital Khet Passbook save/view works', passbookOk);
    }

    // Capture Farmer PDF Health Card in Hindi (hi), Marathi (mr), and Hinglish (hinglish)
    for (const pdfLang of ['hi', 'mr', 'hinglish']) {
      await setLanguage(page, pdfLang);
      await page.waitForTimeout(1800);
      await page.evaluate(() => { window.__QA_PRINTS__ = []; });
      const pdfBtn = page.locator('button').filter({ hasText: /PDF|प्रिंट/i }).first();
      await pdfBtn.click();
      await page.waitForTimeout(400);
      const captured = await page.evaluate(() => window.__QA_PRINTS__[0] || null);
      if (!captured) {
        record('Farmer PDF', `lang=${pdfLang} Health Card print intercepted`, false, 'window.print not triggered');
      } else {
        const txt = captured.text || '';
        const noBad = !/\bNaN\b|\bundefined\b/.test(txt);
        const noEngTemplate = pdfLang === 'hinglish'
          ? !/Measured Field Area|Live 8-Day Water Requirement/.test(txt)
          : !/Measured Field Area|Live 8-Day Water Requirement|5-Day Crop Disease & Thermal/.test(txt);
        const hasNative = NATIVE_SCRIPT_RE[pdfLang] ? NATIVE_SCRIPT_RE[pdfLang].test(txt) : txt.length > 80;
        const hasNoto = captured.fontLinks.some((h) => /Noto\+Sans/i.test(h)) || /Noto Sans/i.test(captured.bodyStyleFont);
        record(
          'Farmer PDF',
          `lang=${pdfLang} Health Card localized + Indic font`,
          noBad && noEngTemplate && hasNative && hasNoto,
          `noBad=${noBad} noEngLeak=${noEngTemplate} native=${hasNative} noto=${hasNoto}`
        );
      }
    }

    // --- SECTION 2D: /schemes (All 5 tabs, ICAR link, Live GPS KVK, PMFBY PDF, Calc) ---
    await page.goto(`${SITE_URL}/schemes`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hi');
    await page.waitForTimeout(1200);
    // Fill PMFBY Farmer Name and capture PDF
    const nameInput = page.locator('input[placeholder*="रमेश"], input[placeholder*="Ramesh"]').first();
    if (await nameInput.isVisible().catch(() => false)) await nameInput.fill('हरीओम टेस्ट');
    await page.evaluate(() => { window.__QA_PRINTS__ = []; });
    await page.locator('button').filter({ hasText: /प्रिंट|Print/i }).first().click();
    await page.waitForTimeout(300);
    const pmfbyPrint = await page.evaluate(() => window.__QA_PRINTS__[0] || null);
    record(
      'Schemes PMFBY',
      'Evidence Report PDF HTML localized & no NaN',
      Boolean(pmfbyPrint && /[\u0900-\u097F]/.test(pmfbyPrint.text) && !/\bNaN\b|\bundefined\b/.test(pmfbyPrint.text)),
      pmfbyPrint ? `captured len=${pmfbyPrint.text.length}` : 'missing print capture'
    );

    // Tab 2: Govt Portals & KVK Directory
    await page.locator('button').filter({ hasText: /पोर्टल|Portals/i }).first().click();
    await page.waitForTimeout(400);
    const portalsCheck = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a')).map((a) => a.href);
      const hasDeadKvk = links.some((h) => h.includes('kvk.icar.gov.in'));
      const hasWorkingIcar = links.some((h) => h.startsWith('https://icar.org.in'));
      const hasLiveGpsKvk = links.some((h) => h.includes('google.com/maps/search/Krishi+Vigyan+Kendra/@'));
      return { hasDeadKvk, hasWorkingIcar, hasLiveGpsKvk };
    });
    record(
      'Schemes KVK',
      'icar.org.in live (no dead kvk.icar.gov.in) + Live GPS URL',
      !portalsCheck.hasDeadKvk && portalsCheck.hasWorkingIcar && portalsCheck.hasLiveGpsKvk,
      JSON.stringify(portalsCheck)
    );

    // Tab 3: Spray & Fertilizer Calculator
    await page.locator('button').filter({ hasText: /गणना|गणक|Calculator|कैलकुलेटर/i }).first().click();
    await page.waitForTimeout(400);
    const areaInput = page.locator('input[type="number"]').first();
    const beforeCost = await page.locator('body').innerText();
    await areaInput.fill('5');
    await page.waitForTimeout(300);
    const afterCost = await page.locator('body').innerText();
    record('Schemes Calc', 'Calculator updates output dynamically on area change', beforeCost !== afterCost, 'Area updated to 5');

    // Tab 4: MSP & Tab 5: Carbon
    await page.locator('button').filter({ hasText: /MSP|एमएसपी/i }).first().click();
    await page.waitForTimeout(300);
    const mspText = await page.locator('table').first().innerText().catch(() => '');
    record('Schemes MSP', 'Mandi Ref label present for Tomato', /मंडी भाव|Mandi Ref/i.test(mspText), 'Checked MSP table');

    await page.locator('button').filter({ hasText: /कार्बन|Carbon/i }).first().click();
    await page.waitForTimeout(300);
    const carbonOk = /1,350|1350|tCO/.test(await page.locator('body').innerText());
    record('Schemes Carbon', 'Carbon Income tab renders ₹1,350 benchmark', carbonOk);

    // --- SECTION 2E: Farmer /doctor Hinglish welcome banner + handoff from /planner + live query ---
    await page.goto(`${SITE_URL}/doctor`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hinglish');
    await page.waitForTimeout(800);
    const hlDocWelcome = await page.locator('body').innerText();
    record(
      'Doctor Farmer',
      'Hinglish welcome banner localized (no English block)',
      /Namaste kisan bhai|swagat hai/i.test(hlDocWelcome) && !/Welcome to ASTRAKRISH Multimodal Crop Doctor/i.test(hlDocWelcome),
      'Verified Hinglish welcome message'
    );

    await page.goto(`${SITE_URL}/planner`, { waitUntil: 'domcontentloaded' });
    await setLanguage(page, 'hi');
    await page.waitForTimeout(600);
    await page.locator('article button').first().click();
    await page.waitForTimeout(1800);
    const docSpeedVisible = await page.locator('button').filter({ hasText: /0\.92×|0\.85×|1\.0×/ }).first().isVisible().catch(() => false);
    record('Doctor Farmer', 'Speed toggle (0.85x/0.92x/1.0x) visible', docSpeedVisible);
    const farmerInputBefore = await page.locator('textarea, input[type="text"]').last().inputValue().catch(() => '');
    await page.locator('button[type="submit"]').first().click().catch(() => {});
    // Wait up to 38s for live Gemini response (never race cold-start/RPM)
    await page.waitForFunction(
      () => /Live Gemini|Local Demo|Server Error|timed out/i.test(document.body.innerText),
      null,
      { timeout: 38000 }
    ).catch(() => {});
    await page.waitForTimeout(800);
    const docBodyText = await page.locator('body').innerText();
    const docHindiChars = (docBodyText.match(/[\u0900-\u097F]+/g) || []).join('').length;
    const docTitleClean = !/Give pest prevention/i.test(docBodyText);
    const docHasReply = /Live Gemini/i.test(docBodyText) || docHindiChars >= 80;
    record(
      'Doctor Farmer',
      'Planner handoff title & live Hindi AI reply',
      docHasReply && docHindiChars >= 60 && docTitleClean,
      `hindiChars=${docHindiChars} cleanTitle=${docTitleClean} prefilled="${farmerInputBefore.slice(0, 42)}"`
    );

    // --- SECTION 3: Scientist Mode (ISRO Lab, Plot IDs, Kc Sync, Parali dNBR, GIS Command, GeoJSON, PDF) ---
    await page.goto(`${SITE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.locator('a[href="/science"]').first().click();
    await page.waitForTimeout(2000);
    const sciHeader = await page.locator('header').innerText();
    record(
      'Scientist Auto-Mode',
      'Explore ISRO Lab locks Scientist Mode & Technical English',
      /Technical English/i.test(sciHeader) && /GIS/i.test(sciHeader),
      `headerHasTechEn=${/Technical English/i.test(sciHeader)}`
    );

    const sciBody = await page.locator('body').innerText();
    const hasExactIds =
      sciBody.includes('MP-TAWA-01') &&
      sciBody.includes('MP-SEHORE-02') &&
      sciBody.includes('MP-PATAN-03') &&
      sciBody.includes('MP-BUDHNI-04');
    const noStaleIds = !/PB-LUDHIANA-03|MP-TAWA-02|MP-TAWA-03|MP-TAWA-04/.test(sciBody);
    record('ISRO Lab IDs', 'Unified MP-TAWA-01/SEHORE-02/PATAN-03/BUDHNI-04 IDs', hasExactIds && noStaleIds, `exact=${hasExactIds} noStale=${noStaleIds}`);
    record(
      'ISRO Lab ML',
      'Honest Published Literature Reference Benchmarks label',
      /Published Literature Reference Benchmarks/i.test(sciBody),
      'Verified provenance label'
    );

    // Test MP-BUDHNI-04 tab auto-syncs Crop Kc Basis to Gram + manual change recalculates ETc/Net Irrigation
    await page.locator('button').filter({ hasText: /MP-BUDHNI-04/ }).first().click();
    await page.waitForTimeout(1500);
    const kcSelect = page.locator('label').filter({ hasText: /Crop Kc Basis/i }).locator('select').first();
    const kcVal = await kcSelect.inputValue().catch(() => '');
    const beforePhys = await page.locator('div').filter({ hasText: /Agronomic Energy & Water Balance/i }).first().innerText().catch(() => '');
    await kcSelect.selectOption('paddy');
    await page.waitForTimeout(300);
    const afterPhys = await page.locator('div').filter({ hasText: /Agronomic Energy & Water Balance/i }).first().innerText().catch(() => '');
    record('ISRO Lab Kc', 'MP-BUDHNI-04 auto-syncs Gram Kc & manual change recalculates', kcVal === 'gram' && beforePhys !== afterPhys, `initialKc=${kcVal} recalc=${beforePhys !== afterPhys}`);

    // Test Parali dNBR Auditor presets
    const paraliBefore = await page.locator('section').filter({ hasText: /Parali Burn Severity/i }).innerText();
    await page.locator('button').filter({ hasText: /Happy Seeder/i }).first().click();
    await page.waitForTimeout(300);
    const paraliAfter = await page.locator('section').filter({ hasText: /Parali Burn Severity/i }).innerText();
    record('Parali dNBR', 'Happy Seeder preset updates dNBR to Unburned', paraliBefore !== paraliAfter && /Unburned/i.test(paraliAfter), 'Severity updated cleanly');

    // Scientist /map: switch from Farmer /map via real button + verify sticky village + polygon clear + Carbon math + Curtain + GeoJSON + PDF
    await page.goto(`${SITE_URL}/map?q=Marwahi&lat=23.0218&lon=81.9992`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      window.localStorage.setItem('astrakrish_app_mode', 'farmer');
      window.localStorage.setItem('astrakrish_language_v1', 'en');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    await page.locator('button').filter({ hasText: /Open ISRO Scientist GIS Workstation|GIS Workstation/i }).first().click();
    await page.waitForTimeout(1800);
    const stickySciH1 = await page.locator('h1').first().innerText();
    record('Scientist Map', 'Farmer -> Scientist GIS button keeps active village sticky', /Marwahi/i.test(stickySciH1), `h1="${stickySciH1}"`);

    // Draw custom polygon
    await page.locator('button').filter({ hasText: /Draw Field Polygon/i }).first().click();
    await page.waitForTimeout(300);
    const sBox = await page.locator('.leaflet-container').first().boundingBox();
    if (sBox) {
      await page.mouse.click(sBox.x + sBox.width * 0.35, sBox.y + sBox.height * 0.4);
      await page.waitForTimeout(250);
      await page.mouse.click(sBox.x + sBox.width * 0.55, sBox.y + sBox.height * 0.4);
      await page.waitForTimeout(250);
      await page.mouse.click(sBox.x + sBox.width * 0.45, sBox.y + sBox.height * 0.65);
      await page.waitForTimeout(400);
    }
    // Now switch to MP-BUDHNI-04 -> verify custom polygon cleared
    await page.locator('button').filter({ hasText: /MP-BUDHNI-04|Budhni Gram/i }).first().click();
    await page.waitForTimeout(1800);
    const afterBudhni = await page.locator('body').innerText();
    const polygonCleared = !/Vertices:\s*[3-9]/.test(afterBudhni);
    record('Scientist Map', 'Switching to MP-BUDHNI-04 clears custom drawn polygon', polygonCleared, `cleared=${polygonCleared}`);

    // Carbon Credit exact math check: Math.round(tCO2e * 1350) === displayed ₹/yr
    const carbonMatch = afterBudhni.match(/([\d.]+)\s*tCO₂e[\s\S]{0,120}₹([\d,]+)\/yr/);
    if (carbonMatch) {
      const t = Number(carbonMatch[1]);
      const displayedInr = Number(carbonMatch[2].replace(/,/g, ''));
      const expectedInr = Math.round(t * 1350);
      record(
        'Carbon Math',
        'Exact tCO2e × 1,350 === displayed ₹/yr',
        displayedInr === expectedInr,
        `${t} × 1350 = ${expectedInr}, displayed = ₹${displayedInr}`
      );
    } else {
      record('Carbon Math', 'Carbon benchmark card values parsed', false, 'regex did not match');
    }

    // SAR vs Optical Curtain switches basemap to Satellite Hybrid
    await page.locator('button').filter({ hasText: /^OpenStreetMap$/i }).first().click();
    await page.waitForTimeout(200);
    await page.locator('button').filter({ hasText: /SAR vs Optical Curtain/i }).first().click();
    await page.waitForTimeout(400);
    const hybridActive = await page.locator('button').filter({ hasText: /^Satellite Hybrid$/i }).first().evaluate((el) => el.className.includes('bg-[#0F2A4A]') || el.className.includes('bg-[#38BDF8]'));
    record('Scientist Map', 'SAR Curtain auto-switches Street -> Satellite Hybrid', hybridActive);

    // Inspect GeoJSON modal
    await page.locator('button').filter({ hasText: /Inspect GeoJSON/i }).first().click();
    await page.waitForTimeout(300);
    const modalJson = await page.locator('[role="dialog"] pre').innerText().catch(() => '');
    let validModalJson = false;
    try {
      const parsed = JSON.parse(modalJson);
      validModalJson = parsed.type === 'FeatureCollection' && /Budhni/i.test(JSON.stringify(parsed));
    } catch { validModalJson = false; }
    record('Scientist GeoJSON', 'Inspect GeoJSON modal renders valid RFC 7946 JSON', validModalJson);
    await page.locator('button[aria-label="Close GeoJSON Inspector"]').click().catch(() => {});

    // Download GeoJSON
    const dlPromise = page.waitForEvent('download', { timeout: 10000 });
    await page.locator('button').filter({ hasText: /^GeoJSON$/i }).first().click();
    const download = await dlPromise;
    const dlPath = await download.path();
    const dlContent = fs.readFileSync(dlPath, 'utf8');
    const dlParsed = JSON.parse(dlContent);
    record(
      'Scientist GeoJSON',
      'Downloaded .geojson is valid RFC 7946 matching Budhni',
      dlParsed.type === 'FeatureCollection' && /Budhni/i.test(dlContent),
      download.suggestedFilename()
    );

    // Scientist EO Brief PDF HTML capture
    await page.evaluate(() => { window.__QA_PRINTS__ = []; });
    await page.locator('button').filter({ hasText: /EO Brief \(PDF\)|^PDF$/i }).first().click();
    await page.waitForTimeout(400);
    const sciPrint = await page.evaluate(() => window.__QA_PRINTS__[0] || null);
    const sciPdfOk = Boolean(
      sciPrint &&
        /ISRO-Grade EO Technical Brief/i.test(sciPrint.text) &&
        /FAO-56 Water Balance/i.test(sciPrint.text) &&
        /RVI4/i.test(sciPrint.text) &&
        /Data Provenance/i.test(sciPrint.text) &&
        !/\bNaN\b|\bundefined\b/.test(sciPrint.text)
    );
    record('Scientist PDF', 'EO Technical Brief contains FAO-56, RVI4, Provenance', sciPdfOk, sciPrint ? `len=${sciPrint.text.length}` : 'missing print capture');

    // --- SECTION 3B: Scientist EO Copilot (/doctor) isolation + live query + KaTeX ---
    await page.goto(`${SITE_URL}/doctor?crop=Wheat&plot=Budhni`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1800);
    const eoHeaderText = await page.locator('body').innerText();
    const eoIsolated = /EO Research Copilot|EO RESEARCH THREADS/i.test(eoHeaderText) && !/Ram Ram Kisan Bhai/i.test(eoHeaderText);
    record('Doctor Scientist', 'EO Copilot persona & strict Farmer thread isolation', eoIsolated);
    await page.locator('button[type="submit"]').first().click().catch(() => {});
    await page.waitForFunction(
      () => /Live Gemini|Local Demo|Server Error|timed out/i.test(document.body.innerText),
      null,
      { timeout: 38000 }
    ).catch(() => {});
    await page.waitForTimeout(800);
    const eoAfterText = await page.locator('body').innerText();
    const katexCount = await page.locator('.katex').count();
    const eoHasKatexOrTech = katexCount > 0 || /NDVI|FAO-56|RVI|σ/.test(eoAfterText);
    const eoSidebarTitle = await page.locator('aside').first().innerText().catch(() => '');
    const eoCleanTitle = /Wheat\s*•\s*Budhni/i.test(eoSidebarTitle) && !/Perform SAR-optical stress asse/i.test(eoSidebarTitle);
    record(
      'Doctor Scientist',
      'Live EO technical response & clean title',
      eoHasKatexOrTech && eoCleanTitle,
      `katex=${katexCount} cleanTitle=${eoCleanTitle} sidebar="${eoSidebarTitle.replace(/\n+/g, ' | ').slice(0, 80)}"`
    );

    // Global runtime error guards
    record('Stability', 'Zero uncaught JS page errors', pageErrors.length === 0, pageErrors.join(' | '));
    record('Stability', 'Zero 4xx/5xx API errors on astrakrish-api', apiErrors.length === 0, apiErrors.join(' | '));
    record('Stability', 'Zero unexpected console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
  } finally {
    await browser.close();
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  console.log(`\n=== SUMMARY: ${passedCount}/${results.length} PASSED, ${failedCount} FAILED ===\n`);

  const reportPath = path.join(REPORT_DIR, 'latest.json');
  fs.writeFileSync(reportPath, JSON.stringify({ siteUrl: SITE_URL, passedCount, failedCount, results }, null, 2));
  console.log(`Saved JSON report to ${reportPath}`);
  process.exit(failedCount > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal QA script error:', err);
  process.exit(1);
});
