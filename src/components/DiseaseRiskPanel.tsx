import { ShieldAlert, Thermometer, Droplets, Bug, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getFarmerUiPack } from '../i18n/farmer';
import { getFarmerMapDoctorPack, localizeForecastDate } from '../i18n/farmer/mapDoctorIndex';
import type { FarmerDiseaseText } from '../i18n/farmer/types';
import type { CurrentWeatherSnapshot, DailyWaterBalance } from '../services/weatherService';
import { compute5DayDiseaseRadar, type DiseaseRiskItem, type RiskLevel } from '../utils/diseaseRisk';

function getLocalizedDiseaseText(item: DiseaseRiskItem, d: FarmerDiseaseText): { title: string; tip: string } {
  if (item.id === 'yellow_rust') {
    return {
      title: d.yellowRust,
      tip: item.level === 'High' ? d.tipRustHigh : item.level === 'Moderate' ? d.tipRustMod : d.tipRustLow,
    };
  }
  if (item.id === 'late_blight') {
    return {
      title: d.lateBlight,
      tip: item.level === 'High' ? d.tipBlightHigh : item.level === 'Moderate' ? d.tipBlightMod : d.tipBlightLow,
    };
  }
  if (item.id === 'paddy_blast') {
    return {
      title: d.paddyBlast,
      tip: item.level === 'High' ? d.tipBlastHigh : item.level === 'Moderate' ? d.tipBlastMod : d.tipBlastLow,
    };
  }
  return {
    title: item.thermalKind === 'frost' ? d.frostAlert : item.thermalKind === 'heat' ? d.heatAlert : d.thermalOk,
    tip: item.thermalKind === 'frost' ? d.tipFrost : item.thermalKind === 'heat' ? d.tipHeat : d.tipThermalOk,
  };
}

interface DiseaseRiskPanelProps {
  mode: 'farmer' | 'scientist';
  daily: DailyWaterBalance[];
  current?: CurrentWeatherSnapshot | null;
  locationLabel: string;
}

function farmerBadgeLabel(level: RiskLevel, language: string): string {
  const map: Record<string, Record<RiskLevel, string>> = {
    hi: { High: 'उच्च जोखिम', Moderate: 'सावधान', Low: 'सुरक्षित' },
    hinglish: { High: 'High Risk', Moderate: 'Savdhan', Low: 'Surakshit' },
    bi: { High: 'High Risk / उच्च जोखिम', Moderate: 'Caution / सावधान', Low: 'Safe / सुरक्षित' },
    mr: { High: 'उच्च धोका', Moderate: 'सावध', Low: 'सुरक्षित' },
    pa: { High: 'ਉੱਚ ਖ਼ਤਰਾ', Moderate: 'ਸਾਵਧਾਨ', Low: 'ਸੁਰੱਖਿਅਤ' },
    ta: { High: 'அதிக ஆபத்து', Moderate: 'எச்சரிக்கை', Low: 'பாதுகாப்பு' },
    te: { High: 'అధిక ప్రమాదం', Moderate: 'జాగ్రత్త', Low: 'సురక్షితం' },
    bn: { High: 'উচ্চ ঝুঁকি', Moderate: 'সতর্ক', Low: 'নিরাপদ' },
    gu: { High: 'ઉચ્ચ જોખમ', Moderate: 'સાવધાન', Low: 'સુરક્ષિત' },
  };
  return map[language]?.[level] ?? (level === 'High' ? 'High Risk' : level === 'Moderate' ? 'Caution' : 'Safe');
}

function levelClasses(level: RiskLevel): { card: string; badge: string; bar: string } {
  if (level === 'High') {
    return {
      card: 'border-[#DC2626]/35 bg-[#FEF2F2]/70 dark:border-[#EF4444]/40 dark:bg-[#450A0A]/30',
      badge: 'bg-[#DC2626] text-white dark:bg-[#EF4444]',
      bar: 'bg-[#DC2626] dark:bg-[#EF4444]',
    };
  }
  if (level === 'Moderate') {
    return {
      card: 'border-[#D97706]/35 bg-[#FFFBEB]/80 dark:border-[#F59E0B]/40 dark:bg-[#451A03]/30',
      badge: 'bg-[#D97706] text-white dark:bg-[#F59E0B] dark:text-[#0B1120]',
      bar: 'bg-[#D97706] dark:bg-[#F59E0B]',
    };
  }
  return {
    card: 'border-[#15803D]/25 bg-[#F0FDF4]/70 dark:border-[#22C55E]/30 dark:bg-[#052E16]/30',
    badge: 'bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#0B1120]',
    bar: 'bg-[#15803D] dark:bg-[#22C55E]',
  };
}

export default function DiseaseRiskPanel({
  mode,
  daily,
  current,
  locationLabel,
}: DiseaseRiskPanelProps) {
  const { language } = useLanguage();
  const radar = useMemo(() => compute5DayDiseaseRadar(daily, current, 10), [daily, current]);

  if (mode === 'scientist') {
    return (
      <section className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Bug className="h-4 w-4 text-[#0F2A4A] dark:text-[#38BDF8]" />
              <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                Agro-Meteorological Disease &amp; Thermal Stress Panel (5-Day Forecast)
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              Deterministic pre-outbreak favorability for <b>{locationLabel}</b> using Open-Meteo Tmax/Tmin/RH/Rain and Magnus-Tetens Dew Point (T<sub>d</sub>).
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
            <span className="rounded-full border border-[#0284C7]/30 bg-[#F0F9FF] px-2.5 py-1 text-[#0369A1] dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]">
              Mean T<sub>d</sub>: {radar.meanDewPointC.toFixed(1)}°C
            </span>
            <span className="rounded-full border border-[#D97706]/30 bg-[#FFFBEB] px-2.5 py-1 text-[#B45309] dark:border-[#F59E0B]/35 dark:bg-[#451A03]/45 dark:text-[#FCD34D]">
              Min (T − T<sub>d</sub>): {radar.minDewSpreadC.toFixed(1)}°C
            </span>
            <span className="rounded-full border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2.5 py-1 text-[#0F2A4A] dark:border-[#38BDF8]/25 dark:bg-[#0B1120] dark:text-[#38BDF8]">
              5d GDD (T<sub>base</sub>=10°C): {radar.totalGdd5d}°C·d
            </span>
          </div>
        </div>

        {/* Pathogen Favorability Cards */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {radar.items.map((item) => {
            const cls = levelClasses(item.level);
            return (
              <div key={item.id} className={`rounded-xl border p-3.5 ${cls.card}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.nameEn}
                    </p>
                    <p className="truncate text-[10px] italic text-[#475569] dark:text-[#94A3B8]">
                      {item.scientificName}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${cls.badge}`}>
                    {item.level} ({item.score}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                  <div className={`h-full rounded-full ${cls.bar}`} style={{ width: `${item.score}%` }} />
                </div>
                <p className="mt-2 text-[10px] font-semibold text-[#0F2A4A] dark:text-[#CBD5E1]">
                  {item.triggerSummaryEn} • Peak: {item.peakDay}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {item.preventiveFarmerEn}
                </p>
              </div>
            );
          })}
        </div>

        {/* 5-Day Dew Point & Pathogen Index Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[11px]">
            <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-[#1E293B] dark:text-[#94A3B8]">
              <tr>
                <th className="py-2 pr-2 font-bold">Date</th>
                <th className="px-2 py-2 font-bold">Tmax / Tmin (°C)</th>
                <th className="px-2 py-2 font-bold">RH Mean / Max</th>
                <th className="px-2 py-2 font-bold">Rain (mm)</th>
                <th className="px-2 py-2 font-bold">T<sub>d</sub> (°C)</th>
                <th className="px-2 py-2 font-bold">T − T<sub>d</sub> (°C)</th>
                <th className="px-2 py-2 font-bold">GDD</th>
                <th className="px-2 py-2 font-bold">Rust</th>
                <th className="px-2 py-2 font-bold">Blight</th>
                <th className="px-2 py-2 font-bold">Blast</th>
                <th className="py-2 pl-2 font-bold">Heat / Frost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] font-mono dark:divide-[#1E293B]">
              {radar.days.map((d) => (
                <tr key={d.date} className="text-[#0F172A] dark:text-[#E2E8F0]">
                  <td className="py-1.5 pr-2 font-sans font-bold">{d.date}</td>
                  <td className="px-2 py-1.5">
                    {d.tmaxC.toFixed(1)} / {d.tminC.toFixed(1)}
                  </td>
                  <td className="px-2 py-1.5">
                    {d.rhPct}% / {d.rhMaxPct}%
                  </td>
                  <td className="px-2 py-1.5">{d.rainMm.toFixed(1)}</td>
                  <td className="px-2 py-1.5 text-[#0369A1] dark:text-[#7DD3FC]">{d.dewPointC.toFixed(1)}</td>
                  <td className={`px-2 py-1.5 font-bold ${d.dewPointSpreadC <= 2.5 ? 'text-[#DC2626] dark:text-[#FCA5A5]' : ''}`}>
                    {d.dewPointSpreadC.toFixed(1)}
                  </td>
                  <td className="px-2 py-1.5">{d.gdd.toFixed(1)}</td>
                  <td className="px-2 py-1.5">{d.yellowRust}%</td>
                  <td className="px-2 py-1.5">{d.lateBlight}%</td>
                  <td className="px-2 py-1.5">{d.paddyBlast}%</td>
                  <td className="py-1.5 pl-2">
                    {d.frostStress >= d.heatStress && d.frostStress >= 35
                      ? `Frost ${d.frostStress}%`
                      : `Heat ${d.heatStress}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1.5">
            <Thermometer className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>{radar.maturityNoteEn}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F2A4A] dark:text-[#38BDF8]">
            <Droplets className="h-3 w-3" />
            Magnus: T<sub>d</sub> = 243.04·γ / (17.625 − γ)
          </span>
        </div>
      </section>
    );
  }

  // Farmer Mode View (all 10 languages)
  const titleByLang: Record<string, string> = {
    hi: '5-दिन बीमारी पूर्वानुमान (अग्रिम चेतावनी)',
    hinglish: '5-Din Bimari Purvanuman (Early Warning)',
    bi: '5-Day Disease Early Warning / 5-दिन बीमारी पूर्वानुमान',
    mr: '5-दिवसांचा पीक रोग पूर्वअंदाज',
    pa: '5-ਦਿਨਾਂ ਦੀ ਬਿਮਾਰੀ ਚੇਤਾਵਨੀ',
    ta: '5-நாள் பயிர் நோய் முன்னெச்சரிக்கை',
    te: '5-రోజుల పంట తెగులు ముందస్తు హెచ్చరిక',
    bn: '৫ দিনের ফসলের রোগ পূর্বাভাস',
    gu: '5-દિવસ પાક રોગ પૂર્વસૂચના',
  };
  const subtitleByLang: Record<string, string> = {
    hi: 'लाइव तापमान, नमी और ओस के आधार पर रोग आने से पहले सुरक्षा सलाह।',
    hinglish: 'Live taapmaan, nami aur os se bimari aane se pehle bachav ki salah.',
    bi: 'Preventive early warning / रोग आने से पहले लाइव मौसम आधारित सुरक्षा सलाह।',
    mr: 'लाइव्ह तापमान, आर्द्रता आणि दवावरून रोग येण्यापूर्वीच सावधगिरी.',
    pa: 'ਲਾਈਵ ਤਾਪਮਾਨ, ਨਮੀ ਅਤੇ ਤ੍ਰੇਲ ਮੁਤਾਬਕ ਬਿਮਾਰੀ ਆਉਣ ਤੋਂ ਪਹਿਲਾਂ ਬਚਾਅ ਸਲਾਹ।',
    ta: 'நேரடி வெப்பநிலை, ஈரப்பதம் & பனி அடிப்படையில் முன் எச்சரிக்கை.',
    te: 'లైవ్ ఉష్ణోగ్రత, తేమ & మంచు ఆధారంగా ముందస్తు రక్షణ సూచనలు.',
    bn: 'লাইভ তাপমাত্রা, আর্দ্রতা ও শিশিরের ভিত্তিতে রোগের আগেই সতর্কতা।',
    gu: 'લાઇવ તાપમાન, ભેજ અને ઝાકળ આધારે રોગ પહેલાં બચાવ સલાહ.',
  };
  const farmerTitle = titleByLang[language] ?? '5-Day Crop Disease & Heat Early Warning';
  const farmerSubtitle =
    subtitleByLang[language] ??
    'Preventive pre-outbreak alerts from live 5-day temperature, humidity, dew point & rain.';
  const mapUi = getFarmerMapDoctorPack(language).map;
  const localizedCropsFor = (id: DiseaseRiskItem['id']): string =>
    id === 'yellow_rust'
      ? mapUi.cropsRust
      : id === 'late_blight'
        ? mapUi.cropsBlight
        : id === 'paddy_blast'
          ? mapUi.cropsBlast
          : mapUi.cropsThermal;

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            <ShieldAlert className="h-5 w-5 text-[#D97706]" />
            <span>{farmerTitle}</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">{farmerSubtitle}</p>
        </div>
        <span className="rounded-full border border-[#0284C7]/30 bg-[#F0F9FF] px-2.5 py-1 text-[10px] font-bold text-[#0369A1] dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]">
          {mapUi.liveOpenMeteo5dBadge}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {radar.items.map((item) => {
          const cls = levelClasses(item.level);
          const locDisease = getLocalizedDiseaseText(item, getFarmerUiPack(language).disease);
          const title = locDisease.title;
          const tip = locDisease.tip;

          return (
            <div key={item.id} className={`flex flex-col justify-between rounded-xl border p-4 ${cls.card}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold leading-snug text-[#0F172A] dark:text-[#F1F5F9]">
                    {title}
                  </p>
                  {item.level === 'High' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                  ) : item.level === 'Moderate' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${cls.badge}`}>
                    {farmerBadgeLabel(item.level, language)}
                  </span>
                  <span className="text-[11px] font-bold text-[#475569] dark:text-[#CBD5E1]">
                    {item.score}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
                  {tip}
                </p>
              </div>
              <p className="mt-2.5 text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                {localizedCropsFor(item.id)} • {localizeForecastDate(item.peakDay, mapUi.shortMonths)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
