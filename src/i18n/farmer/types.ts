export interface FarmerDiseaseText {
  yellowRust: string;
  lateBlight: string;
  paddyBlast: string;
  heatAlert: string;
  frostAlert: string;
  thermalOk: string;
  tipRustHigh: string;
  tipRustMod: string;
  tipRustLow: string;
  tipBlightHigh: string;
  tipBlightMod: string;
  tipBlightLow: string;
  tipBlastHigh: string;
  tipBlastMod: string;
  tipBlastLow: string;
  tipFrost: string;
  tipHeat: string;
  tipThermalOk: string;
}

export interface FarmerPdfText {
  cardTag: string;
  generatedLabel: string;
  helplineLabel: string;
  kvkPortalLabel: string;
  measuredAreaHeading: string;
  hectares: string;
  acres: string;
  bigha: string;
  guntha: string;
  noBoundaryNote: string;
  waterHeading: string;
  etcLabel: string;
  peffLabel: string;
  netIrrigLabel: string;
  rain48hLabel: string;
  advisoryLabel: string;
  diseaseHeading: string;
  colThreat: string;
  colRisk: string;
  colPeakDay: string;
  colAction: string;
  supportHeading: string;
  supportLine: string;
  disclaimer: string;
  badgeLow: string;
  badgeMod: string;
  badgeHigh: string;
  passbookPrintBtn: string;
}

export interface FarmerAuthText {
  signedInAs: string;
  syncedNote: string;
  errName: string;
  errEmail: string;
  errPassword: string;
  errGeneric: string;
  wakingUpMsg: string;
  securityNote: string;
}

export interface FarmerDoctorText {
  timeoutMsg: string;
  retryBtn: string;
  activeAoiLabel: string;
  threadPlotLabel: string;
  slowWaitNotice: string;
  speedTooltip: string;
  welcomeMessage: string;
}

export interface FarmerSchemesText {
  pmfbyBuilderTitle: string;
  pmfbyBuilderSub: string;
  farmerNameLabel: string;
  farmerNamePlaceholder: string;
  cropLabel: string;
  areaLabel: string;
  damageCauseLabel: string;
  printEvidenceBtn: string;
  checklistHeading: string;
  kvkDirTitle: string;
  kvkDirSub: string;
  nearestKvkGpsBtn: string;
  officialIcarBtn: string;
  navigateKvkBtn: string;
  kccTitle: string;
  kccSub: string;
  kccCallBtn: string;
  calcSub: string;
  windSpeedLabel: string;
  rainProbLabel: string;
  unitLabel: string;
  seedNeededLabel: string;
  ureaLabel: string;
  dapLabel: string;
  mopLabel: string;
  mspColCrop: string;
  mspColPrice: string;
  mandiRefTag: string;
  estProfitLabel: string;
  pmfbyReportTitle: string;
  pmfbyReportSub: string;
}

export interface FarmerUiPack {
  disease: FarmerDiseaseText;
  pdf: FarmerPdfText;
  auth: FarmerAuthText;
  doctor: FarmerDoctorText;
  schemes: FarmerSchemesText;
}
