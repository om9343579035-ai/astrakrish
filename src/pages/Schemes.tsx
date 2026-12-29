import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ShieldCheck,
  Building2,
  Calculator,
  IndianRupee,
  Upload,
  Printer,
  Phone,
  ExternalLink,
  MessageCircle,
  MapPin,
  CloudRain,
  Wind,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sprout,
  FileText,
  X,
  RefreshCw,
  Leaf,
} from 'lucide-react';
import { useActiveLocation } from '../context/LocationContext';
import { useAppMode } from '../context/ModeContext';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';
import { fetch8DayWaterBalance, type IrrigationSummary } from '../services/weatherService';
import CarbonCreditEstimator from '../components/CarbonCreditEstimator';
import { KVK_DIRECTORY, KVK_STATES, buildKvkMapsUrl, buildTrueNearestKvkUrl } from '../data/kvkDirectory';

type SchemeTab = 'pmfby' | 'portals' | 'calculator' | 'msp' | 'carbon';

const DAMAGE_CAUSES = [
  { id: 'hail', en: 'Hailstorm', hi: 'ओलावृष्टि' },
  { id: 'flood', en: 'Flood / Waterlogging', hi: 'जलभराव' },
  { id: 'drought', en: 'Drought', hi: 'सूखा' },
  { id: 'pest', en: 'Pest / Disease', hi: 'कीट-रोग' },
  { id: 'rain', en: 'Unseasonal Rain', hi: 'बेमौसम बारिश' },
];

const PMFBY_CHECKLIST = [
  { id: 'aadhaar', en: 'Aadhaar Card Copy', hi: 'आधार कार्ड की प्रति' },
  { id: 'khasra', en: 'Land Record (Khasra / Khatauni)', hi: 'खसरा / खतौनी की नक़ल' },
  { id: 'bank', en: 'Bank Passbook (IFSC visible)', hi: 'बैंक पासबुक (IFSC सहित)' },
  { id: 'sowing', en: 'Sowing Certificate (Buwai Praman Patra)', hi: 'बुवाई प्रमाण पत्र' },
  { id: 'policy', en: 'PMFBY Policy / Application Copy', hi: 'पीएमएफबीवाई बीमा पॉलिसी रसीद' },
];

interface CalcCropSpec {
  id: string;
  name: string;
  hindi: string;
  season: 'Rabi' | 'Kharif';
  seedKgPerHa: number;
  ureaKgPerHa: number;
  dapKgPerHa: number;
  mopKgPerHa: number;
  mspPerQtl: number;
  isMarketRef?: boolean;
  yieldQtlPerAcre: number;
  inputCostPerAcre: number;
}

const CALC_CROPS: CalcCropSpec[] = [
  { id: 'wheat', name: 'Wheat', hindi: 'गेहूँ', season: 'Rabi', seedKgPerHa: 100, ureaKgPerHa: 215, dapKgPerHa: 130, mopKgPerHa: 67, mspPerQtl: 2425, yieldQtlPerAcre: 18, inputCostPerAcre: 14500 },
  { id: 'paddy', name: 'Paddy (Rice)', hindi: 'धान', season: 'Kharif', seedKgPerHa: 30, ureaKgPerHa: 175, dapKgPerHa: 108, mopKgPerHa: 83, mspPerQtl: 2300, yieldQtlPerAcre: 20, inputCostPerAcre: 17500 },
  { id: 'tomato', name: 'Tomato', hindi: 'टमाटर', season: 'Rabi', seedKgPerHa: 0.4, ureaKgPerHa: 195, dapKgPerHa: 174, mopKgPerHa: 133, mspPerQtl: 1500, isMarketRef: true, yieldQtlPerAcre: 105, inputCostPerAcre: 42000 },
  { id: 'mustard', name: 'Mustard', hindi: 'सरसों', season: 'Rabi', seedKgPerHa: 5, ureaKgPerHa: 140, dapKgPerHa: 87, mopKgPerHa: 33, mspPerQtl: 5950, yieldQtlPerAcre: 8, inputCostPerAcre: 11000 },
  { id: 'gram', name: 'Gram (Chana)', hindi: 'चना', season: 'Rabi', seedKgPerHa: 75, ureaKgPerHa: 10, dapKgPerHa: 87, mopKgPerHa: 33, mspPerQtl: 5650, yieldQtlPerAcre: 7.5, inputCostPerAcre: 10500 },
  { id: 'soybean', name: 'Soybean', hindi: 'सोयाबीन', season: 'Kharif', seedKgPerHa: 75, ureaKgPerHa: 5, dapKgPerHa: 130, mopKgPerHa: 67, mspPerQtl: 4892, yieldQtlPerAcre: 7, inputCostPerAcre: 11500 },
  { id: 'cotton', name: 'Cotton', hindi: 'कपास', season: 'Kharif', seedKgPerHa: 2.5, ureaKgPerHa: 210, dapKgPerHa: 130, mopKgPerHa: 100, mspPerQtl: 7121, yieldQtlPerAcre: 9, inputCostPerAcre: 22000 },
  { id: 'maize', name: 'Maize', hindi: 'मक्का', season: 'Kharif', seedKgPerHa: 20, ureaKgPerHa: 215, dapKgPerHa: 130, mopKgPerHa: 67, mspPerQtl: 2225, yieldQtlPerAcre: 17, inputCostPerAcre: 13000 },
];

// Reference retail/subsidized input prices (₹ per bag)
const UREA_BAG_PRICE = 266.5; // 45 kg bag
const DAP_BAG_PRICE = 1350; // 50 kg bag
const MOP_BAG_PRICE = 1600; // 50 kg bag

const PORTALS = [
  {
    name: 'e-NAM — National Agriculture Market',
    hindi: 'ई-नाम ऑनलाइन मंडी',
    url: 'https://enam.gov.in',
    action: 'Sell Crop Online',
    steps: [
      'Register free at your nearest e-NAM mandi with Aadhaar & bank passbook.',
      'Bring harvest lot for quality assaying and transparent online bidding.',
      'Receive payment directly into your linked bank account (DBT).',
    ],
  },
  {
    name: 'PM-KISAN Samman Nidhi',
    hindi: 'पीएम-किसान सम्मान निधि',
    url: 'https://pmkisan.gov.in',
    action: 'Check Installment / e-KYC',
    steps: [
      'Complete Aadhaar-linked e-KYC using mobile OTP or nearest CSC center.',
      'Check Beneficiary Status to track ₹6,000/year (3 installments).',
      'Ensure land seeding status shows YES in your profile.',
    ],
  },
  {
    name: 'Soil Health Card Portal',
    hindi: 'मृदा स्वास्थ्य कार्ड',
    url: 'https://soilhealth.dac.gov.in',
    action: 'View Soil Testing',
    steps: [
      'Submit a composite soil sample from your field to the nearest lab / KVK.',
      'Get exact Nitrogen, Phosphorus, Potassium & micronutrient ratings.',
      'Apply balanced fertilizer to cut input cost and protect soil health.',
    ],
  },
  {
    name: 'ICAR KVK Locator',
    hindi: 'कृषि विज्ञान केंद्र (KVK)',
    url: 'https://icar.org.in/',
    action: 'Open Official ICAR Portal',
    steps: [
      'Select your State and District to get scientist contact details.',
      'Visit for free disease diagnosis, improved seeds, and training demos.',
      'Use official advisories for severe pest or weather emergencies.',
    ],
  },
];

export default function Schemes() {
  const { location } = useActiveLocation();
  const { isScientist, setMode } = useAppMode();
  const { language, t } = useLanguage();
  const showHi = language === 'hi' || language === 'bi';
  const [tab, setTab] = useState<SchemeTab>('pmfby');
  const [kvkStateFilter, setKvkStateFilter] = useState<string>(() => {
    const match = KVK_STATES.find(
      (s) => s !== 'All States' && s.toLowerCase() === (location.state || '').toLowerCase()
    );
    return match ?? 'All States';
  });
  const filteredKvks = useMemo(
    () =>
      kvkStateFilter === 'All States'
        ? KVK_DIRECTORY
        : KVK_DIRECTORY.filter((k) => k.state === kvkStateFilter),
    [kvkStateFilter]
  );
  const [weather, setWeather] = useState<IrrigationSummary | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);

  // PMFBY 72-Hour Claim Kit state
  const [farmerName, setFarmerName] = useState('');
  const [cropName, setCropName] = useState('Wheat');
  const [damageCause, setDamageCause] = useState(DAMAGE_CAUSES[0].en);
  const [affectedArea, setAffectedArea] = useState('2.5');
  const [areaUnit, setAreaUnit] = useState<'Acres' | 'Hectares'>('Acres');
  const [policyRef, setPolicyRef] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const photosRef = useRef<string[]>([]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => {
    return () => {
      photosRef.current.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, []);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Fertilizer & Seed Calculator state
  const [calcCropId, setCalcCropId] = useState('wheat');
  const [calcArea, setCalcArea] = useState('2');
  const [calcUnit, setCalcUnit] = useState<'Acres' | 'Bigha' | 'Hectares'>('Acres');

  // MSP & Profit Estimator state
  const [profitAcres, setProfitAcres] = useState('2');

  const loadWeather = useCallback(async () => {
    setLoadingWeather(true);
    try {
      const data = await fetch8DayWaterBalance(location.lat, location.lon, 1.0, location.smi ?? 50);
      setWeather(data);
    } finally {
      setLoadingWeather(false);
    }
  }, [location.lat, location.lon, location.smi]);

  useEffect(() => {
    let cancelled = false;
    void fetch8DayWaterBalance(location.lat, location.lon, 1.0, location.smi ?? 50).then(
      (data) => {
        if (!cancelled) setWeather(data);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [location.lat, location.lon, location.smi]);

  const handlePhotoAdd = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4);
    const nextUrls = files.map((file) => URL.createObjectURL(file));
    setPhotos((prev) => {
      const combined = [...prev, ...nextUrls];
      const overflow = combined.slice(4);
      overflow.forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      return combined.slice(0, 4);
    });
    e.target.value = '';
  };

  const handlePhotoRemove = (index: number) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target && target.startsWith('blob:')) URL.revokeObjectURL(target);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const toggleDoc = (id: string) => {
    setCheckedDocs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Explicit numeric validation (0 is respected, negative blocked, huge numbers capped at 10,000)
  const MAX_AREA_INPUT = 10000;
  const parsedCalcRaw = Number(calcArea);
  const calcAreaError =
    calcArea.trim() === '' || !Number.isFinite(parsedCalcRaw)
      ? 'Enter a valid farm area.'
      : parsedCalcRaw < 0
        ? 'Area cannot be negative.'
        : parsedCalcRaw > MAX_AREA_INPUT
          ? `Maximum supported area is ${MAX_AREA_INPUT.toLocaleString('en-IN')}.`
          : null;
  const safeCalcArea = calcAreaError ? 0 : Math.min(MAX_AREA_INPUT, Math.max(0, parsedCalcRaw));

  // Convert entered area to hectares (1 acre = 0.404686 ha, 1 standard bigha ≈ 0.25 ha)
  const calcResult = useMemo(() => {
    const spec = CALC_CROPS.find((c) => c.id === calcCropId) ?? CALC_CROPS[0];
    const ha =
      calcUnit === 'Hectares'
        ? safeCalcArea
        : calcUnit === 'Acres'
          ? safeCalcArea * 0.404686
          : safeCalcArea * 0.25;

    const seedKg = spec.seedKgPerHa * ha;
    const ureaKg = spec.ureaKgPerHa * ha;
    const dapKg = spec.dapKgPerHa * ha;
    const mopKg = spec.mopKgPerHa * ha;

    const ureaBags = ureaKg / 45;
    const dapBags = dapKg / 50;
    const mopBags = mopKg / 50;

    const estCost =
      safeCalcArea === 0
        ? 0
        : Math.round(
            Math.ceil(ureaBags) * UREA_BAG_PRICE +
              Math.ceil(dapBags) * DAP_BAG_PRICE +
              Math.ceil(mopBags) * MOP_BAG_PRICE
          );

    return {
      spec,
      ha: ha.toFixed(2),
      seedKg: seedKg < 2 ? seedKg.toFixed(2) : Math.round(seedKg).toString(),
      ureaKg: Math.round(ureaKg),
      dapKg: Math.round(dapKg),
      mopKg: Math.round(mopKg),
      ureaBags: ureaBags.toFixed(1),
      dapBags: dapBags.toFixed(1),
      mopBags: mopBags.toFixed(1),
      estCost,
    };
  }, [calcCropId, safeCalcArea, calcUnit]);

  // Live Spray Safety Indicator from Open-Meteo wind speed & 48h rain probability
  const spraySafety = useMemo(() => {
    const wind = weather?.current.windKmh ?? 10;
    const rainProb = weather?.next48hRainProb ?? 15;
    if (rainProb >= 60 || wind >= 20) {
      return {
        level: t('sprayAvoidTitle'),
        desc: `Wind ${wind} km/h • 48h Rain ${rainProb}%`,
        className:
          'border-[#DC2626]/35 bg-[#FEF2F2] text-[#B91C1C] dark:border-[#EF4444]/40 dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]',
        Icon: XCircle,
      };
    }
    if (rainProb >= 35 || wind >= 14) {
      return {
        level: t('sprayCautionTitle'),
        desc: `Wind ${wind} km/h • 48h Rain ${rainProb}%`,
        className:
          'border-[#D97706]/35 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]',
        Icon: AlertTriangle,
      };
    }
    return {
      level: t('spraySafeTitle'),
      desc: `Wind ${wind} km/h • 48h Rain ${rainProb}%`,
      className:
        'border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/50 dark:text-[#86EFAC]',
      Icon: CheckCircle2,
    };
  }, [weather, t]);

  const parsedProfitRaw = Number(profitAcres);
  const profitAreaError =
    profitAcres.trim() === '' || !Number.isFinite(parsedProfitRaw)
      ? 'Enter a valid area.'
      : parsedProfitRaw < 0
        ? 'Area cannot be negative.'
        : parsedProfitRaw > MAX_AREA_INPUT
          ? `Max ${MAX_AREA_INPUT.toLocaleString('en-IN')} acres.`
          : null;
  const profitAcresNum = profitAreaError ? 0 : Math.min(MAX_AREA_INPUT, Math.max(0, parsedProfitRaw));
  const reportTimestamp = useMemo(
    () =>
      new Date().toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    []
  );

  if (isScientist) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border border-[#E2E8F0] bg-[#FFFFFF] p-8 text-center shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#15803D]/10 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {t('pmfbyGuardTitle')}
          </h1>
          <p className="mt-2 text-sm text-[#475569] dark:text-[#94A3B8]">
            {t('pmfbyGuardDesc')}
          </p>
          <button
            type="button"
            onClick={() => setMode('farmer')}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
          >
            <Sprout className="h-4 w-4" />
            {t('pmfbyGuardBtn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Header */}
      <div className="no-print rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t('schemesTag')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]">
                <MapPin className="h-3 w-3 text-[#15803D] dark:text-[#22C55E]" />
                {location.name} ({location.state})
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              {t('schemesTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
              {t('schemesSubtitle')}
            </p>
          </div>

          <a
            href="tel:14447"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
          >
            <Phone className="h-4 w-4" />
            {t('helplineBtn')}
          </a>
        </div>

        {/* 5 Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4 dark:border-[#1E293B]">
          {(
            [
              ['pmfby', t('tabPmfby'), ShieldCheck],
              ['portals', t('tabPortals'), Building2],
              ['calculator', t('tabCalc'), Calculator],
              ['msp', t('tabMsp'), IndianRupee],
              ['carbon', t('tabCarbon'), Leaf],
            ] as [SchemeTab, string, typeof ShieldCheck][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                tab === id
                  ? 'border-[#15803D] bg-[#15803D] text-white shadow-sm dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0B1120]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ================= TAB 1: PMFBY 72-HOUR CLAIM KIT ================= */}
      {tab === 'pmfby' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Form Column */}
          <div className="no-print space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
              <h2 className="text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                72-Hour Crop Loss Evidence Builder
              </h2>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                Prepare a geo-tagged PDF evidence sheet before uploading your official claim on{' '}
                <b>pmfby.gov.in</b> within 72 hours of crop damage.
              </p>

              <div className="mt-4 space-y-3 text-xs">
                <label className="block">
                  <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Farmer Name {showHi ? '(किसान का नाम)' : ''}
                  </span>
                  <input
                    type="text"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    placeholder="e.g., Ramesh Kumar Patel"
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      Crop {showHi ? '(फ़सल)' : ''}
                    </span>
                    <input
                      type="text"
                      value={cropName}
                      onChange={(e) => setCropName(e.target.value)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      Affected Area {showHi ? '(क्षेत्रफल)' : ''}
                    </span>
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={affectedArea}
                        onChange={(e) => setAffectedArea(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                      />
                      <select
                        value={areaUnit}
                        onChange={(e) => setAreaUnit(e.target.value as 'Acres' | 'Hectares')}
                        className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-2 text-xs font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                      >
                        <option value="Acres">Acres</option>
                        <option value="Hectares">Ha</option>
                      </select>
                    </div>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Damage Cause {showHi ? '(नुक़सान का कारण)' : ''}
                  </span>
                  <select
                    value={damageCause}
                    onChange={(e) => setDamageCause(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                  >
                    {DAMAGE_CAUSES.map((cause) => (
                      <option key={cause.id} value={cause.en}>
                        {language === 'hi' ? cause.hi : showHi ? `${cause.en} / ${cause.hi}` : cause.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Policy / Khasra Ref. (Optional)
                  </span>
                  <input
                    type="text"
                    value={policyRef}
                    onChange={(e) => setPolicyRef(e.target.value)}
                    placeholder="e.g., Khasra 142/2 or PMFBY App No."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Short Damage Note (Optional)
                  </span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Describe visible damage (e.g., waterlogging after heavy night rain)."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                  />
                </label>

                {/* Photo Upload */}
                <div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoAdd}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#15803D] bg-[#F0FDF4] px-4 py-2.5 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7] dark:border-[#22C55E] dark:bg-[#052E16]/45 dark:text-[#86EFAC]"
                  >
                    <Upload className="h-4 w-4" />
                    {t('uploadPhotosBtn')}
                  </button>
                  {photos.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {photos.map((src, i) => (
                        <div key={src} className="relative">
                          <img
                            src={src}
                            alt={`Damage evidence ${i + 1}`}
                            className="h-14 w-16 rounded-lg border border-[#E2E8F0] object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handlePhotoRemove(i)}
                            className="absolute -right-1.5 -top-1.5 rounded-full bg-[#DC2626] p-0.5 text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Required Documents Checklist */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                <FileText className="h-4 w-4" />
                {t('checklistTitle')}
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {PMFBY_CHECKLIST.map((doc) => (
                  <label
                    key={doc.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E293B] dark:bg-[#0B1120]"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(checkedDocs[doc.id])}
                      onChange={() => toggleDoc(doc.id)}
                      className="h-4 w-4 accent-[#15803D]"
                    />
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {language === 'hi' ? doc.hi : doc.en}
                      {language === 'bi' && (
                        <span className="font-normal text-[#475569] dark:text-[#94A3B8]">
                          {' '}({doc.hi})
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Printable Evidence Report Preview */}
          <div className="space-y-4 lg:col-span-7">
            <div className="print-reset rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#1E293B]">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#15803D] dark:text-[#22C55E]">
                    ASTRAKRISH Evidence Sheet (Preparation Aid)
                  </span>
                  <h2 className="mt-0.5 text-lg font-extrabold text-[#0F2A4A] dark:text-[#F1F5F9]">
                    Crop Loss Evidence Report — PMFBY Support
                  </h2>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    Generated: {reportTimestamp}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
                >
                  <Printer className="h-4 w-4" />
                  {t('printPdfBtn')}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Farmer</p>
                  <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {farmerName.trim() || '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Crop &amp; Area</p>
                  <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {cropName} • {affectedArea} {areaUnit}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Damage Cause</p>
                  <p className="font-bold text-[#D97706] dark:text-[#FBBF24]">{damageCause}</p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Location</p>
                  <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {location.name}, {location.state}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">GPS Coordinates</p>
                  <p className="font-mono font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                    {location.lat.toFixed(4)}°N, {location.lon.toFixed(4)}°E
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3 dark:bg-[#0B1120]">
                  <p className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">Policy / Khasra</p>
                  <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {policyRef.trim() || 'Not entered'}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                  Live Weather Context (Open-Meteo FAO-56)
                </p>
                <p className="mt-1 text-[#0F172A] dark:text-[#E2E8F0]">
                  {weather
                    ? `Temp: ${weather.current.temperatureC}°C • Humidity: ${weather.current.humidityPct}% • Wind: ${weather.current.windKmh} km/h • 48h Rain Prob: ${weather.next48hRainProb}% • 8-Day Rainfall: ${weather.totalRainMm} mm`
                    : 'Fetching live Open-Meteo weather snapshot…'}
                </p>
              </div>

              {notes.trim() && (
                <p className="mt-3 text-xs leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
                  <b>Notes:</b> {notes}
                </p>
              )}

              {photos.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                    Geo-Tagged Field Photos ({photos.length})
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {photos.map((src, i) => (
                      <img
                        key={`rep-${src}`}
                        src={src}
                        alt={`Field damage ${i + 1}`}
                        className="h-24 w-full rounded-lg border border-[#E2E8F0] object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-[#D97706]/30 bg-[#FFFBEB] p-3 text-[11px] leading-relaxed text-[#92400E] dark:bg-[#451A03]/45 dark:text-[#FCD34D]">
                <b>Important Notice:</b> This PDF is an evidence preparation sheet to help organize
                your claim quickly. Official crop insurance claims MUST be submitted on the
                Government of India PMFBY portal (<b>pmfby.gov.in</b>) or via Helpline{' '}
                <b>14447</b> within 72 hours of damage.
              </div>
            </div>

            {/* 1-Click Official Action Buttons */}
            <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-3">
              <a
                href="https://pmfby.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
              >
                <ExternalLink className="h-4 w-4" />
                Open PMFBY Portal
              </a>
              <a
                href="tel:14447"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
              >
                <Phone className="h-4 w-4" />
                Helpline: 14447
              </a>
              <a
                href="https://wa.me/917065514447?text=Hi"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-[#15803D] bg-[#F0FDF4] px-4 py-3 text-xs font-bold text-[#15803D] hover:bg-[#DCFCE7] dark:border-[#22C55E] dark:bg-[#052E16]/50 dark:text-[#86EFAC]"
              >
                <MessageCircle className="h-4 w-4" />
                PMFBY WhatsApp (7065514447)
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: DIRECT GOVT PORTALS ================= */}
      {tab === 'portals' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PORTALS.map((portal) => (
              <div
                key={portal.name}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]"
              >
                <div>
                  {showHi && (
                    <span className="text-xs font-bold text-[#15803D] dark:text-[#22C55E]">
                      {portal.hindi}
                    </span>
                  )}
                  <h2 className="mt-1 text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {portal.name}
                  </h2>
                  <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                    {portal.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                </div>
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
                >
                  <span>{portal.action}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#15803D]/30 bg-[#F0FDF4] p-5 dark:border-[#22C55E]/35 dark:bg-[#052E16]/45">
            <div>
              <h3 className="text-base font-extrabold text-[#15803D] dark:text-[#86EFAC]">
                Kisan Call Centre (Toll-Free 24×7)
              </h3>
              <p className="mt-1 text-xs text-[#0F172A] dark:text-[#E2E8F0]">
                Speak free with agricultural experts in your local language across India.
              </p>
            </div>
            <a
              href="tel:18001801551"
              className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
            >
              <Phone className="h-4 w-4" />
              Call 1800-180-1551
            </a>
          </div>

          {/* In-App State-Filterable ICAR KVK Directory */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  {language === 'hi'
                    ? 'इन-ऐप ICAR KVK निर्देशिका (भारत)'
                    : language === 'hinglish'
                      ? 'In-App ICAR KVK Directory (Apne Zile ka KVK)'
                      : language === 'bi'
                        ? 'ICAR KVK Directory / कृषि विज्ञान केंद्र निर्देशिका'
                        : 'In-App ICAR KVK Directory (India)'}
                </h3>
                <p className="mt-0.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {language === 'hi'
                    ? `11 प्रमुख कृषि राज्यों के जिला कृषि विज्ञान केंद्र — ${location.name} से लाइव GPS नेविगेशन।`
                    : language === 'hinglish'
                      ? `11 pramukh rajyon ke KVK kendra — ${location.name} se 1-tap Google Maps rasta.`
                      : `Find district Krishi Vigyan Kendra centres across 11 major agricultural states with 1-tap Google Maps navigation from ${location.name}.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildTrueNearestKvkUrl(location.lat, location.lon)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Navigate to True Nearest KVK (Live GPS)</span>
                </a>
                <select
                  aria-label="Filter KVK by state"
                  value={kvkStateFilter}
                  onChange={(e) => setKvkStateFilter(e.target.value)}
                  className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                >
                  {KVK_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <a
                  href="https://icar.org.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F2A4A]/25 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-[#0F2A4A] hover:text-white dark:border-[#38BDF8]/30 dark:bg-[#0B1120] dark:text-[#38BDF8]"
                >
                  <span>Official ICAR Portal</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredKvks.map((kvk) => (
                <div
                  key={kvk.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E293B] dark:bg-[#0B1120]"
                >
                  <div>
                    <span className="inline-flex items-center rounded-md bg-[#0F2A4A]/10 px-2 py-0.5 text-[10px] font-bold text-[#0F2A4A] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
                      {kvk.state} • {kvk.district}
                    </span>
                    <h4 className="mt-1.5 text-sm font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                      {kvk.name}
                    </h4>
                    <p className="mt-1 text-[11px] text-[#475569] dark:text-[#94A3B8]">{kvk.address}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#15803D] dark:text-[#86EFAC]">
                      {kvk.specialty}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 dark:border-[#1E293B]">
                    <a
                      href={`tel:${kvk.helpline.replace(/-/g, '')}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F2A4A] hover:underline dark:text-[#38BDF8]"
                    >
                      <Phone className="h-3 w-3" />
                      {kvk.helpline}
                    </a>
                    <a
                      href={buildKvkMapsUrl(kvk, location.lat, location.lon)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120]"
                    >
                      <MapPin className="h-3 w-3" />
                      Navigate Nearest KVK
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0F2A4A]/20 bg-[#FFFFFF] p-5 shadow-sm dark:border-[#38BDF8]/30 dark:bg-[#111827]">
            <div>
              <h3 className="text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                {t('khasraCardTitle')}
              </h3>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                Zoom your village to 16×–20× on Satellite Hybrid, mark plot corners (Acres/Hectares/Bigha/Dismil), save to your {t('passbookTitle')}, and jump straight to your State Bhulekh portal.
              </p>
            </div>
            <Link
              to="/map#khasra"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#173a66] dark:bg-[#38BDF8] dark:text-[#0B1120]"
            >
              Open B1 / Khasra Mapper →
            </Link>
          </div>
        </div>
      )}

      {/* ================= TAB 3: SPRAY WINDOW + FERTILIZER & SEED CALC ================= */}
      {tab === 'calculator' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Live Spray Safety Card */}
          <div className="space-y-4 lg:col-span-5">
            <div className={`rounded-2xl border p-6 shadow-sm ${spraySafety.className}`}>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Live Spray Window — {location.name}
                  </span>
                  <h2 className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
                    <spraySafety.Icon className="h-6 w-6" />
                    {spraySafety.level}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadWeather()}
                  className="rounded-lg border border-current/25 p-1.5"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingWeather ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <p className="mt-3 text-xs leading-relaxed">{spraySafety.desc}</p>
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-white/70 p-2.5 text-[#0F172A] dark:bg-black/25 dark:text-[#F1F5F9]">
                  <span className="flex items-center gap-1 font-semibold">
                    <Wind className="h-3.5 w-3.5" /> Wind Speed
                  </span>
                  <p className="mt-0.5 text-lg font-extrabold">
                    {weather ? `${weather.current.windKmh} km/h` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/70 p-2.5 text-[#0F172A] dark:bg-black/25 dark:text-[#F1F5F9]">
                  <span className="flex items-center gap-1 font-semibold">
                    <CloudRain className="h-3.5 w-3.5" /> 48h Rain Prob.
                  </span>
                  <p className="mt-0.5 text-lg font-extrabold">
                    {weather ? `${weather.next48hRainProb}%` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Fertilizer & Seed Dosage Calculator */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm lg:col-span-7 dark:border-[#1E293B] dark:bg-[#111827]">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
              <Sprout className="h-5 w-5 text-[#15803D] dark:text-[#22C55E]" />
              {t('fertCalcTitle')}
            </h2>
            <p className="mt-1 text-xs text-[#475569] dark:text-[#94A3B8]">
              Exact Urea (45 kg bags), DAP (50 kg bags), MOP (50 kg bags), seed rate, and estimated
              fertilizer cost.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <label className="block">
                <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  Crop {showHi ? '(फ़सल)' : ''}
                </span>
                <select
                  value={calcCropId}
                  onChange={(e) => setCalcCropId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                >
                  {CALC_CROPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {language === 'hi' ? c.hindi : showHi ? `${c.name} (${c.hindi})` : c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  Farm Area
                </span>
                <input
                  type="number"
                  min="0"
                  max={MAX_AREA_INPUT}
                  step="0.1"
                  value={calcArea}
                  onChange={(e) => setCalcArea(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                />
                {calcAreaError && (
                  <span className="mt-1 block text-[10px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                    {calcAreaError}
                  </span>
                )}
              </label>

              <label className="block">
                <span className="mb-1 block font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  Unit {showHi ? '(इकाई)' : ''}
                </span>
                <select
                  value={calcUnit}
                  onChange={(e) => setCalcUnit(e.target.value as 'Acres' | 'Bigha' | 'Hectares')}
                  className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-sm font-semibold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                >
                  <option value="Acres">Acres</option>
                  <option value="Bigha">Bigha (standard ~0.25 ha)</option>
                  <option value="Hectares">Hectares</option>
                </select>
              </label>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-center dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">Urea (45 kg)</p>
                <p className="mt-1 text-xl font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  {calcResult.ureaKg} kg
                </p>
                <p className="text-[11px] font-semibold text-[#15803D] dark:text-[#22C55E]">
                  ~{calcResult.ureaBags} bags
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-center dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">DAP (50 kg)</p>
                <p className="mt-1 text-xl font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  {calcResult.dapKg} kg
                </p>
                <p className="text-[11px] font-semibold text-[#15803D] dark:text-[#22C55E]">
                  ~{calcResult.dapBags} bags
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-center dark:border-[#1E293B] dark:bg-[#0B1120]">
                <p className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">MOP (50 kg)</p>
                <p className="mt-1 text-xl font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                  {calcResult.mopKg} kg
                </p>
                <p className="text-[11px] font-semibold text-[#15803D] dark:text-[#22C55E]">
                  ~{calcResult.mopBags} bags
                </p>
              </div>
              <div className="rounded-xl border border-[#15803D]/30 bg-[#F0FDF4] p-3.5 text-center dark:border-[#22C55E]/35 dark:bg-[#052E16]/45">
                <p className="text-[11px] font-bold text-[#15803D] dark:text-[#86EFAC]">Seed Needed</p>
                <p className="mt-1 text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {calcResult.seedKg} kg
                </p>
                <p className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  Area: {calcResult.ha} ha
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
              <span className="font-semibold text-[#475569] dark:text-[#94A3B8]">
                Estimated Fertilizer Cost (full rounded bags):
              </span>
              <span className="text-lg font-extrabold text-[#15803D] dark:text-[#22C55E]">
                ₹{calcResult.estCost.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: MSP & PROFIT ESTIMATOR ================= */}
      {tab === 'msp' && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                {t('mspTitle')}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Reference Government MSP rates (₹/quintal). Actual mandi prices and yields vary by
                district, variety, and weather.
              </p>
            </div>
            <label className="text-xs">
              <span className="mb-1 block font-bold text-[#0F172A] dark:text-[#E2E8F0]">
                Estimate for Area (Acres)
              </span>
              <input
                type="number"
                min="0"
                max={MAX_AREA_INPUT}
                step="0.5"
                value={profitAcres}
                onChange={(e) => setProfitAcres(e.target.value)}
                className="w-32 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-sm font-bold text-[#0F172A] dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
              />
              {profitAreaError && (
                <span className="mt-1 block text-[10px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                  {profitAreaError}
                </span>
              )}
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] text-[#475569] dark:border-[#1E293B] dark:text-[#94A3B8]">
                <tr>
                  <th className="py-2.5 pr-3 font-semibold">Crop</th>
                  <th className="px-3 py-2.5 font-semibold">Season</th>
                  <th className="px-3 py-2.5 font-semibold">Govt MSP / Market Ref (₹/qtl)</th>
                  <th className="px-3 py-2.5 font-semibold">Avg Yield / Acre</th>
                  <th className="px-3 py-2.5 font-semibold">Est. Revenue</th>
                  <th className="px-3 py-2.5 font-semibold">Est. Input Cost</th>
                  <th className="py-2.5 pl-3 font-semibold">Projected Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
                {CALC_CROPS.map((c) => {
                  const gross = Math.round(c.yieldQtlPerAcre * profitAcresNum * c.mspPerQtl);
                  const cost = Math.round(c.inputCostPerAcre * profitAcresNum);
                  const profit = gross - cost;
                  return (
                    <tr key={c.id}>
                      <td className="py-3 pr-3 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {language === 'hi' ? c.hindi : c.name}
                        {language === 'bi' && (
                          <span className="font-normal text-[#475569] dark:text-[#94A3B8]">
                            {' '}({c.hindi})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[#475569] dark:text-[#CBD5E1]">{c.season}</td>
                      <td className="px-3 py-3 font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                        ₹{c.mspPerQtl.toLocaleString('en-IN')}
                        {c.isMarketRef && (
                          <span className="ml-1 text-[10px] font-semibold text-[#B45309] dark:text-[#FCD34D]">
                            (Mandi Ref)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[#475569] dark:text-[#CBD5E1]">
                        {c.yieldQtlPerAcre} qtl
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        ₹{gross.toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-3 text-[#B45309] dark:text-[#FBBF24]">
                        ₹{cost.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 pl-3 font-extrabold text-[#15803D] dark:text-[#22C55E]">
                        ₹{profit.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 5: CARBON CREDIT & GREEN INCOME ================= */}
      {tab === 'carbon' && <CarbonCreditEstimator />}
    </div>
  );
}
