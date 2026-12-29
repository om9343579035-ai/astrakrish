export interface TranslationDict {
  // Brand & Navbar
  brandSubtitle: string;
  navHome: string;
  navFarmerMap: string;
  navScientistMap: string;
  navPlanner: string;
  navDoctor: string;
  navEoCopilot: string;
  navSchemes: string;
  navScience: string;
  modeFarmer: string;
  modeScientist: string;
  login: string;
  signOut: string;
  lightTheme: string;
  darkTheme: string;
  footerAttribution: string;
  footerSubline: string;

  // Language Welcome Modal
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeChangeLater: string;
  suggestLangTitle: string;
  suggestLangAction: string;
  dismiss: string;

  // Home Page
  homeBadge: string;
  homeHeroTitle: string;
  homeHeroSubtitle: string;
  homeSearchPlaceholder: string;
  homeInspectBtn: string;
  homeQuickJump: string;
  homeRecent: string;
  homeClear: string;
  homeFarmerBadge: string;
  homeFarmerTitle: string;
  homeFarmerDesc: string;
  homeFarmerCta: string;
  homeScientistBadge: string;
  homeScientistTitle: string;
  homeScientistDesc: string;
  homeScientistCta: string;
  homeMetric1Label: string;
  homeMetric2Label: string;
  homeMetric3Label: string;
  homeMetric4Label: string;
  homeExploreLab: string;

  // Dashboard Shared
  searchVillagePlaceholder: string;
  findBtn: string;
  pinMyFarm: string;
  pinnedMyFarm: string;
  close: string;
  clear: string;
  undo: string;
  readAloud: string;
  stopAudio: string;
  loadingAudio: string;

  // Farmer Dashboard
  farmerModeTag: string;
  irrigateCardTitle: string;
  irrigateHoldTitle: string;
  irrigateHoldSub: string;
  irrigateNowTitle: string;
  irrigateNowSub: string;
  irrigateSoonTitle: string;
  irrigateSoonSub: string;
  weatherCardTitle: string;
  rain48hTitle: string;
  rain48hHigh: string;
  rain48hLow: string;
  soilMoistureTitle: string;
  moistureLow: string;
  moistureMed: string;
  moistureGood: string;
  weekPlanTitle: string;
  weekDayRain: string;
  weekDayIrrigate: string;
  weekDaySafe: string;
  cropTipTitle: string;
  samplePlotsTitle: string;
  switchToScientist: string;
  basemapHybrid: string;
  basemapClean: string;
  basemapStreet: string;
  basemapBhuvan: string;
  zoomHint: string;

  // B1 / Khasra Land Locator
  khasraCardTitle: string;
  khasraPortalLabel: string;
  khasraInputPlaceholder: string;
  locateVillageBtn: string;
  markFieldBtn: string;
  doneMarkingBtn: string;
  savePassbookBtn: string;
  savedPassbookMsg: string;
  copyOpenBhulekh: string;
  copiedLabel: string;
  bhuNakshaBtn: string;
  khasraDisclaimer: string;
  passbookTitle: string;
  acres: string;
  hectares: string;
  bigha: string;
  dismil: string;

  // Scientist GIS Workstation
  gisHeaderTag: string;
  basemapLabel: string;
  spectralLayersLabel: string;
  sensorControlsLabel: string;
  measureAreaLabel: string;
  drawPolygonBtn: string;
  cloudSimOff: string;
  cloudSimOn: string;
  sarOnLabel: string;
  opticalOnlyLabel: string;
  sarPhysicsTitle: string;
  stressAttributionTitle: string;
  phenologyChartTitle: string;
  waterBalanceTitle: string;
  exportJson: string;
  exportCsv: string;
  exportGeoJson: string;
  exportPdf: string;
  optimalMoistureBadge: string;
  moderateStressBadge: string;
  criticalStressBadge: string;

  // Crop Planner
  plannerTag: string;
  plannerTitle: string;
  plannerSubtitleFarmer: string;
  plannerSubtitleScientist: string;
  resetFilters: string;
  filterHeading: string;
  filterState: string;
  filterCategory: string;
  filterSeason: string;
  filterSoil: string;
  filterIrrigation: string;
  matchLabel: string;
  sowingLabel: string;
  waterLabel: string;
  durationLabel: string;
  irrigationLabel: string;
  npkLabel: string;
  practicalTipLabel: string;
  askDoctorAboutCrop: string;

  // Crop Doctor
  doctorTitle: string;
  doctorSubtitle: string;
  newChatBtn: string;
  savedChatsLabel: string;
  clearAllBtn: string;
  deleteChat: string;
  fullScreenBtn: string;
  exitFullBtn: string;
  autoVoiceOn: string;
  autoVoiceOff: string;
  stopSpeakingBtn: string;
  listenBtn: string;
  copyBtn: string;
  copiedBtn: string;
  whatsappBtn: string;
  photoBtn: string;
  videoBtn: string;
  sendBtn: string;
  quickPromptsLabel: string;
  scientistPromptsLabel: string;
  showBtn: string;
  hideBtn: string;
  analyzingLabel: string;
  farmerChip1: string;
  farmerChip2: string;
  farmerChip3: string;
  farmerChip4: string;
  sciChip1: string;
  sciChip2: string;
  sciChip3: string;
  sciChip4: string;
  doctorPlaceholder: string;

  // Kisan Seva / Schemes
  schemesTag: string;
  schemesTitle: string;
  schemesSubtitle: string;
  tabPmfby: string;
  tabPortals: string;
  tabCalc: string;
  tabMsp: string;
  helplineBtn: string;
  pmfbyGuardTitle: string;
  pmfbyGuardDesc: string;
  pmfbyGuardBtn: string;
  printPdfBtn: string;
  uploadPhotosBtn: string;
  checklistTitle: string;
  spraySafeTitle: string;
  sprayCautionTitle: string;
  sprayAvoidTitle: string;
  fertCalcTitle: string;
  mspTitle: string;

  // Auth & Science Lab
  authTitle: string;
  authSubtitle: string;
  authLoginTab: string;
  authRegisterTab: string;
  authNameLabel: string;
  authEmailLabel: string;
  authPasswordLabel: string;
  authSignInBtn: string;
  authCreateBtn: string;
  authGuestBtn: string;
  scienceTitle: string;
  scienceSubtitle: string;
  scienceTabAnalytics: string;
  scienceTabMethodology: string;

  // Explainable Stress Attribution, Solar HUD, Carbon & PWA
  explainStressTitle: string;
  explainStressSub: string;
  factorRainDeficit: string;
  factorHeatVpd: string;
  factorCanopyMoisture: string;
  provenanceOpenMeteo: string;
  provenanceEoBaseline: string;
  provenanceFao56: string;
  solarHudTitle: string;
  solarZenithLabel: string;
  solarAzimuthLabel: string;
  daylightLabel: string;
  s1RevisitLabel: string;
  s2RevisitLabel: string;
  tabCarbon: string;
  carbonTitle: string;
  carbonCompactTitle: string;
  carbonSub: string;
  carbonAreaLabel: string;
  carbonNoTill: string;
  carbonDrip: string;
  carbonMulching: string;
  carbonOrganic: string;
  carbonSequestrationLabel: string;
  carbonCreditValueLabel: string;
  carbonDisclaimer: string;
  installAppTitle: string;
  installAppSub: string;
  installAppBtn: string;
}

export const EN_DICT: TranslationDict = {
  brandSubtitle: 'Indian Agri-Tech & ISRO Earth Observation',
  navHome: 'Home',
  navFarmerMap: 'India Map',
  navScientistMap: 'GIS Command',
  navPlanner: 'Crop Planner',
  navDoctor: 'Crop Doctor',
  navEoCopilot: 'EO Copilot',
  navSchemes: 'Kisan Seva',
  navScience: 'ISRO Lab',
  modeFarmer: 'Farmer',
  modeScientist: 'Scientist',
  login: 'Login',
  signOut: 'Sign Out',
  lightTheme: 'Light Theme',
  darkTheme: 'Dark Theme',
  footerAttribution: 'ASTRAKRISH — Engineered by Hariom Gupta • B.Tech AIML, LNCTE Bhopal',
  footerSubline: 'Sentinel-1 SAR • Sentinel-2 • ISRO Bhuvan • Open-Meteo FAO-56 • Digital Agriculture Mission',

  welcomeTitle: 'Choose Your Language',
  welcomeSubtitle: 'Select how you want ASTRAKRISH text, advisories, and voice responses to appear.',
  welcomeChangeLater: 'You can change your language anytime from the top navigation bar.',
  suggestLangTitle: 'Switch app & voice language to {lang} for {state}?',
  suggestLangAction: 'Switch Language',
  dismiss: 'Dismiss',

  homeBadge: 'ISRO EOS-04 / Bhuvan Ready • Sentinel-1 SAR • Sentinel-2 • Open-Meteo FAO-56',
  homeHeroTitle: 'Satellite & Weather Intelligence for Every Farm in India',
  homeHeroSubtitle:
    'Built for both Indian farmers and Earth Observation scientists. Search any village, tehsil, pincode, or canal command area across India for live weather, soil moisture, and radar insights.',
  homeSearchPlaceholder: 'Search village, tehsil, city or 6-digit pincode (e.g., Marwahi, 495118, Bhopal)...',
  homeInspectBtn: 'Inspect Farm',
  homeQuickJump: 'Quick jump:',
  homeRecent: 'Recent:',
  homeClear: 'Clear',
  homeFarmerBadge: 'Simple Field View',
  homeFarmerTitle: 'Farmer Mode: Simple Weather, Crop Plan & Crop Doctor',
  homeFarmerDesc:
    'Jargon-free daily guidance with live weather, 48-hour rain chance, soil moisture status, irrigation timing, land locator, and crop insurance tools.',
  homeFarmerCta: 'Open Farmer Map View',
  homeScientistBadge: 'ISRO / GIS Workstation',
  homeScientistTitle: 'Scientist Mode: SAR-Optical Fusion, Indices & ML Validation',
  homeScientistDesc:
    '3-column GIS command center with Satellite/Hybrid/Bhuvan basemaps, custom polygon measurement, C-Band SAR physics, and JSON/CSV/GeoJSON/PDF exports.',
  homeScientistCta: 'Open Scientist GIS Workbench',
  homeMetric1Label: 'Water Saved',
  homeMetric2Label: 'Early Stress Alert',
  homeMetric3Label: 'FAO-56 Kc Database',
  homeMetric4Label: 'C-Band SAR Physics',
  homeExploreLab: 'Explore ISRO Lab',

  searchVillagePlaceholder: 'Search village, tehsil, city or 6-digit pincode…',
  findBtn: 'Find',
  pinMyFarm: 'Save / Pin My Farm',
  pinnedMyFarm: 'Pinned Farm',
  close: 'Close',
  clear: 'Clear',
  undo: 'Undo',
  readAloud: 'Listen to Advice',
  stopAudio: 'Stop',
  loadingAudio: 'Loading…',

  farmerModeTag: 'Farmer Mode',
  irrigateCardTitle: 'Irrigate Today?',
  irrigateHoldTitle: 'Hold Irrigation Today',
  irrigateHoldSub: 'Sufficient soil moisture or rain expected soon. Recheck in 2–3 days.',
  irrigateNowTitle: 'Irrigate Today',
  irrigateNowSub: 'Soil is dry and low rainfall expected. Water in early morning or evening.',
  irrigateSoonTitle: 'Light Irrigation in 2–3 Days',
  irrigateSoonSub: 'Crops are stable right now. Plan light watering during cool hours soon.',
  weatherCardTitle: "Today's Weather",
  rain48hTitle: '48-Hour Rain Chance',
  rain48hHigh: 'High rain chance — pause irrigation and avoid spraying.',
  rain48hLow: 'Clear window expected over the next two days.',
  soilMoistureTitle: 'Soil Moisture',
  moistureLow: 'Dry Soil — Water Needed',
  moistureMed: 'Moderate — Monitor Closely',
  moistureGood: 'Good Moisture — Healthy',
  weekPlanTitle: '7-Day Smart Farm Action Plan',
  weekDayRain: 'Rain / Pause',
  weekDayIrrigate: 'Irrigate',
  weekDaySafe: 'Spray / Crop OK',
  cropTipTitle: 'Seasonal Crop Tip',
  samplePlotsTitle: 'Sample Plots — All India (Tap to View)',
  switchToScientist: 'Open ISRO Scientist GIS Workstation →',
  basemapHybrid: 'Satellite Hybrid',
  basemapClean: 'Satellite Clean',
  basemapStreet: 'Street OSM',
  basemapBhuvan: 'ISRO Bhuvan',
  zoomHint: 'Zoom up to 20× to inspect village roads, ponds & field boundaries',

  khasraCardTitle: 'Land Record / Khasra-B1 Check',
  khasraPortalLabel: 'State Portal:',
  khasraInputPlaceholder: 'Enter Khasra / B1 / Survey No. (e.g., 142/2)',
  locateVillageBtn: 'Locate Village (16×)',
  markFieldBtn: 'Mark Field Corners',
  doneMarkingBtn: 'Done Marking',
  savePassbookBtn: 'Save to Digital Farm Passbook',
  savedPassbookMsg: 'Saved to Digital Farm Passbook!',
  copyOpenBhulekh: 'Copy & Bhulekh',
  copiedLabel: 'Copied!',
  bhuNakshaBtn: 'Bhu-Naksha',
  khasraDisclaimer: 'Certified ownership records live only on official State NIC Bhulekh portals.',
  passbookTitle: 'Digital Farm Passbook',
  acres: 'Acres',
  hectares: 'Hectares',
  bigha: 'Bigha',
  dismil: 'Dismil',

  gisHeaderTag: 'ISRO EO GIS Workstation',
  basemapLabel: 'Basemap',
  spectralLayersLabel: 'Spectral Layers',
  sensorControlsLabel: 'Sensor Controls',
  measureAreaLabel: 'Measure Area',
  drawPolygonBtn: 'Draw Field Polygon',
  cloudSimOff: 'Cloud Sim',
  cloudSimOn: 'Clouds: ON',
  sarOnLabel: 'SAR: ON',
  opticalOnlyLabel: 'Optical Only',
  sarPhysicsTitle: 'Sentinel-1 C-Band SAR Physics',
  stressAttributionTitle: 'SAR–Optical Fusion Stress Attribution',
  phenologyChartTitle: '6-Month Crop Phenology & Anomaly Trajectory vs Baseline',
  waterBalanceTitle: '8-Day FAO-56 Balance',
  exportJson: 'JSON',
  exportCsv: 'CSV',
  exportGeoJson: 'GeoJSON',
  exportPdf: 'PDF',
  optimalMoistureBadge: 'Optimal Moisture',
  moderateStressBadge: 'Moderate Stress',
  criticalStressBadge: 'Critical Stress',

  plannerTag: 'All-Season Crop Planner',
  plannerTitle: 'Indian Crop Advisory — All 5 Categories',
  plannerSubtitleFarmer: 'Find the best crop for your state, season, soil, and water source with simple practical tips.',
  plannerSubtitleScientist: 'Agro-climatic suitability ranking with stage-specific FAO-56 Kc coefficients and NPK nutrition.',
  resetFilters: 'Reset Filters',
  filterHeading: 'Filter by State, Category, Season, Soil & Irrigation',
  filterState: 'State / Agro-Zone',
  filterCategory: 'Crop Category',
  filterSeason: 'Season',
  filterSoil: 'Soil Type',
  filterIrrigation: 'Irrigation Source',
  matchLabel: 'Match',
  sowingLabel: 'Sowing',
  waterLabel: 'Water',
  durationLabel: 'Duration',
  irrigationLabel: 'Irrigation',
  npkLabel: 'NPK Guide',
  practicalTipLabel: 'Practical Farmer Tip',
  askDoctorAboutCrop: 'Ask Crop Doctor about',

  doctorTitle: 'Multimodal Crop Doctor',
  doctorSubtitle: 'Persistent multi-turn memory • Photo & 3-frame video diagnosis • Voice enabled',
  newChatBtn: 'New Chat',
  savedChatsLabel: 'Saved Chats',
  clearAllBtn: 'Clear All',
  deleteChat: 'Delete chat',
  fullScreenBtn: 'Full Screen',
  exitFullBtn: 'Exit Full',
  autoVoiceOn: 'Auto Voice: ON',
  autoVoiceOff: 'Muted',
  stopSpeakingBtn: 'Stop Speaking',
  listenBtn: 'Listen',
  copyBtn: 'Copy',
  copiedBtn: 'Copied',
  whatsappBtn: 'WhatsApp',
  photoBtn: 'Photo',
  videoBtn: 'Video',
  sendBtn: 'Send',
  quickPromptsLabel: 'Quick Prompts',
  scientistPromptsLabel: 'Scientist Prompts',
  showBtn: 'Show',
  hideBtn: 'Hide',
  analyzingLabel: 'Analyzing conversation…',
  farmerChip1: 'Why are lower leaves turning yellow?',
  farmerChip2: "When should I irrigate based on today's weather?",
  farmerChip3: 'Suggest organic control for whiteflies and aphids',
  farmerChip4: 'Diagnose spots in my uploaded crop photo/video',
  sciChip1: 'Fuse Sentinel-1 SAR VV/VH with NDMI for current location',
  sciChip2: 'Compute FAO-56 Kc adjustment & 8-day water balance',
  sciChip3: 'Identify Sentinel-2 Red-Edge bands for early stress',
  sciChip4: 'Technical phytopathology & FRAC fungicide strategy',
  doctorPlaceholder: 'Ask about leaf spots, pests, irrigation, or upload a photo/video…',

  schemesTag: 'Kisan Seva & Crop Insurance Hub',
  schemesTitle: 'Farmer Services, PMFBY Insurance & Smart Calculators',
  schemesSubtitle: 'Crop-loss evidence kit, verified Government of India portals, spray safety, fertilizer dosage, and MSP estimator.',
  tabPmfby: 'PMFBY 72h Claim Kit',
  tabPortals: 'Govt Portals & e-NAM',
  tabCalc: 'Spray & Fertilizer Calc',
  tabMsp: 'MSP & Profit Estimator',
  helplineBtn: 'Call Krishi Rakshak: 14447',
  pmfbyGuardTitle: 'Kisan Seva & Crop Insurance is part of Farmer Mode',
  pmfbyGuardDesc: 'You are currently in Scientist Mode. Switch to Farmer Mode to access PMFBY, Govt portals, spray window, and fertilizer calculators.',
  pmfbyGuardBtn: 'Switch to Farmer Mode',
  printPdfBtn: 'Print / Save PDF',
  uploadPhotosBtn: 'Upload Damaged Crop Photos (Up to 4)',
  checklistTitle: 'Required Documents Checklist',
  spraySafeTitle: 'Safe to Spray',
  sprayCautionTitle: 'Spray with Caution',
  sprayAvoidTitle: 'Avoid Spraying',
  fertCalcTitle: 'Fertilizer & Seed Dosage Calculator',
  mspTitle: 'MSP Reference & Net Profit Estimator',

  authTitle: 'ASTRAKRISH Account',
  authSubtitle: 'Sync your pinned farms, Crop Doctor chats & preferences securely.',
  authLoginTab: 'Login',
  authRegisterTab: 'Create Account',
  authNameLabel: 'Full Name',
  authEmailLabel: 'Email Address',
  authPasswordLabel: 'Password (min. 8 chars)',
  authSignInBtn: 'Sign In',
  authCreateBtn: 'Create Account',
  authGuestBtn: 'Continue as Guest (local browser storage) →',
  scienceTitle: 'ISRO Earth Observation & ML Validation Lab',
  scienceSubtitle: 'Optical + C-Band SAR Fusion Research Workbench • Engineered by Hariom Gupta',
  scienceTabAnalytics: 'Phenology & ML Accuracy',
  scienceTabMethodology: 'SAR-Optical Pipeline',

  explainStressTitle: 'Explainable Stress Attribution & Data Provenance',
  explainStressSub: 'Why this location has its current stress rating, transparently attributed to data sources.',
  factorRainDeficit: '8-Day Rainfall Deficit',
  factorHeatVpd: 'Ambient Heat & VPD Load',
  factorCanopyMoisture: 'Canopy & Soil Moisture Baseline',
  provenanceOpenMeteo: 'Live Open-Meteo Weather',
  provenanceEoBaseline: 'Derived Sentinel-1/2 EO Baseline',
  provenanceFao56: 'FAO-56 Model',
  solarHudTitle: 'Live Solar Geometry & Sentinel Overpass HUD',
  solarZenithLabel: 'Solar Zenith',
  solarAzimuthLabel: 'Solar Azimuth',
  daylightLabel: 'Daylight',
  s1RevisitLabel: 'Sentinel-1 (12d)',
  s2RevisitLabel: 'Sentinel-2 (5d)',
  tabCarbon: 'Carbon & Green Income',
  carbonTitle: 'Farm Carbon Credit & Green Income Estimator',
  carbonCompactTitle: 'Indicative Carbon Credit Potential',
  carbonSub: 'Estimate annual CO₂ sequestration and indicative voluntary green credit income from climate-smart farming.',
  carbonAreaLabel: 'Farm Area',
  carbonNoTill: 'No-Till / Zero-Tillage',
  carbonDrip: 'Drip / Micro-Irrigation',
  carbonMulching: 'Crop Residue Mulching',
  carbonOrganic: 'Organic Compost / Bio-Fertilizer',
  carbonSequestrationLabel: 'Est. CO₂ Sequestration',
  carbonCreditValueLabel: 'Indicative Green Income',
  carbonDisclaimer: 'Indicative IPCC/ICAR benchmark (₹1,200/tCO₂e reference) — certified credits require verified MRV audit.',
  installAppTitle: 'Install ASTRAKRISH App',
  installAppSub: 'Quick home-screen access with offline shell caching.',
  installAppBtn: 'Install',
};

export const HI_DICT: TranslationDict = {
  brandSubtitle: 'भारतीय कृषि-तकनीक एवं इसरो पृथ्वी अवलोकन',
  navHome: 'होम',
  navFarmerMap: 'भारत मानचित्र',
  navScientistMap: 'जीआईएस कमांड',
  navPlanner: 'फ़सल योजना',
  navDoctor: 'फ़सल डॉक्टर',
  navEoCopilot: 'ईओ कोपायलट',
  navSchemes: 'किसान सेवा',
  navScience: 'इसरो लैब',
  modeFarmer: 'किसान',
  modeScientist: 'वैज्ञानिक',
  login: 'लॉगिन',
  signOut: 'लॉग आउट',
  lightTheme: 'लाइट थीम',
  darkTheme: 'डार्क थीम',
  footerAttribution: 'ASTRAKRISH — हरिओम गुप्ता द्वारा निर्मित • बी.टेक एआईएमएल, एलएनसीटीई भोपाल',
  footerSubline: 'सेंटिनल-1 एसएआर • सेंटिनल-2 • इसरो भुवन • ओपन-मीटियो एफएओ-56',

  welcomeTitle: 'अपनी भाषा चुनें',
  welcomeSubtitle: 'आप ASTRAKRISH को किस भाषा में पढ़ना और सुनना चाहते हैं?',
  welcomeChangeLater: 'आप ऊपर नेविगेशन बार से कभी भी भाषा बदल सकते हैं।',
  suggestLangTitle: '{state} के लिए ऐप और आवाज़ को {lang} में बदलें?',
  suggestLangAction: 'भाषा बदलें',
  dismiss: 'बंद करें',

  homeBadge: 'इसरो ईओएस-04 / भुवन • सेंटिनल-1 एसएआर • सेंटिनल-2 • ओपन-मीटियो',
  homeHeroTitle: 'भारत के हर खेत के लिए सैटेलाइट और मौसम की सटीक जानकारी',
  homeHeroSubtitle: 'किसी भी गाँव, तहसील, पिनकोड या नहर क्षेत्र को खोजें और लाइव मौसम, मिट्टी की नमी व सिंचाई सलाह पाएँ।',
  homeSearchPlaceholder: 'गाँव, तहसील, शहर या 6 अंकों का पिनकोड खोजें (जैसे मारवाही, 495118, भोपाल)...',
  homeInspectBtn: 'खेत देखें',
  homeQuickJump: 'त्वरित चुनें:',
  homeRecent: 'हालिया:',
  homeClear: 'साफ़ करें',
  homeFarmerBadge: 'सरल किसान मोड',
  homeFarmerTitle: 'किसान मोड: सरल मौसम, फ़सल योजना और फ़सल डॉक्टर',
  homeFarmerDesc: 'आसान हिंदी में आज का मौसम, 48 घंटे बारिश अलर्ट, मिट्टी की नमी, सिंचाई समय और फ़सल बीमा सहायता।',
  homeFarmerCta: 'किसान मानचित्र खोलें',
  homeScientistBadge: 'इसरो / जीआईएस वर्कस्टेशन',
  homeScientistTitle: 'वैज्ञानिक मोड: एसएआर-ऑप्टिकल फ़्यूज़न, सूचकांक और एमएल सत्यापन',
  homeScientistDesc: 'सैटेलाइट/हाइब्रिड/भुवन नक़्शे, कस्टम खेत मापन, सी-बैंड एसएआर भौतिकी और डेटा एक्सपोर्ट।',
  homeScientistCta: 'वैज्ञानिक जीआईएस खोलें',
  homeMetric1Label: 'पानी की बचत',
  homeMetric2Label: 'समय से पहले तनाव अलर्ट',
  homeMetric3Label: 'एफएओ-56 केसी डेटाबेस',
  homeMetric4Label: 'ऑल-वेदर सी-बैंड रडार',
  homeExploreLab: 'इसरो लैब देखें',

  searchVillagePlaceholder: 'गाँव, तहसील, शहर या पिनकोड खोजें…',
  findBtn: 'खोजें',
  pinMyFarm: 'मेरा खेत पिन करें',
  pinnedMyFarm: 'पिन किया हुआ खेत',
  close: 'बंद करें',
  clear: 'साफ़ करें',
  undo: 'पीछे हटें',
  readAloud: 'सलाह सुनें',
  stopAudio: 'रोकें',
  loadingAudio: 'लोड हो रहा…',

  farmerModeTag: 'किसान मोड',
  irrigateCardTitle: 'आज सिंचाई करें?',
  irrigateHoldTitle: 'आज सिंचाई रोकें',
  irrigateHoldSub: 'मिट्टी में पर्याप्त नमी है या बारिश की संभावना है। 2–3 दिन बाद जाँचें।',
  irrigateNowTitle: 'आज सिंचाई करें',
  irrigateNowSub: 'मिट्टी सूखी है और बारिश कम है। सुबह या शाम के समय सिंचाई करें।',
  irrigateSoonTitle: '2–3 दिन में हल्की सिंचाई करें',
  irrigateSoonSub: 'अभी फ़सल सुरक्षित है। अगले 2–3 दिन में हल्का पानी दें।',
  weatherCardTitle: 'आज का मौसम',
  rain48hTitle: '48 घंटे बारिश संभावना',
  rain48hHigh: 'बारिश के आसार हैं — सिंचाई और छिड़काव रोकें।',
  rain48hLow: 'अगले 2 दिन मौसम साफ़ रहने की संभावना है।',
  soilMoistureTitle: 'मिट्टी की नमी',
  moistureLow: 'सूखी मिट्टी — पानी ज़रूरी',
  moistureMed: 'मध्यम नमी — ध्यान रखें',
  moistureGood: 'अच्छी नमी — पर्याप्त',
  weekPlanTitle: 'अगले 7 दिन की खेती कार्य-योजना',
  weekDayRain: 'बारिश / रुकें',
  weekDayIrrigate: 'सिंचाई करें',
  weekDaySafe: 'छिड़काव / कटाई ठीक',
  cropTipTitle: 'मौसमी फ़सल सलाह',
  samplePlotsTitle: 'नमूना खेत — अखिल भारत (देखने के लिए चुनें)',
  switchToScientist: 'वैज्ञानिक जीआईएस वर्कस्टेशन खोलें →',
  basemapHybrid: 'सैटेलाइट हाइब्रिड',
  basemapClean: 'सैटेलाइट साफ़',
  basemapStreet: 'सड़क मानचित्र',
  basemapBhuvan: 'इसरो भुवन',
  zoomHint: 'गाँव की सड़कें, तालाब और खेत की मेड़ देखने के लिए 20× तक ज़ूम करें',

  khasraCardTitle: 'अपनी ज़मीन / बी1-खसरा जाँच',
  khasraPortalLabel: 'राज्य पोर्टल:',
  khasraInputPlaceholder: 'खसरा / बी1 / सर्वे नंबर लिखें (जैसे 142/2)',
  locateVillageBtn: 'गाँव देखें (16×)',
  markFieldBtn: 'अपना खेत चिह्नित करें',
  doneMarkingBtn: 'चिह्नांकन पूर्ण',
  savePassbookBtn: 'डिजिटल खेत पासबुक में सहेजें',
  savedPassbookMsg: 'डिजिटल खेत पासबुक में सहेजा गया!',
  copyOpenBhulekh: 'कॉपी व भूलेख खोलें',
  copiedLabel: 'कॉपी हो गया!',
  bhuNakshaBtn: 'भू-नक्शा',
  khasraDisclaimer: 'प्रमाणित मालिकाना रिकॉर्ड केवल राज्य के आधिकारिक एनआईसी भूलेख पोर्टल पर मिलते हैं।',
  passbookTitle: 'डिजिटल खेत पासबुक',
  acres: 'एकड़',
  hectares: 'हेक्टेयर',
  bigha: 'बीघा',
  dismil: 'डिसमिल',

  gisHeaderTag: 'इसरो ईओ जीआईएस वर्कस्टेशन',
  basemapLabel: 'बेसमैप',
  spectralLayersLabel: 'स्पेक्ट्रल परतें',
  sensorControlsLabel: 'सेंसर नियंत्रण',
  measureAreaLabel: 'क्षेत्रफल मापें',
  drawPolygonBtn: 'खेत बहुभुज बनाएँ',
  cloudSimOff: 'बादल सिमुलेशन',
  cloudSimOn: 'बादल: चालू',
  sarOnLabel: 'एसएआर: चालू',
  opticalOnlyLabel: 'केवल ऑप्टिकल',
  sarPhysicsTitle: 'सेंटिनल-1 सी-बैंड एसएआर भौतिकी',
  stressAttributionTitle: 'एसएआर–ऑप्टिकल तनाव विश्लेषण',
  phenologyChartTitle: '6-माही फ़सल वृद्धि एवं सामान्य तुलना ग्राफ़',
  waterBalanceTitle: '8-दिवसीय एफएओ-56 जल संतुलन',
  exportJson: 'JSON',
  exportCsv: 'CSV',
  exportGeoJson: 'GeoJSON',
  exportPdf: 'PDF',
  optimalMoistureBadge: 'उत्तम नमी',
  moderateStressBadge: 'मध्यम तनाव',
  criticalStressBadge: 'गंभीर तनाव',

  plannerTag: 'सर्व-मौसमी फ़सल योजना',
  plannerTitle: 'भारतीय फ़सल सलाह — सभी 5 श्रेणियाँ',
  plannerSubtitleFarmer: 'अपने राज्य, मौसम, मिट्टी और पानी के अनुसार सर्वोत्तम फ़सल चुनें।',
  plannerSubtitleScientist: 'एफएओ-56 Kc गुणांक और एनपीके पोषण सहित कृषि-जलवायु उपयुक्तता।',
  resetFilters: 'फ़िल्टर रीसेट करें',
  filterHeading: 'राज्य, श्रेणी, मौसम, मिट्टी और सिंचाई से चुनें',
  filterState: 'राज्य / कृषि क्षेत्र',
  filterCategory: 'फ़सल श्रेणी',
  filterSeason: 'मौसम',
  filterSoil: 'मिट्टी का प्रकार',
  filterIrrigation: 'सिंचाई स्रोत',
  matchLabel: 'उपयुक्तता',
  sowingLabel: 'बुवाई',
  waterLabel: 'पानी',
  durationLabel: 'अवधि',
  irrigationLabel: 'सिंचाई',
  npkLabel: 'एनपीके खाद',
  practicalTipLabel: 'उपयोगी किसान सलाह',
  askDoctorAboutCrop: 'फ़सल डॉक्टर से पूछें:',

  doctorTitle: 'मल्टीमॉडल फ़सल डॉक्टर',
  doctorSubtitle: 'पिछली बातचीत याद रखता है • फोटो व 3-फ्रेम वीडियो जाँच • आवाज़ सहित',
  newChatBtn: 'नई बातचीत',
  savedChatsLabel: 'सहेजी बातचीत',
  clearAllBtn: 'सभी हटाएँ',
  deleteChat: 'बातचीत हटाएँ',
  fullScreenBtn: 'फुल स्क्रीन',
  exitFullBtn: 'छोटा करें',
  autoVoiceOn: 'ऑटो आवाज़: चालू',
  autoVoiceOff: 'म्यूट',
  stopSpeakingBtn: 'बोलना रोकें',
  listenBtn: 'सुनें',
  copyBtn: 'कॉपी',
  copiedBtn: 'कॉपी हुआ',
  whatsappBtn: 'व्हाट्सएप',
  photoBtn: 'फोटो',
  videoBtn: 'वीडियो',
  sendBtn: 'भेजें',
  quickPromptsLabel: 'त्वरित प्रश्न',
  scientistPromptsLabel: 'वैज्ञानिक प्रश्न',
  showBtn: 'दिखाएँ',
  hideBtn: 'छुपाएँ',
  analyzingLabel: 'आपकी बात समझी जा रही है…',
  farmerChip1: 'नीचे की पत्तियाँ पीली क्यों पड़ रही हैं?',
  farmerChip2: 'आज के मौसम के अनुसार सिंचाई कब करें?',
  farmerChip3: 'सफेद मक्खी और माहू का जैविक नियंत्रण बताएँ',
  farmerChip4: 'मेरी अपलोड की गई फोटो/वीडियो में रोग पहचानें',
  sciChip1: 'वर्तमान स्थान के लिए सेंटिनल-1 एसएआर VV/VH और NDMI मिलाएँ',
  sciChip2: 'एफएओ-56 Kc और 8-दिन का जल संतुलन निकालें',
  sciChip3: 'शुरुआती तनाव के लिए सेंटिनल-2 रेड-एज बैंड बताएँ',
  sciChip4: 'तकनीकी रोग निदान एवं FRAC फफूंदनाशी रणनीति',
  doctorPlaceholder: 'पत्तों के रोग, कीट, सिंचाई पूछें या फोटो/वीडियो भेजें…',

  schemesTag: 'किसान सेवा एवं फ़सल बीमा केंद्र',
  schemesTitle: 'किसान सेवा, पीएमएफबीवाई बीमा एवं स्मार्ट कैलकुलेटर',
  schemesSubtitle: 'नुक़सान रिपोर्ट किट, सरकारी पोर्टल, छिड़काव सुरक्षा, खाद-बीज गणना और एमएसपी अनुमान।',
  tabPmfby: 'पीएमएफबीवाई 72 घंटे किट',
  tabPortals: 'सरकारी पोर्टल व ई-नाम',
  tabCalc: 'छिड़काव व खाद गणना',
  tabMsp: 'एमएसपी व लाभ अनुमान',
  helplineBtn: 'कृषि रक्षक कॉल: 14447',
  pmfbyGuardTitle: 'किसान सेवा केवल किसान मोड में उपलब्ध है',
  pmfbyGuardDesc: 'आप अभी वैज्ञानिक मोड में हैं। पीएमएफबीवाई और खाद कैलकुलेटर के लिए किसान मोड चुनें।',
  pmfbyGuardBtn: 'किसान मोड में जाएँ',
  printPdfBtn: 'प्रिंट / पीडीएफ सहेजें',
  uploadPhotosBtn: 'क्षतिग्रस्त फ़सल की फोटो जोड़ें (4 तक)',
  checklistTitle: 'ज़रूरी दस्तावेज़ों की सूची',
  spraySafeTitle: 'छिड़काव सुरक्षित है',
  sprayCautionTitle: 'सावधानी से छिड़काव करें',
  sprayAvoidTitle: 'छिड़काव टालें',
  fertCalcTitle: 'खाद एवं बीज मात्रा कैलकुलेटर',
  mspTitle: 'एमएसपी संदर्भ एवं शुद्ध लाभ अनुमान',

  authTitle: 'ASTRAKRISH खाता',
  authSubtitle: 'अपने पिन किए खेत, बातचीत और सेटिंग सुरक्षित रखें।',
  authLoginTab: 'लॉगिन',
  authRegisterTab: 'नया खाता',
  authNameLabel: 'पूरा नाम',
  authEmailLabel: 'ईमेल पता',
  authPasswordLabel: 'पासवर्ड (कम से कम 8 अक्षर)',
  authSignInBtn: 'लॉगिन करें',
  authCreateBtn: 'खाता बनाएँ',
  authGuestBtn: 'बिना लॉगिन जारी रखें →',
  scienceTitle: 'इसरो पृथ्वी अवलोकन एवं एमएल सत्यापन लैब',
  scienceSubtitle: 'ऑप्टिकल + सी-बैंड एसएआर फ़्यूज़न शोध कार्यशाला • हरिओम गुप्ता',
  scienceTabAnalytics: 'वृद्धि एवं एमएल सटीकता',
  scienceTabMethodology: 'एसएआर-ऑप्टिकल प्रक्रिया',

  explainStressTitle: 'तनाव कारण विश्लेषण एवं डेटा स्रोत',
  explainStressSub: 'इस स्थान के वर्तमान तनाव स्तर के मुख्य कारण और सत्यापित डेटा स्रोत।',
  factorRainDeficit: '8-दिन की वर्षा कमी',
  factorHeatVpd: 'गर्मी एवं वाष्प दबाव (VPD)',
  factorCanopyMoisture: 'फ़सल कैनोपी व नमी आधार',
  provenanceOpenMeteo: 'लाइव ओपन-मीटियो मौसम',
  provenanceEoBaseline: 'सेंटिनल-1/2 व्युत्पन्न आधार',
  provenanceFao56: 'एफएओ-56 मॉडल',
  solarHudTitle: 'सौर ज्यामिति एवं सेंटिनल ओवरपास HUD',
  solarZenithLabel: 'सौर जेनिथ',
  solarAzimuthLabel: 'सौर एज़िमुथ',
  daylightLabel: 'दिन की अवधि',
  s1RevisitLabel: 'सेंटिनल-1 (12 दिन)',
  s2RevisitLabel: 'सेंटिनल-2 (5 दिन)',
  tabCarbon: 'कार्बन व हरित आय',
  carbonTitle: 'खेत कार्बन क्रेडिट एवं हरित आय अनुमान',
  carbonCompactTitle: 'संभावित कार्बन क्रेडिट अनुमान',
  carbonSub: 'टिकाऊ खेती के तरीकों से सालाना CO₂ अवशोषण और अनुमानित हरित आय निकालें।',
  carbonAreaLabel: 'खेत का क्षेत्रफल',
  carbonNoTill: 'शून्य जुताई (No-Till)',
  carbonDrip: 'ड्रिप / सूक्ष्म सिंचाई',
  carbonMulching: 'फ़सल अवशेष मल्चिंग',
  carbonOrganic: 'जैविक खाद / बायो-उर्वरक',
  carbonSequestrationLabel: 'अनुमानित CO₂ अवशोषण',
  carbonCreditValueLabel: 'अनुमानित हरित आय',
  carbonDisclaimer: 'यह IPCC/ICAR आधारित सांकेतिक अनुमान है — प्रमाणित क्रेडिट के लिए MRV ऑडिट आवश्यक है।',
  installAppTitle: 'ASTRAKRISH ऐप इंस्टॉल करें',
  installAppSub: 'होम स्क्रीन से तेज़ और आसान उपयोग।',
  installAppBtn: 'इंस्टॉल करें',
};

export const HINGLISH_DICT: TranslationDict = {
  ...EN_DICT,
  brandSubtitle: 'Indian Agri-Tech & ISRO Earth Observation',
  navFarmerMap: 'India Map',
  navSchemes: 'Kisan Seva',
  modeFarmer: 'Kisan',
  modeScientist: 'Scientist',
  welcomeTitle: 'Apni Bhasha Chunein',
  welcomeSubtitle: 'Aap ASTRAKRISH kis language mein padhna aur sunna chahte hain?',
  welcomeChangeLater: 'Upar bar se kabhi bhi language badal sakte hain.',
  suggestLangTitle: '{state} ke liye app aur voice ko {lang} mein badlein?',
  suggestLangAction: 'Bhasha Badlein',
  homeHeroTitle: 'India ke har khet ke liye Satellite aur Mausam ki Sahi Jankari',
  homeHeroSubtitle: 'Koi bhi gaon, tehsil, ya pincode search karein aur live mausam, mitti ki nami aur sinchai salah paayein.',
  homeSearchPlaceholder: 'Gaon, tehsil, city ya 6-digit pincode likhein (jaise Marwahi, 495118)...',
  homeInspectBtn: 'Khet Dekhein',
  homeQuickJump: 'Jaldi kholein:',
  homeRecent: 'Haal hi mein:',
  homeClear: 'Clear',
  homeFarmerTitle: 'Farmer Mode: Simple Mausam, Fasal Plan aur Crop Doctor',
  homeFarmerCta: 'Kisan Map Kholein',
  homeScientistCta: 'Scientist GIS Kholein',
  searchVillagePlaceholder: 'Gaon, tehsil, city ya pincode khojein…',
  findBtn: 'Khojein',
  pinMyFarm: 'Mera Khet Pin Karein',
  pinnedMyFarm: 'Pinned Khet',
  readAloud: 'Salah Sunein',
  stopAudio: 'Rokein',
  irrigateCardTitle: 'Aaj Sinchai Karein?',
  irrigateHoldTitle: 'Aaj Sinchai Rokein',
  irrigateHoldSub: 'Mitti mein nami achhi hai ya barish aa sakti hai. 2–3 din baad check karein.',
  irrigateNowTitle: 'Aaj Sinchai Karein',
  irrigateNowSub: 'Mitti sukhi hai aur barish kam hai. Subah ya shaam ko sinchai karein.',
  irrigateSoonTitle: '2–3 Din Mein Halki Sinchai',
  irrigateSoonSub: 'Abhi fasal sahi hai. Agle 2–3 din mein halka pani dein.',
  weatherCardTitle: 'Aaj ka Mausam',
  rain48hTitle: '48 Ghante Barish',
  rain48hHigh: 'Barish ke chance zyada hain — sinchai aur spray rokein.',
  rain48hLow: 'Agle 2 din mausam saaf rehne ki ummeed hai.',
  soilMoistureTitle: 'Mitti ki Nami',
  moistureLow: 'Sukhi Mitti — Pani Zaroori',
  moistureMed: 'Madhyam Nami — Dhyan Rakhein',
  moistureGood: 'Acchi Nami — Paryapt',
  weekPlanTitle: '7-Day Smart Farm Plan (Agle 7 Din)',
  weekDayRain: 'Barish / Rokein',
  weekDayIrrigate: 'Sinchai Zaroori',
  weekDaySafe: 'Spray / Katai OK',
  cropTipTitle: 'Fasal Salah',
  samplePlotsTitle: 'Sample Khet — All India (Tap karein)',
  khasraCardTitle: 'Apni Zameen / B1-Khasra Check',
  khasraInputPlaceholder: 'Khasra / B1 / Survey No. likhein (jaise 142/2)',
  locateVillageBtn: 'Gaon Dekhein (16×)',
  markFieldBtn: 'Apna Khet Mark Karein',
  doneMarkingBtn: 'Marking Poori',
  savePassbookBtn: 'Digital Khet Passbook Mein Save Karein',
  savedPassbookMsg: 'Digital Khet Passbook mein save ho gaya!',
  copyOpenBhulekh: 'Copy & Bhulekh',
  passbookTitle: 'Digital Khet Passbook',
  doctorTitle: 'Crop Doctor (Hinglish Voice)',
  doctorSubtitle: 'Fasal ki photo ya chhota video dalein • Hinglish mein seedha jawab aur awaaz',
  plannerTag: 'Sabhi Mausam Fasal Plan',
  plannerTitle: 'Sabhi Mausam ki Fasal Salah',
  plannerSubtitleFarmer: 'Apne rajya, mausam, mitti aur sinchai ke hisaab se sabse sahi fasal aur seedhi salah chunein.',
  resetFilters: 'Filter Clear Karein',
  newChatBtn: 'Nayi Chat',
  listenBtn: 'Sunein',
  stopSpeakingBtn: 'Rokein',
  farmerChip1: 'Neeche ki pattiyan peeli kyun pad rahi hain?',
  farmerChip2: 'Aaj ke mausam ke hisaab se sinchai kab karein?',
  farmerChip3: 'Safed makkhi aur mahu ka organic ilaj batayein',
  farmerChip4: 'Upload ki hui photo ya video mein bimari pehchanein',
  doctorPlaceholder: 'Bimari, keet ya sinchai poochhein ya photo/video dalein…',
  schemesTitle: 'Kisan Seva, Fasal Bima (PMFBY) & Smart Calculators',
  spraySafeTitle: 'Spray Safe Hai',
  sprayCautionTitle: 'Dhyan Se Spray Karein',
  sprayAvoidTitle: 'Spray Mat Karein',
  authSignInBtn: 'Sign In Karein',
  authGuestBtn: 'Bina Login Aage Badhein →',
  explainStressTitle: 'Tanaav Ka Karan & Data Sources',
  explainStressSub: 'Is jagah par fasal tanaav kyun dikh raha hai, saaf data sources ke saath.',
  factorRainDeficit: '8-Din ki Barish Kami',
  factorHeatVpd: 'Garmi aur Hawa ki Sukhapan (VPD)',
  factorCanopyMoisture: 'Fasal aur Mitti ki Nami',
  provenanceOpenMeteo: 'Live Open-Meteo Mausam',
  provenanceEoBaseline: 'Sentinel-1/2 Satellite Aadhar',
  provenanceFao56: 'FAO-56 Model',
  tabCarbon: 'Carbon & Green Income',
  carbonTitle: 'Khet Carbon Credit & Green Income Estimator',
  installAppTitle: 'ASTRAKRISH App Install Karein',
  installAppBtn: 'Install',
};

export const BI_DICT: TranslationDict = {
  ...EN_DICT,
  brandSubtitle: 'Agri-Tech & ISRO EO / भारतीय कृषि-तकनीक',
  navHome: 'Home / होम',
  navFarmerMap: 'India Map / मानचित्र',
  navPlanner: 'Crop Planner / फ़सल',
  navDoctor: 'Crop Doctor / डॉक्टर',
  navSchemes: 'Kisan Seva / सेवा',
  welcomeTitle: 'Choose Language / भाषा चुनें',
  welcomeSubtitle: 'Select your preferred language / अपनी पसंदीदा भाषा चुनें',
  homeHeroTitle: 'Satellite & Weather Intelligence / हर खेत के लिए उपग्रह व मौसम जानकारी',
  homeHeroSubtitle:
    'Built for Indian farmers & scientists / भारतीय किसानों और वैज्ञानिकों के लिए — किसी भी गाँव, तहसील या पिनकोड का लाइव मौसम, मिट्टी की नमी और फसल सलाह देखें।',
  homeSearchPlaceholder: 'Search village, city or pincode / गाँव, शहर या 6-अंकी पिनकोड खोजें…',
  homeInspectBtn: 'Inspect Farm / खेत देखें',
  homeQuickJump: 'Quick jump / तुरंत देखें:',
  homeRecent: 'Recent / हाल ही में:',
  homeClear: 'Clear / साफ करें',
  homeFarmerBadge: 'Simple Field View / सरल किसान दृश्य',
  homeFarmerTitle: 'Farmer Mode / किसान मोड: मौसम, फ़सल योजना व डॉक्टर',
  homeFarmerDesc:
    'Simple weather, 48h rain chance, soil moisture, irrigation timing, land locator & crop insurance / सरल मौसम, बारिश, सिंचाई, भूमि रिकॉर्ड और बीमा उपकरण।',
  homeFarmerCta: 'Open Farmer Map / किसान मानचित्र खोलें',
  homeScientistBadge: 'ISRO / GIS Workstation / वैज्ञानिक कार्यशाला',
  homeScientistTitle: 'Scientist Mode / वैज्ञानिक मोड: SAR-ऑप्टिकल फ़्यूज़न व सूचकांक',
  homeScientistDesc:
    '3-column GIS command center, C-Band SAR physics & GeoJSON/PDF exports / उपग्रह बेस-मैप, क्षेत्र मापन, रडार भौतिकी और रिपोर्ट निर्यात।',
  homeScientistCta: 'Open GIS Workbench / जीआईएस वर्कस्टेशन खोलें',
  homeExploreLab: 'Explore ISRO Lab / इसरो लैब देखें',
  irrigateCardTitle: 'Irrigate Today? / आज सिंचाई करें?',
  irrigateHoldTitle: 'Hold Irrigation / आज सिंचाई रोकें',
  irrigateNowTitle: 'Irrigate Today / आज सिंचाई करें',
  irrigateSoonTitle: 'Light Water Soon / 2–3 दिन में हल्की सिंचाई',
  weatherCardTitle: "Today's Weather / आज का मौसम",
  rain48hTitle: '48h Rain / 48 घंटे बारिश',
  soilMoistureTitle: 'Soil Moisture / मिट्टी की नमी',
  moistureLow: 'Dry / सूखी मिट्टी',
  moistureMed: 'Moderate / मध्यम नमी',
  moistureGood: 'Good / अच्छी नमी',
  weekPlanTitle: '7-Day Action Plan / 7 दिन की योजना',
  cropTipTitle: 'Seasonal Crop Tip / फ़सल सलाह',
  khasraCardTitle: 'Land Record / अपनी ज़मीन (B1-Khasra)',
  markFieldBtn: 'Mark Field / अपना खेत चिह्नित करें',
  savePassbookBtn: 'Save to Passbook / पासबुक में सहेजें',
  passbookTitle: 'Digital Khet Passbook / डिजिटल पासबुक',
  schemesTitle: 'Kisan Seva & Fasal Bima (PMFBY) / किसान सेवा एवं बीमा',
  plannerTag: 'All-Season Planner / सर्व-मौसमी फ़सल योजना',
  plannerTitle: 'All-Season Crop Planner / सभी मौसम की फ़सल योजना',
  plannerSubtitleFarmer: 'Find the best crop for your state, season & soil / अपने राज्य, मौसम व मिट्टी के अनुसार सही फ़सल चुनें।',
  doctorTitle: 'Crop Doctor / फ़सल डॉक्टर',
  doctorSubtitle: 'Photo/video diagnosis & voice / फोटो-वीडियो रोग पहचान और आवाज़ सलाह',
  askDoctorAboutCrop: 'Ask Crop Doctor about / फ़सल डॉक्टर से पूछें:',
  spraySafeTitle: 'Safe to Spray / छिड़काव सुरक्षित',
  sprayCautionTitle: 'Caution / सावधानी रखें',
  sprayAvoidTitle: 'Avoid Spray / छिड़काव टालें',
  readAloud: 'Listen / सुनें',
  farmerChip1: 'Why are lower leaves yellow? / नीचे की पत्तियाँ पीली क्यों?',
  farmerChip2: 'When to irrigate today? / आज सिंचाई कब करें?',
  farmerChip3: 'Organic control for pests / कीटों का जैविक नियंत्रण',
  farmerChip4: 'Diagnose uploaded photo / फोटो में रोग पहचानें',
  explainStressTitle: 'Explainable Stress Attribution / तनाव कारण विश्लेषण',
  explainStressSub: 'Why this location shows stress / इस स्थान के तनाव स्तर के मुख्य कारण और स्रोत।',
  factorRainDeficit: '8-Day Rain Deficit / 8-दिन की वर्षा कमी',
  factorHeatVpd: 'Heat & VPD / गर्मी एवं वाष्प दबाव',
  factorCanopyMoisture: 'Canopy & Soil Moisture / फ़सल व मिट्टी नमी',
  provenanceOpenMeteo: 'Live Weather / लाइव मौसम',
  provenanceEoBaseline: 'EO Baseline / उपग्रह आधार',
  provenanceFao56: 'FAO-56 / एफएओ-56',
  tabCarbon: 'Carbon Credit / कार्बन आय',
  carbonTitle: 'Carbon Credit Estimator / कार्बन क्रेडिट अनुमान',
  installAppTitle: 'Install ASTRAKRISH / ऐप इंस्टॉल करें',
};
