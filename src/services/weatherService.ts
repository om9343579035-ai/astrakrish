export interface DailyWaterBalance {
  date: string;
  et0Mm: number;
  etcMm: number;
  rainMm: number;
  deficitMm: number;
  rainProbPct: number;
  tmaxC?: number;
  tminC?: number;
  rhMeanPct?: number;
  rhMaxPct?: number;
  shortwaveMjM2?: number;
}

export interface CurrentWeatherSnapshot {
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  precipitationMm: number;
  weatherCode: number;
  conditionEn: string;
  conditionHi: string;
  conditionHinglish: string;
}

export interface IrrigationSummary {
  source: 'Live Open-Meteo API' | 'Offline Fallback Model';
  totalEt0Mm: number;
  totalEtcMm: number;
  totalRainMm: number;
  netDeficitMm: number;
  next48hRainProb: number;
  action:
    | 'Irrigate Immediately'
    | 'Schedule Light Irrigation'
    | 'Hold Irrigation (Rain / Sufficient Moisture)';
  hindiAdvisory: string;
  englishAdvisory: string;
  waterSavingPct: number;
  current: CurrentWeatherSnapshot;
  daily: DailyWaterBalance[];
}

function decodeWmoWeather(code: number): { en: string; hi: string; hinglish: string } {
  if (code === 0) return { en: 'Clear Sky', hi: 'साफ़ आसमान', hinglish: 'Saaf Aasman' };
  if (code === 1 || code === 2) return { en: 'Partly Cloudy', hi: 'हल्के बादल', hinglish: 'Halke Badal' };
  if (code === 3) return { en: 'Overcast', hi: 'घने बादल', hinglish: 'Ghane Badal' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', hi: 'कोहरा / धुंध', hinglish: 'Kohra / Dhundh' };
  if (code >= 51 && code <= 57) return { en: 'Light Drizzle', hi: 'हल्की बूंदाबांदी', hinglish: 'Halki Boondabandi' };
  if (code >= 61 && code <= 67) return { en: 'Rain Showers', hi: 'बारिश', hinglish: 'Barish' };
  if (code >= 80 && code <= 82) return { en: 'Scattered Showers', hi: 'छिटपुट वर्षा', hinglish: 'Chhitput Barish' };
  if (code >= 95) return { en: 'Thunderstorm', hi: 'आंधी-तूफ़ान व बारिश', hinglish: 'Aandhi-Toofan & Barish' };
  return { en: 'Fair Weather', hi: 'सामान्य मौसम', hinglish: 'Saamanya Mausam' };
}

interface OpenMeteoResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    precipitation?: number;
    weather_code?: number;
  };
  daily?: {
    time?: string[];
    et0_fao_evapotranspiration?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    relative_humidity_2m_mean?: number[];
    relative_humidity_2m_max?: number[];
    shortwave_radiation_sum?: number[];
  };
}

export async function fetch8DayWaterBalance(
  lat: number,
  lon: number,
  kc: number,
  smi: number
): Promise<IrrigationSummary> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code` +
    `&daily=et0_fao_evapotranspiration,precipitation_sum,precipitation_probability_max,temperature_2m_max,temperature_2m_min,relative_humidity_2m_mean,relative_humidity_2m_max,shortwave_radiation_sum` +
    `&forecast_days=8&timezone=Asia%2FKolkata`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo request failed');
    const json = (await res.json()) as OpenMeteoResponse;

    const times = json.daily?.time ?? [];
    const et0Arr = json.daily?.et0_fao_evapotranspiration ?? [];
    const rainArr = json.daily?.precipitation_sum ?? [];
    const probArr = json.daily?.precipitation_probability_max ?? [];
    const tmaxArr = json.daily?.temperature_2m_max ?? [];
    const tminArr = json.daily?.temperature_2m_min ?? [];
    const rhMeanArr = json.daily?.relative_humidity_2m_mean ?? [];
    const rhMaxArr = json.daily?.relative_humidity_2m_max ?? [];
    const radArr = json.daily?.shortwave_radiation_sum ?? [];
    const fallbackRh = Math.round(json.current?.relative_humidity_2m ?? 52);

    const daily: DailyWaterBalance[] = times.map((t, i) => {
      const et0Mm = Number((et0Arr[i] ?? 3.6).toFixed(2));
      const etcMm = Number((et0Mm * kc).toFixed(2));
      const rainMm = Number((rainArr[i] ?? 0).toFixed(2));
      const deficitMm = Number(Math.max(0, etcMm - rainMm * 0.8).toFixed(2));
      const rhMeanPct = Math.round(rhMeanArr[i] ?? fallbackRh);
      const rhMaxPct = Math.round(rhMaxArr[i] ?? Math.min(98, rhMeanPct + 12));
      return {
        date: t.slice(5),
        et0Mm,
        etcMm,
        rainMm,
        deficitMm,
        rainProbPct: probArr[i] ?? 10,
        tmaxC: Number((tmaxArr[i] ?? 31.5).toFixed(1)),
        tminC: Number((tminArr[i] ?? 18.2).toFixed(1)),
        rhMeanPct,
        rhMaxPct,
        shortwaveMjM2: Number((radArr[i] ?? 18.4).toFixed(1)),
      };
    });

    const weatherCode = json.current?.weather_code ?? 0;
    const cond = decodeWmoWeather(weatherCode);
    const current: CurrentWeatherSnapshot = {
      temperatureC: Number((json.current?.temperature_2m ?? 26.5).toFixed(1)),
      humidityPct: Math.round(json.current?.relative_humidity_2m ?? 52),
      windKmh: Number((json.current?.wind_speed_10m ?? 9.2).toFixed(1)),
      precipitationMm: Number((json.current?.precipitation ?? 0).toFixed(1)),
      weatherCode,
      conditionEn: cond.en,
      conditionHi: cond.hi,
      conditionHinglish: cond.hinglish,
    };

    return buildSummary(daily, smi, current, 'Live Open-Meteo API');
  } catch {
    const fallbackDaily: DailyWaterBalance[] = [
      { date: 'Day 1', et0Mm: 3.8, etcMm: +(3.8 * kc).toFixed(2), rainMm: 0.0, deficitMm: +(3.8 * kc).toFixed(2), rainProbPct: 15 },
      { date: 'Day 2', et0Mm: 4.0, etcMm: +(4.0 * kc).toFixed(2), rainMm: 1.2, deficitMm: +Math.max(0, 4.0 * kc - 0.96).toFixed(2), rainProbPct: 25 },
      { date: 'Day 3', et0Mm: 3.9, etcMm: +(3.9 * kc).toFixed(2), rainMm: 0.0, deficitMm: +(3.9 * kc).toFixed(2), rainProbPct: 10 },
      { date: 'Day 4', et0Mm: 4.1, etcMm: +(4.1 * kc).toFixed(2), rainMm: 0.0, deficitMm: +(4.1 * kc).toFixed(2), rainProbPct: 10 },
      { date: 'Day 5', et0Mm: 3.7, etcMm: +(3.7 * kc).toFixed(2), rainMm: 4.5, deficitMm: +Math.max(0, 3.7 * kc - 3.6).toFixed(2), rainProbPct: 60 },
      { date: 'Day 6', et0Mm: 3.5, etcMm: +(3.5 * kc).toFixed(2), rainMm: 2.0, deficitMm: +Math.max(0, 3.5 * kc - 1.6).toFixed(2), rainProbPct: 40 },
      { date: 'Day 7', et0Mm: 3.9, etcMm: +(3.9 * kc).toFixed(2), rainMm: 0.0, deficitMm: +(3.9 * kc).toFixed(2), rainProbPct: 15 },
      { date: 'Day 8', et0Mm: 4.0, etcMm: +(4.0 * kc).toFixed(2), rainMm: 0.0, deficitMm: +(4.0 * kc).toFixed(2), rainProbPct: 10 },
    ];
    const fallbackCurrent: CurrentWeatherSnapshot = {
      temperatureC: 25.4,
      humidityPct: 54,
      windKmh: 8.5,
      precipitationMm: 0,
      weatherCode: 1,
      conditionEn: 'Partly Cloudy',
      conditionHi: 'हल्के बादल',
      conditionHinglish: 'Halke Badal',
    };
    return buildSummary(fallbackDaily, smi, fallbackCurrent, 'Offline Fallback Model');
  }
}

function buildSummary(
  daily: DailyWaterBalance[],
  smi: number,
  current: CurrentWeatherSnapshot,
  source: IrrigationSummary['source']
): IrrigationSummary {
  const totalEt0Mm = Number(daily.reduce((a, b) => a + b.et0Mm, 0).toFixed(1));
  const totalEtcMm = Number(daily.reduce((a, b) => a + b.etcMm, 0).toFixed(1));
  const totalRainMm = Number(daily.reduce((a, b) => a + b.rainMm, 0).toFixed(1));
  const netDeficitMm = Number(Math.max(0, totalEtcMm - totalRainMm * 0.8).toFixed(1));
  const next48hRainProb = Math.max(daily[0]?.rainProbPct ?? 0, daily[1]?.rainProbPct ?? 0);

  if (next48hRainProb >= 65 || (smi >= 65 && netDeficitMm < 18)) {
    return {
      source,
      totalEt0Mm,
      totalEtcMm,
      totalRainMm,
      netDeficitMm,
      next48hRainProb,
      action: 'Hold Irrigation (Rain / Sufficient Moisture)',
      waterSavingPct: 22,
      englishAdvisory: `Hold irrigation for 3 days. Next 48h rain probability is ${next48hRainProb}% and soil moisture is ${smi}%. Estimated water saving: 22%.`,
      hindiAdvisory: `अगले 48 घंटे में ${next48hRainProb}% बारिश की संभावना है और मिट्टी की नमी ${smi}% है। सिंचाई 3 दिन बाद करें — लगभग 22% पानी बचेगा।`,
      current,
      daily,
    };
  }

  if (smi < 40 || netDeficitMm >= 26) {
    return {
      source,
      totalEt0Mm,
      totalEtcMm,
      totalRainMm,
      netDeficitMm,
      next48hRainProb,
      action: 'Irrigate Immediately',
      waterSavingPct: 18,
      englishAdvisory: `Moisture deficit is high (${netDeficitMm} mm over 8 days, moisture ${smi}%). Irrigate ~${Math.round(netDeficitMm * 0.85)} mm within 24 hours, preferably in early morning or evening.`,
      hindiAdvisory: `मिट्टी की नमी कम (${smi}%) है और 8-दिन की पानी की कमी ${netDeficitMm} mm है। अगले 24 घंटे में सुबह या शाम को लगभग ${Math.round(netDeficitMm * 0.85)} mm सिंचाई करें।`,
      current,
      daily,
    };
  }

  return {
    source,
    totalEt0Mm,
    totalEtcMm,
    totalRainMm,
    netDeficitMm,
    next48hRainProb,
    action: 'Schedule Light Irrigation',
    waterSavingPct: 20,
    englishAdvisory: `Moderate water demand (${netDeficitMm} mm deficit). Schedule light irrigation (~${Math.round(netDeficitMm * 0.7)} mm) in 48–72 hours to match crop growth stage.`,
    hindiAdvisory: `हल्की पानी की कमी (${netDeficitMm} mm) है। फसल की अवस्था के अनुसार 2–3 दिन में लगभग ${Math.round(netDeficitMm * 0.7)} mm हल्की सिंचाई करें।`,
    current,
    daily,
  };
}
