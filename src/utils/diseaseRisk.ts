import type { DailyWaterBalance, CurrentWeatherSnapshot } from '../services/weatherService';

export type RiskLevel = 'Low' | 'Moderate' | 'High';

export interface DiseaseRiskItem {
  id: 'yellow_rust' | 'late_blight' | 'paddy_blast' | 'thermal_alert';
  nameEn: string;
  scientificName: string;
  cropsEn: string;
  score: number; // 0-100
  level: RiskLevel;
  peakDay: string;
  triggerSummaryEn: string;
  preventiveFarmerEn: string;
  preventiveFarmerHi: string;
  preventiveFarmerHinglish: string;
  farmerTitleHi: string;
  farmerTitleHinglish: string;
  thermalKind?: 'heat' | 'frost' | 'none';
}

export interface DailyPathogenSnapshot {
  date: string;
  tmaxC: number;
  tminC: number;
  tmeanC: number;
  rhPct: number;
  rhMaxPct: number;
  rainMm: number;
  dewPointC: number;
  dewPointSpreadC: number;
  gdd: number;
  yellowRust: number;
  lateBlight: number;
  paddyBlast: number;
  heatStress: number;
  frostStress: number;
}

export interface DiseaseRadarResult {
  days: DailyPathogenSnapshot[];
  items: DiseaseRiskItem[];
  totalGdd5d: number;
  meanDewPointC: number;
  minDewSpreadC: number;
  maturityNoteEn: string;
}

const MAGNUS_A = 17.625;
const MAGNUS_B = 243.04;

/**
 * Magnus-Tetens Dew Point formula (°C)
 * γ = ln(RH/100) + (a·T)/(b+T)
 * Td = (b·γ)/(a-γ)
 */
export function computeMagnusDewPointC(tempC: number, rhPct: number): number {
  const rh = Math.max(1, Math.min(100, rhPct));
  const gamma = Math.log(rh / 100) + (MAGNUS_A * tempC) / (MAGNUS_B + tempC);
  const td = (MAGNUS_B * gamma) / (MAGNUS_A - gamma);
  return Number(Math.min(tempC, td).toFixed(2));
}

function clamp100(v: number): number {
  return Math.round(Math.max(0, Math.min(100, v)));
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 65) return 'High';
  if (score >= 35) return 'Moderate';
  return 'Low';
}

/** Smooth trapezoidal suitability score (0..1) */
function rangeFactor(val: number, optMin: number, optMax: number, margin: number): number {
  if (val >= optMin && val <= optMax) return 1;
  if (val < optMin) return Math.max(0, 1 - (optMin - val) / margin);
  return Math.max(0, 1 - (val - optMax) / margin);
}

/**
 * Deterministic 5-Day Agro-Meteorological Pest & Disease Pre-Outbreak Risk Radar.
 */
export function compute5DayDiseaseRadar(
  daily: DailyWaterBalance[],
  current?: CurrentWeatherSnapshot | null,
  gddBaseC = 10
): DiseaseRadarResult {
  const slice = daily.slice(0, 5);
  const fallbackTemp = current?.temperatureC ?? 25;
  const fallbackRh = current?.humidityPct ?? 55;

  const days: DailyPathogenSnapshot[] = slice.map((d) => {
    const tmaxC = d.tmaxC ?? Number((fallbackTemp + 4).toFixed(1));
    const tminC = d.tminC ?? Number((fallbackTemp - 5).toFixed(1));
    const tmeanC = Number(((tmaxC + tminC) / 2).toFixed(1));
    const rhPct = Math.max(5, Math.min(100, d.rhMeanPct ?? fallbackRh));
    const rhMaxPct = Math.max(rhPct, Math.min(100, d.rhMaxPct ?? Math.min(98, rhPct + 12)));
    const rainMm = d.rainMm ?? 0;

    // Evaluate dew point using nocturnal/peak-humidity temperature proxy for leaf-wetness depression
    const tNightProxy = Number((tminC + (tmeanC - tminC) * 0.25).toFixed(1));
    const dewPointC = computeMagnusDewPointC(tNightProxy, rhMaxPct);
    const dewPointSpreadC = Number(Math.max(0, tNightProxy - dewPointC).toFixed(2));

    const gdd = Number(Math.max(0, tmeanC - gddBaseC).toFixed(1));

    // 1. Yellow Rust (Puccinia striiformis — Wheat): optimal 10-20°C + RH >= 80%
    const rustTemp = rangeFactor(tmeanC, 10, 20, 6);
    const rustRh =
      rhMaxPct >= 80
        ? 0.75 + 0.25 * Math.min(1, (rhMaxPct - 80) / 15)
        : Math.max(0, (rhMaxPct - 50) / 30) * 0.7;
    const yellowRust = clamp100(rustTemp * rustRh * 100);

    // 2. Late Blight / Downy Mildew (Phytophthora): 12-22°C + RH >= 85% + narrow dew spread (<= 2.5°C)
    const blightTemp = rangeFactor(tmeanC, 12, 22, 6);
    const blightRh =
      rhMaxPct >= 85
        ? 0.8 + 0.2 * Math.min(1, (rhMaxPct - 85) / 12)
        : Math.max(0, (rhMaxPct - 55) / 30) * 0.65;
    const dewFactor = dewPointSpreadC <= 2.5 ? 1 : Math.max(0.15, 1 - (dewPointSpreadC - 2.5) / 6);
    const lateBlight = clamp100(blightTemp * blightRh * dewFactor * 100);

    // 3. Paddy Blast (Magnaporthe oryzae — Rice): 20-28°C + RH >= 85% + rain/high moisture
    const blastTemp = rangeFactor(tmeanC, 20, 28, 6);
    const blastRh =
      rhMaxPct >= 85
        ? 0.8 + 0.2 * Math.min(1, (rhMaxPct - 85) / 12)
        : Math.max(0, (rhMaxPct - 58) / 27) * 0.65;
    const rainBoost = rainMm >= 2 ? 1.0 : rainMm >= 0.5 ? 0.88 : rhPct >= 80 ? 0.85 : 0.62;
    const paddyBlast = clamp100(blastTemp * blastRh * rainBoost * 100);

    // 4. Terminal Heat (Tmax > 32°C) / Frost Alert (Tmin < 4°C)
    const heatStress =
      tmaxC > 32
        ? clamp100(65 + Math.min(35, (tmaxC - 32) * 5.5))
        : tmaxC >= 30
          ? clamp100(35 + (tmaxC - 30) * 14)
          : clamp100(Math.max(0, (tmaxC - 24) * 4));

    const frostStress =
      tminC < 4
        ? clamp100(70 + Math.min(30, (4 - tminC) * 7.5))
        : tminC <= 6
          ? clamp100(36 + (6 - tminC) * 15)
          : clamp100(Math.max(0, (10 - tminC) * 4));

    return {
      date: d.date,
      tmaxC,
      tminC,
      tmeanC,
      rhPct,
      rhMaxPct,
      rainMm,
      dewPointC,
      dewPointSpreadC,
      gdd,
      yellowRust,
      lateBlight,
      paddyBlast,
      heatStress,
      frostStress,
    };
  });

  const findPeak = (picker: (d: DailyPathogenSnapshot) => number) => {
    let bestScore = 0;
    let bestDay = days[0]?.date ?? 'Day 1';
    for (const d of days) {
      const val = picker(d);
      if (val >= bestScore) {
        bestScore = val;
        bestDay = d.date;
      }
    }
    return { score: bestScore, peakDay: bestDay };
  };

  const rustPeak = findPeak((d) => d.yellowRust);
  const blightPeak = findPeak((d) => d.lateBlight);
  const blastPeak = findPeak((d) => d.paddyBlast);
  const heatPeak = findPeak((d) => d.heatStress);
  const frostPeak = findPeak((d) => d.frostStress);

  const isFrostDominant = frostPeak.score > heatPeak.score && frostPeak.score >= 35;
  const thermalScore = isFrostDominant ? frostPeak.score : heatPeak.score;
  const thermalDay = isFrostDominant ? frostPeak.peakDay : heatPeak.peakDay;
  const thermalKind: 'heat' | 'frost' | 'none' =
    thermalScore < 35 ? 'none' : isFrostDominant ? 'frost' : 'heat';

  const maxTmax = days.length ? Math.max(...days.map((d) => d.tmaxC)) : fallbackTemp;
  const minTmin = days.length ? Math.min(...days.map((d) => d.tminC)) : fallbackTemp;

  const items: DiseaseRiskItem[] = [
    {
      id: 'yellow_rust',
      nameEn: 'Yellow Rust (Wheat)',
      scientificName: 'Puccinia striiformis',
      cropsEn: 'Wheat, Barley',
      score: rustPeak.score,
      level: scoreToLevel(rustPeak.score),
      peakDay: rustPeak.peakDay,
      triggerSummaryEn: 'Optimal 10–20°C with RH ≥ 80%',
      farmerTitleHi: 'पीला रतुआ (गेहूँ)',
      farmerTitleHinglish: 'Peela Ratua (Gehun)',
      preventiveFarmerEn:
        rustPeak.score >= 65
          ? 'Inspect lower wheat leaves for yellow powder stripes; consult KVK before preventive fungicide spray.'
          : rustPeak.score >= 35
            ? 'Walk the shaded field edges twice this week to catch early yellow streaks.'
            : 'Weather is currently unfavorable for Yellow Rust; keep normal weekly scouting.',
      preventiveFarmerHi:
        rustPeak.score >= 65
          ? 'गेहूँ की पत्तियों पर पीली धारियों की जाँच करें और KVK सलाह से बचाव छिड़काव की तैयारी रखें।'
          : rustPeak.score >= 35
            ? 'छायादार मेड़ों पर सप्ताह में दो बार पत्तियों की निगरानी करें।'
            : 'फिलहाल पीले रतुए का मौसम अनुकूल नहीं है; सामान्य निगरानी रखें।',
      preventiveFarmerHinglish:
        rustPeak.score >= 65
          ? 'Gehun ki pattiyon par peeli dhariyan check karein aur KVK salah se preventive spray ready rakhein.'
          : rustPeak.score >= 35
            ? 'Chhayadar medon ke paas hafte mein 2 baar pattiyon ki jaanch karein.'
            : 'Abhi peela ratua ka khatra kam hai; normal nigrani rakhein.',
    },
    {
      id: 'late_blight',
      nameEn: 'Late Blight / Downy Mildew',
      scientificName: 'Phytophthora infestans',
      cropsEn: 'Potato, Tomato, Vegetables',
      score: blightPeak.score,
      level: scoreToLevel(blightPeak.score),
      peakDay: blightPeak.peakDay,
      triggerSummaryEn: '12–22°C, RH ≥ 85%, T − Td ≤ 2.5°C',
      farmerTitleHi: 'पछेती झुलसा / फफूंद (आलू-टमाटर)',
      farmerTitleHinglish: 'Late Blight / Jhulsa (Aalu-Tamatar)',
      preventiveFarmerEn:
        blightPeak.score >= 65
          ? 'Avoid evening overhead watering; ensure drainage and scout leaves for dark water-soaked edges.'
          : blightPeak.score >= 35
            ? 'Morning dew lasts longer now—keep canopy airflow open and inspect bottom leaves.'
            : 'Dew-point spread is wide; blight risk remains low over the next 5 days.',
      preventiveFarmerHi:
        blightPeak.score >= 65
          ? 'शाम को ऊपर से पानी देने से बचें; जल निकासी साफ रखें व पत्तियों के काले किनारों की जाँच करें।'
          : blightPeak.score >= 35
            ? 'सुबह ओस अधिक रह सकती है—निचली पत्तियों व हवा के प्रवाह पर ध्यान दें।'
            : 'अगले 5 दिन झुलसा का जोखिम कम है; सामान्य देखभाल रखें।',
      preventiveFarmerHinglish:
        blightPeak.score >= 65
          ? 'Shaam ko upar se pani dene se bachein; drainage saaf rakhein aur kale daag check karein.'
          : blightPeak.score >= 35
            ? 'Subah os zyada tikegi—patti ke beech hawa ka rasta khula rakhein.'
            : 'Agle 5 din jhulsa ka khatra kam hai; normal dekhbhal rakhein.',
    },
    {
      id: 'paddy_blast',
      nameEn: 'Paddy Blast (Rice)',
      scientificName: 'Magnaporthe oryzae',
      cropsEn: 'Paddy / Rice',
      score: blastPeak.score,
      level: scoreToLevel(blastPeak.score),
      peakDay: blastPeak.peakDay,
      triggerSummaryEn: '20–28°C, RH ≥ 85% & rainfall/moisture',
      farmerTitleHi: 'धान का झोंका रोग (ब्लास्ट)',
      farmerTitleHinglish: 'Dhaan Blast (Jhonka Rog)',
      preventiveFarmerEn:
        blastPeak.score >= 65
          ? 'Pause excess Urea top-dressing; check for spindle-shaped grey-bordered leaf spots.'
          : blastPeak.score >= 35
            ? 'Maintain balanced nitrogen and avoid prolonged waterlogging around nurseries.'
            : 'Blast favorability is low right now; maintain balanced potash nutrition.',
      preventiveFarmerHi:
        blastPeak.score >= 65
          ? 'अतिरिक्त यूरिया अभी रोकें; पत्तियों पर आँख के आकार के भूरे धब्बों की तुरंत जाँच करें।'
          : blastPeak.score >= 35
            ? 'संतुलित नाइट्रोजन रखें और अधिक जलभराव से बचें।'
            : 'अभी धान ब्लास्ट का खतरा कम है; संतुलित पोटाश बनाए रखें।',
      preventiveFarmerHinglish:
        blastPeak.score >= 65
          ? 'Extra Urea abhi rokein; pattiyon par aankh jaise bhoore dhabbe check karein.'
          : blastPeak.score >= 35
            ? 'Santulit Nitrogen dein aur zyada jalbharav na hone dein.'
            : 'Abhi Dhaan Blast ka khatra kam hai; balanced potash rakhein.',
    },
    {
      id: 'thermal_alert',
      nameEn:
        thermalKind === 'frost'
          ? 'Frost / Cold Stress Alert'
          : thermalKind === 'heat'
            ? 'Terminal Heat Stress Alert'
            : 'Thermal Stress (Heat / Frost)',
      scientificName:
        thermalKind === 'frost'
          ? `Min ${minTmin.toFixed(1)}°C (< 4°C threshold)`
          : `Max ${maxTmax.toFixed(1)}°C (> 32°C threshold)`,
      cropsEn: 'Grain-filling & Flowering Crops',
      score: thermalScore,
      level: scoreToLevel(thermalScore),
      peakDay: thermalDay,
      thermalKind,
      triggerSummaryEn:
        thermalKind === 'frost'
          ? `Tmin drops to ${minTmin.toFixed(1)}°C (< 4°C frost risk)`
          : `Tmax reaches ${maxTmax.toFixed(1)}°C (> 32°C heat stress)`,
      farmerTitleHi:
        thermalKind === 'frost'
          ? 'पाला / शीतलहर चेतावनी'
          : thermalKind === 'heat'
            ? 'तेज़ गर्मी / लू चेतावनी'
            : 'तापमान संतुलन (गर्मी/पाला)',
      farmerTitleHinglish:
        thermalKind === 'frost'
          ? 'Paala / Thand Alert'
          : thermalKind === 'heat'
            ? 'Tez Garmi / Heat Alert'
            : 'Taapmaan Status (Garmi/Paala)',
      preventiveFarmerEn:
        thermalKind === 'frost'
          ? 'Light evening irrigation and downwind smoke/mulch help buffer tender crops from frost.'
          : thermalKind === 'heat'
            ? 'Give light irrigation during cool morning hours to protect flowering and grain filling.'
            : 'Temperatures remain comfortable (no heat > 32°C or frost < 4°C alert in next 5 days).',
      preventiveFarmerHi:
        thermalKind === 'frost'
          ? 'पाले से बचाव के लिए शाम को हल्की सिंचाई करें और फसल को मल्च से ढकें।'
          : thermalKind === 'heat'
            ? 'दाना भराव बचाने के लिए सुबह ठंडे समय हल्की सिंचाई करें।'
            : 'अगले 5 दिन तापमान सामान्य है (न पाला, न तेज़ गर्मी चेतावनी)।',
      preventiveFarmerHinglish:
        thermalKind === 'frost'
          ? 'Paale se bachav ke liye shaam ko halki sinchai aur mulch ka upyog karein.'
          : thermalKind === 'heat'
            ? 'Daana bharav bachane ke liye subah thande waqt halki sinchai karein.'
            : 'Agle 5 din taapmaan theek hai (koi tez garmi ya paala alert nahi).',
    },
  ];

  const totalGdd5d = Number(days.reduce((a, d) => a + d.gdd, 0).toFixed(1));
  const meanDewPointC = days.length
    ? Number((days.reduce((a, d) => a + d.dewPointC, 0) / days.length).toFixed(1))
    : computeMagnusDewPointC(fallbackTemp, fallbackRh);
  const minDewSpreadC = days.length
    ? Number(Math.min(...days.map((d) => d.dewPointSpreadC)).toFixed(1))
    : 4;

  const maturityNoteEn =
    maxTmax > 32
      ? `Accelerated GDD accumulation (${totalGdd5d}°C·d / 5d, T_base=${gddBaseC}°C) with Tmax peaking at ${maxTmax.toFixed(1)}°C signals potential terminal heat shortening of the grain-filling phase.`
      : minTmin < 4
        ? `Low nocturnal temperature (${minTmin.toFixed(1)}°C) slows GDD accumulation (${totalGdd5d}°C·d / 5d) with elevated radiative frost risk.`
        : `Moderate GDD accumulation (${totalGdd5d}°C·d / 5d, T_base=${gddBaseC}°C) supports steady phenological progression without acute thermal shock.`;

  return {
    days,
    items,
    totalGdd5d,
    meanDewPointC,
    minDewSpreadC,
    maturityNoteEn,
  };
}
