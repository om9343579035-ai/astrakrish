import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarRange,
  Droplets,
  Clock,
  FlaskConical,
  Sprout,
  Stethoscope,
  MapPin,
  Filter,
  RotateCcw,
} from 'lucide-react';
import {
  CROP_CATALOG,
  CROP_CATEGORIES,
  CROP_SEASONS,
  INDIAN_STATES,
  IRRIGATION_SOURCES,
  SOIL_TYPES,
  scoreCropSuitability,
  type CropCategory,
  type CropSeason,
  type IrrigationSource,
  type SoilType,
} from '../data/cropCatalog';
import { useAppMode } from '../context/ModeContext';
import { useActiveLocation } from '../context/LocationContext';
import { useLanguage } from '../context/LanguageContext';
import { getLocalizedCrop, getPlannerUiPack } from '../i18n/crops';

export default function Planner() {
  const { isFarmer } = useAppMode();
  const { location } = useActiveLocation();
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  // Keep Scientist Mode strictly Technical English while Farmer Mode uses full 10-language i18n
  const uiLang = isFarmer ? language : 'en';
  const ui = getPlannerUiPack(uiLang);

  const initialState = INDIAN_STATES.includes(location.state) ? location.state : 'All India';

  const [stateFilter, setStateFilter] = useState<string>(initialState);
  const [categoryFilter, setCategoryFilter] = useState<CropCategory | 'All'>('All');
  const [seasonFilter, setSeasonFilter] = useState<CropSeason | 'All'>('All');
  const [soilFilter, setSoilFilter] = useState<SoilType | 'All'>('All');
  const [irrigationFilter, setIrrigationFilter] = useState<IrrigationSource | 'All'>('All');

  const rankedCrops = useMemo(() => {
    const filtered = CROP_CATALOG.filter((crop) => {
      if (categoryFilter !== 'All' && crop.category !== categoryFilter) return false;
      if (
        seasonFilter !== 'All' &&
        !crop.seasons.includes(seasonFilter) &&
        !(seasonFilter !== 'Perennial' && crop.seasons.includes('Perennial'))
      ) {
        return false;
      }
      return true;
    });

    return filtered
      .map((crop) => ({
        crop,
        suitability: scoreCropSuitability(crop, {
          state: stateFilter,
          category: categoryFilter,
          season: seasonFilter,
          soil: soilFilter,
          irrigation: irrigationFilter,
        }),
      }))
      .sort((a, b) => b.suitability - a.suitability);
  }, [stateFilter, categoryFilter, seasonFilter, soilFilter, irrigationFilter]);

  const resetFilters = () => {
    setStateFilter('All India');
    setCategoryFilter('All');
    setSeasonFilter('All');
    setSoilFilter('All');
    setIrrigationFilter('All');
  };

  const localizedState = ui.states[location.state] ?? location.state;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]">
              <CalendarRange className="h-3.5 w-3.5" />
              {t('plannerTag')}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#0F2A4A] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]">
              <MapPin className="h-3 w-3 text-[#15803D] dark:text-[#22C55E]" />
              {location.name} ({localizedState})
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {t('plannerTitle')} ({CROP_CATALOG.length})
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {isFarmer ? t('plannerSubtitleFarmer') : t('plannerSubtitleScientist')}
          </p>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F2A4A] transition hover:bg-[#E2E8F0]/50 dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#38BDF8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t('resetFilters')}
        </button>
      </div>

      {/* Filters Panel (canonical English values, 100% localized display labels) */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
          <Filter className="h-3.5 w-3.5" />
          <span>{ui.filterHeading}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* 1. State / Agro-Zone */}
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#475569] dark:text-[#94A3B8]">
              {ui.filterState}
            </span>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              {INDIAN_STATES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'All India' ? ui.allStatesOption : (ui.states[opt] ?? opt)}
                </option>
              ))}
            </select>
          </label>

          {/* 2. Crop Category */}
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#475569] dark:text-[#94A3B8]">
              {ui.filterCategory}
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CropCategory | 'All')}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              <option value="All">{ui.allCategoriesOption}</option>
              {CROP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {ui.categories[cat]}
                </option>
              ))}
            </select>
          </label>

          {/* 3. Season */}
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#475569] dark:text-[#94A3B8]">
              {ui.filterSeason}
            </span>
            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value as CropSeason | 'All')}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              <option value="All">{ui.allSeasonsOption}</option>
              {CROP_SEASONS.map((s) => (
                <option key={s} value={s}>
                  {ui.seasons[s]}
                </option>
              ))}
            </select>
          </label>

          {/* 4. Soil Type */}
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#475569] dark:text-[#94A3B8]">
              {ui.filterSoil}
            </span>
            <select
              value={soilFilter}
              onChange={(e) => setSoilFilter(e.target.value as SoilType | 'All')}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              <option value="All">{ui.allSoilsOption}</option>
              {SOIL_TYPES.map((soil) => (
                <option key={soil} value={soil}>
                  {ui.soils[soil]}
                </option>
              ))}
            </select>
          </label>

          {/* 5. Irrigation Source */}
          <label className="block text-xs">
            <span className="mb-1 block font-semibold text-[#475569] dark:text-[#94A3B8]">
              {ui.filterIrrigation}
            </span>
            <select
              value={irrigationFilter}
              onChange={(e) => setIrrigationFilter(e.target.value as IrrigationSource | 'All')}
              className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none dark:border-[#334155] dark:bg-[#0B1120] dark:text-[#F1F5F9]"
            >
              <option value="All">{ui.allIrrigationOption}</option>
              {IRRIGATION_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {ui.irrigationSources[src]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              categoryFilter === 'All'
                ? 'border-[#0F2A4A] bg-[#0F2A4A] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#0B1120]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
            }`}
          >
            {ui.allLabel} ({CROP_CATALOG.length})
          </button>
          {CROP_CATEGORIES.map((cat) => {
            const count = CROP_CATALOG.filter((c) => c.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  categoryFilter === cat
                    ? 'border-[#15803D] bg-[#15803D] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0B1120]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]'
                }`}
              >
                {ui.categories[cat]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Recommendation Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {rankedCrops.map(({ crop, suitability }) => {
          const localized = getLocalizedCrop(crop, uiLang);
          const scoreBadge =
            suitability >= 82
              ? 'border-[#15803D]/30 bg-[#F0FDF4] text-[#15803D] dark:border-[#22C55E]/40 dark:bg-[#052E16]/60 dark:text-[#86EFAC]'
              : suitability >= 65
                ? 'border-[#D97706]/30 bg-[#FFFBEB] text-[#B45309] dark:border-[#F59E0B]/40 dark:bg-[#451A03]/50 dark:text-[#FCD34D]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#1E293B] dark:bg-[#0B1120] dark:text-[#CBD5E1]';

          return (
            <article
              key={crop.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-sm transition hover:border-[#0F2A4A]/30 hover:shadow-md dark:border-[#1E293B] dark:bg-[#111827] dark:hover:border-[#38BDF8]/40"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F2A4A] dark:text-[#38BDF8]">
                      {ui.categories[crop.category]} •{' '}
                      {crop.seasons.map((s) => ui.seasons[s]).join(' / ')}
                    </span>
                    <h2 className="mt-0.5 text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                      {localized.name}
                    </h2>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-extrabold ${scoreBadge}`}>
                    {suitability}% {ui.matchLabel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-[#1E293B] dark:bg-[#0B1120]">
                    <CalendarRange className="mx-auto h-3.5 w-3.5 text-[#0F2A4A] dark:text-[#38BDF8]" />
                    <p className="mt-1 font-semibold text-[#475569] dark:text-[#94A3B8]">{ui.sowingLabel}</p>
                    <p className="mt-0.5 font-bold leading-tight text-[#0F172A] dark:text-[#F1F5F9]">
                      {localized.sowingWindow}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-[#1E293B] dark:bg-[#0B1120]">
                    <Droplets className="mx-auto h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <p className="mt-1 font-semibold text-[#475569] dark:text-[#94A3B8]">{ui.waterLabel}</p>
                    <p className="mt-0.5 font-bold leading-tight text-[#0F172A] dark:text-[#F1F5F9]">
                      {localized.waterNeed}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-[#1E293B] dark:bg-[#0B1120]">
                    <Clock className="mx-auto h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]" />
                    <p className="mt-1 font-semibold text-[#475569] dark:text-[#94A3B8]">{ui.durationLabel}</p>
                    <p className="mt-0.5 font-bold leading-tight text-[#0F172A] dark:text-[#F1F5F9]">
                      {localized.duration}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
                  <p className="leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
                    <span className="font-bold text-[#0F2A4A] dark:text-[#38BDF8]">{ui.irrigationLabel}: </span>
                    {localized.irrigationGuide}
                  </p>
                  <p className="border-t border-[#E2E8F0] pt-2 leading-relaxed text-[#0F172A] dark:border-[#1E293B] dark:text-[#E2E8F0]">
                    <span className="font-bold text-[#15803D] dark:text-[#22C55E]">{ui.npkLabel}: </span>
                    {localized.npkGuide}
                  </p>
                </div>

                {isFarmer ? (
                  <div className="rounded-xl border border-[#15803D]/25 bg-[#F0FDF4] p-3 text-xs dark:border-[#22C55E]/30 dark:bg-[#052E16]/45">
                    <p className="flex items-center gap-1.5 font-bold text-[#15803D] dark:text-[#22C55E]">
                      <Sprout className="h-3.5 w-3.5" />
                      {ui.farmerTipTitle}
                    </p>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-[#0F172A] dark:text-[#E2E8F0]">
                      {localized.farmerTip}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#0F2A4A]/20 bg-[#FFFFFF] p-3 text-xs dark:border-[#38BDF8]/30 dark:bg-[#0B1120]">
                    <p className="flex items-center gap-1.5 font-bold text-[#0F2A4A] dark:text-[#38BDF8]">
                      <FlaskConical className="h-3.5 w-3.5" />
                      FAO-56 Kc Stages &amp; Agro-Climatic Notes
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                      <div className="rounded-lg bg-[#F8FAFC] px-2 py-1 dark:bg-[#111827]">
                        <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Kc Init</span>
                        <span className="font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">{crop.kcInitial}</span>
                      </div>
                      <div className="rounded-lg bg-[#F8FAFC] px-2 py-1 dark:bg-[#111827]">
                        <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Kc Mid</span>
                        <span className="font-extrabold text-[#15803D] dark:text-[#22C55E]">{crop.kcMid}</span>
                      </div>
                      <div className="rounded-lg bg-[#F8FAFC] px-2 py-1 dark:bg-[#111827]">
                        <span className="block text-[10px] text-[#475569] dark:text-[#94A3B8]">Kc End</span>
                        <span className="font-extrabold text-[#D97706] dark:text-[#FBBF24]">{crop.kcEnd}</span>
                      </div>
                    </div>
                    <p className="mt-2 leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {crop.agroClimaticNotes}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/doctor?crop=${encodeURIComponent(crop.name)}&loc=${encodeURIComponent(location.name)}`
                  )
                }
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#166534] dark:bg-[#22C55E] dark:text-[#0B1120] dark:hover:bg-[#16A34A]"
              >
                <Stethoscope className="h-3.5 w-3.5" />
                {isFarmer
                  ? `${ui.askDoctorPrefix} ${localized.name}`
                  : `Ask EO Copilot about ${crop.name}`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
