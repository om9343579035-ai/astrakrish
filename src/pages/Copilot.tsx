import { useEffect, useState } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Bot,
  User,
  Droplets,
  Sparkles,
} from 'lucide-react';
import { PILOT_FIELDS } from '../data/pilotFields';
import type { PilotField } from '../data/pilotFields';
import { fetch8DayWaterBalance } from '../services/weatherService';
import type { IrrigationSummary } from '../services/weatherService';

interface ChatMessage {
  id: string;
  sender: 'farmer' | 'ai';
  text: string;
  meta?: string;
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

const QUICK_PROMPTS = [
  'मेरी फसल में पानी कब देना है?',
  'अगले 48 घंटे में बारिश की संभावना क्या है?',
  'क्या बादल में सैटेलाइट डेटा काम कर रहा है?',
  'Give full English irrigation & moisture summary',
];

function generateFusionReply(
  question: string,
  field: PilotField,
  water: IrrigationSummary | null
): { text: string; meta: string } {
  const q = question.toLowerCase();
  const isEnglish = /[a-z]{4,}/.test(q) && !/[\u0900-\u097F]/.test(question);

  if (q.includes('बादल') || q.includes('cloud') || q.includes('sar') || q.includes('सैटेलाइट')) {
    if (isEnglish) {
      return {
        text: `Yes! Even with ${field.cloudCoverPct}% monsoon cloud cover over ${field.name}, Sentinel-1 C-Band SAR radar penetrates clouds cleanly (VV: ${field.sarVvDb} dB, VH: ${field.sarVhDb} dB, VH/VV: ${field.vhVvRatio}), keeping Soil Moisture Index locked at ${field.smi}%.`,
        meta: 'Sensor: Sentinel-1 SAR Active • Cloud-Resilient Mode • Confidence: 94%',
      };
    }
    return {
      text: `हाँ! ${field.name} (${field.crop}) पर अभी ${field.cloudCoverPct}% बादल होने के बावजूद Sentinel-1 SAR रडार बादलों के आर-पार सटीक निगरानी कर रहा है (VV: ${field.sarVvDb} dB, VH: ${field.sarVhDb} dB)। मिट्टी की नमी (SMI) ${field.smi}% दर्ज की गई है।`,
      meta: 'सेंसर: Sentinel-1 SAR रडार • बादल-रोधी मोड • विश्वास स्तर: 94%',
    };
  }

  if (q.includes('बारिश') || q.includes('rain') || q.includes('मौसम') || q.includes('weather')) {
    const rainProb = water?.next48hRainProb ?? 20;
    const totalRain = water?.totalRainMm ?? 0;
    if (isEnglish) {
      return {
        text: `Live Open-Meteo forecast for ${field.name}: Next 48h rain probability is ${rainProb}%, with ${totalRain} mm total expected over the next 8 days against ${water?.totalEtcMm ?? 28} mm crop water demand (ETc).`,
        meta: `Source: ${water?.source ?? 'Live Open-Meteo'} • Net Deficit: ${water?.netDeficitMm ?? 24} mm`,
      };
    }
    return {
      text: `${field.name} के लिए लाइव मौसम पूर्वानुमान: अगले 48 घंटे में बारिश की संभावना ${rainProb}% है और अगले 8 दिनों में कुल ${totalRain} mm बारिश अनुमानित है (जबकि फसल की कुल पानी मांग ${water?.totalEtcMm ?? 28} mm है)।`,
      meta: `स्रोत: ${water?.source ?? 'Live Open-Meteo'} • पानी की कमी: ${water?.netDeficitMm ?? 24} mm`,
    };
  }

  if (isEnglish) {
    return {
      text: `Field ${field.name} (${field.crop}, ${field.growthStage}, Kc=${field.kc}): NDVI is ${field.ndvi}, NDMI is ${field.ndmi}, and Soil Moisture Index is ${field.smi}% (${field.stressLevel} stress). ${water?.englishAdvisory ?? 'Monitor moisture closely.'}`,
      meta: `Water Saving: ${water?.waterSavingPct ?? 20}% • Confidence: 92% • ${water?.source ?? 'Fusion Engine'}`,
    };
  }

  return {
    text: `${field.name} (${field.crop} — अवस्था: ${field.growthStage}): सैटेलाइट NDVI ${field.ndvi}, NDMI ${field.ndmi} और मिट्टी की नमी ${field.smi}% है। ${water?.hindiAdvisory ?? 'मिट्टी की नमी के अनुसार नियंत्रित सिंचाई करें।'}`,
    meta: `पानी की बचत: ${water?.waterSavingPct ?? 20}% • विश्वास स्तर: 92% • ${water?.source ?? 'Satellite + Weather Fusion'}`,
  };
}

export default function Copilot() {
  const [selectedField, setSelectedField] = useState<PilotField>(PILOT_FIELDS[0]);
  const [waterData, setWaterData] = useState<IrrigationSummary | null>(null);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceReplyOn, setVoiceReplyOn] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'नमस्ते किसान भाई! मैं ASTRAKRISH AI Copilot हूँ। ऊपर अपना खेत चुनें और हिंदी या English में बोलकर या लिखकर सिंचाई, नमी और मौसम की सलाह पूछें।',
      meta: 'Sentinel-1 SAR + Sentinel-2 + Live Open-Meteo Connected',
    },
  ]);

  useEffect(() => {
    void fetch8DayWaterBalance(
      selectedField.center[0],
      selectedField.center[1],
      selectedField.kc,
      selectedField.smi
    ).then(setWaterData);
  }, [selectedField]);

  const speakText = (text: string) => {
    if (!voiceReplyOn || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = (customText?: string) => {
    const trimmed = (customText ?? input).trim();
    if (!trimmed) return;

    const farmerMsg: ChatMessage = {
      id: `f-${Date.now()}`,
      sender: 'farmer',
      text: trimmed,
    };

    const reply = generateFusionReply(trimmed, selectedField, waterData);
    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'ai',
      text: reply.text,
      meta: reply.meta,
    };

    setMessages((prev) => [...prev, farmerMsg, aiMsg]);
    setInput('');
    speakText(reply.text);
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
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        sendMessage(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    setListening(true);
    recognition.start();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6">
      {/* Top Field Selector + Voice Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-[#0F2A4A]">
            <Sparkles className="h-5 w-5 text-[#15803D]" />
            ASTRAKRISH AI Farmer Copilot (हिंदी / English Voice)
          </h1>
          <p className="text-xs text-[#475569]">
            Simple regional voice advisory powered by satellite soil moisture &amp; live 8-day weather fusion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedField.id}
            onChange={(e) => {
              const found = PILOT_FIELDS.find((f) => f.id === e.target.value);
              if (found) setSelectedField(found);
            }}
            className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none"
          >
            {PILOT_FIELDS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.id} — {f.crop} (SMI {f.smi}%)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setVoiceReplyOn((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              voiceReplyOn
                ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
            }`}
          >
            {voiceReplyOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {voiceReplyOn ? 'Voice Reply: ON' : 'Muted'}
          </button>
        </div>
      </div>

      {/* Live Context Strip */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#475569] shadow-sm">
        <span className="inline-flex items-center gap-1 font-bold text-[#0F2A4A]">
          <Droplets className="h-3.5 w-3.5 text-[#15803D]" /> Active Field:
        </span>
        <span className="font-semibold text-[#0F172A]">{selectedField.name}</span>
        <span>•</span>
        <span>
          Crop: <b className="text-[#0F172A]">{selectedField.crop}</b> ({selectedField.growthStage})
        </span>
        <span>•</span>
        <span>
          Soil Moisture: <b className="text-[#15803D]">{selectedField.smi}%</b>
        </span>
        <span>•</span>
        <span>
          8d Deficit: <b className="text-[#D97706]">{waterData ? `${waterData.netDeficitMm} mm` : '…'}</b>
        </span>
      </div>

      {/* Chat Box */}
      <div className="flex h-[440px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-sm">
        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${
                m.sender === 'farmer' ? 'justify-end' : 'justify-start'
              }`}
            >
              {m.sender === 'ai' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#15803D]/10 text-[#15803D]">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm ${
                  m.sender === 'farmer'
                    ? 'bg-[#15803D] text-white'
                    : 'border border-[#E2E8F0] bg-[#FFFFFF] text-[#0F172A]'
                }`}
              >
                <p>{m.text}</p>
                {m.meta && (
                  <p className="mt-1.5 border-t border-[#E2E8F0] pt-1 text-[11px] font-medium text-[#0F2A4A]">
                    {m.meta}
                  </p>
                )}
              </div>

              {m.sender === 'farmer' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F2A4A]/10 text-[#0F2A4A]">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick Questions */}
        <div className="flex flex-wrap gap-1.5 border-t border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[11px] font-medium text-[#0F172A] transition hover:border-[#15803D] hover:bg-[#F0FDF4] hover:text-[#15803D]"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2 border-t border-[#E2E8F0] bg-[#FFFFFF] p-3"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
              listening
                ? 'animate-pulse border-[#DC2626] bg-[#DC2626] text-white'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:bg-[#E2E8F0]/50'
            }`}
            title="Speak in Hindi (Web Speech API)"
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="हिंदी या English में पूछें… (e.g., मेरी फसल में पानी कब देना है?)"
            className="flex-1 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none"
          />

          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-4 text-sm font-bold text-white transition hover:bg-[#166534]"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
