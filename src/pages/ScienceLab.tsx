import { useEffect, useState } from 'react';
import { FlaskConical, BarChart3, BookOpen } from 'lucide-react';
import Analytics from './Analytics';
import Methodology from './Methodology';
import DataProvenanceDrawer from '../components/DataProvenanceDrawer';
import { useAppMode } from '../context/ModeContext';

type LabTab = 'analytics' | 'methodology';

export default function ScienceLab() {
  const [tab, setTab] = useState<LabTab>('analytics');
  const { setMode } = useAppMode();

  useEffect(() => {
    setMode('scientist');
  }, [setMode]);

  return (
    <div>
      <div className="mx-auto max-w-7xl space-y-3 px-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-sm dark:border-[#1E293B] dark:bg-[#111827]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2A4A] text-white dark:bg-[#38BDF8] dark:text-[#0B1120]">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-[#0F2A4A] dark:text-[#38BDF8]">
                ISRO Earth Observation &amp; ML Validation Lab
              </h1>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Temporal SAR–optical phenology, Mandal et al. (2020) linear Dual-Pol RVI physics &amp; classification benchmarks
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 text-xs dark:border-[#1E293B] dark:bg-[#0B1120]">
            <button
              type="button"
              onClick={() => setTab('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold transition ${
                tab === 'analytics'
                  ? 'bg-[#0F2A4A] text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analytics &amp; Validation
            </button>
            <button
              type="button"
              onClick={() => setTab('methodology')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold transition ${
                tab === 'methodology'
                  ? 'bg-[#0F2A4A] text-white shadow-sm dark:bg-[#38BDF8] dark:text-[#0B1120]'
                  : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Methodology &amp; Equations
            </button>
          </div>
        </div>

        <DataProvenanceDrawer />
      </div>

      {tab === 'analytics' ? <Analytics /> : <Methodology />}
    </div>
  );
}
