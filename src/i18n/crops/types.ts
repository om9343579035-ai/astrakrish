import type {
  CropCategory,
  CropSeason,
  IrrigationSource,
  SoilType,
} from '../../data/cropCatalog';

export interface LocalizedCropData {
  name: string;
  sowingWindow: string;
  waterNeed: string;
  duration: string;
  irrigationGuide: string;
  npkGuide: string;
  farmerTip: string;
}

export type CropLocaleMap = Record<string, LocalizedCropData>;

export interface PlannerUiPack {
  allLabel: string;
  filterHeading: string;
  filterState: string;
  filterCategory: string;
  filterSeason: string;
  filterSoil: string;
  filterIrrigation: string;
  allStatesOption: string;
  allCategoriesOption: string;
  allSeasonsOption: string;
  allSoilsOption: string;
  allIrrigationOption: string;
  sowingLabel: string;
  waterLabel: string;
  durationLabel: string;
  irrigationLabel: string;
  npkLabel: string;
  farmerTipTitle: string;
  matchLabel: string;
  askDoctorPrefix: string;
  states: Record<string, string>;
  categories: Record<CropCategory, string>;
  seasons: Record<CropSeason, string>;
  soils: Record<SoilType, string>;
  irrigationSources: Record<IrrigationSource, string>;
}
