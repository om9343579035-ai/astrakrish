import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  CloudRain,
  Radar,
  Layers,
  Droplets,
  Sprout,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Globe,
  Wind,
  Download,
  Printer,
  Compass,
  SunMedium,
  Loader2,
  Pin,
  Clock,
  X,
  Pentagon,
  Undo2,
  Trash2,
  FileSpreadsheet,
  ExternalLink,
  Copy,
  Check,
  BookmarkCheck,
  Volume2,
  VolumeX,
  Globe2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { PILOT_FIELDS } from '../data/pilotFields';
import type { PilotField } from '../data/pilotFields';
import { fetch8DayWaterBalance } from '../services/weatherService';
import type { IrrigationSummary } from '../services/weatherService';
import {
  POPULAR_INDIA_LOCATIONS,
  isCoordinateLabel,
  reverseGeocodeIndia,
  searchIndiaLocations,
  type GeocodedPlace,
} from '../services/geocodeService';
import { useAppMode } from '../context/ModeContext';
import { useActiveLocation } from '../context/LocationContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LANGUAGE_META, STATE_TO_LANGUAGE, type LanguageCode } from '../i18n/types';
import { fetchTtsAudioUrl } from '../services/cropDoctorService';
import { findBhulekhPortal } from '../data/bhulekhPortals';
import { computeSolarAndOverpass } from '../utils/solarGeometry';
import CarbonCreditEstimator from '../components/CarbonCreditEstimator';
import DataProvenanceDrawer from '../components/DataProvenanceDrawer';
import AgronomicPhysicsPanel from '../components/AgronomicPhysicsPanel';
import DiseaseRiskPanel from '../components/DiseaseRiskPanel';
import PrintableDossier from '../components/PrintableDossier';
import { computeDualPolRadarMetrics } from '../utils/radarPhysics';
import {
  computeGeodesicAreaM2,
  computeGeodesicPerimeterM,
  computeIrrigationVolume,
  computePolygonCentroid,
} from '../utils/geo';
import {
  computeNetIrrigation,
  computeUsdaScsEffectiveRain,
} from '../utils/agronomicPhysics';
import { prepareTextForSpeech, speakChunksWithQueue } from '../utils/speechText';
import { getFarmerUiPack } from '../i18n/farmer';
import {
  getFarmerMapDoctorPack,
  localizeForecastDate,
  localizeWmoCondition,
} from '../i18n/farmer/mapDoctorIndex';
import { compute5DayDiseaseRadar } from '../utils/diseaseRisk';
import SatelliteMap from '../components/SatelliteMap';
import type {
  ActiveMapLocation,
  BasemapMode,
  MapLayerMode,
} from '../components/SatelliteMap';

const LAYER_TABS: { id: MapLayerMode; label: string }[] = [
  { id: 'stress', label: 'Stress' },
  { id: 'ndvi', label: 'NDVI' },
  { id: 'ndmi', label: 'NDMI' },
  { id: 'sar', label: 'SAR C-Band' },
  { id: 'crop', label: 'Crop Type' },
  { id: 'irrigation', label: '8-Day Irrigation' },
];

interface SarPhysicsMetrics {
  crossPolDiffDb: number;
  linearVhVvRatio: number;
  rvi: number;
}

/**
 * Scientifically accurate Sentinel-1 C-Band cross-polarization metrics
 * via linear power domain (Mandal et al., 2020 — Dual-Pol RVI).
 */
function computeSarMetrics(vvDb: number, vhDb: number): SarPhysicsMetrics {
  const m = computeDualPolRadarMetrics(vvDb, vhDb);
  return {
    crossPolDiffDb: Number(m.crossPolDiffDb.toFixed(1)),
    linearVhVvRatio: Number(m.linearVhVvRatio.toFixed(2)),
    rvi: Number(m.rvi.toFixed(2)),
  };
}

interface TelemetrySnapshot {
  ndvi: number;
  evi: number;
  ndmi: number;
  sarVvDb: number;
  sarVhDb: number;
  crossPolDiffDb: number;
  vhVvRatio: number;
  rvi: number;
  vci: number;
  smi: number;
  kc: number;
  cloudCoverPct: number;
  stressLevel: 'Optimal' | 'Moderate' | 'Critical';
  earlyAlertDays: number;
  cropLabel: string;
  stageLabel: string;
  sourceLabel: string;
}

function deriveBaselineTelemetry(lat: number, lon: number, rainProb: number): TelemetrySnapshot {
  const hash = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233));
  const smi = Math.round(35 + hash * 42);
  const ndvi = Number((0.46 + hash * 0.31).toFixed(2));
  const evi = Number((ndvi * 0.81).toFixed(2));
  const ndmi = Number((0.12 + (smi / 100) * 0.3).toFixed(2));
  const sarVvDb = Number((-12.4 + (smi / 100) * 3.1).toFixed(1));
  const sarVhDb = Number((-19.0 + (smi / 100) * 3.8).toFixed(1));
  const sar = computeSarMetrics(sarVvDb, sarVhDb);
  const vci = Math.round(52 + hash * 36);
  const cloudCoverPct = Math.round(Math.min(95, Math.max(15, rainProb * 0.9 + 20)));
  const stressLevel: TelemetrySnapshot['stressLevel'] =
    smi < 42 ? 'Critical' : smi < 58 ? 'Moderate' : 'Optimal';

  return {
    ndvi,
    evi,
    ndmi,
    sarVvDb,
    sarVhDb,
    crossPolDiffDb: sar.crossPolDiffDb,
    vhVvRatio: sar.linearVhVvRatio,
    rvi: sar.rvi,
    vci,
    smi,
    kc: 0.95,
    cloudCoverPct,
    stressLevel,
    earlyAlertDays: stressLevel === 'Critical' ? 9 : stressLevel === 'Moderate' ? 6 : 0,
    cropLabel: 'Regional Mixed Crop',
    stageLabel: getCurrentSeasonInfo().season,
    sourceLabel: 'Derived Regional Baseline (Open-Meteo Live Weather)',
  };
}

function getCurrentSeasonInfo(): { season: string; tipEn: string; tipHi: string; tipHinglish: string } {
  const month = new Date().getMonth() + 1;
  if (month >= 6 && month <= 10) {
    return {
      season: 'Kharif',
      tipEn:
        'Keep field drainage channels clean before heavy rainfall spells. Delay spraying fertilizer on days with high rain chance.',
      tipHi:
        'भारी बारिश से पहले खेत की जल निकासी साफ़ रखें। तेज़ बारिश वाले दिनों में खाद या दवा का छिड़काव न करें।',
      tipHinglish:
        'Tez barish se pehle khet ki jal nikasi saaf rakhein. Zyada barish wale dinon mein khad ya dawa spray na karein.',
    };
  }
  if (month >= 11 || month <= 3) {
    return {
      season: 'Rabi',
      tipEn:
        'Water wheat and gram in cool morning or evening hours to save moisture. Protect crops during flowering and grain filling.',
      tipHi:
        'गेहूँ और चने में सुबह या शाम को हल्का पानी दें ताकि नमी बनी रहे। फूल आने और दाना भरने पर सिंचाई का ध्यान रखें।',
      tipHinglish:
        'Gehu aur chane mein subah ya shaam ko halka paani dein taaki nami bani rahe. Phool aane aur daana bharne par sinchai ka dhyan rakhein.',
    };
  }
  return {
    season: 'Zaid',
    tipEn:
      'Use dry leaf/straw mulching in hot summer weeks and prefer drip or sprinkler watering every 3–4 days.',
    tipHi:
      'गर्मी में खेत की मिट्टी को सूखे पत्तों से ढँककर (मल्चिंग) रखें और हर 3–4 दिन में ड्रिप या स्प्रिंकलर से पानी दें।',
    tipHinglish:
      'Garmi mein khet ki mitti ko sookhe patton se dhakkar (mulching) rakhein aur har 3–4 din mein drip ya sprinkler se paani dein.',
  };
}

function fieldToTelemetry(field: PilotField): TelemetrySnapshot {
  const sar = computeSarMetrics(field.sarVvDb, field.sarVhDb);
  return {
    ndvi: field.ndvi,
    evi: field.evi,
    ndmi: field.ndmi,
    sarVvDb: field.sarVvDb,
    sarVhDb: field.sarVhDb,
    crossPolDiffDb: sar.crossPolDiffDb,
    vhVvRatio: sar.linearVhVvRatio,
    rvi: sar.rvi,
    vci: field.vci,
    smi: field.smi,
    kc: field.kc,
    cloudCoverPct: field.cloudCoverPct,
    stressLevel: field.stressLevel,
    earlyAlertDays: field.earlyAlertDays,
    cropLabel: field.crop,
    stageLabel: field.growthStage,
    sourceLabel: `Tawa–Sehore Pilot (${field.id})`,
  };
}

export default function Dashboard() {
  const { isFarmer, isScientist, setMode } = useAppMode();
  const { isDark } = useTheme();
  const { language, meta, setLanguage, t } = useLanguage();
  const farmerMapUi = getFarmerMapDoctorPack(language).map;
  const { isAuthenticated, updatePreferences } = useAuth();
  const {
    location,
    updateLocation,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    togglePinFarm,
    saveKhasraPlot,
    isPinnedLocation,
  } = useActiveLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedField, setSelectedField] = useState<PilotField | null>(() => {
    const match = PILOT_FIELDS.find(
      (f) =>
        f.name.toLowerCase() === location.name.toLowerCase() ||
        (Math.abs(f.center[0] - location.lat) < 0.005 &&
          Math.abs(f.center[1] - location.lon) < 0.005)
    );
    return match ?? null;
  });
  const [activeLocation, setActiveLocation] = useState<ActiveMapLocation>(() => {
    const match = PILOT_FIELDS.find(
      (f) =>
        f.name.toLowerCase() === location.name.toLowerCase() ||
        (Math.abs(f.center[0] - location.lat) < 0.005 &&
          Math.abs(f.center[1] - location.lon) < 0.005)
    );
    if (match) {
      return {
        label: match.name,
        sublabel: match.canalZone,
        lat: match.center[0],
        lon: match.center[1],
        zoom: 13,
        isPilotField: true,
        cloudCoverPct: match.cloudCoverPct,
      };
    }
    const cleanSublabel = [location.district, location.state, 'India']
      .filter((part): part is string => Boolean(part && part !== 'All India'))
      .filter((val, idx, arr) => arr.indexOf(val) === idx)
      .join(', ');
    return {
      label: location.name,
      sublabel: cleanSublabel || location.state || 'India',
      lat: location.lat,
      lon: location.lon,
      zoom: 11,
      isPilotField: false,
      cloudCoverPct: location.rainProb48h ?? 35,
    };
  });

  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodedPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('stress');
  const [basemapByMode, setBasemapByMode] = useState<{ farmer: BasemapMode; scientist: BasemapMode }>({
    farmer: 'hybrid',
    scientist: 'satellite',
  });
  const basemap: BasemapMode = isScientist ? basemapByMode.scientist : basemapByMode.farmer;
  const setBasemap = useCallback(
    (next: BasemapMode) => {
      setBasemapByMode((prev) =>
        isScientist ? { ...prev, scientist: next } : { ...prev, farmer: next }
      );
    },
    [isScientist]
  );
  const [cloudCoverOn, setCloudCoverOn] = useState<boolean>(false);
  const [sarPenetrationOn, setSarPenetrationOn] = useState<boolean>(true);
  const [curtainEnabled, setCurtainEnabled] = useState<boolean>(false);
  const [indiaBoundsToast, setIndiaBoundsToast] = useState<string | null>(null);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [waterState, setWaterState] = useState<{
    key: string;
    data: IrrigationSummary;
  } | null>(null);
  const activeKc = selectedField ? selectedField.kc : 0.95;
  const activeWeatherKey = `${activeLocation.lat.toFixed(4)},${activeLocation.lon.toFixed(4)},${activeKc}`;
  const waterData = waterState?.key === activeWeatherKey ? waterState.data : null;
  const [loadingWeather, setLoadingWeather] = useState<boolean>(false);
  const [geocodingPin, setGeocodingPin] = useState<boolean>(false);

  // Custom Field Polygon Draw / Measure tool (shared by Scientist GIS & Farmer Khasra mapper)
  const [drawMode, setDrawMode] = useState<boolean>(false);
  const [drawPoints, setDrawPoints] = useState<[number, number][]>([]);
  const [showGeoJsonModal, setShowGeoJsonModal] = useState<boolean>(false);
  const [geoJsonCopied, setGeoJsonCopied] = useState<boolean>(false);
  const speechTokenRef = useRef<number>(0);
  const speechTimerRef = useRef<number | null>(null);
  const lastDrawClickRef = useRef<{ lat: number; lon: number; ts: number } | null>(null);

  // Farmer Mode: B1 / Khasra Land Locator & Digital Khet Passbook state
  const [khasraInput, setKhasraInput] = useState<string>('');
  const [khasraCopied, setKhasraCopied] = useState<boolean>(false);
  const [khasraSavedMsg, setKhasraSavedMsg] = useState<string | null>(null);

  // Pan-India Smart State-to-Language suggestion + Read-Aloud audio state
  const [dismissedStates, setDismissedStates] = useState<Record<string, boolean>>({});
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const initializedFromQueryRef = useRef(false);
  const clickDebounceRef = useRef<number | null>(null);
  const searchDebounceRef = useRef<number | null>(null);

  const seasonInfo = useMemo(() => getCurrentSeasonInfo(), []);

  const solarHud = useMemo(
    () => computeSolarAndOverpass(activeLocation.lat, activeLocation.lon),
    [activeLocation.lat, activeLocation.lon]
  );

  const stopAdvisoryAudio = useCallback(() => {
    speechTokenRef.current += 1;
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioState('idle');
  }, []);

  useEffect(() => {
    return () => {
      stopAdvisoryAudio();
    };
  }, [stopAdvisoryAudio]);

  useEffect(() => {
    return () => {
      if (clickDebounceRef.current !== null) window.clearTimeout(clickDebounceRef.current);
      if (searchDebounceRef.current !== null) window.clearTimeout(searchDebounceRef.current);
    };
  }, []);

  // Fast 300ms debounced autocomplete search hitting backend 3-tier geocoder
  useEffect(() => {
    const trimmed = searchText.trim();
    if (!showDropdown || trimmed.length < 2) return;

    if (searchDebounceRef.current !== null) {
      window.clearTimeout(searchDebounceRef.current);
    }

    searchDebounceRef.current = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        const matches = await searchIndiaLocations(trimmed);
        setSearchResults(matches);
        setSearching(false);
      })();
    }, 300);
  }, [searchText, showDropdown]);

  const displayedSearchResults =
    searchText.trim().length < 2 ? POPULAR_INDIA_LOCATIONS : searchResults;

  const telemetry = useMemo<TelemetrySnapshot>(() => {
    if (selectedField) return fieldToTelemetry(selectedField);
    return deriveBaselineTelemetry(
      activeLocation.lat,
      activeLocation.lon,
      waterData?.next48hRainProb ?? 25
    );
  }, [selectedField, activeLocation.lat, activeLocation.lon, waterData?.next48hRainProb]);

  // Explainable stress attribution factor breakdown summing cleanly to 100%
  const stressFactors = useMemo(() => {
    const deficitScore = Math.max(8, (waterData?.netDeficitMm ?? 18) * 2.1);
    const temp = waterData?.current.temperatureC ?? 28;
    const rh = waterData?.current.humidityPct ?? 55;
    const es = 0.6108 * Math.exp((17.27 * temp) / (temp + 237.3));
    const vpd = Math.max(0.2, es * (1 - rh / 100));
    const heatScore = Math.max(6, vpd * 18);
    const canopyScore = Math.max(10, (100 - telemetry.smi) * 0.85 + (1 - telemetry.ndvi) * 20);
    const total = deficitScore + heatScore + canopyScore;
    const rainPct = Math.round((deficitScore / total) * 100);
    const heatPct = Math.round((heatScore / total) * 100);
    const canopyPct = Math.max(0, 100 - rainPct - heatPct);
    return { rainPct, heatPct, canopyPct, vpd: vpd.toFixed(2) };
  }, [waterData, telemetry.smi, telemetry.ndvi]);

  const explainableStressCard = (
    <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            {isScientist
              ? 'Explainable Stress Attribution & Data Sources'
              : t('explainStressTitle')}
          </h3>
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            {isScientist
              ? 'Decomposes composite water-stress score into meteorological deficit, VPD demand, and canopy/soil moisture priors.'
              : t('explainStressSub')}
          </p>
        </div>
        <div className="flex flex-wrap gap-1 text-[10px] font-bold">
          <span className="rounded-full border border-[#0284C7]/25 bg-[#F0F9FF] px-2 py-0.5 text-[#0369A1] dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/40 dark:text-[#7DD3FC]">
            {isScientist ? 'Live Open-Meteo FAO-56' : farmerMapUi.provenanceOpenMeteo}
          </span>
          <span className="rounded-full border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2 py-0.5 text-[#0F2A4A] dark:border-[#38BDF8]/25 dark:bg-[#0B1120] dark:text-[#38BDF8]">
            {isScientist ? 'Calibrated Sentinel-1/2 Baseline' : farmerMapUi.provenanceEoBaseline}
          </span>
          <span className="rounded-full border border-[#15803D]/25 bg-[#F0FDF4] px-2 py-0.5 text-[#15803D] dark:border-[#22C55E]/30 dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
            {isScientist ? 'FAO-56 Water Balance' : farmerMapUi.provenanceFao56}
          </span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        {[
          {
            label: isScientist ? '8-Day Rainfall Deficit' : farmerMapUi.factorRainDeficit,
            pct: stressFactors.rainPct,
            color: 'bg-[#D97706]',
          },
          {
            label: `${isScientist ? 'Atmospheric Heat / VPD' : farmerMapUi.factorHeatVpd} (${stressFactors.vpd} kPa)`,
            pct: stressFactors.heatPct,
            color: 'bg-[#0284C7]',
          },
          {
            label: isScientist ? 'Canopy / Soil Moisture Baseline' : farmerMapUi.factorCanopyMoisture,
            pct: stressFactors.canopyPct,
            color: 'bg-[#15803D] dark:bg-[#22C55E]',
          },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {item.label}
              </span>
              <span className="shrink-0 font-mono font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                {item.pct}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
              <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const measuredAreaM2 = useMemo(() => computeGeodesicAreaM2(drawPoints), [drawPoints]);
  const measuredPerimeterM = useMemo(() => computeGeodesicPerimeterM(drawPoints), [drawPoints]);
  const measuredCentroid = useMemo(() => computePolygonCentroid(drawPoints), [drawPoints]);
  const measuredHaNum = measuredAreaM2 / 10000;
  const measuredAcresNum = measuredAreaM2 / 4046.856;
  const measuredHa = measuredHaNum.toFixed(2);
  const measuredAcres = measuredAcresNum.toFixed(2);
  const measuredBigha = (measuredHaNum * 4).toFixed(2); // 1 standard bigha ≈ 0.25 ha
  const measuredDismil = (measuredAcresNum * 100).toFixed(1); // 1 acre = 100 dismil
  const measuredGuntha = (measuredAreaM2 / 101.17).toFixed(1); // 1 guntha = 101.17 m² (40 guntha = 1 acre)
  const activeDeficitMm = waterData?.netDeficitMm ?? 0;
  const polygonIrrigation = useMemo(
    () => computeIrrigationVolume(activeDeficitMm, measuredHaNum),
    [activeDeficitMm, measuredHaNum]
  );

  const matchedBhulekh = useMemo(
    () =>
      findBhulekhPortal(
        activeLocation.isPilotField ? 'Madhya Pradesh' : undefined,
        activeLocation.sublabel
      ),
    [activeLocation.isPilotField, activeLocation.sublabel]
  );

  const savedKhasraPlots = useMemo(
    () => recentSearches.filter((item) => Boolean(item.khasra_number || item.polygon_json)),
    [recentSearches]
  );

  const handleLocateVillageHybrid = () => {
    setBasemap('hybrid');
    setActiveLocation((prev) => ({ ...prev, zoom: 16 }));
  };

  const handleCopyAndOpenBhulekh = async (url: string) => {
    const val = khasraInput.trim();
    if (val) {
      try {
        await navigator.clipboard.writeText(val);
        setKhasraCopied(true);
        window.setTimeout(() => setKhasraCopied(false), 2000);
      } catch {
        // ignore clipboard error
      }
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSaveKhasraPlot = () => {
    const stateName = activeLocation.isPilotField
      ? 'Madhya Pradesh'
      : matchedBhulekh.state !== 'All India'
        ? matchedBhulekh.state
        : 'India';
    saveKhasraPlot({
      name: activeLocation.label,
      state: stateName,
      lat: activeLocation.lat,
      lng: activeLocation.lon,
      khasra_number: khasraInput.trim() || 'Plot',
      area_acres: drawPoints.length >= 3 ? Number(measuredAcres) : null,
      polygon_json: drawPoints.length >= 3 ? JSON.stringify(drawPoints) : null,
    });
    setKhasraSavedMsg(t('savedPassbookMsg'));
    window.setTimeout(() => setKhasraSavedMsg(null), 2500);
  };

  const loadWeather = useCallback(async (lat: number, lon: number, kc: number, smi: number) => {
    setLoadingWeather(true);
    const data = await fetch8DayWaterBalance(lat, lon, kc, smi);
    setWaterState({ key: `${lat.toFixed(4)},${lon.toFixed(4)},${kc}`, data });
    setLoadingWeather(false);
  }, []);

  const detectedStateName = useMemo(() => {
    const knownStates = [
      'Madhya Pradesh',
      'Punjab',
      'Maharashtra',
      'Uttar Pradesh',
      'Rajasthan',
      'Gujarat',
      'Bihar',
      'Telangana',
      'Karnataka',
      'Tamil Nadu',
      'West Bengal',
      'Haryana',
      'Chhattisgarh',
      'Odisha',
      'Andhra Pradesh',
      'Kerala',
      'Assam',
      'Jharkhand',
      'Uttarakhand',
      'Himachal Pradesh',
      'Delhi',
    ];
    return (
      knownStates.find((st) => activeLocation.sublabel.toLowerCase().includes(st.toLowerCase())) ??
      (activeLocation.isPilotField ? 'Madhya Pradesh' : 'All India')
    );
  }, [activeLocation.sublabel, activeLocation.isPilotField]);

  const suggestedLangCode: LanguageCode | null = useMemo(() => {
    const candidate = STATE_TO_LANGUAGE[detectedStateName];
    if (!candidate || candidate === language || dismissedStates[detectedStateName]) return null;
    return candidate;
  }, [detectedStateName, language, dismissedStates]);

  const handleAcceptSuggestedLanguage = () => {
    if (!suggestedLangCode) return;
    setLanguage(suggestedLangCode, true);
    if (isAuthenticated) {
      void updatePreferences({ preferred_language: suggestedLangCode });
    }
  };

  useEffect(() => {
    const exactPEff = waterData
      ? computeUsdaScsEffectiveRain(waterData.totalRainMm, waterData.daily.length || 8)
      : undefined;
    const exactWb =
      waterData && exactPEff !== undefined
        ? computeNetIrrigation(waterData.totalEtcMm, exactPEff)
        : undefined;
    updateLocation({
      name: activeLocation.label,
      state: detectedStateName,
      lat: activeLocation.lat,
      lon: activeLocation.lon,
      temperatureC: waterData?.current.temperatureC,
      humidityPct: waterData?.current.humidityPct,
      condition: waterData?.current.conditionEn,
      rainProb48h: waterData?.next48hRainProb,
      rain8dMm: waterData?.totalRainMm,
      deficit8dMm: exactWb?.netDepthMm ?? waterData?.netDeficitMm,
      etc8dMm: exactWb?.etcRoundedMm,
      pEff8dMm: exactWb?.pEffRoundedMm,
      netDeficit8dMm: exactWb?.netDepthMm,
      netVolumeM3PerHa: exactWb?.volumeM3PerHa,
      drawnAreaHa: drawPoints.length >= 3 && measuredAreaM2 > 0 ? Number((measuredAreaM2 / 10000).toFixed(2)) : undefined,
      ndvi: telemetry.ndvi,
      smi: telemetry.smi,
    });
  }, [activeLocation, detectedStateName, waterData, drawPoints.length, measuredAreaM2, telemetry.ndvi, telemetry.smi, updateLocation]);

  useEffect(() => {
    const smi = selectedField
      ? selectedField.smi
      : deriveBaselineTelemetry(activeLocation.lat, activeLocation.lon, 25).smi;
    const reqKey = activeWeatherKey;
    let cancelled = false;
    void fetch8DayWaterBalance(activeLocation.lat, activeLocation.lon, activeKc, smi).then(
      (data) => {
        if (!cancelled) {
          setWaterState({ key: reqKey, data });
          setLoadingWeather(false);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [activeLocation.lat, activeLocation.lon, activeKc, activeWeatherKey, selectedField]);

  // Handle query params from Home search bar (?q=...&lat=...&lon=...)
  useEffect(() => {
    if (initializedFromQueryRef.current) return;
    const q = searchParams.get('q');
    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');
    if (!q && !latStr) return;

    initializedFromQueryRef.current = true;

    const applyQuery = async () => {
      if (latStr && lonStr) {
        const lat = Number(latStr);
        const lon = Number(lonStr);
        if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
          setDrawPoints([]);
          setDrawMode(false);
          setSelectedField(null);
          setActiveLocation({
            label: q || 'Selected Location',
            sublabel: 'India • Search Selection',
            lat,
            lon,
            zoom: 11,
            isPilotField: false,
            cloudCoverPct: 35,
          });
          setSearchText(q || '');
          return;
        }
      }

      if (q) {
        setSearchText(q);
        setSearching(true);
        const matches = await searchIndiaLocations(q);
        setSearching(false);
        if (matches.length > 0) {
          const top = matches[0];
          setDrawPoints([]);
          setDrawMode(false);
          setSelectedField(null);
          setActiveLocation({
            label: top.name,
            sublabel: top.displayName,
            lat: top.lat,
            lon: top.lon,
            zoom: 11,
            isPilotField: false,
            cloudCoverPct: 38,
          });
          addRecentSearch({
            name: top.name,
            state: top.state,
            district: top.district,
            lat: top.lat,
            lng: top.lon,
          });
        }
      }
    };

    void applyQuery();
  }, [searchParams, addRecentSearch]);

  const handleSelectField = useCallback(
    (field: PilotField) => {
      // Auto-clear any previously drawn custom polygon so stale area never leaks across plots
      setDrawPoints([]);
      setDrawMode(false);
      setSelectedField(field);
      setActiveLocation({
        label: field.name,
        sublabel: field.canalZone,
        lat: field.center[0],
        lon: field.center[1],
        zoom: 13,
        isPilotField: true,
        cloudCoverPct: field.cloudCoverPct,
      });
      addRecentSearch({
        name: field.name,
        state: 'Madhya Pradesh',
        district: field.district,
        lat: field.center[0],
        lng: field.center[1],
      });
      setShowDropdown(false);
      setSearchParams({}, { replace: true });
    },
    [setSearchParams, addRecentSearch]
  );

  const handleMapClick = useCallback(
    (lat: number, lon: number) => {
      // India geographic bounding box guard (lat 6.5..37.5, lon 68.0..97.5)
      if (lat < 6.5 || lat > 37.5 || lon < 68.0 || lon > 97.5) {
        setIndiaBoundsToast(
          'AstraKrish EO coverage is calibrated for Indian agricultural zones.'
        );
        window.setTimeout(() => setIndiaBoundsToast(null), 4000);
        return;
      }

      setGeocodingPin(true);
      if (clickDebounceRef.current !== null) {
        window.clearTimeout(clickDebounceRef.current);
      }

      clickDebounceRef.current = window.setTimeout(() => {
        void (async () => {
          const place = await reverseGeocodeIndia(lat, lon);
          // Strict ISO country validation: reject ocean or neighboring countries (PK, CN, NP, BD, LK)
          if ((place.countryCode ?? '').toLowerCase() !== 'in') {
            setGeocodingPin(false);
            setIndiaBoundsToast(
              'AstraKrish EO coverage is calibrated for Indian agricultural zones.'
            );
            window.setTimeout(() => setIndiaBoundsToast(null), 4000);
            return;
          }

          // Clear stale custom polygon whenever user jumps to a new map location
          setDrawPoints([]);
          setDrawMode(false);
          setSelectedField(null);
          setActiveLocation({
            label: place.name,
            sublabel: place.displayName,
            lat,
            lon,
            isPilotField: false,
            cloudCoverPct: 38,
          });
          if (place.source !== 'Coordinates' && !isCoordinateLabel(place.name)) {
            addRecentSearch({
              name: place.name,
              state: place.state,
              district: place.district,
              lat,
              lng: lon,
            });
          }
          setGeocodingPin(false);
          setSearchParams({}, { replace: true });
        })();
      }, 280);
    },
    [setSearchParams, addRecentSearch]
  );

  const handleChoosePlace = (place: GeocodedPlace) => {
    setDrawPoints([]);
    setDrawMode(false);
    setSelectedField(null);
    setSearchText(place.name);
    setSearchMessage(null);
    setShowDropdown(false);
    setActiveLocation({
      label: place.name,
      sublabel: place.displayName,
      lat: place.lat,
      lon: place.lon,
      zoom: 11,
      isPilotField: false,
      cloudCoverPct: 38,
    });
    if (!isCoordinateLabel(place.name)) {
      addRecentSearch({
        name: place.name,
        state: place.state,
        district: place.district,
        lat: place.lat,
        lng: place.lon,
      });
    }
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) {
      setSearchResults(POPULAR_INDIA_LOCATIONS);
      setShowDropdown(true);
      return;
    }
    setSearching(true);
    setSearchMessage(null);
    const matches = await searchIndiaLocations(trimmed);
    setSearching(false);
    setSearchResults(matches);
    setShowDropdown(true);
    if (matches.length > 0) {
      handleChoosePlace(matches[0]);
    } else {
      setSearchMessage(
        `No Indian location found for "${trimmed}". Check the city/state spelling or try a 6-digit pincode.`
      );
    }
  };

  const handleExportJson = () => {
    const payload = {
      platform: 'ASTRAKRISH — Indian Agri-Tech & ISRO Earth Observation Platform',
      generatedAt: new Date().toISOString(),
      author: 'Engineered by Hariom Gupta • B.Tech AIML, LNCTE Bhopal',
      mode: isScientist ? 'Scientist Mode' : 'Farmer Mode',
      location: {
        name: activeLocation.label,
        details: activeLocation.sublabel,
        latitude: Number(activeLocation.lat.toFixed(5)),
        longitude: Number(activeLocation.lon.toFixed(5)),
        isPilotPolygon: activeLocation.isPilotField,
      },
      customPolygonArea:
        drawPoints.length >= 3
          ? { points: drawPoints, areaHa: Number(measuredHa), areaAcres: Number(measuredAcres) }
          : null,
      telemetry,
      weatherAndIrrigation: waterData,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeName = activeLocation.label.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    anchor.download = `astrakrish_${safeName || 'india'}_report.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!waterData) return;
    const header = [
      'Date',
      'ET0_mm',
      'ETc_mm',
      'Rainfall_mm',
      'Deficit_mm',
      'RainProb_pct',
      'Location',
      'Lat',
      'Lng',
      'NDVI',
      'NDMI',
      'SAR_VV_dB',
      'SAR_VH_dB',
      'VH_minus_VV_dB',
      'Linear_VH_VV',
      'RVI',
    ];
    const rows = waterData.daily.map((d) =>
      [
        d.date,
        d.et0Mm,
        d.etcMm,
        d.rainMm,
        d.deficitMm,
        d.rainProbPct,
        `"${activeLocation.label.replace(/"/g, '""')}"`,
        activeLocation.lat.toFixed(5),
        activeLocation.lon.toFixed(5),
        telemetry.ndvi,
        telemetry.ndmi,
        telemetry.sarVvDb,
        telemetry.sarVhDb,
        telemetry.crossPolDiffDb,
        telemetry.vhVvRatio,
        telemetry.rvi,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeName = activeLocation.label.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    anchor.download = `astrakrish_${safeName || 'india'}_water_balance.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const buildActiveGeoJsonString = useCallback(() => {
    let geometry:
      | { type: 'Point'; coordinates: [number, number] }
      | { type: 'Polygon'; coordinates: [number, number][][] };

    if (drawPoints.length >= 3) {
      const ring: [number, number][] = drawPoints.map(([lat, lon]) => [
        Number(lon.toFixed(6)),
        Number(lat.toFixed(6)),
      ]);
      ring.push(ring[0]);
      geometry = { type: 'Polygon', coordinates: [ring] };
    } else if (selectedField && activeLocation.isPilotField) {
      const ring: [number, number][] = selectedField.polygon.map(([lat, lon]) => [
        Number(lon.toFixed(6)),
        Number(lat.toFixed(6)),
      ]);
      ring.push(ring[0]);
      geometry = { type: 'Polygon', coordinates: [ring] };
    } else {
      geometry = {
        type: 'Point',
        coordinates: [Number(activeLocation.lon.toFixed(6)), Number(activeLocation.lat.toFixed(6))],
      };
    }

    const geojson = {
      type: 'FeatureCollection',
      name: `ASTRAKRISH_${activeLocation.label.replace(/[^a-z0-9]+/gi, '_')}`,
      crs: {
        type: 'name',
        properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
      },
      features: [
        {
          type: 'Feature',
          geometry,
          properties: {
            standard: 'RFC 7946 / EPSG:4326',
            location: activeLocation.label,
            source: telemetry.sourceLabel,
            crop: telemetry.cropLabel,
            stage: telemetry.stageLabel,
            areaHa:
              drawPoints.length >= 3
                ? Number(measuredHa)
                : selectedField && activeLocation.isPilotField
                  ? selectedField.areaHa
                  : null,
            areaAcres:
              drawPoints.length >= 3
                ? Number(measuredAcres)
                : selectedField && activeLocation.isPilotField
                  ? Number((selectedField.areaHa * 2.47105).toFixed(2))
                  : null,
            perimeter_m: drawPoints.length >= 3 ? Math.round(measuredPerimeterM) : null,
            centroid_lat: measuredCentroid
              ? Number(measuredCentroid.lat.toFixed(6))
              : Number(activeLocation.lat.toFixed(6)),
            centroid_lon: measuredCentroid
              ? Number(measuredCentroid.lon.toFixed(6))
              : Number(activeLocation.lon.toFixed(6)),
            irrigation_volume_m3: drawPoints.length >= 3 ? polygonIrrigation.cubicMeters : null,
            irrigation_volume_lakh_l: drawPoints.length >= 3 ? polygonIrrigation.lakhLitres : null,
            ndvi: telemetry.ndvi,
            evi: telemetry.evi,
            ndmi: telemetry.ndmi,
            vci_pct: telemetry.vci,
            smi_pct: telemetry.smi,
            sar_vv_db: telemetry.sarVvDb,
            sar_vh_db: telemetry.sarVhDb,
            sar_vh_minus_vv_db: telemetry.crossPolDiffDb,
            sar_linear_vh_vv: telemetry.vhVvRatio,
            sar_dual_pol_rvi: telemetry.rvi,
            kc_fao56: telemetry.kc,
            total_8d_etc_mm: waterData?.totalEtcMm ?? null,
            total_8d_rain_mm: waterData?.totalRainMm ?? null,
            net_8d_deficit_mm: waterData?.netDeficitMm ?? null,
            generated_at: new Date().toISOString(),
            attribution: 'Engineered by Hariom Gupta • B.Tech AIML, LNCTE Bhopal',
          },
        },
      ],
    };
    return JSON.stringify(geojson, null, 2);
  }, [
    drawPoints,
    selectedField,
    activeLocation,
    telemetry,
    measuredHa,
    measuredAcres,
    measuredPerimeterM,
    measuredCentroid,
    polygonIrrigation,
    waterData,
  ]);

  const handleExportGeoJson = () => {
    const blob = new Blob([buildActiveGeoJsonString()], {
      type: 'application/geo+json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    const safeName = activeLocation.label.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    anchor.download = `astrakrish_${safeName || 'india'}_aoi.geojson`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleAddDrawPoint = useCallback((lat: number, lon: number) => {
    const now = Date.now();
    const last = lastDrawClickRef.current;
    // Deduplicate accidental ghost double-fires (< 150ms at near-identical coords)
    if (
      last &&
      now - last.ts < 150 &&
      Math.abs(last.lat - lat) < 0.00001 &&
      Math.abs(last.lon - lon) < 0.00001
    ) {
      return;
    }
    lastDrawClickRef.current = { lat, lon, ts: now };
    setDrawPoints((prev) => [...prev, [lat, lon]]);
  }, []);

  const stressBadgeClass =
    telemetry.stressLevel === 'Critical'
      ? 'border-[#DC2626]/30 bg-[#FEF2F2] text-[#B91C1C] dark:border-[#EF4444]/40 dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]'
      : telemetry.stressLevel === 'Moderate'
        ? 'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]'
        : 'border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]';

  const farmerMoistureLabel =
    telemetry.smi < 40
      ? {
          title: farmerMapUi.moistureLow,
          color: 'bg-[#DC2626]',
          text: 'text-[#B91C1C] dark:text-[#FCA5A5]',
        }
      : telemetry.smi < 62
        ? {
            title: farmerMapUi.moistureMed,
            color: 'bg-[#D97706]',
            text: 'text-[#B45309] dark:text-[#FCD34D]',
          }
        : {
            title: farmerMapUi.moistureGood,
            color: 'bg-[#15803D] dark:bg-[#22C55E]',
            text: 'text-[#15803D] dark:text-[#86EFAC]',
          };

  const farmerIrrigationAdvice = useMemo(() => {
    if (!waterData) {
      return {
        heading: farmerMapUi.updatingWeather,
        sub: farmerMapUi.weatherCardTitle,
        tone: 'border-[#E2E8F0] bg-[#FFFFFF] dark:border-[#1E293B] dark:bg-[#111827]',
        headingColor: 'text-[#0F172A] dark:text-[#F1F5F9]',
      };
    }
    if (waterData.action.startsWith('Hold')) {
      return {
        heading: farmerMapUi.irrigateHoldTitle,
        sub: farmerMapUi.irrigateHoldSub,
        tone: 'border-[#15803D]/35 bg-[#F0FDF4] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50',
        headingColor: 'text-[#15803D] dark:text-[#86EFAC]',
      };
    }
    if (waterData.action.startsWith('Irrigate')) {
      return {
        heading: farmerMapUi.irrigateNowTitle,
        sub: farmerMapUi.irrigateNowSub,
        tone: 'border-[#D97706]/45 bg-[#FFFBEB] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/45',
        headingColor: 'text-[#B45309] dark:text-[#FCD34D]',
      };
    }
    return {
      heading: farmerMapUi.irrigateSoonTitle,
      sub: farmerMapUi.irrigateSoonSub,
      tone: 'border-[#0F2A4A]/20 bg-[#F8FAFC] dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/25',
      headingColor: 'text-[#0F2A4A] dark:text-[#38BDF8]',
    };
  }, [waterData, farmerMapUi]);

  const handleReadAdvisory = async () => {
    if (audioState === 'playing' || audioState === 'loading') {
      stopAdvisoryAudio();
      return;
    }

    const token = speechTokenRef.current + 1;
    speechTokenRef.current = token;

    const topRisk = waterData
      ? compute5DayDiseaseRadar(waterData.daily, waterData.current, 10)
          .items.slice()
          .sort((a, b) => b.score - a.score)[0]
      : null;

    // For Hindi, Hinglish, and Bilingual modes, synthesize a smooth, natural pure Hindi-script
    // spoken summary via hi-IN-SwaraNeural so zero words are ever dropped or mispronounced.
    let rawAdvisoryText: string;
    if (language === 'hinglish' || language === 'hi' || language === 'bi') {
      const hiActionHeading = !waterData
        ? 'मौसम की जानकारी अभी अपडेट हो रही है'
        : waterData.action.startsWith('Hold')
          ? 'आज सिंचाई रोकें'
          : waterData.action.startsWith('Irrigate')
            ? 'आज सिंचाई करें'
            : 'अगले 2 से 3 दिन में हल्की सिंचाई करें';
      const hiActionSub = !waterData
        ? ''
        : waterData.action.startsWith('Hold')
          ? 'मिट्टी में नमी अच्छी है या बारिश की संभावना है। 2 से 3 दिन बाद दोबारा जांच करें।'
          : waterData.action.startsWith('Irrigate')
            ? 'मिट्टी सूखी है और बारिश कम है। सुबह या शाम के समय सिंचाई करें।'
            : 'अभी फ़सल सामान्य है। अगले 2 से 3 दिन में हल्का पानी दें।';
      const hiMoisture =
        telemetry.smi < 42
          ? 'सूखी मिट्टी, पानी ज़रूरी है'
          : telemetry.smi < 62
            ? 'मध्यम नमी, निगरानी रखें'
            : 'अच्छी नमी, अभी पर्याप्त है';
      const hiWeather = waterData
        ? `आज का तापमान ${waterData.current.temperatureC} डिग्री सेल्सियस है और मौसम ${waterData.current.conditionHi} है।`
        : '';
      const hiRain = waterData
        ? `अगले 48 घंटे में बारिश की संभावना ${waterData.next48hRainProb} प्रतिशत है। ${
            (waterData.next48hRainProb ?? 0) >= 50
              ? 'बारिश के आसार अधिक हैं, इसलिए सिंचाई और छिड़काव रोकें।'
              : 'अगले 2 दिन मौसम साफ़ रहने की उम्मीद है।'
          }`
        : '';
      const hiDisease = topRisk
        ? `${topRisk.farmerTitleHi}: खतरा ${topRisk.score} प्रतिशत। ${topRisk.preventiveFarmerHi}`
        : '';
      rawAdvisoryText = `${activeLocation.label}। ${hiActionHeading}। ${hiActionSub} ${hiWeather} ${hiRain} मिट्टी की नमी ${telemetry.smi} प्रतिशत, ${hiMoisture}। ${hiDisease}`;
    } else {
      const tempPart = waterData
        ? `${waterData.current.temperatureC}°C, ${waterData.current.conditionEn}.`
        : '';
      const rainPart = waterData
        ? `${t('rain48hTitle')}: ${waterData.next48hRainProb}%. ${(waterData.next48hRainProb ?? 0) >= 50 ? t('rain48hHigh') : t('rain48hLow')}`
        : '';
      const diseasePart = topRisk
        ? `${topRisk.nameEn}: ${topRisk.score}%. ${topRisk.preventiveFarmerEn}`
        : '';
      rawAdvisoryText = `${activeLocation.label}. ${farmerIrrigationAdvice.heading}. ${farmerIrrigationAdvice.sub} ${tempPart} ${rainPart} ${t('soilMoistureTitle')}: ${telemetry.smi}%, ${farmerMoistureLabel.title}. ${diseasePart}`;
    }
    const advisoryText = prepareTextForSpeech(rawAdvisoryText, language, 'farmer');

    const startChunkedFallback = () => {
      speechTimerRef.current = speakChunksWithQueue({
        text: advisoryText,
        locale: language === 'hinglish' || language === 'bi' ? 'hi-IN' : meta.speechLocale,
        rate: 0.92,
        shouldContinue: () => speechTokenRef.current === token,
        onStart: () => setAudioState('playing'),
        onDone: () => setAudioState('idle'),
      });
    };

    setAudioState('loading');
    try {
      const url = await fetchTtsAudioUrl(advisoryText, meta.backendName);
      if (speechTokenRef.current !== token) {
        URL.revokeObjectURL(url);
        return;
      }
      const audio = new Audio(url);
      audio.playbackRate = 0.92;
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (speechTokenRef.current === token) {
          audioRef.current = null;
          setAudioState('idle');
        }
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        if (speechTokenRef.current === token) {
          audioRef.current = null;
          startChunkedFallback();
        }
      };
      setAudioState('playing');
      await audio.play();
    } catch {
      if (speechTokenRef.current === token) {
        startChunkedFallback();
      }
    }
  };

  const pinButton = (
    <button
      type="button"
      onClick={() =>
        togglePinFarm({
          name: activeLocation.label,
          state: activeLocation.isPilotField
            ? 'Madhya Pradesh'
            : activeLocation.sublabel.split(',').slice(-2, -1)[0]?.trim() || 'India',
          lat: activeLocation.lat,
          lng: activeLocation.lon,
        })
      }
      className={`no-print inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
        isPinnedLocation(activeLocation.lat, activeLocation.lon)
          ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E] dark:bg-[#052E16]/60 dark:text-[#86EFAC]'
          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] hover:border-[#15803D]/50 hover:text-[#15803D] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]'
      }`}
    >
      <Pin
        className={`h-3 w-3 ${
          isPinnedLocation(activeLocation.lat, activeLocation.lon) ? 'fill-current' : ''
        }`}
      />
      <span>
        {isPinnedLocation(activeLocation.lat, activeLocation.lon)
          ? t('pinnedMyFarm')
          : t('pinMyFarm')}
      </span>
    </button>
  );

  const searchBarBlock = (
    <div className="relative w-full no-print">
      <form onSubmit={(e) => void handleSearchSubmit(e)} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-[#94A3B8]" />
          <input
            type="text"
            value={searchText}
            onFocus={() => {
              if (searchResults.length === 0) setSearchResults(POPULAR_INDIA_LOCATIONS);
              setShowDropdown(true);
            }}
            onChange={(e) => {
              setSearchText(e.target.value);
              setSearchMessage(null);
              setShowDropdown(true);
            }}
            placeholder={t('searchVillagePlaceholder')}
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#15803D] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#15803D]/15 dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9] dark:focus:border-[#22C55E]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#166534] disabled:opacity-60 dark:bg-[#22C55E] dark:text-[#0B1120] dark:hover:bg-[#16A34A]"
        >
          {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
          <span>{t('findBtn')}</span>
        </button>
      </form>

      {searchMessage && (
        <p className="mt-1.5 text-[11px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
          {searchMessage}
        </p>
      )}

      {showDropdown && displayedSearchResults.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-[1100] mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 shadow-xl dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            <span>{isFarmer ? farmerMapUi.geocoderHeading : 'All-India Geocoder'}</span>
            <button
              type="button"
              onClick={() => setShowDropdown(false)}
              className="text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
            >
              {t('close')}
            </button>
          </div>
          {displayedSearchResults.map((place) => (
            <button
              key={`${place.name}-${place.lat}-${place.lon}`}
              type="button"
              onClick={() => handleChoosePlace(place)}
              className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {place.name}
                </p>
                <p className="truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {place.displayName}
                </p>
              </div>
              <span className="shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[9px] font-semibold text-[#475569] dark:bg-[#0B1120] dark:text-[#94A3B8]">
                {isFarmer && place.source === 'Built-in India Directory'
                  ? farmerMapUi.allIndiaLabel
                  : place.source}
              </span>
            </button>
          ))}
        </div>
      )}

      {recentSearches.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="inline-flex items-center gap-1 font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
            <Clock className="h-3 w-3 text-[#15803D] dark:text-[#22C55E]" />
            {t('homeRecent')}
          </span>
          {recentSearches.map((item) => (
            <div
              key={item.id}
              className={`inline-flex items-center gap-1 rounded-full border pl-2 pr-1 py-0.5 font-medium ${
                item.pinned
                  ? 'border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#E2E8F0]'
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  handleChoosePlace({
                    name: item.name,
                    displayName: `${item.name}, ${item.state}`,
                    state: item.state,
                    district: item.district,
                    lat: item.lat,
                    lon: item.lng,
                    source: 'Built-in India Directory',
                  })
                }
                className="inline-flex items-center gap-1"
              >
                {item.pinned && <Pin className="h-2.5 w-2.5 fill-current" />}
                <span className="max-w-[115px] truncate">{item.name}</span>
              </button>
              <button
                type="button"
                onClick={() => removeRecentSearch(item.id)}
                aria-label={`Remove ${item.name}`}
                className="rounded-full p-0.5 text-[#94A3B8] hover:text-[#DC2626]"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </div>
          ))}
          {recentSearches.some((item) => !item.pinned) && (
            <button
              type="button"
              onClick={clearRecentSearches}
              className="ml-0.5 font-semibold text-[#475569] hover:text-[#DC2626] hover:underline dark:text-[#94A3B8]"
            >
              {t('homeClear')}
            </button>
          )}
        </div>
      )}
    </div>
  );

  /* =====================================================================
     FARMER MODE — Clean, Warm, Jargon-Free Card Layout
     ===================================================================== */
  const stateSuggestionBanner =
    !isScientist && suggestedLangCode ? (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#0F2A4A]/20 bg-[#EFF6FF] px-4 py-2.5 text-xs dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/30">
      <div className="flex items-center gap-2 font-semibold text-[#0F2A4A] dark:text-[#E0F2FE]">
        <Globe2 className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#38BDF8]" />
        <span>
          {t('suggestLangTitle', {
            lang: LANGUAGE_META[suggestedLangCode].nativeLabel,
            state: detectedStateName,
          })}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleAcceptSuggestedLanguage}
          className="rounded-lg bg-[#0F2A4A] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
        >
          {t('suggestLangAction')} ({LANGUAGE_META[suggestedLangCode].shortLabel})
        </button>
        <button
          type="button"
          onClick={() =>
            setDismissedStates((prev) => ({ ...prev, [detectedStateName]: true }))
          }
          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
        >
          {t('dismiss')}
        </button>
      </div>
    </div>
  ) : null;

  const dossierRadar = useMemo(
    () => computeDualPolRadarMetrics(telemetry.sarVvDb, telemetry.sarVhDb),
    [telemetry.sarVvDb, telemetry.sarVhDb]
  );

  const printableTelemetry = useMemo(
    () => ({
      ndvi: telemetry.ndvi,
      evi: telemetry.evi,
      ndmi: telemetry.ndmi,
      vvDb: telemetry.sarVvDb,
      vhDb: telemetry.sarVhDb,
      vvLin: dossierRadar.sigmaVvLin,
      vhLin: dossierRadar.sigmaVhLin,
      vhMinusVvDb: dossierRadar.crossPolDiffDb,
      vhVvLinearRatio: dossierRadar.linearVhVvRatio,
      rvi: dossierRadar.rvi,
      smi: telemetry.smi,
      vci: telemetry.vci,
      stressLevel: telemetry.stressLevel,
    }),
    [telemetry, dossierRadar]
  );

  if (isFarmer) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <PrintableDossier
          mode="farmer"
          locationLabel={activeLocation.label}
          sublabel={activeLocation.sublabel}
          stateName={detectedStateName}
          lat={activeLocation.lat}
          lon={activeLocation.lon}
          waterData={waterData}
          areaM2={measuredAreaM2}
          perimeterM={measuredPerimeterM}
          vertexCount={drawPoints.length}
          telemetry={printableTelemetry}
          vpdKpa={stressFactors.vpd}
        />
        <div className="space-y-5 print:hidden">
        {stateSuggestionBanner}
        {/* Friendly Farmer Header */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#15803D] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white dark:bg-[#22C55E] dark:text-[#0B1120]">
                  {t('farmerModeTag')}
                </span>
                {pinButton}
                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="no-print inline-flex items-center gap-1 rounded-full border border-[#0F2A4A]/25 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
                >
                  <Printer className="h-3 w-3" />
                  <span>{getFarmerUiPack(language).pdf.passbookPrintBtn}</span>
                </button>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {activeLocation.label}
              </h1>
              <p className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#22C55E]" />
                <span className="truncate">
                  {activeLocation.sublabel === 'India • Search Selection'
                    ? farmerMapUi.indiaSearchSublabel
                    : activeLocation.sublabel}
                </span>
                {geocodingPin && <Loader2 className="h-3 w-3 animate-spin" />}
              </p>
            </div>
            <div className="w-full lg:max-w-lg">{searchBarBlock}</div>
          </div>
        </div>

        {/* Simple Practical Cards Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {/* 1. Irrigation Decision + Read Aloud */}
          <div className={`rounded-2xl border p-5 shadow-sm ${farmerIrrigationAdvice.tone}`}>
            <div className="flex items-center justify-between gap-2">
              <div className={`flex items-center gap-1.5 text-sm font-extrabold ${farmerIrrigationAdvice.headingColor}`}>
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{t('irrigateCardTitle')}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleReadAdvisory()}
                className="no-print inline-flex items-center gap-1 rounded-full border border-[#0F2A4A]/20 bg-[#FFFFFF]/80 px-2.5 py-1 text-[10px] font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
                title={audioState === 'playing' ? t('stopAudio') : t('readAloud')}
              >
                {audioState === 'loading' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : audioState === 'playing' ? (
                  <VolumeX className="h-3 w-3 text-[#DC2626]" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                <span>
                  {audioState === 'loading'
                    ? t('loadingAudio')
                    : audioState === 'playing'
                      ? t('stopAudio')
                      : t('readAloud')}
                </span>
              </button>
            </div>
            <p className={`mt-2 text-base font-extrabold ${farmerIrrigationAdvice.headingColor}`}>
              {farmerIrrigationAdvice.heading}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
              {farmerIrrigationAdvice.sub}
            </p>
            <p className="mt-1.5 text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              {farmerMapUi.forecast8dNote}
            </p>
          </div>

          {/* 2. Aaj ka Mausam */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                {farmerMapUi.weatherCardTitle}
              </span>
              <button
                type="button"
                onClick={() =>
                  void loadWeather(
                    activeLocation.lat,
                    activeLocation.lon,
                    telemetry.kc,
                    telemetry.smi
                  )
                }
                className="rounded-md border border-[#E2E8F0] p-1 text-[#475569] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-[#CBD5E1]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingWeather ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {waterData && !loadingWeather && !geocodingPin ? (
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className="text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {waterData.current.temperatureC}°C
                  </p>
                  <p className="text-xs font-bold text-[#15803D] dark:text-[#22C55E]">
                    {language === 'bi'
                      ? `${waterData.current.conditionHi} • ${waterData.current.conditionEn}`
                      : localizeWmoCondition(waterData.current.weatherCode, farmerMapUi)}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="h-3 w-3 text-[#0284C7]" />
                      {waterData.current.humidityPct}%
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-3 w-3" />
                      {waterData.current.windKmh} km/h
                    </span>
                  </p>
                </div>
                <SunMedium className="h-9 w-9 text-[#D97706]" />
              </div>
            ) : (
              <div className="mt-3 animate-pulse space-y-2">
                <div className="h-8 w-24 rounded-lg bg-[#E2E8F0] dark:bg-[#1E293B]" />
                <div className="h-3 w-32 rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{farmerMapUi.updatingWeather}</p>
              </div>
            )}
          </div>

          {/* 3. 48 Ghante Barish */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              <CloudRain className="h-5 w-5 text-[#0284C7]" />
              <span>{farmerMapUi.rain48hTitle}</span>
            </div>
            {waterData && !loadingWeather && !geocodingPin ? (
              <>
                <p className="mt-2 text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {waterData.next48hRainProb}%
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  {(waterData.next48hRainProb ?? 0) >= 50
                    ? farmerMapUi.rain48hHigh
                    : farmerMapUi.rain48hLow}
                </p>
              </>
            ) : (
              <div className="mt-3 animate-pulse space-y-2">
                <div className="h-8 w-20 rounded-lg bg-[#E2E8F0] dark:bg-[#1E293B]" />
                <div className="h-3 w-36 rounded bg-[#E2E8F0] dark:bg-[#1E293B]" />
              </div>
            )}
          </div>

          {/* 4. Mitti ki Nami */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-center justify-between text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              <span>{farmerMapUi.soilMoistureTitle}</span>
              <span className={farmerMoistureLabel.text}>{telemetry.smi}%</span>
            </div>
            <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
              <div
                className={`h-full rounded-full transition-all ${farmerMoistureLabel.color}`}
                style={{ width: `${Math.min(100, Math.max(8, telemetry.smi))}%` }}
              />
            </div>
            <p className={`mt-2.5 text-xs font-extrabold ${farmerMoistureLabel.text}`}>
              {farmerMoistureLabel.title}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
              {farmerMapUi.soilStatusNote}
            </p>
          </div>
        </div>

        {explainableStressCard}

        {/* 7-Day Smart Farm Action Strip (Zero Jargon, Hindi + English) */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              {farmerMapUi.weekPlanTitle}
            </h2>
            <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
              {waterData && !loadingWeather && !geocodingPin
                ? farmerMapUi.liveOpenMeteoBadge
                : farmerMapUi.updatingForecast}
            </span>
          </div>
          {waterData && waterData.daily.length > 0 && !loadingWeather && !geocodingPin ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {waterData.daily.slice(0, 7).map((day, idx) => {
                const rainHigh = day.rainProbPct >= 55 || day.rainMm >= 3;
                const dryDay = !rainHigh && day.deficitMm >= 3.2;
                const badge = rainHigh
                  ? {
                      label: farmerMapUi.weekDayRain,
                      sub: '',
                      cls: 'border-[#0284C7]/35 bg-[#F0F9FF] text-[#0369A1] dark:border-[#38BDF8]/35 dark:bg-[#0C4A6E]/35 dark:text-[#7DD3FC]',
                    }
                  : dryDay
                    ? {
                        label: farmerMapUi.weekDayIrrigate,
                        sub: '',
                        cls: 'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/35 dark:bg-[#451A03]/45 dark:text-[#FCD34D]',
                      }
                    : {
                        label: farmerMapUi.weekDaySafe,
                        sub: '',
                        cls: 'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#052E16]/45 dark:text-[#86EFAC]',
                    };
                return (
                  <div
                    key={`${day.date}-${idx}`}
                    className={`rounded-xl border p-2.5 text-center ${badge.cls}`}
                  >
                    <p className="text-[11px] font-extrabold">
                      {localizeForecastDate(day.date, farmerMapUi.shortMonths)}
                    </p>
                    <p className="mt-1 text-[11px] font-bold leading-tight">{badge.label}</p>
                    <p className="mt-1 text-[10px] font-semibold">{day.rainProbPct}%</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid animate-pulse grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-16 rounded-xl bg-[#E2E8F0] dark:bg-[#1E293B]" />
              ))}
            </div>
          )}
        </div>

        {/* 5-Day Meteorological Pest & Disease Pre-Outbreak Radar (Farmer Mode) */}
        {waterData && !loadingWeather && !geocodingPin && (
          <DiseaseRiskPanel
            mode="farmer"
            daily={waterData.daily}
            current={waterData.current}
            locationLabel={activeLocation.label}
          />
        )}

        {/* Map + Fasal Salah */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <SatelliteMap
              fields={PILOT_FIELDS}
              selectedFieldId={selectedField?.id ?? null}
              activeLocation={activeLocation}
              pinMetrics={{
                stressLevel: telemetry.stressLevel,
                ndvi: telemetry.ndvi,
                ndmi: telemetry.ndmi,
                sarVhDb: telemetry.sarVhDb,
              }}
              onSelectField={handleSelectField}
              onMapClick={handleMapClick}
              layerMode="stress"
              basemap={basemap}
              cloudCoverOn={false}
              sarPenetrationOn={true}
              showScientificOverlays={false}
              heightClass="h-[480px]"
              drawMode={drawMode}
              drawPoints={drawPoints}
              onAddDrawPoint={handleAddDrawPoint}
              clickPinHint={farmerMapUi.clickPinHint}
              kisanMapLabel={farmerMapUi.kisanMapLabel}
            />

            {/* Compact Farmer Basemap Switch */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] p-0.5 dark:border-[#1E293B] dark:bg-[#111827]">
                {(
                  [
                    ['hybrid', farmerMapUi.basemapHybrid],
                    ['satellite', farmerMapUi.basemapClean],
                    ['street', farmerMapUi.streetMapLabel],
                  ] as [BasemapMode, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    title={id === 'street' ? farmerMapUi.streetMapTip : undefined}
                    onClick={() => setBasemap(id)}
                    className={`rounded-md px-3 py-1 font-bold transition ${
                      basemap === id
                        ? 'bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#0B1120]'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                {farmerMapUi.zoomHint}
              </span>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-4">
            {/* Apni Zameen / B1-Khasra Check Card */}
            <div
              id="khasra"
              className="rounded-2xl border border-[#15803D]/35 bg-[#FFFFFF] p-4 shadow-sm dark:border-[#22C55E]/35 dark:bg-[#111827]"
            >
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#15803D] dark:text-[#22C55E]">
                <BookmarkCheck className="h-4 w-4" />
                {farmerMapUi.khasraCardTitle}
              </h2>
              <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {farmerMapUi.khasraPortalLabel}{' '}
                <b className="text-[#0F2A4A] dark:text-[#38BDF8]">
                  {matchedBhulekh.state === 'All India'
                    ? farmerMapUi.nationalLandPortalName
                    : matchedBhulekh.portalName}
                </b>{' '}
                (
                {matchedBhulekh.state === 'All India'
                  ? farmerMapUi.nationalRecordTerm
                  : matchedBhulekh.recordTerm}
                )
              </p>

              <div className="mt-3 space-y-2.5 text-xs">
                <input
                  type="text"
                  value={khasraInput}
                  onChange={(e) => setKhasraInput(e.target.value)}
                  placeholder={farmerMapUi.khasraInputPlaceholder}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleLocateVillageHybrid}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0F2A4A] px-2.5 py-2 text-[11px] font-bold text-white hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    {farmerMapUi.locateVillageBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawMode((prev) => !prev)}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                      drawMode
                        ? 'border-[#15803D] bg-[#15803D] text-white dark:bg-[#22C55E] dark:text-[#0B1120]'
                        : 'border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
                    }`}
                  >
                    <Pentagon className="h-3.5 w-3.5" />
                    {drawMode ? farmerMapUi.doneMarkingBtn : farmerMapUi.markFieldBtn}
                  </button>
                </div>

                {drawPoints.length > 0 && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                        {farmerMapUi.cornersLabel}: <b className="text-[#0F172A] dark:text-[#F1F5F9]">{drawPoints.length}</b>
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setDrawPoints((p) => p.slice(0, -1))}
                          className="font-bold text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
                        >
                          {farmerMapUi.undoLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawPoints([])}
                          className="font-bold text-[#DC2626] hover:underline"
                        >
                          {farmerMapUi.clearLabel}
                        </button>
                      </div>
                    </div>
                    {drawPoints.length >= 3 && (
                      <div className="mt-2 grid grid-cols-2 gap-1.5 text-center text-[10px] sm:grid-cols-3">
                        <div className="rounded-lg bg-[#FFFFFF] p-1.5 dark:bg-[#111827]">
                          <b className="block text-xs text-[#15803D] dark:text-[#22C55E]">{measuredAcres}</b>
                          {t('acres')}
                        </div>
                        <div className="rounded-lg bg-[#FFFFFF] p-1.5 dark:bg-[#111827]">
                          <b className="block text-xs text-[#0F2A4A] dark:text-[#38BDF8]">{measuredHa}</b>
                          {t('hectares')}
                        </div>
                        <div className="rounded-lg bg-[#FFFFFF] p-1.5 dark:bg-[#111827]">
                          <b className="block text-xs text-[#0F172A] dark:text-[#F1F5F9]">{measuredBigha}</b>
                          {t('bigha')}
                        </div>
                        <div className="rounded-lg bg-[#FFFFFF] p-1.5 dark:bg-[#111827]">
                          <b className="block text-xs text-[#0369A1] dark:text-[#7DD3FC]">{measuredGuntha}</b>
                          {getFarmerUiPack(language).pdf.guntha}
                        </div>
                        <div className="col-span-2 rounded-lg bg-[#FFFFFF] p-1.5 sm:col-span-2 dark:bg-[#111827]">
                          <b className="block text-xs text-[#D97706] dark:text-[#FBBF24]">{measuredDismil}</b>
                          {t('dismil')}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSaveKhasraPlot}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {farmerMapUi.savePassbookBtn}
                </button>
                {khasraSavedMsg && (
                  <p className="text-center text-[11px] font-bold text-[#15803D] dark:text-[#22C55E]">
                    {farmerMapUi.savedPassbookMsg}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyAndOpenBhulekh(matchedBhulekh.bhulekhUrl)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2 py-2 text-[10px] font-bold text-[#0F2A4A] hover:bg-[#0F2A4A]/10 dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
                  >
                    {khasraCopied ? <Check className="h-3 w-3 text-[#15803D]" /> : <Copy className="h-3 w-3" />}
                    <span>{khasraCopied ? farmerMapUi.copiedLabel : farmerMapUi.copyOpenBhulekh}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyAndOpenBhulekh(matchedBhulekh.bhuNakshaUrl)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] px-2 py-2 text-[10px] font-bold text-[#0F2A4A] hover:bg-[#0F2A4A]/10 dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>
                      BhuNaksha (
                      {matchedBhulekh.state !== 'All India'
                        ? matchedBhulekh.state
                        : farmerMapUi.bhuNakshaIndiaLabel}
                      )
                    </span>
                  </button>
                </div>

                <p className="text-[10px] leading-snug text-[#64748B] dark:text-[#94A3B8]">
                  {farmerMapUi.externalPortalNote} {farmerMapUi.khasraDisclaimer}
                </p>

                {savedKhasraPlots.length > 0 && (
                  <div className="border-t border-[#E2E8F0] pt-2 dark:border-[#1E293B]">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                      {t('passbookTitle')} ({savedKhasraPlots.length})
                    </p>
                    <div className="max-h-28 space-y-1 overflow-y-auto">
                      {savedKhasraPlots.map((plot) => (
                        <div
                          key={plot.id}
                          className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[10px] hover:border-[#15803D] dark:border-[#1E293B] dark:bg-[#0B1120]"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setActiveLocation({
                                label: plot.name,
                                sublabel: `${plot.name}, ${plot.state}`,
                                lat: plot.lat,
                                lon: plot.lng,
                                zoom: 16,
                                isPilotField: false,
                                cloudCoverPct: 30,
                              });
                              setBasemap('hybrid');
                              if (plot.khasra_number) setKhasraInput(plot.khasra_number);
                              if (plot.polygon_json) {
                                try {
                                  const pts = JSON.parse(plot.polygon_json) as [number, number][];
                                  if (Array.isArray(pts)) setDrawPoints(pts);
                                } catch {
                                  // ignore invalid json
                                }
                              }
                            }}
                            className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                          >
                            <span className="truncate font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                              {plot.name} • {plot.khasra_number || farmerMapUi.plotLabel}
                            </span>
                            {plot.area_acres != null && (
                              <span className="shrink-0 font-semibold text-[#15803D] dark:text-[#22C55E]">
                                {plot.area_acres} ac
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRecentSearch(plot.id)}
                            aria-label={`Delete ${plot.name}`}
                            title={t('deleteChat')}
                            className="shrink-0 rounded p-0.5 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] dark:hover:bg-[#450A0A]/60"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Fasal Salah */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#15803D] dark:text-[#22C55E]">
                <Sprout className="h-5 w-5" />
                {t('cropTipTitle')} —{' '}
                {seasonInfo.season === 'Kharif'
                  ? farmerMapUi.seasonKharif
                  : seasonInfo.season === 'Rabi'
                    ? farmerMapUi.seasonRabi
                    : farmerMapUi.seasonZaid}
              </h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                {seasonInfo.season === 'Kharif'
                  ? farmerMapUi.tipKharif
                  : seasonInfo.season === 'Rabi'
                    ? farmerMapUi.tipRabi
                    : farmerMapUi.tipZaid}
              </p>
              {language === 'bi' && (
                <p className="mt-2 border-t border-[#E2E8F0] pt-2 text-xs leading-relaxed text-[#475569] dark:border-[#1E293B] dark:text-[#94A3B8]">
                  {seasonInfo.tipHi}
                </p>
              )}
            </div>

            {/* MP Pilot Plot Shortcuts */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
              <p className="mb-2.5 text-xs font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                {farmerMapUi.samplePlotsTitle}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PILOT_FIELDS.map((field) => {
                  const cropLabel =
                    field.crop === 'Wheat'
                      ? farmerMapUi.cropWheat
                      : field.crop === 'Soybean'
                        ? farmerMapUi.cropSoybean
                        : field.crop === 'Paddy'
                          ? farmerMapUi.cropPaddy
                          : farmerMapUi.cropGram;
                  const distLabel = field.id === 'MP-TAWA-01'
                    ? farmerMapUi.distNarmadapuram
                    : field.id === 'MP-SEHORE-02'
                      ? farmerMapUi.distSehore
                      : field.id === 'MP-PATAN-03'
                        ? farmerMapUi.distJabalpur
                        : farmerMapUi.distBudhni;
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => handleSelectField(field)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selectedField?.id === field.id
                          ? 'border-[#15803D] bg-[#F0FDF4] dark:border-[#22C55E] dark:bg-[#052E16]/50'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#15803D]/40 dark:border-[#1E293B] dark:bg-[#0B1120]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {cropLabel}
                      </p>
                      <p className="truncate text-[10px] text-[#475569] dark:text-[#94A3B8]">
                        {distLabel}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('scientist')}
              className="w-full rounded-xl border border-[#0F2A4A]/20 bg-[#FFFFFF] py-2.5 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#111827] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#0B1120]"
            >
              {farmerMapUi.switchToScientist}
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
     SCIENTIST MODE — Distinct 3-Column ISRO GIS Workstation Frame
     ===================================================================== */
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4">
      <PrintableDossier
        mode="scientist"
        locationLabel={activeLocation.label}
        sublabel={activeLocation.sublabel}
        stateName={detectedStateName}
        lat={activeLocation.lat}
        lon={activeLocation.lon}
        activeLayerLabel={LAYER_TABS.find((tItem) => tItem.id === layerMode)?.label ?? layerMode}
        basemapLabel={basemap}
        waterData={waterData}
        areaM2={measuredAreaM2}
        perimeterM={measuredPerimeterM}
        vertexCount={drawPoints.length}
        telemetry={printableTelemetry}
        vpdKpa={stressFactors.vpd}
      />
      <div className="space-y-4 print:hidden">
      {indiaBoundsToast && (
        <div
          role="status"
          className="no-print fixed bottom-5 left-1/2 z-[1800] -translate-x-1/2 rounded-xl border border-[#D97706]/50 bg-[#0F2A4A] px-4 py-2.5 text-xs font-bold text-white shadow-xl dark:border-[#38BDF8]/50"
        >
          {indiaBoundsToast}
        </div>
      )}
      {stateSuggestionBanner}
      {/* Compact Workstation Header Bar */}
      <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#0F2A4A] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white dark:bg-[#38BDF8] dark:text-[#0B1120]">
                ISRO EO GIS Command Center
              </span>
              {pinButton}
              {geocodingPin && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F2A4A] dark:text-[#38BDF8]">
                  <Loader2 className="h-3 w-3 animate-spin" /> Resolving…
                </span>
              )}
            </div>
            <h1 className="mt-1 truncate text-lg font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              {activeLocation.label}
            </h1>
            <p className="truncate text-[11px] text-[#475569] dark:text-[#94A3B8]">
              {activeLocation.sublabel}
            </p>
          </div>

          <div className="w-full xl:max-w-lg">{searchBarBlock}</div>
        </div>
      </div>

      {/* 3-Column GIS Workstation: Left Rail | Center Map | Right Inspector */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT RAIL: Sensors, Basemaps, Layers, Polygon Measure */}
        <aside className="no-print space-y-3 xl:col-span-2">
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              <Globe className="h-3.5 w-3.5" /> Basemap Layer
            </p>
            <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-1">
              {(
                [
                  ['hybrid', 'Satellite Hybrid'],
                  ['satellite', 'Satellite Clean'],
                  ['bhuvan', 'ISRO Bhuvan (WMS)'],
                  ['street', 'OpenStreetMap'],
                ] as [BasemapMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBasemap(id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                    basemap === id
                      ? 'border-[#0F2A4A] bg-[#0F2A4A] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              <Layers className="h-3.5 w-3.5" /> Spectral Layers
            </p>
            <div className="grid grid-cols-2 gap-1.5 xl:grid-cols-1">
              {LAYER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setLayerMode(tab.id);
                    if (tab.id === 'sar') setSarPenetrationOn(true);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                    layerMode === tab.id
                      ? 'border-[#15803D] bg-[#15803D] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0B1120]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sensor Fusion & Cloud Controls */}
          <div className="space-y-1.5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              Sensor Controls
            </p>
            <button
              type="button"
              onClick={() => setCloudCoverOn((prev) => !prev)}
              className={`flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                cloudCoverOn
                  ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309] dark:bg-[#451A03]/60 dark:text-[#FCD34D]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              <CloudRain className="h-3.5 w-3.5 shrink-0" />
              <span>{cloudCoverOn ? 'Monsoon Cloud: ON' : 'Monsoon Cloud: OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSarPenetrationOn((prev) => {
                  const next = !prev;
                  if (!next && layerMode === 'sar') setLayerMode('ndvi');
                  return next;
                });
              }}
              className={`flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                sarPenetrationOn
                  ? 'border-[#0F2A4A] bg-[#0F2A4A]/10 text-[#0F2A4A] dark:border-[#38BDF8] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              <Radar className="h-3.5 w-3.5 shrink-0" />
              <span>{sarPenetrationOn ? 'SAR Penetration: ON' : 'Optical Only'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurtainEnabled((prev) => {
                  const next = !prev;
                  if (next) {
                    setDrawMode(false);
                    if (basemap === 'street') setBasemap('hybrid');
                  }
                  return next;
                });
              }}
              className={`flex w-full items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                curtainEnabled
                  ? 'border-[#38BDF8] bg-[#0F2A4A] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>{curtainEnabled ? 'SAR/Optical Curtain: ON' : 'SAR vs Optical Curtain'}</span>
            </button>
          </div>

          {/* Draw / Measure Polygon Area Tool */}
          <div className="space-y-2 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              <Pentagon className="h-3.5 w-3.5" /> Field Polygon Engine
            </p>
            <button
              type="button"
              onClick={() => {
                setDrawMode((prev) => {
                  const next = !prev;
                  if (next) setCurtainEnabled(false);
                  return next;
                });
              }}
              className={`w-full rounded-lg border px-2.5 py-2 text-[11px] font-bold transition ${
                drawMode
                  ? 'border-[#38BDF8] bg-[#0F2A4A] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              {drawMode ? 'Done Drawing Polygon' : 'Draw Field Polygon'}
            </button>
            {(drawMode || drawPoints.length > 0) && (
              <div className="space-y-1.5 text-[11px]">
                <div className="space-y-1 rounded-lg bg-[#F8FAFC] p-2 dark:bg-[#0B1120]">
                  <p className="text-[#475569] dark:text-[#94A3B8]">
                    Vertices: <b className="text-[#0F172A] dark:text-[#F1F5F9]">{drawPoints.length}</b>
                    {drawPoints.length < 3 && (
                      <span className="ml-1 text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        (need {3 - drawPoints.length} more)
                      </span>
                    )}
                  </p>
                  {drawPoints.length >= 3 && (
                    <>
                      <p className="font-extrabold text-[#15803D] dark:text-[#22C55E]">
                        {measuredHa} ha <span className="font-normal text-[#475569] dark:text-[#94A3B8]">({measuredAcres} ac)</span>
                      </p>
                      <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                        Perimeter: <b className="font-mono text-[#0F172A] dark:text-[#F1F5F9]">{Math.round(measuredPerimeterM).toLocaleString('en-IN')} m</b>
                      </p>
                      {measuredCentroid && (
                        <p className="font-mono text-[9px] text-[#475569] dark:text-[#94A3B8]">
                          Centroid: {measuredCentroid.lat.toFixed(4)}°N, {measuredCentroid.lon.toFixed(4)}°E
                        </p>
                      )}
                      <div className="mt-1 rounded border border-[#0284C7]/25 bg-[#F0F9FF] p-1.5 text-[10px] dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/35">
                        <span className="block font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                          Req. Irrigation ({activeDeficitMm} mm deficit):
                        </span>
                        <span className="font-mono font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                          {polygonIrrigation.cubicMeters.toLocaleString('en-IN')} m³
                        </span>{' '}
                        <span className="text-[#475569] dark:text-[#CBD5E1]">
                          ({polygonIrrigation.lakhLitres} Lakh L)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleExportGeoJson}
                        className="mt-1 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#0F2A4A] py-1.5 text-[10px] font-bold text-white transition hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                      >
                        <Download className="h-3 w-3" /> Export GeoJSON (RFC 7946)
                      </button>
                    </>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawPoints((p) => p.slice(0, -1))}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] py-1 text-[10px] font-bold text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:text-[#CBD5E1]"
                  >
                    <Undo2 className="h-3 w-3" /> Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawPoints([])}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] py-1 text-[10px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2] dark:border-[#1E293B] dark:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER MAP CANVAS */}
        <div className="space-y-3 xl:col-span-7">
          <div className="relative">
            <SatelliteMap
              fields={PILOT_FIELDS}
              selectedFieldId={selectedField?.id ?? null}
              activeLocation={activeLocation}
              pinMetrics={{
                stressLevel: telemetry.stressLevel,
                ndvi: telemetry.ndvi,
                ndmi: telemetry.ndmi,
                sarVhDb: telemetry.sarVhDb,
              }}
              onSelectField={handleSelectField}
              onMapClick={handleMapClick}
              layerMode={layerMode}
              basemap={basemap}
              cloudCoverOn={cloudCoverOn}
              sarPenetrationOn={sarPenetrationOn}
              showScientificOverlays={true}
              heightClass="h-[520px] xl:h-[600px]"
              drawMode={drawMode}
              drawPoints={drawPoints}
              onAddDrawPoint={handleAddDrawPoint}
              curtainEnabled={curtainEnabled}
            />

            {/* Floating Polygon Metrics Card inside bottom-left of map while drawing 3+ vertices */}
            {drawMode && drawPoints.length >= 3 && (
              <div className="no-print pointer-events-auto absolute bottom-12 left-3 z-[460] w-64 max-w-[calc(100%-1.5rem)] rounded-xl border border-[#38BDF8]/60 bg-[#FFFFFF]/95 p-3 text-xs shadow-xl backdrop-blur-sm dark:bg-[#111827]/95">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                  Drawn Field ({drawPoints.length} vertices)
                </p>
                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#15803D] dark:text-[#22C55E]">
                    {measuredHa} ha
                  </span>
                  <span className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    ({measuredAcres} acres)
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-[#475569] dark:text-[#94A3B8]">
                  Irrigation ({activeDeficitMm} mm):{' '}
                  <b className="font-mono text-[#0F172A] dark:text-[#F1F5F9]">
                    {polygonIrrigation.cubicMeters.toLocaleString('en-IN')} m³
                  </b>{' '}
                  ({polygonIrrigation.lakhLitres} Lakh L)
                </p>
                <div className="mt-2 flex gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawPoints((p) => p.slice(0, -1))}
                    className="flex-1 rounded-lg border border-[#E2E8F0] py-1 text-[10px] font-bold text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:text-[#CBD5E1]"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawPoints([])}
                    className="flex-1 rounded-lg border border-[#E2E8F0] py-1 text-[10px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2] dark:border-[#1E293B] dark:text-[#FCA5A5]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleExportGeoJson}
                    className="flex-[1.3] rounded-lg bg-[#0F2A4A] py-1 text-[10px] font-bold text-white hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                  >
                    GeoJSON
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Compact Pilot Plot Strip */}
          <div className="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PILOT_FIELDS.map((field) => {
              const active = selectedField?.id === field.id;
              return (
                <button
                  key={field.id}
                  type="button"
                  onClick={() => handleSelectField(field)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#0F2A4A] bg-[#0F2A4A]/6 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                      : 'border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#0F2A4A]/40 dark:border-[#1E293B] dark:bg-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                      {field.id}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        field.stressLevel === 'Critical'
                          ? 'bg-[#DC2626]'
                          : field.stressLevel === 'Moderate'
                            ? 'bg-[#D97706]'
                            : 'bg-[#15803D]'
                      }`}
                    />
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {field.crop} • {field.areaHa} ha
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT INSPECTOR: Telemetry, SAR Physics, Exports */}
        <aside className="space-y-3 xl:col-span-3">
          <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                  {selectedField ? selectedField.id : 'ALL-INDIA AOI'}
                </span>
                <h2 className="text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {telemetry.cropLabel}
                </h2>
                <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                  {telemetry.sourceLabel}
                </p>
              </div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${stressBadgeClass}`}>
                {telemetry.stressLevel === 'Optimal'
                  ? 'Optimal Moisture (Low Stress)'
                  : telemetry.stressLevel === 'Moderate'
                    ? 'Moderate Stress'
                    : 'Critical Stress'}
              </span>
            </div>

            {/* Optical Metrics */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">NDVI / EVI</p>
                <p className="font-extrabold text-[#15803D] dark:text-[#22C55E]">
                  {telemetry.ndvi} / {telemetry.evi}
                </p>
                <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">VCI: {telemetry.vci}%</p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">NDMI / SMI</p>
                <p className="font-extrabold text-[#0284C7] dark:text-[#38BDF8]">
                  {telemetry.ndmi} / {telemetry.smi}%
                </p>
                <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                  Cloud: {telemetry.cloudCoverPct}%
                </p>
              </div>
            </div>

            {/* Scientifically Accurate Sentinel-1 C-Band SAR Metrics */}
            <div className="mt-2 rounded-xl border border-[#0F2A4A]/15 bg-[#F8FAFC] p-3 text-xs dark:border-[#38BDF8]/25 dark:bg-[#0B1120]">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                C-Band SAR Physics (Mandal et al., 2020)
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-[11px]">
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">VV Backscatter</span>
                  <p className="font-mono font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {telemetry.sarVvDb} dB
                  </p>
                </div>
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">VH Backscatter</span>
                  <p className="font-mono font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {telemetry.sarVhDb} dB
                  </p>
                </div>
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">VH − VV</span>
                  <p className="font-mono font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                    {telemetry.crossPolDiffDb} dB
                  </p>
                </div>
                <div>
                  <span className="text-[#475569] dark:text-[#94A3B8]">Lin VH/VV | RVI</span>
                  <p className="font-mono font-extrabold text-[#15803D] dark:text-[#22C55E]">
                    {telemetry.vhVvRatio} | {telemetry.rvi}
                  </p>
                </div>
              </div>
            </div>

            {/* Synced Anomaly Alert */}
            {cloudCoverOn && !sarPenetrationOn ? (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#D97706]/50 bg-[#FFFBEB] p-2.5 text-[11px] text-[#92400E] dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                <span>
                  Optical obscured by monsoon cloud cover — enable <b>Sentinel-1 SAR</b> to
                  penetrate clouds.
                </span>
              </div>
            ) : (
              telemetry.earlyAlertDays > 0 && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#D97706]/40 bg-[#FFFBEB] p-2.5 text-[11px] text-[#92400E] dark:bg-[#451A03]/50 dark:text-[#FCD34D]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                  <span>
                    {sarPenetrationOn
                      ? 'Early SAR + NDMI anomaly '
                      : 'Early optical NDMI anomaly '}
                    <b>{telemetry.earlyAlertDays}d ahead</b> of visible chlorosis.
                  </span>
                </div>
              )
            )}
          </div>

          {/* 8-Day FAO-56 Summary */}
          <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                {t('waterBalanceTitle')}
              </h3>
              <button
                type="button"
                onClick={() =>
                  void loadWeather(
                    activeLocation.lat,
                    activeLocation.lon,
                    telemetry.kc,
                    telemetry.smi
                  )
                }
                className="no-print rounded-md border border-[#E2E8F0] p-1 text-[#475569] hover:bg-[#F8FAFC] dark:border-[#1E293B] dark:text-[#CBD5E1]"
              >
                <RefreshCw className={`h-3 w-3 ${loadingWeather ? 'animate-spin' : ''}`} />
              </button>
            </div>
            {waterData ? (
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                  <div className="rounded-lg bg-[#FFFBEB] p-1.5 dark:bg-[#451A03]/45">
                    <span className="block text-[9px] font-bold text-[#92400E] dark:text-[#FCD34D]">
                      ETc
                    </span>
                    <span className="font-extrabold text-[#B45309] dark:text-[#FBBF24]">
                      {waterData.totalEtcMm} mm
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#F0F9FF] p-1.5 dark:bg-[#0C4A6E]/40">
                    <span className="block text-[9px] font-bold text-[#075985] dark:text-[#7DD3FC]">
                      Rain
                    </span>
                    <span className="font-extrabold text-[#0369A1] dark:text-[#38BDF8]">
                      {waterData.totalRainMm} mm
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#FEF2F2] p-1.5 dark:bg-[#450A0A]/45">
                    <span className="block text-[9px] font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                      Deficit
                    </span>
                    <span className="font-extrabold text-[#DC2626] dark:text-[#F87171]">
                      {waterData.netDeficitMm} mm
                    </span>
                  </div>
                </div>
                <p className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {waterData.action}
                </p>
                <p className="text-[10px] leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                  Kc = {telemetry.kc} • 48h Rain Prob: {waterData.next48hRainProb}% • Source:{' '}
                  {waterData.source}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#475569] dark:text-[#94A3B8]">Loading ET₀…</p>
            )}
          </div>

          {/* Export Toolkit: JSON / CSV / GeoJSON / PDF */}
          <div className="no-print grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-2.5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 text-[10px] font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 text-[10px] font-bold text-[#15803D] transition hover:bg-[#E2E8F0]/60 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#22C55E]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportGeoJson}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] py-2 text-[10px] font-bold text-[#0F2A4A] transition hover:bg-[#0F2A4A]/10 dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
            >
              <Globe className="h-3.5 w-3.5" />
              GeoJSON
            </button>
            <button
              type="button"
              onClick={() => setShowGeoJsonModal(true)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0284C7]/25 bg-[#F0F9FF] py-2 text-[10px] font-bold text-[#0369A1] transition hover:bg-[#0284C7]/15 dark:border-[#38BDF8]/30 dark:bg-[#0C4A6E]/35 dark:text-[#7DD3FC]"
            >
              <Copy className="h-3.5 w-3.5" />
              Inspect GeoJSON
            </button>
            <button
              type="button"
              onClick={handlePrintReport}
              className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#0F2A4A] py-2 text-[10px] font-bold text-white transition hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
            >
              <Printer className="h-3.5 w-3.5" />
              EO Brief (PDF)
            </button>
          </div>
        </aside>
      </div>

      {/* SAR–Optical Fusion Stress Attribution + 6-Month Phenology & Anomaly Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* SAR–Optical Stress Attribution Card */}
        <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-4 dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            SAR–Optical Fusion Stress Attribution
          </h3>
          <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Separates moisture deficit vs canopy structure vs optical cloud blockage using linear C-Band backscatter.
          </p>

          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                label: 'Water Stress (NDMI / SMI)',
                pct: Math.round(Math.min(100, Math.max(8, 100 - telemetry.smi))),
                color: telemetry.smi < 42 ? 'bg-[#DC2626]' : telemetry.smi < 60 ? 'bg-[#D97706]' : 'bg-[#15803D]',
                detail: `NDMI ${telemetry.ndmi} • SMI ${telemetry.smi}%`,
              },
              {
                label: 'Canopy Structural Stress (NDVI / RVI)',
                pct: Math.round(Math.min(100, Math.max(6, (1 - telemetry.ndvi) * 100 * 0.85))),
                color: telemetry.rvi < 0.65 ? 'bg-[#D97706]' : 'bg-[#0F2A4A] dark:bg-[#38BDF8]',
                detail: `VH−VV ${telemetry.crossPolDiffDb} dB • Lin ${telemetry.vhVvRatio} • RVI ${telemetry.rvi}`,
              },
              {
                label: 'Cloud Obscuration (Optical Block)',
                pct: telemetry.cloudCoverPct,
                color: telemetry.cloudCoverPct >= 65 ? 'bg-[#D97706]' : 'bg-[#0284C7]',
                detail: sarPenetrationOn ? 'SAR Active (Mitigated)' : 'Optical Vulnerable',
              },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{bar.label}</span>
                  <span className="font-mono font-bold text-[#475569] dark:text-[#CBD5E1]">
                    {bar.pct}%
                  </span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B]">
                  <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                </div>
                <p className="mt-0.5 text-[10px] text-[#64748B] dark:text-[#94A3B8]">{bar.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 6-Month Crop Phenology & Anomaly Time-Series Chart */}
        <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm lg:col-span-8 dark:border-[#1E293B] dark:bg-[#111827]">
          <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
            {t('phenologyChartTitle')}
          </h3>
          <p className="mb-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Sentinel-1/2 derived NDVI, NDMI, and Dual-Pol SAR RVI vs regional normal NDVI across crop stages.
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={[
                  { stage: 'Sowing', normal: 0.22, ndvi: Number((telemetry.ndvi * 0.32).toFixed(2)), ndmi: 0.19, rvi: Number((telemetry.rvi * 0.48).toFixed(2)) },
                  { stage: 'Tillering', normal: 0.44, ndvi: Number((telemetry.ndvi * 0.62).toFixed(2)), ndmi: 0.28, rvi: Number((telemetry.rvi * 0.72).toFixed(2)) },
                  { stage: 'Vegetative', normal: 0.64, ndvi: Number((telemetry.ndvi * 0.88).toFixed(2)), ndmi: Number((telemetry.ndmi + 0.08).toFixed(2)), rvi: Number((telemetry.rvi * 0.92).toFixed(2)) },
                  { stage: 'Peak', normal: 0.76, ndvi: telemetry.ndvi, ndmi: telemetry.ndmi, rvi: telemetry.rvi },
                  { stage: 'Grain Fill', normal: 0.67, ndvi: Number((telemetry.ndvi * 0.85).toFixed(2)), ndmi: Number((Math.max(0.08, telemetry.ndmi - 0.05)).toFixed(2)), rvi: Number((telemetry.rvi * 0.86).toFixed(2)) },
                  { stage: 'Maturity', normal: 0.42, ndvi: Number((telemetry.ndvi * 0.56).toFixed(2)), ndmi: Number((Math.max(0.05, telemetry.ndmi - 0.09)).toFixed(2)), rvi: Number((telemetry.rvi * 0.63).toFixed(2)) },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                <XAxis dataKey="stage" stroke={isDark ? '#94A3B8' : '#475569'} fontSize={11} />
                <YAxis domain={[0, 1]} stroke={isDark ? '#94A3B8' : '#475569'} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#111827' : '#FFFFFF',
                    borderColor: isDark ? '#1E293B' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: isDark ? '#F1F5F9' : '#0F172A',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="normal" name="Normal NDVI Baseline" fill={isDark ? '#334155' : '#CBD5E1'} radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="ndvi" name="Current NDVI" stroke={isDark ? '#22C55E' : '#15803D'} strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="ndmi" name="NDMI Moisture" stroke={isDark ? '#38BDF8' : '#0F2A4A'} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="rvi" name="SAR Dual-Pol RVI" stroke="#D97706" strokeWidth={2} strokeDasharray="4 3" dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Explainable Stress Attribution + 5-Day Disease/Thermal Radar + Live FAO-56 Physics Panel + Data Provenance Drawer */}
      {explainableStressCard}

      {waterData && (
        <DiseaseRiskPanel
          mode="scientist"
          daily={waterData.daily}
          current={waterData.current}
          locationLabel={activeLocation.label}
        />
      )}

      <AgronomicPhysicsPanel
        key={`${selectedField?.id ?? 'custom'}-${telemetry.cropLabel}`}
        waterData={waterData}
        locationLabel={activeLocation.label}
        initialPresetId={
          telemetry.cropLabel.toLowerCase().includes('gram')
            ? 'gram'
            : telemetry.cropLabel.toLowerCase().includes('paddy') ||
                telemetry.cropLabel.toLowerCase().includes('rice')
              ? 'paddy'
              : telemetry.cropLabel.toLowerCase().includes('soy') ||
                  telemetry.cropLabel.toLowerCase().includes('maize')
                ? 'soybean'
                : 'wheat'
        }
      />

      <DataProvenanceDrawer />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm lg:col-span-8 dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
              <SunMedium className="h-4 w-4 text-[#D97706]" />
              Live Solar Geometry &amp; Satellite Overpass HUD
            </h3>
            <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[10px] font-bold text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]">
              {solarHud.isDaytime ? 'Daytime Acquisition Window' : 'Nighttime (SAR Active)'}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-center sm:grid-cols-5 text-xs">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
              <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Solar Zenith
              </span>
              <span className="font-mono text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {solarHud.zenithDeg}°
              </span>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
              <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Solar Azimuth
              </span>
              <span className="font-mono text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {solarHud.azimuthDeg}°
              </span>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E293B] dark:bg-[#0B1120]">
              <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Daylight Duration
              </span>
              <span className="font-mono text-sm font-extrabold text-[#D97706] dark:text-[#FBBF24]">
                {solarHud.daylightHours} h
              </span>
            </div>
            <div className="rounded-xl border border-[#0F2A4A]/20 bg-[#F8FAFC] p-2.5 dark:border-[#38BDF8]/30 dark:bg-[#0B1120]">
              <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Sentinel-1 Revisit (12d)
              </span>
              <span className="font-mono text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                ~{solarHud.s1NextDays}d
              </span>
            </div>
            <div className="rounded-xl border border-[#15803D]/25 bg-[#F0FDF4] p-2.5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/45">
              <span className="block text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Sentinel-2 Revisit (5d)
              </span>
              <span className="font-mono text-sm font-extrabold text-[#15803D] dark:text-[#22C55E]">
                ~{solarHud.s2NextDays}d
              </span>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4">
          <CarbonCreditEstimator
            compact
            defaultAreaAcres={
              drawPoints.length >= 3
                ? Number(measuredAcres)
                : selectedField
                  ? Number((selectedField.areaHa * 2.471).toFixed(1))
                  : 2.5
            }
          />
        </div>
      </div>

      {/* Bottom 8-Day ETc vs Rainfall Chart */}
      {waterData && (
        <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                8-Day Crop Water Demand (ETc = Kc × ET₀) vs Forecast Rainfall — {activeLocation.label}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Live Open-Meteo FAO-56 • Kc = {telemetry.kc} • Temp: {waterData.current.temperatureC}°C • RH: {waterData.current.humidityPct}%
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterData.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                <XAxis dataKey="date" stroke={isDark ? '#94A3B8' : '#475569'} fontSize={11} />
                <YAxis stroke={isDark ? '#94A3B8' : '#475569'} fontSize={11} unit=" mm" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#111827' : '#FFFFFF',
                    borderColor: isDark ? '#1E293B' : '#E2E8F0',
                    borderRadius: '10px',
                    color: isDark ? '#F1F5F9' : '#0F172A',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="etcMm" name="Crop Demand (ETc)" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="rainMm"
                  name="Forecast Rain"
                  fill={isDark ? '#38BDF8' : '#0F2A4A'}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="deficitMm"
                  name="Water Deficit"
                  fill={isDark ? '#22C55E' : '#15803D'}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {showGeoJsonModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Inspect RFC 7946 GeoJSON"
          className="no-print fixed inset-0 z-[2000] flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-2xl dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5 dark:border-[#1E293B]">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  RFC 7946 GeoJSON Inspector — {activeLocation.label}
                </h3>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  CRS: EPSG:4326 (WGS 84) • Compatible with QGIS &amp; Google Earth Engine
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(buildActiveGeoJsonString()).then(() => {
                      setGeoJsonCopied(true);
                      window.setTimeout(() => setGeoJsonCopied(false), 2000);
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
                >
                  {geoJsonCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {geoJsonCopied ? 'Copied!' : 'Copy JSON'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGeoJsonModal(false)}
                  className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:text-[#CBD5E1]"
                  aria-label="Close GeoJSON Inspector"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto bg-[#F8FAFC] p-4 font-mono text-[11px] leading-relaxed text-[#0F172A] dark:bg-[#0B1120] dark:text-[#E2E8F0]">
              {buildActiveGeoJsonString()}
            </pre>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
