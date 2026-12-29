import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {
  Stethoscope,
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  Play,
  ImagePlus,
  Video,
  X,
  Bot,
  User,
  MapPin,
  Languages,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Plus,
  Trash2,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Copy,
  Check,
  Share2,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAppMode } from '../context/ModeContext';
import { useActiveLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LANGUAGE_LIST, type LanguageCode } from '../i18n/types';
import { chatsApi } from '../services/api';
import { prepareTextForSpeech } from '../utils/speechText';
import { getFarmerUiPack } from '../i18n/farmer';
import { getFarmerMapDoctorPack } from '../i18n/farmer/mapDoctorIndex';
import {
  LANGUAGE_OPTIONS,
  askCropDoctor,
  checkBackendHealth,
  compressImageForUpload,
  compressImageToThumbnail,
  extractVideoFrames,
  fetchTtsAudioUrl,
  type BackendHealthStatus,
  type ExtractedFrame,
  type HistoryTurn,
} from '../services/cropDoctorService';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  meta?: string;
  previews?: string[];
  createdAt: string;
}

interface ChatSession {
  id: string;
  title: string;
  locationLabel: string;
  sessionMode?: 'farmer' | 'scientist';
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SESSIONS_STORAGE_KEY = 'astrakrish_doctor_sessions_v1';

function createWelcomeMessage(
  locationName: string,
  stateName: string,
  sessionMode: 'farmer' | 'scientist' = 'farmer'
): ChatMessage {
  if (sessionMode === 'scientist') {
    return {
      id: 'welcome',
      sender: 'ai',
      text: `EO Research Copilot initialized for **${locationName} (${stateName})**. Submit Sentinel-1/2 backscatter queries, FAO-56 ETc/VPD balance checks, or attach crop imagery for technical English pathology & spectral analysis.`,
      meta: `ISRO / FAO-56 Technical Mode • ${locationName}`,
      createdAt: new Date().toISOString(),
    };
  }
  return {
    id: 'welcome',
    sender: 'ai',
    text: 'Welcome to ASTRAKRISH Multimodal Crop Doctor! Choose your Indian language, ask follow-up questions naturally, or upload a crop photo / short video (we automatically extract 3 clear frames).',
    meta: `Linked to ${locationName} (${stateName})`,
    createdAt: new Date().toISOString(),
  };
}

function createNewSession(
  locationName: string,
  stateName: string,
  sessionMode: 'farmer' | 'scientist' = 'farmer'
): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: sessionMode === 'scientist' ? 'New EO Research Thread' : 'New Conversation',
    locationLabel: locationName,
    sessionMode,
    createdAt: now,
    updatedAt: now,
    messages: [createWelcomeMessage(locationName, stateName, sessionMode)],
  };
}

function inferSessionMode(s: ChatSession): 'farmer' | 'scientist' {
  // Legacy sessions without sessionMode OR containing casual Farmer/Hinglish text always map to 'farmer'
  if (!s.sessionMode) return 'farmer';
  const sampleText = [
    s.title || '',
    ...s.messages.slice(0, 4).map((m) => m.text || ''),
  ]
    .join(' ')
    .toLowerCase();
  if (
    /ram ram|kisan bhai|namaste kisan|bhai\b|sinchai|mitti ki nami|patte peele|neem oil/i.test(
      sampleText
    )
  ) {
    return 'farmer';
  }
  return s.sessionMode === 'scientist' ? 'scientist' : 'farmer';
}

function loadSavedSessions(
  fallbackLoc: string,
  fallbackState: string,
  initialMode: 'farmer' | 'scientist' = 'farmer'
): ChatSession[] {
  if (typeof window === 'undefined') return [createNewSession(fallbackLoc, fallbackState, initialMode)];
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [createNewSession(fallbackLoc, fallbackState, initialMode)];
    const parsed = JSON.parse(raw) as ChatSession[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((s) => s && typeof s.id === 'string' && Array.isArray(s.messages))
        .map((s) => ({ ...s, sessionMode: inferSessionMode(s) }));
    }
  } catch {
    // Ignore storage read issues
  }
  return [createNewSession(fallbackLoc, fallbackState, initialMode)];
}

function persistSessionsSafe(sessions: ChatSession[]) {
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Quota safety fallback: drop inline thumbnails and persist text history cleanly
    try {
      const textOnly = sessions.map((session) => ({
        ...session,
        messages: session.messages.map((m) => ({ ...m, previews: undefined })),
      }));
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(textOnly));
    } catch {
      // Ignore if storage completely unavailable
    }
  }
}

function formatSessionTime(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

function autoTitleFromPrompt(
  prompt: string,
  sessionMode: 'farmer' | 'scientist' = 'farmer',
  locFallback = ''
): string {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Crop Photo Diagnosis';

  // Detect Planner-style Scientist prompt -> "Crop • Location (SAR-EO)"
  const sciMatch = cleaned.match(/review for\s+([A-Za-z0-9/\s-]+?)\s+near\s+([^.,]+)/i);
  if (sciMatch) {
    const shortLoc = sciMatch[2].split('—')[0].trim();
    return `${sciMatch[1].trim()} • ${shortLoc} (SAR-EO)`;
  }
  // Detect Planner-style Farmer prompt -> "Crop • Location"
  const farmEnMatch = cleaned.match(/advice for\s+([A-Za-z0-9/\s-]+?)\s+near\s+([^.,]+)/i);
  if (farmEnMatch) {
    const shortLoc = farmEnMatch[2].split('—')[0].trim();
    return `${farmEnMatch[1].trim()} • ${shortLoc}`;
  }
  const farmHiMatch = cleaned.match(/^(.+?)\s+के पास\s+(.+?)\s+की फ़सल/);
  if (farmHiMatch) {
    return `${farmHiMatch[2].trim()} • ${farmHiMatch[1].trim()}`;
  }
  const farmHinglishMatch = cleaned.match(/^(.+?)\s+ke paas\s+(.+?)\s+fasal/i);
  if (farmHinglishMatch) {
    return `${farmHinglishMatch[2].trim()} • ${farmHinglishMatch[1].trim()}`;
  }

  const suffix = sessionMode === 'scientist' && locFallback ? ` • ${locFallback.split('—')[0].trim()}` : '';
  const maxBody = suffix ? 28 : 40;
  return cleaned.length > maxBody ? `${cleaned.slice(0, maxBody)}…${suffix}` : `${cleaned}${suffix}`;
}

function stripLatexForSpeech(text: string): string {
  return text
    .replace(/\$\$([\s\S]*?)\$\$/g, ' $1 ')
    .replace(/\$([^$]+)\$/g, ' $1 ')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 divided by $2')
    .replace(/\\sigma\^0_\{?([^}\s]+)\}?/g, 'sigma $1')
    .replace(/\\sigma/g, 'sigma')
    .replace(/\\times/g, ' times ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}^_]/g, ' ');
}

function stripMarkdownForSpeech(text: string): string {
  return stripLatexForSpeech(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*([-*_]){3,}\s*$/gm, ' ')
    .replace(/[*#_`]/g, ' ')
    .replace(/^\s*[-•]\s+/gm, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Splits long text on Devanagari danda (।), period (.), !, ?, and newlines into <=140 char chunks
 * so Chrome's browser speechSynthesis reliably speaks long Hindi/Indian-language responses.
 */
function splitIntoSpeechChunks(text: string, maxLen = 140): string[] {
  const cleaned = stripLatexForSpeech(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*([-*_]){3,}\s*$/gm, '\n')
    .replace(/[*#_`]/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .trim();

  const rawSegments = cleaned
    .split(/(?<=[।.!?\n])\s*|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const seg of rawSegments) {
    if (seg.length <= maxLen) {
      chunks.push(seg);
      continue;
    }
    const words = seg.split(' ');
    let current = '';
    for (const word of words) {
      if ((current ? `${current} ${word}` : word).length <= maxLen) {
        current = current ? `${current} ${word}` : word;
      } else {
        if (current) chunks.push(current);
        current = word.length <= maxLen ? word : word.slice(0, maxLen);
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeLatexDelimiters(raw: string): string {
  return raw
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, expr: string) => `\n$$${expr.trim()}$$\n`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, expr: string) => `$${expr.trim()}$`);
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  const safeExpr = expr.trim();
  if (!safeExpr) return '';
  try {
    const html = katex.renderToString(safeExpr, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    return html && html.trim().length > 0 ? html : escapeHtml(safeExpr);
  } catch {
    return escapeHtml(safeExpr);
  }
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\$(?!\s)[^$\n]+?(?<!\s)\$|\*[^*]+\*)/g);
  return tokens
    .filter((tok) => tok.length > 0)
    .map((tok, idx) => {
      const key = `${keyPrefix}-${idx}`;
      if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
        return (
          <strong key={key} className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            {renderInlineMarkdown(tok.slice(2, -2), `${key}-b`)}
          </strong>
        );
      }
      if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
        return (
          <code
            key={key}
            className="rounded bg-[#F1F5F9] px-1 py-0.5 font-mono text-[12px] text-[#0F2A4A] dark:bg-[#1E293B] dark:text-[#38BDF8]"
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (
        tok.startsWith('$') &&
        tok.endsWith('$') &&
        tok.length > 2 &&
        !/^\$\d+(?:[.,]\d+)?$/.test(tok)
      ) {
        const expr = tok.slice(1, -1);
        return (
          <span
            key={key}
            className="inline-block align-middle text-[#0F2A4A] dark:text-[#E2E8F0]"
            dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, false) }}
          />
        );
      }
      if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
        return (
          <em key={key} className="italic text-[#0F172A] dark:text-[#F1F5F9]">
            {tok.slice(1, -1).replace(/\*/g, '')}
          </em>
        );
      }
      return <span key={key}>{tok.replace(/\*/g, '')}</span>;
    });
}

function AssistantMessageBody({ text }: { text: string }) {
  const normalized = normalizeLatexDelimiters(text);
  const segments = normalized.split(/(\$\$[\s\S]*?\$\$)/g);
  const renderedSegments: ReactNode[] = [];

  segments.forEach((segment, segIdx) => {
    if (!segment) return;
    if (segment.startsWith('$$') && segment.endsWith('$$') && segment.length > 4) {
      const expr = segment.slice(2, -2);
      renderedSegments.push(
        <div
          key={`math-${segIdx}`}
          className="my-2 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-center text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0]"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
        />
      );
      return;
    }

    const lines = segment.split(/\r?\n/);
    const blocks: ReactNode[] = [];
    let bulletItems: string[] = [];
    let orderedItems: Array<{ num: number; text: string; subBullets: string[] }> = [];

    const flushBulletList = (keyIdx: number) => {
      if (bulletItems.length === 0) return;
      blocks.push(
        <ul
          key={`ul-${segIdx}-${keyIdx}`}
          className="space-y-1.5 pl-4 text-sm text-[#0F172A] dark:text-[#E2E8F0]"
        >
          {bulletItems.map((item, idx) => (
            <li
              key={`li-${segIdx}-${keyIdx}-${idx}`}
              className="list-disc marker:text-[#15803D] dark:marker:text-[#22C55E]"
            >
              {renderInlineMarkdown(item, `li-${segIdx}-${keyIdx}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      bulletItems = [];
    };

    const flushOrderedList = (keyIdx: number) => {
      if (orderedItems.length === 0) return;
      blocks.push(
        <ol
          key={`ol-${segIdx}-${keyIdx}`}
          start={orderedItems[0]?.num || 1}
          className="space-y-2 pl-5 text-sm text-[#0F172A] dark:text-[#E2E8F0]"
        >
          {orderedItems.map((entry, idx) => (
            <li
              key={`oli-${segIdx}-${keyIdx}-${idx}`}
              value={entry.num}
              className="list-decimal marker:font-bold marker:text-[#0F2A4A] dark:marker:text-[#38BDF8]"
            >
              <div>{renderInlineMarkdown(entry.text, `oli-${segIdx}-${keyIdx}-${idx}`)}</div>
              {entry.subBullets.length > 0 && (
                <ul className="mt-1 space-y-1 pl-4 text-sm">
                  {entry.subBullets.map((sub, subIdx) => (
                    <li
                      key={`sub-${segIdx}-${keyIdx}-${idx}-${subIdx}`}
                      className="list-disc marker:text-[#15803D] dark:marker:text-[#22C55E]"
                    >
                      {renderInlineMarkdown(sub, `sub-${segIdx}-${keyIdx}-${idx}-${subIdx}`)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
      orderedItems = [];
    };

    lines.forEach((rawLine, idx) => {
      const trimmed = rawLine.trim();
      const isIndented = /^\s{2,}/.test(rawLine);

      if (!trimmed) {
        flushBulletList(idx);
        return;
      }

      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        flushBulletList(idx);
        flushOrderedList(idx);
        blocks.push(
          <hr key={`hr-${segIdx}-${idx}`} className="my-2 border-slate-200 dark:border-[#1E293B]" />
        );
        return;
      }

      const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      if (orderedMatch) {
        flushBulletList(idx);
        orderedItems.push({
          num: Number(orderedMatch[1]),
          text: orderedMatch[2].trim(),
          subBullets: [],
        });
        return;
      }

      const bulletMatch = trimmed.match(/^(?:\*|-|•)\s+(.*)$/);
      if (bulletMatch) {
        if (orderedItems.length > 0 && (isIndented || rawLine.startsWith('\t') || rawLine.startsWith(' '))) {
          orderedItems[orderedItems.length - 1].subBullets.push(bulletMatch[1].trim());
          return;
        }
        flushOrderedList(idx);
        bulletItems.push(bulletMatch[1].trim());
        return;
      }

      flushBulletList(idx);
      flushOrderedList(idx);

      const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
      if (headingMatch) {
        blocks.push(
          <p
            key={`h-${segIdx}-${idx}`}
            className="pt-1 text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]"
          >
            {renderInlineMarkdown(headingMatch[1].trim(), `h-${segIdx}-${idx}`)}
          </p>
        );
        return;
      }

      blocks.push(
        <p
          key={`p-${segIdx}-${idx}`}
          className="text-sm leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]"
        >
          {renderInlineMarkdown(trimmed, `p-${segIdx}-${idx}`)}
        </p>
      );
    });

    flushBulletList(lines.length);
    flushOrderedList(lines.length);

    if (blocks.length > 0) {
      renderedSegments.push(
        <div key={`seg-${segIdx}`} className="space-y-2">
          {blocks}
        </div>
      );
    }
  });

  return <div className="space-y-2">{renderedSegments}</div>;
}

export default function Doctor() {
  const { mode } = useAppMode();
  const { location } = useActiveLocation();
  const { isAuthenticated, token, updatePreferences } = useAuth();
  const { language: langCode, meta: langMeta, setLanguage: setGlobalLanguage, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const consumedQueryRef = useRef(false);

  const [initialStore] = useState<{ sessions: ChatSession[]; activeId: string }>(() => {
    const rawLoaded = loadSavedSessions(location.name, location.state, mode);
    // Deduplicate any leftover empty "New EO Research Thread" / blank sessions per mode
    const seenEmptyByMode: Record<'farmer' | 'scientist', boolean> = {
      farmer: false,
      scientist: false,
    };
    const loaded = rawLoaded.filter((s) => {
      const m = inferSessionMode(s);
      const hasUserMsg = s.messages.some((msg) => msg.sender === 'user');
      if (hasUserMsg) return true;
      if (seenEmptyByMode[m]) return false;
      seenEmptyByMode[m] = true;
      return true;
    });

    const hasCropHandoff = Boolean(searchParams.get('crop') || searchParams.get('q'));
    const matching = loaded.filter((s) => inferSessionMode(s) === mode);
    if (hasCropHandoff) {
      const existingEmpty = matching.find((s) => !s.messages.some((m) => m.sender === 'user'));
      if (existingEmpty) {
        return { sessions: loaded, activeId: existingEmpty.id };
      }
      const fresh = createNewSession(location.name, location.state, mode);
      return { sessions: [fresh, ...loaded], activeId: fresh.id };
    }
    if (matching.length === 0) {
      const fresh = createNewSession(location.name, location.state, mode);
      return { sessions: [fresh, ...loaded], activeId: fresh.id };
    }
    return { sessions: loaded, activeId: matching[0].id };
  });
  const [sessions, setSessions] = useState<ChatSession[]>(initialStore.sessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(initialStore.activeId);
  const activeSessionIdRef = useRef<string>(initialStore.activeId);
  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [promptsExpanded, setPromptsExpanded] = useState<boolean>(true);
  const [promptsTouchedFor, setPromptsTouchedFor] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const language = langMeta.backendName;
  const handleDoctorLanguageChange = (nextCode: LanguageCode) => {
    setGlobalLanguage(nextCode, true);
    if (isAuthenticated) {
      void updatePreferences({ preferred_language: nextCode });
    }
  };
  const [backendStatus, setBackendStatus] = useState<BackendHealthStatus>({
    reachable: false,
    geminiConfigured: false,
  });
  const [checkingHealth, setCheckingHealth] = useState(true);

  const [input, setInput] = useState(() => {
    const qParam = searchParams.get('q');
    if (qParam && qParam.trim()) return qParam.trim();
    const crop = searchParams.get('crop');
    if (!crop) return '';
    const locParam = searchParams.get('plot') || searchParams.get('loc') || location.name;
    if (mode === 'scientist') {
      return `Perform SAR-optical stress assessment (linear Dual-Pol RVI / GRD RVI4 proxy), FAO-56 Kc/ETc water balance, and technical pathology review for ${crop} near ${locParam}.`;
    }
    const localizedPrompt: Record<string, string> = {
      hi: `${locParam} के पास ${crop} की फ़सल के लिए कीट रोकथाम, रोग चेतावनी और सिंचाई सलाह दें।`,
      hinglish: `${locParam} ke paas ${crop} fasal ke liye keet roktham, rog chetavni aur sinchai salah dein.`,
      bi: `${locParam} के पास ${crop} की फ़सल के लिए रोग चेतावनी और सिंचाई सलाह दें। (Give pest & irrigation advice for ${crop} near ${locParam}.)`,
      mr: `${locParam} जवळील ${crop} पिकासाठी कीड नियंत्रण, रोग सूचना आणि पाणी व्यवस्थापन सल्ला द्या.`,
      pa: `${locParam} ਨੇੜੇ ${crop} ਫ਼ਸਲ ਲਈ ਕੀਟ ਰੋਕਥਾਮ, ਰੋਗ ਚੇਤਾਵਨੀ ਅਤੇ ਸਿੰਚਾਈ ਸਲਾਹ ਦਿਓ।`,
      ta: `${locParam} அருகே ${crop} பயிருக்கு பூச்சி தடுப்பு, நோய் எச்சரிக்கை மற்றும் பாசன ஆலோசனை வழங்கவும்.`,
      te: `${locParam} సమీపంలో ${crop} పంటకు పురుగుల నివారణ, తెగులు హెచ్చరిక మరియు నీటిపారుదల సలహా ఇవ్వండి.`,
      bn: `${locParam}-এর কাছে ${crop} ফসলের জন্য পোকামাকড় দমন, রোগ সতর্কতা ও সেচের পরামর্শ দিন।`,
      gu: `${locParam} પાસે ${crop} પાક માટે જીવાત નિયંત્રણ, રોગ ચેતવણી અને પિયત સલાહ આપો.`,
    };
    return (
      localizedPrompt[langCode] ??
      `Give pest prevention, disease warning, and irrigation advice for ${crop} near ${locParam}.`
    );
  });
  const [sending, setSending] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [slowWait, setSlowWait] = useState(false);
  useEffect(() => {
    if (!sending) return;
    const timer = window.setTimeout(() => setSlowWait(true), 8000);
    return () => {
      window.clearTimeout(timer);
      setSlowWait(false);
    };
  }, [sending]);
  const [extractingVideo, setExtractingVideo] = useState(false);
  const [mediaFrames, setMediaFrames] = useState<ExtractedFrame[]>([]);
  const [listening, setListening] = useState(false);
  // Default Auto Voice OFF in Scientist Mode (keep ON in Farmer Mode)
  const [voiceReplyOn, setVoiceReplyOn] = useState(() => mode !== 'scientist');
  const [speechRate, setSpeechRate] = useState<number>(0.92);
  const [loadingTtsMessageId, setLoadingTtsMessageId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const speechTokenRef = useRef<number>(0);
  const sendingRef = useRef<boolean>(false);

  // Strictly filter saved chats by active mode (legacy/Hinglish threads stay in Farmer Mode only)
  const modeSessions = useMemo(
    () => sessions.filter((s) => inferSessionMode(s) === mode),
    [sessions, mode]
  );

  const activeSession = useMemo<ChatSession>(() => {
    const found = modeSessions.find((s) => s.id === activeSessionId);
    if (found) return found;
    if (modeSessions.length > 0) return modeSessions[0];
    return {
      id: `session-default-${mode}`,
      title: mode === 'scientist' ? 'New EO Research Thread' : 'New Conversation',
      locationLabel: location.name,
      sessionMode: mode,
      createdAt: '',
      updatedAt: '',
      messages: [
        mode === 'scientist'
          ? {
              id: 'welcome',
              sender: 'ai',
              text: `EO Research Copilot initialized for **${location.name} (${location.state})**. Submit Sentinel-1/2 backscatter queries, FAO-56 ETc/VPD balance checks, or attach crop imagery for technical English pathology & spectral analysis.`,
              meta: `ISRO / FAO-56 Technical Mode • ${location.name}`,
              createdAt: '',
            }
          : {
              id: 'welcome',
              sender: 'ai',
              text: 'Welcome to ASTRAKRISH Multimodal Crop Doctor! Choose your Indian language, ask follow-up questions naturally, or upload a crop photo / short video (we automatically extract 3 clear frames).',
              meta: `Linked to ${location.name} (${location.state})`,
              createdAt: '',
            },
      ],
    };
  }, [modeSessions, activeSessionId, location.name, location.state, mode]);

  const messages = useMemo(() => {
    const raw = activeSession?.messages ?? [];
    if (mode !== 'farmer') return raw;
    const localizedWelcome = getFarmerUiPack(langCode).doctor.welcomeMessage;
    // Hide legacy Scientist-only technical messages inside Farmer Mode threads
    return raw
      .filter((m) => {
        if (m.sender === 'user') return true;
        return !(/FRAC Code|FAO-56 Water Balance|\$\$[\s\S]*?\$\$/i.test(m.text));
      })
      .map((m) => (m.id === 'welcome' && m.sender === 'ai' ? { ...m, text: localizedWelcome } : m));
  }, [activeSession, mode, langCode]);

  const mediaFramesRef = useRef<ExtractedFrame[]>([]);
  useEffect(() => {
    mediaFramesRef.current = mediaFrames;
  }, [mediaFrames]);

  const replaceMediaFrames = useCallback((nextFrames: ExtractedFrame[]) => {
    setMediaFrames((prev) => {
      prev.forEach((f) => {
        if (f.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(f.previewUrl);
        }
      });
      return nextFrames;
    });
  }, []);

  const selectedLangOption =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0];

  // Persist sessions to localStorage whenever they update
  useEffect(() => {
    persistSessionsSafe(sessions);
  }, [sessions]);

  // Sync saved chat sessions from SQLite/PostgreSQL when logged in (merge without overwriting unsynced local chats)
  useEffect(() => {
    if (!isAuthenticated || !token) return;
    let cancelled = false;
    void chatsApi
      .list(token)
      .then(({ sessions: remoteSessions }) => {
        if (cancelled || !Array.isArray(remoteSessions) || remoteSessions.length === 0) return;
        const mapped: ChatSession[] = remoteSessions.map((rs) => ({
          id: rs.id,
          title: rs.title,
          locationLabel: rs.location_name,
          sessionMode: rs.mode === 'scientist' ? 'scientist' : 'farmer',
          createdAt: rs.updated_at || new Date().toISOString(),
          updatedAt: rs.updated_at || new Date().toISOString(),
          messages: rs.messages.map((m) => ({
            id: m.id,
            sender: m.role === 'user' ? 'user' : 'ai',
            text: m.content,
            previews: m.thumbnails ?? undefined,
            meta: m.meta?.label ?? undefined,
            createdAt: m.created_at || rs.updated_at || new Date().toISOString(),
          })),
        }));
        setSessions((prev) => {
          const currentDraftId = activeSessionIdRef.current;
          const byId = new Map<string, ChatSession>();
          for (const remote of mapped) {
            byId.set(remote.id, remote);
          }
          for (const local of prev) {
            const hasUserContent = local.messages.some((m) => m.sender === 'user');
            const isCurrentActiveDraft = local.id === currentDraftId;
            if (!hasUserContent && !isCurrentActiveDraft) continue;
            const existing = byId.get(local.id);
            if (!existing || new Date(local.updatedAt).getTime() > new Date(existing.updatedAt).getTime()) {
              byId.set(local.id, local);
            }
          }
          const merged = Array.from(byId.values()).sort(
            (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          );
          // Preserve active session ID (especially newly created Scientist draft from Planner!)
          setActiveSessionId((curr) => {
            if (merged.some((s) => s.id === curr)) return curr;
            const sameMode = merged.find((s) => inferSessionMode(s) === mode);
            return sameMode ? sameMode.id : curr;
          });
          return merged;
        });
      })
      .catch(() => {
        // Keep localStorage sessions cleanly if offline
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, mode]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  // Clear ?crop=...&plot=... query params once consumed so revisiting/switching threads never duplicates
  useEffect(() => {
    if (consumedQueryRef.current) return;
    if (searchParams.get('crop') || searchParams.get('plot') || searchParams.get('loc') || searchParams.get('q')) {
      consumedQueryRef.current = true;
      navigate('/doctor', { replace: true });
    }
  }, [searchParams, navigate]);

  // Stop active audio / speech and revoke cached audio + media blob URLs on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      speechTokenRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
      mediaFramesRef.current.forEach((f) => {
        if (f.previewUrl.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl);
      });
    };
  }, []);

  // Check FastAPI backend health on mount
  useEffect(() => {
    let cancelled = false;
    void checkBackendHealth().then((status) => {
      if (cancelled) return;
      setBackendStatus(status);
      setCheckingHealth(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    speechTokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setLoadingTtsMessageId(null);
    setSpeakingMessageId(null);
  }, []);

  const playChunkedBrowserTts = useCallback(
    (msgId: string, text: string, token: number) => {
      if (!('speechSynthesis' in window)) {
        setLoadingTtsMessageId(null);
        setSpeakingMessageId(null);
        return;
      }
      const prepared = prepareTextForSpeech(text, langCode, mode);
      const chunks = splitIntoSpeechChunks(prepared, 140);
      if (chunks.length === 0) {
        setLoadingTtsMessageId(null);
        setSpeakingMessageId(null);
        return;
      }

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = selectedLangOption.locale.split('-')[0].toLowerCase();
      const matchingVoice =
        voices.find((v) => v.lang.toLowerCase() === selectedLangOption.locale.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ??
        null;

      window.speechSynthesis.cancel();
      setLoadingTtsMessageId(null);
      setSpeakingMessageId(msgId);

      const speakChunk = (index: number) => {
        if (speechTokenRef.current !== token) return;
        if (index >= chunks.length) {
          setSpeakingMessageId(null);
          return;
        }
        const utter = new SpeechSynthesisUtterance(chunks[index]);
        utter.lang = selectedLangOption.locale;
        if (matchingVoice) utter.voice = matchingVoice;
        utter.rate = speechRate;
        utter.onend = () => speakChunk(index + 1);
        utter.onerror = () => {
          if (speechTokenRef.current === token) {
            setSpeakingMessageId(null);
          }
        };
        window.speechSynthesis.speak(utter);
      };

      speakChunk(0);
    },
    [selectedLangOption.locale, langCode, mode, speechRate]
  );

  const speakMessage = useCallback(
    async (msgId: string, text: string, force = false) => {
      if (!voiceReplyOn && !force) return;
      if (force && (speakingMessageId === msgId || loadingTtsMessageId === msgId)) {
        stopSpeaking();
        return;
      }

      stopSpeaking();
      const token = speechTokenRef.current;
      const cacheKey = `${msgId}:${language}:${mode}`;
      const cachedUrl = audioCacheRef.current.get(cacheKey);

      const playAudioUrl = (url: string) => {
        if (speechTokenRef.current !== token) return;
        const audio = new Audio(url);
        audio.playbackRate = speechRate;
        audioRef.current = audio;
        audio.onended = () => {
          if (speechTokenRef.current === token) {
            setSpeakingMessageId(null);
            audioRef.current = null;
          }
        };
        audio.onerror = () => {
          if (speechTokenRef.current === token) {
            audioRef.current = null;
            playChunkedBrowserTts(msgId, text, token);
          }
        };
        setLoadingTtsMessageId(null);
        setSpeakingMessageId(msgId);
        void audio.play().catch(() => {
          if (speechTokenRef.current === token) {
            audioRef.current = null;
            playChunkedBrowserTts(msgId, text, token);
          }
        });
      };

      if (cachedUrl) {
        playAudioUrl(cachedUrl);
        return;
      }

      setLoadingTtsMessageId(msgId);
      try {
        const cleanSpeechText = prepareTextForSpeech(stripMarkdownForSpeech(text), langCode, mode);
        const audioUrl = await fetchTtsAudioUrl(
          cleanSpeechText,
          mode === 'scientist' ? 'English' : language
        );
        if (speechTokenRef.current !== token) {
          URL.revokeObjectURL(audioUrl);
          return;
        }
        audioCacheRef.current.set(cacheKey, audioUrl);
        playAudioUrl(audioUrl);
      } catch {
        if (speechTokenRef.current === token) {
          playChunkedBrowserTts(msgId, text, token);
        }
      }
    },
    [
      voiceReplyOn,
      speakingMessageId,
      loadingTtsMessageId,
      stopSpeaking,
      language,
      langCode,
      mode,
      speechRate,
      playChunkedBrowserTts,
    ]
  );

  const handleNewChat = () => {
    stopSpeaking();
    const fresh = createNewSession(location.name, location.state, mode);
    activeSessionIdRef.current = fresh.id;
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setInput('');
    replaceMediaFrames([]);
    setMobileDrawerOpen(false);
  };

  const handleSelectSession = (id: string) => {
    stopSpeaking();
    activeSessionIdRef.current = id;
    setActiveSessionId(id);
    replaceMediaFrames([]);
    setMobileDrawerOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    stopSpeaking();
    if (isAuthenticated && token) {
      void chatsApi.remove(token, id).catch(() => undefined);
    }
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      const remainingForMode = remaining.filter((s) => (s.sessionMode ?? 'farmer') === mode);
      if (remainingForMode.length === 0) {
        const fresh = createNewSession(location.name, location.state, mode);
        setActiveSessionId(fresh.id);
        return [fresh, ...remaining];
      }
      if (activeSessionId === id) {
        setActiveSessionId(remainingForMode[0].id);
      }
      return remaining;
    });
  };

  const handleClearAllSessions = () => {
    stopSpeaking();
    if (isAuthenticated && token) {
      modeSessions.forEach((s) => {
        void chatsApi.remove(token, s.id).catch(() => undefined);
      });
    }
    const fresh = createNewSession(location.name, location.state, mode);
    setSessions((prev) => [fresh, ...prev.filter((s) => (s.sessionMode ?? 'farmer') !== mode)]);
    setActiveSessionId(fresh.id);
    setMobileDrawerOpen(false);
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { blob, previewUrl } = await compressImageForUpload(file, 1024, 0.7);
      replaceMediaFrames([
        {
          id: `photo-${Date.now()}`,
          blob,
          previewUrl,
          label: `Photo: ${file.name}`,
        },
      ]);
    } catch {
      const previewUrl = URL.createObjectURL(file);
      replaceMediaFrames([
        {
          id: `photo-${Date.now()}`,
          blob: file,
          previewUrl,
          label: `Photo: ${file.name}`,
        },
      ]);
    } finally {
      e.target.value = '';
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractingVideo(true);
    try {
      const frames = await extractVideoFrames(file, 3);
      replaceMediaFrames(frames);
    } catch {
      alert(
        'Could not extract frames from this video. Please try a short MP4/WebM clip or upload a photo.'
      );
    } finally {
      setExtractingVideo(false);
      e.target.value = '';
    }
  };

  const clearMedia = () => {
    replaceMediaFrames([]);
  };

  const sendQuery = useCallback(
    async (customText?: string) => {
      const text = (customText ?? input).trim();
      const useAttachments = customText === undefined ? [...mediaFrames] : [];
      if ((!text && useAttachments.length === 0) || sendingRef.current || sending || !activeSession) {
        return;
      }
      sendingRef.current = true;

      const isEphemeral = activeSession.id.startsWith('session-default-');
      const targetSessionId = isEphemeral
        ? `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : activeSessionIdRef.current &&
            sessions.some((s) => s.id === activeSessionIdRef.current && inferSessionMode(s) === mode)
          ? activeSessionIdRef.current
          : activeSession.id;
      activeSessionIdRef.current = targetSessionId;

      // Build multi-turn history from previous turns (excluding synthetic welcome message)
      const historyTurns: HistoryTurn[] = activeSession.messages
        .filter((m) => m.id !== 'welcome' && m.text.trim().length > 0)
        .slice(-8)
        .map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          text: m.text,
        }));

      // Compress uploaded previews so localStorage never hits quota
      let compressedPreviews: string[] | undefined;
      if (useAttachments.length > 0) {
        try {
          compressedPreviews = await Promise.all(
            useAttachments.slice(0, 3).map((m) => compressImageToThumbnail(m.blob, 240, 0.6))
          );
        } catch {
          compressedPreviews = undefined;
        }
      }

      const nowIso = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: text || `Analyze ${useAttachments.length} attached crop image/video frame(s).`,
        previews: compressedPreviews,
        createdAt: nowIso,
      };

      setSessions((prev) => {
        if (!prev.some((s) => s.id === targetSessionId)) {
          const fresh: ChatSession = {
            id: targetSessionId,
            title: autoTitleFromPrompt(userMsg.text, mode, location.name),
            locationLabel: location.name,
            sessionMode: mode,
            createdAt: nowIso,
            updatedAt: nowIso,
            messages: [
              ...activeSession.messages.map((m) =>
                m.createdAt ? m : { ...m, createdAt: nowIso }
              ),
              userMsg,
            ],
          };
          return [fresh, ...prev];
        }
        return prev.map((s) => {
          if (s.id !== targetSessionId) return s;
          const isFirstUserMsg = !s.messages.some((m) => m.sender === 'user');
          return {
            ...s,
            sessionMode: s.sessionMode ?? mode,
            title: isFirstUserMsg
              ? autoTitleFromPrompt(userMsg.text, mode, location.name)
              : s.title,
            locationLabel: location.name,
            updatedAt: nowIso,
            messages: [...s.messages, userMsg],
          };
        });
      });
      if (isEphemeral) {
        setActiveSessionId(targetSessionId);
      }

      if (customText === undefined) {
        setInput('');
        replaceMediaFrames([]);
      }
      setLastFailedPrompt(null);
      setSending(true);

      const result = await askCropDoctor({
        message: text,
        language: mode === 'scientist' ? 'English' : language,
        mode,
        location,
        mediaBlobs: useAttachments.map((m) => m.blob),
        history: historyTurns,
      });

      if (result.isError) {
        setLastFailedPrompt(text);
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        sender: 'ai',
        text: result.reply,
        meta: `${result.source} • ${result.modelLabel} • Confidence: ${result.confidence}${
          result.imagesAnalyzed > 0 ? ` • ${result.imagesAnalyzed} frame(s)` : ''
        }`,
        createdAt: new Date().toISOString(),
      };

      setSessions((prev) => {
        const nextSessions = prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                updatedAt: aiMsg.createdAt,
                messages: [...s.messages, aiMsg],
              }
            : s
        );

        // Sync completed turn to SQLite backend when logged in
        if (isAuthenticated && token) {
          const updatedSession = nextSessions.find((s) => s.id === targetSessionId);
          if (updatedSession) {
            void chatsApi
              .upsert(token, {
                id: updatedSession.id,
                title: updatedSession.title,
                location_name: updatedSession.locationLabel,
                language: mode === 'scientist' ? 'English' : language,
                mode,
                updated_at: updatedSession.updatedAt,
                messages: updatedSession.messages
                  .filter((m) => m.id !== 'welcome')
                  .map((m) => ({
                    id: m.id,
                    role: m.sender === 'user' ? 'user' : 'assistant',
                    content: m.text,
                    thumbnails: m.previews ?? null,
                    meta: m.meta ? { label: m.meta } : null,
                    created_at: m.createdAt,
                  })),
              })
              .catch(() => undefined);
          }
        }
        return nextSessions;
      });
      sendingRef.current = false;
      setSending(false);
      void speakMessage(aiMsg.id, aiMsg.text, false);
    },
    [
      input,
      mediaFrames,
      sending,
      activeSession,
      location,
      language,
      mode,
      speakMessage,
      isAuthenticated,
      token,
      replaceMediaFrames,
      sessions,
    ]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuery();
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(stripMarkdownForSpeech(text));
      setCopiedMessageId(msgId);
      window.setTimeout(() => {
        setCopiedMessageId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleWhatsAppShare = (text: string) => {
    const cleanText =
      `ASTRAKRISH Crop Doctor (${location.name}):\n\n` + stripMarkdownForSpeech(text);
    const url = `https://wa.me/?text=${encodeURIComponent(cleanText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const toggleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice input works best in Google Chrome or Microsoft Edge.');
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = selectedLangOption.locale;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        void sendQuery(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    setListening(true);
    recognition.start();
  };

  const isLiveGemini = backendStatus.reachable && backendStatus.geminiConfigured;
  const hasUserMessages = messages.some((m) => m.sender === 'user');
  const scientistPrompts = [
    `Analyze C-Band SAR VV/VH linear backscatter & Dual-Pol RVI (Mandal et al., 2020) near ${location.name}`,
    `Compute FAO-56 ETc, Tetens VPD & 8-day net irrigation deficit for ${location.name}`,
    `Compare Sentinel-2 Red-Edge (NDVI/EVI/NDRE) vs SWIR NDMI for early water-stress detection`,
    `Explain soil moisture inversion from Sentinel-1 / EOS-04 C-Band sigma0 & dielectric constant`,
  ];
  const quickPrompts =
    mode === 'scientist'
      ? scientistPrompts
      : [t('farmerChip1'), t('farmerChip2'), t('farmerChip3'), t('farmerChip4')];
  const farmerDocUi = getFarmerMapDoctorPack(langCode).doctor;
  const effectivePromptsExpanded =
    promptsTouchedFor === activeSessionId ? promptsExpanded : !hasUserMessages;

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#E2E8F0] p-3 dark:border-[#1E293B]">
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534]"
        >
          <Plus className="h-4 w-4" />
          <span>{t('newChatBtn')}</span>
        </button>
      </div>

      <div className="flex items-center justify-between px-3 pt-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
        <span>
          {mode === 'scientist' ? 'EO Research Threads' : farmerDocUi.savedChatsLabel} ({modeSessions.length})
        </span>
        {modeSessions.length > 0 && (
          <button
            type="button"
            onClick={handleClearAllSessions}
            className="text-[#475569] transition hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:text-[#F87171]"
          >
            {t('clearAllBtn')}
          </button>
        )}
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {modeSessions.map((session) => {
          const isActive = session.id === activeSession?.id;
          const displayTitle =
            mode === 'farmer' && session.title === 'New Conversation'
              ? farmerDocUi.newConversationTitle
              : session.title;
          return (
            <div
              key={session.id}
              className={`group flex items-start gap-2 rounded-xl border p-2.5 transition ${
                isActive
                  ? 'border-[#15803D]/35 bg-[#F0FDF4] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50'
                  : 'border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC] dark:hover:border-[#1E293B] dark:hover:bg-[#0B1120]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectSession(session.id)}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center gap-1.5">
                  <MessageSquare
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-[#15803D]' : 'text-[#64748B]'
                    }`}
                  />
                  <p className="truncate text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{displayTitle}</p>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#475569] dark:text-[#94A3B8]">
                  <span className="truncate">{session.locationLabel}</span>
                  <span className="shrink-0">{formatSessionTime(session.updatedAt)}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteSession(session.id);
                }}
                title={t('deleteChat')}
                aria-label={t('deleteChat')}
                className="rounded-lg p-1 text-[#94A3B8] opacity-70 transition hover:bg-[#FEF2F2] hover:text-[#DC2626] group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[1500] flex h-[100dvh] flex-col overflow-hidden bg-[#F8FAFC] p-3 sm:p-4 dark:bg-[#0B1120]'
          : 'mx-auto max-w-7xl px-4 py-5'
      }
    >
      {/* Main Split Workspace: Collapsible Sidebar + Chat Panel */}
      <div className={`flex gap-4 ${isFullscreen ? 'min-h-0 flex-1 overflow-hidden' : ''}`}>
        {/* Desktop Sidebar */}
        {sidebarOpen && (
          <aside
            className={`hidden w-72 shrink-0 flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm lg:flex dark:border-[#1E293B] dark:bg-[#111827] ${
              isFullscreen ? 'h-full min-h-0' : 'h-[calc(100vh-140px)] min-h-[600px]'
            }`}
          >
            {renderSidebarContent()}
          </aside>
        )}

        {/* Mobile Drawer (z-[1600] stays above Full Screen z-[1500]) */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-[1600] flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#E2E8F0] bg-[#FFFFFF] shadow-xl dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-3 py-2.5 dark:border-[#1E293B]">
                <span className="text-xs font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">{t('savedChatsLabel')}</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-lg p-1 text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">{renderSidebarContent()}</div>
            </aside>
          </div>
        )}

        {/* Main Right Chat Column */}
        <div
          className={`flex min-w-0 flex-1 flex-col gap-3 ${
            isFullscreen ? 'min-h-0 overflow-hidden' : ''
          }`}
        >
          {/* Header & Controls */}
          <div className="shrink-0 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-start gap-3">
              {/* Sidebar Toggles */}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:bg-[#E2E8F0]/60 lg:hidden dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]"
                title="Open chat history"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:bg-[#E2E8F0]/60 lg:inline-flex dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]"
                title={sidebarOpen ? 'Hide chat history' : 'Show chat history'}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                    {mode === 'scientist'
                      ? 'EO Research Copilot (ISRO / FAO-56 Technical Mode)'
                      : t('doctorTitle')}
                  </h1>
                  {checkingHealth ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
                      <Loader2 className="h-3 w-3 animate-spin" />{' '}
                      {mode === 'scientist' ? 'Waking up server…' : farmerDocUi.wakingServer}
                    </span>
                  ) : isLiveGemini ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#15803D]/30 bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]">
                      <CheckCircle2 className="h-3 w-3" />{' '}
                      {mode === 'scientist'
                        ? `Live Gemini (${backendStatus.model})`
                        : farmerDocUi.liveGeminiLabel}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/35 bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/60 dark:text-[#FCD34D]">
                      <AlertCircle className="h-3 w-3" />{' '}
                      {mode === 'scientist' ? 'Local Demo Mode' : farmerDocUi.localDemoLabel}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {mode === 'scientist'
                    ? 'Crisp technical English • Sentinel-1/2 linear SAR physics, FAO-56 ETc/VPD balance & pathology citations.'
                    : t('doctorSubtitle')}
                </p>
              </div>
            </div>

            {/* Language + Voice Controls (Navbar already displays locked Technical English in Scientist Mode) */}
            <div className="flex flex-wrap items-center gap-2">
              {speakingMessageId && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#B91C1C] transition hover:bg-[#FEE2E2]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>{t('stopSpeakingBtn')}</span>
                </button>
              )}

              {mode !== 'scientist' && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs dark:border-[#334155] dark:bg-[#0B1120]">
                  <Languages className="h-3.5 w-3.5 text-[#0F2A4A] dark:text-[#38BDF8]" />
                  <select
                    value={langCode}
                    onChange={(e) => handleDoctorLanguageChange(e.target.value as LanguageCode)}
                    aria-label="Select Response Language"
                    className="bg-transparent font-bold text-[#0F172A] focus:outline-none dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                  >
                    {LANGUAGE_LIST.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.nativeLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (voiceReplyOn) stopSpeaking();
                  setVoiceReplyOn((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  voiceReplyOn
                    ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                }`}
              >
                {voiceReplyOn ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>
                  {voiceReplyOn
                    ? mode === 'scientist'
                      ? t('autoVoiceOn')
                      : farmerDocUi.autoVoiceOn
                    : mode === 'scientist'
                      ? t('autoVoiceOff')
                      : farmerDocUi.autoVoiceOff}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSpeechRate((r) => (r <= 0.86 ? 0.92 : r <= 0.95 ? 1.0 : 0.85))}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-[11px] font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]"
                title={getFarmerUiPack(langCode).doctor.speedTooltip}
              >
                {speechRate.toFixed(2).replace(/\.00$/, '.0')}×
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
                title={isFullscreen ? 'Exit Full-Screen (Esc)' : 'Expand Full-Screen Chat'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {mode === 'scientist' ? t('exitFullBtn') : farmerDocUi.exitFullBtn}
                    </span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {mode === 'scientist' ? t('fullScreenBtn') : farmerDocUi.fullScreenBtn}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Synced Location Weather Context Bar */}
          <div className="shrink-0 flex flex-wrap items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2 text-xs text-[#475569] shadow-sm dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#94A3B8]">
            <span className="inline-flex items-center gap-1 font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
              <MapPin className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]" />
              {mode === 'scientist' ? 'Active Map AOI:' : getFarmerUiPack(langCode).doctor.activeAoiLabel}
            </span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {location.name} (
              {mode === 'farmer' && location.state === 'All India'
                ? getFarmerMapDoctorPack(langCode).map.allIndiaLabel
                : location.state}
              )
            </span>
            {activeSession.locationLabel &&
              activeSession.locationLabel.trim().toLowerCase() !== location.name.trim().toLowerCase() &&
              messages.some((msg) => msg.sender === 'user') && (
                <span className="rounded-full border border-[#D97706]/35 bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
                  {mode === 'scientist' ? 'Thread Plot:' : getFarmerUiPack(langCode).doctor.threadPlotLabel}{' '}
                  {activeSession.locationLabel}
                </span>
              )}
            {location.temperatureC !== undefined && (
              <span>
                • {mode === 'scientist' ? 'Temp' : farmerDocUi.tempLabel}: <b className="text-[#0F172A] dark:text-[#F1F5F9]">{location.temperatureC}°C</b>
              </span>
            )}
            {location.rainProb48h !== undefined && (
              <span>
                • {mode === 'scientist' ? '48h Rain' : farmerDocUi.rain48hLabel}: <b className="text-[#0284C7] dark:text-[#38BDF8]">{location.rainProb48h}%</b>
              </span>
            )}
            {location.smi !== undefined && (
              <span>
                • SMI: <b className="text-[#15803D] dark:text-[#22C55E]">{location.smi}%</b>
              </span>
            )}
            {location.deficit8dMm !== undefined && (
              <span>
                • {mode === 'scientist' ? 'Deficit' : farmerDocUi.deficitLabel}: <b className="text-[#D97706] dark:text-[#FBBF24]">{location.deficit8dMm} mm</b>
              </span>
            )}
            <span className="ml-auto rounded-md bg-[#0F2A4A]/6 px-2 py-0.5 text-[11px] font-bold text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
              {mode === 'farmer' ? farmerDocUi.modeBadge : 'Scientist Mode'}
            </span>
          </div>

          {/* Chat Thread & Composer */}
          <div
            className={`flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm dark:border-[#1E293B] dark:bg-[#111827] ${
              isFullscreen ? 'min-h-0 flex-1' : 'h-[65vh] min-h-[58vh]'
            }`}
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[#F8FAFC] p-4 dark:bg-[#0B1120]">
              {messages.map((m) => {
                const isThisLoadingTts = loadingTtsMessageId === m.id;
                const isThisSpeaking = speakingMessageId === m.id;
                const isCopied = copiedMessageId === m.id;

                return (
                  <div
                    key={m.id}
                    className={`flex items-start gap-2.5 ${
                      m.sender === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {m.sender === 'ai' && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803D]/12 text-[#15803D] dark:bg-[#22C55E]/20 dark:text-[#86EFAC]">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        m.sender === 'user'
                          ? 'bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#0B1120]'
                          : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A] dark:border-[#1E293B] dark:bg-[#111827] dark:text-[#E2E8F0]'
                      }`}
                    >
                      {m.previews && m.previews.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {m.previews.map((url, idx) => (
                            <img
                              key={`${m.id}-img-${idx}`}
                              src={url}
                              alt={`Attached crop frame ${idx + 1}`}
                              className="h-20 w-24 rounded-lg border border-white/30 object-cover"
                            />
                          ))}
                        </div>
                      )}

                      {m.sender === 'ai' ? (
                        <AssistantMessageBody text={m.text} />
                      ) : (
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      )}

                      {m.sender === 'ai' && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
                          <p className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                            {mode === 'farmer' && m.meta?.startsWith('Linked to ')
                              ? `${farmerDocUi.linkedPrefix} ${m.meta.slice('Linked to '.length)}`
                              : m.meta}
                          </p>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void speakMessage(m.id, m.text, true)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                                isThisSpeaking
                                  ? 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#B91C1C] dark:border-[#EF4444]/40 dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]'
                                  : isThisLoadingTts
                                    ? 'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]'
                                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]'
                              }`}
                              title={
                                isThisSpeaking
                                  ? 'Stop speaking'
                                  : isThisLoadingTts
                                    ? 'Loading neural audio…'
                                    : 'Listen to answer'
                              }
                            >
                              {isThisLoadingTts ? (
                                <>
                                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                  {t('loadingAudio')}
                                </>
                              ) : isThisSpeaking ? (
                                <>
                                  <Square className="h-2.5 w-2.5 fill-current" />
                                  {t('stopAudio')}
                                </>
                              ) : (
                                <>
                                  <Play className="h-2.5 w-2.5 fill-current" />
                                  {t('listenBtn')}
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(m.id, m.text)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[10px] font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B]"
                              title="Copy diagnosis"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-2.5 w-2.5 text-[#15803D]" />
                                  {mode === 'scientist' ? t('copiedBtn') : farmerDocUi.copiedBtn}
                                </>
                              ) : (
                                <>
                                  <Copy className="h-2.5 w-2.5" />
                                  {mode === 'scientist' ? t('copyBtn') : farmerDocUi.copyBtn}
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleWhatsAppShare(m.text)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#15803D]/25 bg-[#F0FDF4] px-2 py-1 text-[10px] font-bold text-[#15803D] transition hover:bg-[#DCFCE7] dark:border-[#22C55E]/35 dark:bg-[#052E16]/50 dark:text-[#86EFAC] dark:hover:bg-[#052E16]"
                              title="Share on WhatsApp"
                            >
                              <Share2 className="h-2.5 w-2.5" />
                              {t('whatsappBtn')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {m.sender === 'user' && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F2A4A]/10 text-[#0F2A4A] dark:bg-[#38BDF8]/20 dark:text-[#38BDF8]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F2A4A] dark:text-[#38BDF8]">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#15803D] dark:text-[#22C55E]" />
                  <span>
                    {slowWait
                      ? mode === 'scientist'
                        ? 'AI server is taking longer (cold start / rate limit) — auto-timeout guard at 35s…'
                        : getFarmerUiPack(langCode).doctor.slowWaitNotice
                      : `${t('analyzingLabel')} (${language})`}
                  </span>
                </div>
              )}
              {!sending && lastFailedPrompt && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D97706]/35 bg-[#FFFBEB] px-3 py-2 text-xs dark:border-[#F59E0B]/40 dark:bg-[#451A03]/40">
                  <span className="font-semibold text-[#B45309] dark:text-[#FCD34D]">
                    {mode === 'scientist'
                      ? 'Request stalled or timed out.'
                      : getFarmerUiPack(langCode).doctor.timeoutMsg}
                  </span>
                  <button
                    type="button"
                    onClick={() => void sendQuery(lastFailedPrompt)}
                    className="rounded-lg bg-[#D97706] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#B45309] dark:bg-[#F59E0B] dark:text-[#0B1120]"
                  >
                    {mode === 'scientist' ? 'Retry' : getFarmerUiPack(langCode).doctor.retryBtn}
                  </button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Pending Media Previews */}
            {(extractingVideo || mediaFrames.length > 0) && (
              <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] bg-[#F0FDF4] px-4 py-2 dark:border-[#1E293B] dark:bg-[#052E16]/45">
                {extractingVideo ? (
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-[#15803D] dark:text-[#86EFAC]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'scientist'
                      ? 'Extracting 3 clear frames from your video…'
                      : farmerDocUi.extractingFrames}
                  </div>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] dark:text-[#86EFAC]">
                      <Sparkles className="h-3.5 w-3.5" />
                      {mode === 'scientist'
                        ? `${mediaFrames.length} attachment${mediaFrames.length > 1 ? 's' : ''} ready:`
                        : `${farmerDocUi.attachmentsReady}: ${mediaFrames.length}`}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {mediaFrames.map((frame) => (
                        <img
                          key={frame.id}
                          src={frame.previewUrl}
                          alt={frame.label}
                          title={frame.label}
                          className="h-12 w-14 rounded-lg border border-[#15803D]/40 object-cover shadow-sm"
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={clearMedia}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-bold text-[#475569] hover:text-[#DC2626] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1] dark:hover:text-[#F87171]"
                    >
                      <X className="h-3.5 w-3.5" /> {mode === 'scientist' ? t('clear') : farmerDocUi.clearBtn}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Mode-Aware Collapsible Quick-Prompt Chips */}
            <div className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-1.5 dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  {mode === 'scientist'
                    ? 'Technical Earth Observation Prompts'
                    : farmerDocUi.quickPromptsLabel}
                </span>
                {hasUserMessages && (
                  <button
                    type="button"
                    onClick={() => {
                      setPromptsTouchedFor(activeSessionId);
                      setPromptsExpanded(!effectivePromptsExpanded);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
                  >
                    {effectivePromptsExpanded ? (
                      <>
                        {mode === 'scientist' ? t('hideBtn') : farmerDocUi.hideBtn} <ChevronDown className="h-3 w-3" />
                      </>
                    ) : (
                      <>
                        {mode === 'scientist' ? t('showBtn') : farmerDocUi.showBtn} ({quickPrompts.length}) <ChevronUp className="h-3 w-3" />
                      </>
                    )}
                  </button>
                )}
              </div>
              {effectivePromptsExpanded && (
                <div className="mt-1.5 flex flex-wrap gap-1.5 pb-1">
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendQuery(q)}
                      className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[11px] font-medium text-[#0F172A] transition hover:border-[#15803D] hover:bg-[#F0FDF4] hover:text-[#15803D] disabled:opacity-50 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0] dark:hover:border-[#22C55E] dark:hover:text-[#22C55E]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Multimodal Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] bg-[#FFFFFF] p-3 dark:border-[#1E293B] dark:bg-[#111827]"
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e)}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => void handleVideoUpload(e)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                title="Upload a crop leaf photo"
              >
                <ImagePlus className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]" />
                <span className="hidden sm:inline">
                  {mode === 'scientist' ? t('photoBtn') : farmerDocUi.photoBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
                title="Upload a short crop video (extracts 3 frames)"
              >
                <Video className="h-4 w-4 text-[#0F2A4A] dark:text-[#38BDF8]" />
                <span className="hidden sm:inline">
                  {mode === 'scientist' ? t('videoBtn') : farmerDocUi.videoBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                  listening
                    ? 'animate-pulse border-[#DC2626] bg-[#DC2626] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8] dark:hover:bg-[#1E293B]'
                }`}
                title={`Speak in ${language} (${selectedLangOption.locale})`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === 'scientist'
                    ? 'Query SAR backscatter, FAO-56 ETc/VPD deficit, Sentinel-2 indices, or attach imagery…'
                    : t('doctorPlaceholder')
                }
                className="min-w-[180px] flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
              />

              <button
                type="submit"
                disabled={sending || extractingVideo}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-sm font-bold text-white transition hover:bg-[#166534] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{mode === 'scientist' ? t('sendBtn') : farmerDocUi.sendBtn}</span>
              </button>
            </form>
            {mode === 'farmer' && (
              <p className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-center text-[10px] font-medium text-[#64748B] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#94A3B8]">
                {farmerDocUi.footerDisclaimer}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
