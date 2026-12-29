export interface SchemesPortalItem {
  name: string;
  action: string;
  steps: [string, string, string];
}

export interface SchemesPack {
  allIndia: string;
  headerTag: string;
  headerTitle: string;
  headerSubtitle: string;
  helplineBtn: string;
  tabPmfby: string;
  tabPortals: string;
  tabCalc: string;
  tabMsp: string;
  tabCarbon: string;
  // Units & Seasons
  acres: string;
  hectares: string;
  haShort: string;
  bighaOpt: string;
  qtlUnit: string;
  seasonRabi: string;
  seasonKharif: string;
  // Crop names
  crops: Record<string, string>;
  // Tab 1: PMFBY
  damageCauses: Record<string, string>;
  checklist: Record<string, string>;
  policyRefLabel: string;
  policyRefPlaceholder: string;
  damageNoteLabel: string;
  damageNotePlaceholder: string;
  uploadPhotosBtn: string;
  checklistTitle: string;
  generatedLabel: string;
  printPdfBtn: string;
  farmerField: string;
  cropAreaField: string;
  locationField: string;
  gpsField: string;
  policyField: string;
  notEntered: string;
  liveWeatherTitle: string;
  tempWord: string;
  humidityWord: string;
  windWord: string;
  rain48hWord: string;
  rain8dWord: string;
  fetchingWeather: string;
  notesLabel: string;
  photosHeading: string;
  importantNoticeLabel: string;
  importantNoticeBody: string;
  openPmfbyBtn: string;
  helpline14447: string;
  pmfbyWhatsappBtn: string;
  // Tab 2: Portals
  portals: [SchemesPortalItem, SchemesPortalItem, SchemesPortalItem, SchemesPortalItem];
  khasraLinkDesc: string;
  openKhasraBtn: string;
  // Tab 3: Calculator & Spray
  liveSprayWindowPrefix: string;
  windLabel: string;
  rain48hLabel: string;
  cropFieldLabel: string;
  farmAreaLabel: string;
  bagsWord: string;
  areaPrefix: string;
  estFertCostLabel: string;
  errValidArea: string;
  errNegArea: string;
  errMaxArea: string;
  // Tab 4: MSP
  mspTitle: string;
  mspSub: string;
  estAreaAcresLabel: string;
  colSeason: string;
  colYield: string;
  colRevenue: string;
  colInputCost: string;
  // Tab 5: Carbon (non-compact Farmer view)
  carbonTitle: string;
  carbonSub: string;
  carbonAreaLabel: string;
  carbonUnitLabel: string;
  carbonNoTill: string;
  carbonDrip: string;
  carbonMulching: string;
  carbonOrganic: string;
  carbonSequestration: string;
  carbonValueLabel: string;
  carbonPracticesActive: string;
  carbonDisclaimer: string;
  carbonBenchmarkNote: string;
}
