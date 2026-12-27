export type CropCategory =
  | 'Food Grains'
  | 'Vegetables'
  | 'Fruits & Orchards'
  | 'Pulses & Oilseeds'
  | 'Cash Crops';

export type CropSeason = 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial';

export type SoilType =
  | 'Alluvial'
  | 'Black Cotton'
  | 'Red/Laterite'
  | 'Loamy'
  | 'Sandy';

export type IrrigationSource = 'Rainfed' | 'Canal' | 'Drip' | 'Borewell';

export interface CropEntry {
  id: string;
  name: string;
  hindiName: string;
  category: CropCategory;
  seasons: CropSeason[];
  states: string[];
  soils: SoilType[];
  irrigationSources: IrrigationSource[];
  sowingWindow: string;
  waterRequirementMm: string;
  harvestDurationDays: string;
  stageIrrigationGuide: string;
  npkGuide: string;
  farmerTipEn: string;
  farmerTipHi: string;
  kcInitial: number;
  kcMid: number;
  kcEnd: number;
  agroClimaticNotes: string;
}

export const CROP_CATEGORIES: CropCategory[] = [
  'Food Grains',
  'Vegetables',
  'Fruits & Orchards',
  'Pulses & Oilseeds',
  'Cash Crops',
];

export const CROP_SEASONS: CropSeason[] = ['Kharif', 'Rabi', 'Zaid', 'Perennial'];

export const SOIL_TYPES: SoilType[] = [
  'Alluvial',
  'Black Cotton',
  'Red/Laterite',
  'Loamy',
  'Sandy',
];

export const IRRIGATION_SOURCES: IrrigationSource[] = [
  'Rainfed',
  'Canal',
  'Drip',
  'Borewell',
];

export const INDIAN_STATES: string[] = [
  'All India',
  'Madhya Pradesh',
  'Punjab',
  'Haryana',
  'Uttar Pradesh',
  'Maharashtra',
  'Gujarat',
  'Rajasthan',
  'Bihar',
  'West Bengal',
  'Karnataka',
  'Telangana',
  'Andhra Pradesh',
  'Tamil Nadu',
  'Kerala',
  'Chhattisgarh',
  'Odisha',
];

export const CROP_CATALOG: CropEntry[] = [
  // ==================== 1. FOOD GRAINS (5) ====================
  {
    id: 'wheat',
    name: 'Wheat',
    hindiName: 'गेहूँ',
    category: 'Food Grains',
    seasons: ['Rabi'],
    states: ['Madhya Pradesh', 'Punjab', 'Haryana', 'Uttar Pradesh', 'Rajasthan', 'Bihar'],
    soils: ['Alluvial', 'Black Cotton', 'Loamy'],
    irrigationSources: ['Canal', 'Borewell', 'Drip'],
    sowingWindow: 'Nov 1 – Nov 25',
    waterRequirementMm: '450 – 550 mm',
    harvestDurationDays: '120 – 135 days',
    stageIrrigationGuide: '5–6 irrigations: CRI (21 d), Tillering, Jointing, Flowering, Milking, Dough stage.',
    npkGuide: '120:60:40 kg/ha (split N: half basal, half at CRI & flowering).',
    farmerTipEn: 'First irrigation at 21 days (CRI stage) is the most critical for strong roots and higher yield.',
    farmerTipHi: 'बुवाई के 21 दिन बाद (क्राउन रूट अवस्था) पहली सिंचाई ज़रूर करें — इससे पैदावार अच्छी होती है।',
    kcInitial: 0.3,
    kcMid: 1.15,
    kcEnd: 0.4,
    agroClimaticNotes: 'Cool vegetative phase (15–20°C), dry warm ripening; high NDVI peak ~0.72–0.80 with strong C-band VH increase during heading.',
  },
  {
    id: 'paddy',
    name: 'Paddy (Rice)',
    hindiName: 'धान (चावल)',
    category: 'Food Grains',
    seasons: ['Kharif', 'Zaid'],
    states: ['Punjab', 'Haryana', 'Uttar Pradesh', 'West Bengal', 'Bihar', 'Chhattisgarh', 'Odisha', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Madhya Pradesh'],
    soils: ['Alluvial', 'Black Cotton', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Canal', 'Borewell', 'Rainfed'],
    sowingWindow: 'Jun 15 – Jul 25 (Kharif)',
    waterRequirementMm: '1100 – 1400 mm',
    harvestDurationDays: '115 – 145 days',
    stageIrrigationGuide: 'Maintain 2–5 cm standing water during transplanting & flowering; practice AWD to save 20% water.',
    npkGuide: '100:50:50 kg/ha (split Nitrogen into basal, active tillering & panicle initiation).',
    farmerTipEn: 'Use Alternate Wetting and Drying (AWD) to save diesel/electricity and reduce methane emissions.',
    farmerTipHi: 'खेत में लगातार पानी भरने के बजाय हल्का सूखने पर पानी दें (AWD विधि) — 20% तक पानी बचेगा।',
    kcInitial: 1.05,
    kcMid: 1.2,
    kcEnd: 0.9,
    agroClimaticNotes: 'Distinct low SAR VV/VH backscatter during transplanting inundation, followed by sharp VH rise through tillering and panicle development.',
  },
  {
    id: 'maize',
    name: 'Maize',
    hindiName: 'मक्का',
    category: 'Food Grains',
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    states: ['Madhya Pradesh', 'Karnataka', 'Bihar', 'Rajasthan', 'Uttar Pradesh', 'Maharashtra', 'Telangana'],
    soils: ['Loamy', 'Alluvial', 'Black Cotton', 'Red/Laterite'],
    irrigationSources: ['Rainfed', 'Canal', 'Borewell', 'Drip'],
    sowingWindow: 'Jun 20 – Jul 15 (Kharif)',
    waterRequirementMm: '500 – 650 mm',
    harvestDurationDays: '95 – 115 days',
    stageIrrigationGuide: 'Avoid waterlogging; irrigate at knee-high, tasseling, silking & grain filling.',
    npkGuide: '120:60:40 kg/ha + 25 kg/ha Zinc Sulphate in zinc-deficient soils.',
    farmerTipEn: 'Never let water stand in maize roots and ensure moisture during tassel & silk emergence.',
    farmerTipHi: 'मक्का के खेत में पानी जमा न होने दें; भुट्टे और रेशे निकलते समय नमी बनाए रखें।',
    kcInitial: 0.3,
    kcMid: 1.2,
    kcEnd: 0.35,
    agroClimaticNotes: 'High sensitivity to waterlogging during V3–V6; strong broad-leaf optical EVI response and volume scattering in C-band VH.',
  },
  {
    id: 'bajra',
    name: 'Bajra (Pearl Millet)',
    hindiName: 'बाजरा',
    category: 'Food Grains',
    seasons: ['Kharif', 'Zaid'],
    states: ['Rajasthan', 'Gujarat', 'Haryana', 'Uttar Pradesh', 'Maharashtra', 'Madhya Pradesh'],
    soils: ['Sandy', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Rainfed', 'Borewell', 'Canal'],
    sowingWindow: 'Jun 25 – Jul 20',
    waterRequirementMm: '300 – 400 mm',
    harvestDurationDays: '75 – 90 days',
    stageIrrigationGuide: 'Mainly rainfed; give 1–2 protective irrigations at flowering and grain filling if dry.',
    npkGuide: '60:30:20 kg/ha (apply half N basal, half at 25–30 days after sowing).',
    farmerTipEn: 'Excellent drought-hardy Nutri-Cereal for low-rainfall sandy and light soils.',
    farmerTipHi: 'कम बारिश और रेतीली मिट्टी में बाजरा सबसे सुरक्षित और कम पानी वाली फसल है।',
    kcInitial: 0.3,
    kcMid: 1.0,
    kcEnd: 0.3,
    agroClimaticNotes: 'Thrives under high VPD and semi-arid moisture regimes; minimal irrigation demand with rapid canopy closure.',
  },
  {
    id: 'jowar',
    name: 'Jowar (Sorghum)',
    hindiName: 'ज्वार',
    category: 'Food Grains',
    seasons: ['Kharif', 'Rabi'],
    states: ['Maharashtra', 'Karnataka', 'Madhya Pradesh', 'Rajasthan', 'Telangana', 'Andhra Pradesh'],
    soils: ['Black Cotton', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Rainfed', 'Canal', 'Borewell'],
    sowingWindow: 'Jun 15 – Jul 10 / Sep 15 – Oct 15',
    waterRequirementMm: '380 – 500 mm',
    harvestDurationDays: '100 – 120 days',
    stageIrrigationGuide: 'Protective irrigation at knee-high, boot leaf, flowering & grain-fill boosts yield 30%.',
    npkGuide: '80:40:40 kg/ha (reduced to 50:25:25 under strictly rainfed conditions).',
    farmerTipEn: 'Deep root system tolerates dry spells well; good fodder + grain dual income.',
    farmerTipHi: 'ज्वार की गहरी जड़ें सूखे को सह लेती हैं; इससे दाना और चारा दोनों मिलते हैं।',
    kcInitial: 0.3,
    kcMid: 1.05,
    kcEnd: 0.55,
    agroClimaticNotes: 'Suitable for Deccan Plateau Vertisols (Black Cotton soil) with residual Rabi moisture profiling.',
  },

  // ==================== 2. VEGETABLES (6) ====================
  {
    id: 'tomato',
    name: 'Tomato',
    hindiName: 'टमाटर',
    category: 'Vegetables',
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    states: ['Madhya Pradesh', 'Maharashtra', 'Karnataka', 'Andhra Pradesh', 'Gujarat', 'Bihar', 'Uttar Pradesh', 'West Bengal'],
    soils: ['Loamy', 'Red/Laterite', 'Black Cotton', 'Alluvial'],
    irrigationSources: ['Drip', 'Borewell', 'Canal'],
    sowingWindow: 'Jun–Jul / Oct–Nov / Jan–Feb',
    waterRequirementMm: '550 – 750 mm',
    harvestDurationDays: '95 – 120 days',
    stageIrrigationGuide: 'Drip every 1–2 days; steady moisture during flowering & fruit-set prevents blossom-end rot.',
    npkGuide: '120:80:80 kg/ha + calcium & boron foliar spray during fruiting.',
    farmerTipEn: 'Plastic mulching with drip cuts weed labor and protects fruits from blight during rains.',
    farmerTipHi: 'ड्रिप और मल्चिंग लगाने से खरपतवार घटता है और फल फटने व झुलसा रोग से बचाव होता है।',
    kcInitial: 0.6,
    kcMid: 1.15,
    kcEnd: 0.8,
    agroClimaticNotes: 'Sensitive to frost and high humidity >85% (early/late blight risk); ideal for precision fertigation scheduling.',
  },
  {
    id: 'onion',
    name: 'Onion',
    hindiName: 'प्याज़',
    category: 'Vegetables',
    seasons: ['Kharif', 'Rabi'],
    states: ['Maharashtra', 'Madhya Pradesh', 'Gujarat', 'Karnataka', 'Rajasthan', 'Bihar'],
    soils: ['Loamy', 'Black Cotton', 'Alluvial'],
    irrigationSources: ['Drip', 'Borewell', 'Canal'],
    sowingWindow: 'Jun–Jul (Kharif) / Nov–Dec (Rabi)',
    waterRequirementMm: '450 – 600 mm',
    harvestDurationDays: '110 – 130 days',
    stageIrrigationGuide: 'Light frequent irrigation every 5–7 days; stop watering 15 days before harvest for better storage.',
    npkGuide: '100:50:50 kg/ha + 30 kg/ha Sulphur for pungent bulbs & longer shelf life.',
    farmerTipEn: 'Stop irrigation 2 weeks before pulling bulbs so onions store longer without rotting.',
    farmerTipHi: 'खुदाई से 15 दिन पहले पानी देना बंद कर दें — प्याज़ लंबे समय तक खराब नहीं होगा।',
    kcInitial: 0.7,
    kcMid: 1.05,
    kcEnd: 0.75,
    agroClimaticNotes: 'Shallow root zone (0.3–0.5 m) demands high-frequency, low-volume irrigation to avoid bulb splitting.',
  },
  {
    id: 'potato',
    name: 'Potato',
    hindiName: 'आलू',
    category: 'Vegetables',
    seasons: ['Rabi'],
    states: ['Uttar Pradesh', 'West Bengal', 'Bihar', 'Madhya Pradesh', 'Punjab', 'Gujarat', 'Haryana'],
    soils: ['Alluvial', 'Loamy', 'Sandy'],
    irrigationSources: ['Borewell', 'Drip', 'Canal'],
    sowingWindow: 'Oct 15 – Nov 20',
    waterRequirementMm: '450 – 550 mm',
    harvestDurationDays: '90 – 110 days',
    stageIrrigationGuide: 'Irrigate lightly at stolon formation, tuber initiation & bulking; avoid ridge submergence.',
    npkGuide: '150:80:100 kg/ha (potash boosts tuber size and uniform dry matter).',
    farmerTipEn: 'Earthing-up at 30 days prevents green tubers and improves drainage.',
    farmerTipHi: 'बुवाई के 30 दिन बाद मिट्टी चढ़ाएँ ताकि आलू हरे न पड़ें और पैदावार बढ़े।',
    kcInitial: 0.5,
    kcMid: 1.15,
    kcEnd: 0.75,
    agroClimaticNotes: 'Cool-season tuberization optimal at 15–20°C night temp; monitor high humidity for Phytophthora late blight.',
  },
  {
    id: 'chilli',
    name: 'Chilli',
    hindiName: 'मिर्च',
    category: 'Vegetables',
    seasons: ['Kharif', 'Rabi', 'Zaid'],
    states: ['Andhra Pradesh', 'Telangana', 'Madhya Pradesh', 'Maharashtra', 'Karnataka', 'Gujarat', 'Tamil Nadu'],
    soils: ['Black Cotton', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Drip', 'Borewell', 'Canal'],
    sowingWindow: 'Jun–Jul / Oct–Nov',
    waterRequirementMm: '500 – 700 mm',
    harvestDurationDays: '120 – 150 days',
    stageIrrigationGuide: 'Avoid flooding; keep root zone evenly moist via drip during flowering and pod pickings.',
    npkGuide: '120:60:60 kg/ha with organic FYM and neem cake against soil pests.',
    farmerTipEn: 'Watch leaf underside early for thrips & mites; install yellow/blue sticky traps.',
    farmerTipHi: 'पत्ती मरोड़ रोग से बचाव के लिए खेत में पीले/नीले चिपचिपे कार्ड (स्टिकी ट्रैप) लगाएँ।',
    kcInitial: 0.6,
    kcMid: 1.05,
    kcEnd: 0.9,
    agroClimaticNotes: 'Optimal fruit setting at 20–30°C; excess rainfall during flowering accelerates flower drop and anthracnose.',
  },
  {
    id: 'okra',
    name: 'Okra (Bhindi)',
    hindiName: 'भिंडी',
    category: 'Vegetables',
    seasons: ['Kharif', 'Zaid'],
    states: ['Gujarat', 'West Bengal', 'Bihar', 'Madhya Pradesh', 'Maharashtra', 'Uttar Pradesh', 'Odisha'],
    soils: ['Loamy', 'Alluvial', 'Black Cotton'],
    irrigationSources: ['Drip', 'Borewell', 'Rainfed'],
    sowingWindow: 'Feb–Mar (Zaid) / Jun–Jul (Kharif)',
    waterRequirementMm: '400 – 520 mm',
    harvestDurationDays: '55 – 90 days (multiple pickings)',
    stageIrrigationGuide: 'Summer crop needs irrigation every 4–5 days; Kharif crop only during dry spells.',
    npkGuide: '80:40:40 kg/ha plus vermicompost for continuous tender pod flushes.',
    farmerTipEn: 'Harvest every 2–3 days while pods are soft to encourage more flowers.',
    farmerTipHi: 'हर 2–3 दिन में नरम भिंडी तोड़ते रहें ताकि पौधे पर लगातार नई फलियां आएँ।',
    kcInitial: 0.45,
    kcMid: 1.0,
    kcEnd: 0.65,
    agroClimaticNotes: 'Warm-season short-duration crop tolerant to moderate heat; watch for Yellow Vein Mosaic Virus (YVMV).',
  },
  {
    id: 'cauliflower',
    name: 'Cauliflower',
    hindiName: 'फूलगोभी',
    category: 'Vegetables',
    seasons: ['Rabi'],
    states: ['West Bengal', 'Bihar', 'Madhya Pradesh', 'Uttar Pradesh', 'Haryana', 'Punjab', 'Gujarat'],
    soils: ['Loamy', 'Alluvial'],
    irrigationSources: ['Drip', 'Borewell', 'Canal'],
    sowingWindow: 'Sep – Nov (main crop)',
    waterRequirementMm: '380 – 480 mm',
    harvestDurationDays: '80 – 105 days',
    stageIrrigationGuide: 'Maintain uniform moisture from transplanting through curd formation; avoid water stress.',
    npkGuide: '120:60:60 kg/ha + Boron (10 kg/ha borax) to prevent curd browning.',
    farmerTipEn: 'Cover developing white curds with outer leaves to protect color from direct sunlight.',
    farmerTipHi: 'तेज़ धूप से फूलगोभी का रंग सफेद रखने के लिए बाहरी पत्तियों से फूल को हल्का ढँक दें।',
    kcInitial: 0.7,
    kcMid: 1.05,
    kcEnd: 0.95,
    agroClimaticNotes: 'High sensitivity to boron/molybdenum deficiency and temperature spikes causing buttoning or ricey curds.',
  },

  // ==================== 3. FRUITS & ORCHARDS (6) ====================
  {
    id: 'mango',
    name: 'Mango',
    hindiName: 'आम',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Uttar Pradesh', 'Andhra Pradesh', 'Telangana', 'Karnataka', 'Maharashtra', 'Gujarat', 'Bihar', 'Madhya Pradesh'],
    soils: ['Alluvial', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Drip', 'Borewell', 'Rainfed'],
    sowingWindow: 'Jul – Aug (Transplanting)',
    waterRequirementMm: '750 – 1000 mm/year',
    harvestDurationDays: 'Perennial (Apr – Jul harvest)',
    stageIrrigationGuide: 'Withhold water Oct–Dec to induce flowering; irrigate every 10–15 days from fruit-set to marble stage.',
    npkGuide: '1000:500:1000 g/adult tree/year in ring basin after harvest.',
    farmerTipEn: 'Stop irrigation before winter so trees rest and give heavy flowering in spring.',
    farmerTipHi: 'सर्दियों से पहले सिंचाई रोकें ताकि आम में भरपूर बौर (फूल) आए; फल सेट होने पर पानी दें।',
    kcInitial: 0.65,
    kcMid: 0.85,
    kcEnd: 0.6,
    agroClimaticNotes: 'Persistent perennial canopy NDVI (0.62–0.78); high C-band volume backscatter makes orchard delineation reliable year-round.',
  },
  {
    id: 'pomegranate',
    name: 'Pomegranate',
    hindiName: 'अनार',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Maharashtra', 'Gujarat', 'Karnataka', 'Rajasthan', 'Andhra Pradesh', 'Madhya Pradesh'],
    soils: ['Loamy', 'Red/Laterite', 'Black Cotton', 'Sandy'],
    irrigationSources: ['Drip', 'Borewell'],
    sowingWindow: 'Jul – Aug / Feb – Mar',
    waterRequirementMm: '600 – 800 mm/year',
    harvestDurationDays: 'Perennial (150–170 d per bahar)',
    stageIrrigationGuide: 'Use precision drip (20–35 L/tree/day during fruiting); avoid sudden moisture swings that crack fruit.',
    npkGuide: '625:250:250 g/adult plant/year via fertigation split across bahar stages.',
    farmerTipEn: 'Regular drip irrigation stops fruit cracking and doubles export-grade shine.',
    farmerTipHi: 'नियमित ड्रिप सिंचाई से अनार के फल फटने बंद होते हैं और बाज़ार में अच्छा दाम मिलता है।',
    kcInitial: 0.5,
    kcMid: 0.85,
    kcEnd: 0.6,
    agroClimaticNotes: 'Semi-arid fruit champion compatible with Ambia/Mrig/Hasta bahar regulated deficit irrigation.',
  },
  {
    id: 'banana',
    name: 'Banana',
    hindiName: 'केला',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Maharashtra', 'Tamil Nadu', 'Andhra Pradesh', 'Gujarat', 'Karnataka', 'Madhya Pradesh', 'Bihar', 'Uttar Pradesh'],
    soils: ['Alluvial', 'Black Cotton', 'Loamy'],
    irrigationSources: ['Drip', 'Canal', 'Borewell'],
    sowingWindow: 'Jun–Jul / Sep–Oct / Feb',
    waterRequirementMm: '1400 – 1800 mm/year',
    harvestDurationDays: '330 – 365 days',
    stageIrrigationGuide: 'High water demand; drip fertigation daily or alternate days cuts water use by 35%.',
    npkGuide: '200:60:300 g/plant/year (high potassium required for heavy bunch filling).',
    farmerTipEn: 'Use tissue-culture plants + drip irrigation for uniform bunches and faster harvest.',
    farmerTipHi: 'टिशू कल्चर पौधे और ड्रिप सिंचाई से एक समान व भारी केले के गुच्छे तैयार होते हैं।',
    kcInitial: 0.5,
    kcMid: 1.15,
    kcEnd: 1.0,
    agroClimaticNotes: 'Broad horizontal leaves yield very strong NDVI & SAR VH signal; susceptible to waterlogging and high winds.',
  },
  {
    id: 'guava',
    name: 'Guava',
    hindiName: 'अमरूद',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Uttar Pradesh', 'Madhya Pradesh', 'Bihar', 'Maharashtra', 'Punjab', 'West Bengal', 'Gujarat'],
    soils: ['Alluvial', 'Loamy', 'Black Cotton', 'Red/Laterite'],
    irrigationSources: ['Drip', 'Borewell', 'Rainfed'],
    sowingWindow: 'Jul – Sep',
    waterRequirementMm: '650 – 850 mm/year',
    harvestDurationDays: 'Perennial (Mrig & Ambe bahar)',
    stageIrrigationGuide: 'Young plants need weekly water in summer; bearing trees need irrigation during fruiting.',
    npkGuide: '500:250:500 g/adult tree/year + 25 kg FYM.',
    farmerTipEn: 'Light pruning after harvest produces bigger, sweeter winter guavas.',
    farmerTipHi: 'तुड़ाई के बाद हल्की छँटाई करने से सर्दियों में बड़े और मीठे अमरूद मिलते हैं।',
    kcInitial: 0.55,
    kcMid: 0.8,
    kcEnd: 0.65,
    agroClimaticNotes: 'Hardy sub-tropical fruit adapting to marginal soils; winter crop fetches superior quality & lower fruit-fly incidence.',
  },
  {
    id: 'citrus',
    name: 'Nagpur Orange / Citrus',
    hindiName: 'नागपुरी संतरा / नींबूवर्गीय',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Maharashtra', 'Madhya Pradesh', 'Rajasthan', 'Punjab', 'Andhra Pradesh', 'Telangana', 'Karnataka'],
    soils: ['Black Cotton', 'Loamy', 'Alluvial'],
    irrigationSources: ['Drip', 'Borewell'],
    sowingWindow: 'Jul – Aug',
    waterRequirementMm: '800 – 1050 mm/year',
    harvestDurationDays: 'Perennial (Ambia & Mrig crops)',
    stageIrrigationGuide: 'Apply stress before flowering bahar, then steady drip irrigation during fruit growth.',
    npkGuide: '800:300:300 g/adult tree/year + Zinc & Magnesium foliar nutrition.',
    farmerTipEn: 'Avoid water touching the tree trunk directly — build a double-ring or use drip.',
    farmerTipHi: 'पानी सीधे पेड़ के तने से न छूने दें — इससे गोंदिया रोग (गमोसिस) नहीं फैलता।',
    kcInitial: 0.65,
    kcMid: 0.75,
    kcEnd: 0.7,
    agroClimaticNotes: 'Vidarbha & Chhindwara/Malwa black soil belt benchmark; sensitive to salinity and poor subsoil drainage.',
  },
  {
    id: 'papaya',
    name: 'Papaya',
    hindiName: 'पपीता',
    category: 'Fruits & Orchards',
    seasons: ['Perennial'],
    states: ['Andhra Pradesh', 'Gujarat', 'Maharashtra', 'Karnataka', 'Madhya Pradesh', 'Bihar', 'Tamil Nadu', 'West Bengal'],
    soils: ['Loamy', 'Alluvial', 'Red/Laterite'],
    irrigationSources: ['Drip', 'Borewell'],
    sowingWindow: 'Feb–Mar / Jun–Jul / Oct',
    waterRequirementMm: '900 – 1200 mm/year',
    harvestDurationDays: '240 – 300 days to first harvest',
    stageIrrigationGuide: 'Keep soil evenly moist via drip without any stagnation near stem.',
    npkGuide: '250:250:500 g/plant/year divided into 6 bi-monthly doses.',
    farmerTipEn: 'Even 24 hours of standing water can rot papaya roots — plant on raised beds.',
    farmerTipHi: 'पपीते की जड़ में 24 घंटे भी पानी न रुकने दें; इसे हमेशा ऊँची मेड़ (रेज़्ड बेड) पर लगाएँ।',
    kcInitial: 0.6,
    kcMid: 0.95,
    kcEnd: 0.85,
    agroClimaticNotes: 'Frost-intolerant tropical orchard crop with high water productivity under drip fertigation.',
  },

  // ==================== 4. PULSES & OILSEEDS (5) ====================
  {
    id: 'soybean',
    name: 'Soybean',
    hindiName: 'सोयाबीन',
    category: 'Pulses & Oilseeds',
    seasons: ['Kharif'],
    states: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Karnataka', 'Telangana', 'Gujarat'],
    soils: ['Black Cotton', 'Loamy'],
    irrigationSources: ['Rainfed', 'Canal', 'Drip'],
    sowingWindow: 'Jun 20 – Jul 10',
    waterRequirementMm: '450 – 580 mm',
    harvestDurationDays: '90 – 105 days',
    stageIrrigationGuide: 'Primarily rainfed; 1–2 protective irrigations at flowering (R1) & pod-fill (R5) if monsoon breaks.',
    npkGuide: '25:60:40 kg/ha + 20 kg/ha Sulphur (fixes own nitrogen with Rhizobium culture).',
    farmerTipEn: 'Treat seed with Rhizobium before sowing — saves fertilizer cost and boosts pods.',
    farmerTipHi: 'बुवाई से पहले बीज को राइज़ोबियम से उपचारित करें — यूरिया का खर्च बचता है और फलियाँ बढ़ती हैं।',
    kcInitial: 0.4,
    kcMid: 1.15,
    kcEnd: 0.5,
    agroClimaticNotes: 'Signature MP Kharif oilseed crop; C-band SAR is vital because peak vegetative growth coincides with 75–90% monsoon cloud cover.',
  },
  {
    id: 'gram',
    name: 'Chickpea (Gram)',
    hindiName: 'चना',
    category: 'Pulses & Oilseeds',
    seasons: ['Rabi'],
    states: ['Madhya Pradesh', 'Maharashtra', 'Rajasthan', 'Karnataka', 'Uttar Pradesh', 'Gujarat', 'Andhra Pradesh'],
    soils: ['Black Cotton', 'Loamy', 'Alluvial'],
    irrigationSources: ['Rainfed', 'Canal', 'Borewell'],
    sowingWindow: 'Oct 15 – Nov 15',
    waterRequirementMm: '260 – 350 mm',
    harvestDurationDays: '95 – 115 days',
    stageIrrigationGuide: 'Only 1–2 light irrigations: pre-flowering (45 d) and pod development (75 d). Avoid excess water.',
    npkGuide: '20:40:20 kg/ha + seed treatment with Rhizobium & Trichoderma.',
    farmerTipEn: 'Too much water causes excessive leafy growth and fewer pods — irrigate lightly.',
    farmerTipHi: 'चने में ज़्यादा पानी देने से पौधा बढ़ता है पर फलियाँ कम लगती हैं — हल्की सिंचाई ही रखें।',
    kcInitial: 0.4,
    kcMid: 1.0,
    kcEnd: 0.35,
    agroClimaticNotes: 'Low water-footprint legume suited to receding soil moisture; monitor Wilt/Pod Borer during flowering.',
  },
  {
    id: 'mustard',
    name: 'Mustard',
    hindiName: 'सरसों',
    category: 'Pulses & Oilseeds',
    seasons: ['Rabi'],
    states: ['Rajasthan', 'Madhya Pradesh', 'Haryana', 'Uttar Pradesh', 'Gujarat', 'West Bengal', 'Punjab'],
    soils: ['Alluvial', 'Loamy', 'Sandy'],
    irrigationSources: ['Rainfed', 'Borewell', 'Canal'],
    sowingWindow: 'Oct 1 – Oct 25',
    waterRequirementMm: '280 – 360 mm',
    harvestDurationDays: '110 – 130 days',
    stageIrrigationGuide: '2 critical irrigations: 30–35 days (pre-flowering) and 65–70 days (pod formation).',
    npkGuide: '80:40:20 kg/ha + 40 kg/ha Sulphur for higher oil content.',
    farmerTipEn: 'Adding Sulphur fertilizer increases oil percentage in mustard seeds.',
    farmerTipHi: 'सरसों में सल्फर देने से दाने मोटे होते हैं और तेल की मात्रा बढ़ती है।',
    kcInitial: 0.35,
    kcMid: 1.1,
    kcEnd: 0.35,
    agroClimaticNotes: 'Distinct yellow bloom spectral signature in late Dec–Jan (high Red+Green reflectance); frost risk in northern plains.',
  },
  {
    id: 'groundnut',
    name: 'Groundnut',
    hindiName: 'मूंगफली',
    category: 'Pulses & Oilseeds',
    seasons: ['Kharif', 'Zaid'],
    states: ['Gujarat', 'Rajasthan', 'Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Maharashtra', 'Madhya Pradesh'],
    soils: ['Sandy', 'Red/Laterite', 'Loamy'],
    irrigationSources: ['Rainfed', 'Drip', 'Borewell'],
    sowingWindow: 'Jun 15 – Jul 15 (Kharif)',
    waterRequirementMm: '420 – 550 mm',
    harvestDurationDays: '105 – 125 days',
    stageIrrigationGuide: 'Keep loose moist soil during pegging (40–65 d) and pod filling (70–95 d).',
    npkGuide: '25:50:30 kg/ha + 400 kg/ha Gypsum at flowering for filled pods.',
    farmerTipEn: 'Apply Gypsum near flowering so pods fill cleanly without empty shells.',
    farmerTipHi: 'फूल आने पर जिप्सम डालने से मूंगफली के दाने पूरी तरह भरते हैं और तेल बढ़ता है।',
    kcInitial: 0.4,
    kcMid: 1.15,
    kcEnd: 0.6,
    agroClimaticNotes: 'Loose aerated soils required for peg penetration; high drought resilience during vegetative phase.',
  },
  {
    id: 'tur',
    name: 'Tur / Arhar (Pigeon Pea)',
    hindiName: 'अरहर / तुअर',
    category: 'Pulses & Oilseeds',
    seasons: ['Kharif'],
    states: ['Maharashtra', 'Karnataka', 'Madhya Pradesh', 'Uttar Pradesh', 'Gujarat', 'Telangana'],
    soils: ['Black Cotton', 'Loamy', 'Red/Laterite'],
    irrigationSources: ['Rainfed', 'Canal', 'Drip'],
    sowingWindow: 'Jun 15 – Jul 15',
    waterRequirementMm: '450 – 600 mm',
    harvestDurationDays: '150 – 180 days',
    stageIrrigationGuide: 'Deep taproot survives dry spells; 1–2 irrigations at branching & pod filling help greatly.',
    npkGuide: '25:50:25 kg/ha + Sulphur 20 kg/ha basal.',
    farmerTipEn: 'Ideal for intercropping with soybean or cotton for extra pulse income.',
    farmerTipHi: 'सोयाबीन या कपास के साथ अरहर की अंतर-फसल (इंटरक्रॉपिंग) से अतिरिक्त लाभ मिलता है।',
    kcInitial: 0.4,
    kcMid: 1.05,
    kcEnd: 0.5,
    agroClimaticNotes: 'Long-duration Kharif legume bridging into Rabi moisture; enriches soil nitrogen naturally.',
  },

  // ==================== 5. CASH CROPS (4) ====================
  {
    id: 'cotton',
    name: 'Cotton',
    hindiName: 'कपास',
    category: 'Cash Crops',
    seasons: ['Kharif'],
    states: ['Gujarat', 'Maharashtra', 'Telangana', 'Rajasthan', 'Haryana', 'Punjab', 'Madhya Pradesh', 'Karnataka', 'Andhra Pradesh'],
    soils: ['Black Cotton', 'Alluvial', 'Loamy'],
    irrigationSources: ['Rainfed', 'Drip', 'Canal', 'Borewell'],
    sowingWindow: 'May 15 – Jun 30',
    waterRequirementMm: '700 – 900 mm',
    harvestDurationDays: '150 – 180 days',
    stageIrrigationGuide: 'Avoid stress during squaring, flowering & boll development; stop watering before picking.',
    npkGuide: '120:60:60 kg/ha (split N in 3 doses + Magnesium spray for red-leaf control).',
    farmerTipEn: 'Use pheromone traps early to monitor Pink Bollworm before bolls open.',
    farmerTipHi: 'गुलाबी सुंडी (पिंक बॉलवॉर्म) की समय पर पहचान के लिए खेत में फेरोमोन ट्रैप लगाएँ।',
    kcInitial: 0.35,
    kcMid: 1.2,
    kcEnd: 0.65,
    agroClimaticNotes: 'High economic value crop across central/western India; drip irrigation increases fiber yield & cuts boll shedding.',
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    hindiName: 'गन्ना',
    category: 'Cash Crops',
    seasons: ['Perennial'],
    states: ['Uttar Pradesh', 'Maharashtra', 'Karnataka', 'Tamil Nadu', 'Bihar', 'Gujarat', 'Haryana', 'Punjab', 'Madhya Pradesh'],
    soils: ['Alluvial', 'Black Cotton', 'Loamy'],
    irrigationSources: ['Canal', 'Drip', 'Borewell'],
    sowingWindow: 'Oct–Nov (Autumn) / Feb–Mar (Spring)',
    waterRequirementMm: '1500 – 2200 mm/year',
    harvestDurationDays: '300 – 365 days',
    stageIrrigationGuide: 'Subsurface/surface drip saves 35–40% water while boosting cane sucrose recovery.',
    npkGuide: '250:100:120 kg/ha with trash mulching to retain soil moisture.',
    farmerTipEn: 'Spread dried cane leaves (trash mulching) between rows to save water and stop weeds.',
    farmerTipHi: 'गन्ने की सूखी पत्तियाँ (मल्चिंग) कतारों के बीच बिछाने से 30% नमी सुरक्षित रहती है।',
    kcInitial: 0.4,
    kcMid: 1.25,
    kcEnd: 0.75,
    agroClimaticNotes: 'Long-duration high-biomass crop; sustained NDVI >0.75 and high L/C-band SAR backscatter allow robust acreage mapping.',
  },
  {
    id: 'turmeric',
    name: 'Turmeric',
    hindiName: 'हल्दी',
    category: 'Cash Crops',
    seasons: ['Kharif', 'Perennial'],
    states: ['Telangana', 'Maharashtra', 'Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Odisha', 'Madhya Pradesh', 'West Bengal'],
    soils: ['Loamy', 'Red/Laterite', 'Black Cotton'],
    irrigationSources: ['Drip', 'Borewell', 'Rainfed'],
    sowingWindow: 'May 15 – Jun 30',
    waterRequirementMm: '900 – 1200 mm',
    harvestDurationDays: '210 – 250 days',
    stageIrrigationGuide: 'Keep rhizomes moist via drip/sprinkler during dry spells; avoid waterlogging to prevent rhizome rot.',
    npkGuide: '120:60:120 kg/ha + heavy FYM / green leaf mulching.',
    farmerTipEn: 'Plant on raised beds with good drainage so rhizomes stay healthy during heavy rains.',
    farmerTipHi: 'हल्दी को ऊँची मेड़ों पर लगाएँ ताकि बारिश में कंद गलने की बीमारी न लगे।',
    kcInitial: 0.5,
    kcMid: 1.05,
    kcEnd: 0.7,
    agroClimaticNotes: 'Partial-shade tolerant spice crop ideal for intercropping in young orchards; high curcumin quality in well-drained loam.',
  },
  {
    id: 'ginger',
    name: 'Ginger',
    hindiName: 'अदरक',
    category: 'Cash Crops',
    seasons: ['Kharif'],
    states: ['Kerala', 'Karnataka', 'Madhya Pradesh', 'Odisha', 'West Bengal', 'Maharashtra', 'Gujarat'],
    soils: ['Loamy', 'Red/Laterite', 'Alluvial'],
    irrigationSources: ['Drip', 'Rainfed', 'Borewell'],
    sowingWindow: 'Apr 15 – Jun 15',
    waterRequirementMm: '1100 – 1400 mm',
    harvestDurationDays: '210 – 240 days',
    stageIrrigationGuide: 'Gentle uniform moisture; stop irrigation 3 weeks before mature rhizome harvest.',
    npkGuide: '100:60:100 kg/ha + Trichoderma-enriched FYM & mulch.',
    farmerTipEn: 'Thick leaf mulch right after planting protects young sprouts from heat and erosion.',
    farmerTipHi: 'बुवाई के तुरंत बाद पत्तों की मल्चिंग करने से अंकुरण तेज़ होता है और मिट्टी नम रहती है।',
    kcInitial: 0.55,
    kcMid: 1.05,
    kcEnd: 0.65,
    agroClimaticNotes: 'Warm humid microclimate required; Trichoderma biological treatment reduces Pythium soft-rot risk substantially.',
  },
];

function getActiveIndiaSeason(): CropSeason {
  const m = new Date().getMonth() + 1;
  if (m >= 6 && m <= 10) return 'Kharif';
  if (m >= 11 || m <= 2) return 'Rabi';
  return 'Zaid';
}

function stableCropHash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 997;
  }
  return h;
}

export function scoreCropSuitability(
  crop: CropEntry,
  filters: {
    state: string;
    category: CropCategory | 'All';
    season: CropSeason | 'All';
    soil: SoilType | 'All';
    irrigation: IrrigationSource | 'All';
  }
): number {
  let score = 52;
  const activeSeason = getActiveIndiaSeason();

  // State / agro-climatic zone affinity (earlier listed states are core production zones)
  if (filters.state === 'All India') {
    score += 10 + Math.min(4, Math.floor(crop.states.length / 2));
  } else {
    const stateIdx = crop.states.indexOf(filters.state);
    if (stateIdx === 0) score += 22;
    else if (stateIdx === 1) score += 19;
    else if (stateIdx === 2) score += 16;
    else if (stateIdx > 2) score += 13;
    else score -= 12;
  }

  // Season alignment (compare explicit filter or current Indian season when "All")
  if (filters.season === 'All') {
    if (crop.seasons.includes(activeSeason)) score += 9;
    else if (crop.seasons.includes('Perennial')) score += 6;
    else score += 1;
  } else if (crop.seasons.includes(filters.season) || crop.seasons.includes('Perennial')) {
    score += 14;
  } else {
    score -= 14;
  }

  // Soil adaptability
  if (filters.soil === 'All') {
    score += Math.min(7, crop.soils.length * 2 + 1);
  } else if (crop.soils.includes(filters.soil)) {
    score += 11;
  } else {
    score -= 10;
  }

  // Irrigation flexibility / water profile
  if (filters.irrigation === 'All') {
    score += Math.min(6, crop.irrigationSources.length * 2);
  } else if (crop.irrigationSources.includes(filters.irrigation)) {
    score += 9;
  } else {
    score -= 8;
  }

  if (filters.category !== 'All' && crop.category === filters.category) {
    score += 3;
  }

  // Subtle deterministic spread so identically-matching crops remain distinct (no flat 92% clamp)
  const microOffset = (stableCropHash(crop.id) % 5) - 2; // -2..+2
  return Math.max(40, Math.min(96, Math.round(score + microOffset)));
}
