import { Calendar, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type {
  GenderFilter,
  GradeFilter,
  TabId,
  YearFilter,
} from '../types/education';

interface HeaderFilterBarProps {
  teacher?:boolean;
  title: string;
  subtitle: string;
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  year: YearFilter;
  onChangeYear: (y: YearFilter) => void;
  grade: GradeFilter;
  onChangeGrade: (g: GradeFilter) => void;
  gender: GenderFilter;
  onChangeGender: (g: GenderFilter) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'regional', label: 'Schools & Regions' },
  { id: 'watchlist', label: 'Early-Warning Watchlist' },
  { id: 'interventions', label: 'Suggestions' },
];

const TEACHER_TABS: typeof TABS = [
  { id: 'overview', label: 'Student progress' },
  { id: 'forecast', label: 'Predict 2026' },
];

export function HeaderFilterBar({
  teacher,
  title,
  subtitle,
  activeTab,
  onChangeTab,
  year,
  onChangeYear,
  grade,
  onChangeGrade,
  gender,
  onChangeGender,
  hasActiveFilters,
  onResetFilters,
}: HeaderFilterBarProps) {
  return (
    <div className="mb-5 space-y-3.5">
      {/* Title row */}
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-[#111827] md:text-[26px]">
          {title}
        </h1>
        <p className="mt-0.5 text-[13px] text-[#6B7280]">{subtitle}</p>
      </div>

      {/* Segmented pill tabs + Global Filter Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Tabs capsule */}
        <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#EAECEF] bg-white p-1 shadow-[0_1px_2px_rgba(17,24,39,0.03)]">
          {(teacher ? TEACHER_TABS : TABS).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                  active
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'text-[#6B7280] hover:bg-[#F7F8FA] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2">
          {activeTab !== 'forecast' && (
          <label className="relative flex items-center rounded-xl border border-[#EAECEF] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.02)] transition hover:border-[#D1D5DB]">
            <Calendar className="mr-1.5 h-3.5 w-3.5 text-[#6B7280]" />
            <select
              value={year}
              onChange={(e) => onChangeYear(e.target.value as YearFilter)}
              className="cursor-pointer bg-transparent pr-1 text-[12.5px] font-medium text-[#111827] focus:outline-none"
              aria-label="Year Selector"
            >
              <option value="all">All six years</option>
              {['2025','2024','2023','2022','2021','2020'].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>)}

          {/* Grade selector */}
          <label className="relative flex items-center rounded-xl border border-[#EAECEF] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.02)] transition hover:border-[#D1D5DB]">
            <span className="mr-1.5 text-[11px] font-medium text-[#9CA3AF]">Grade</span>
            <select
              value={grade}
              onChange={(e) => onChangeGrade(e.target.value as GradeFilter)}
              className="cursor-pointer bg-transparent pr-1 text-[12.5px] font-medium text-[#111827] focus:outline-none"
              aria-label="Grade Filter"
            >
              <option value="All">All</option>
              <option value="Grade 4">Grade 4</option>
              <option value="Grade 5">Grade 5</option>
              <option value="Grade 6">Grade 6</option>
            </select>
          </label>

          {/* Gender selector */}
          <label className="relative flex items-center rounded-xl border border-[#EAECEF] bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-[#111827] shadow-[0_1px_2px_rgba(17,24,39,0.02)] transition hover:border-[#D1D5DB]">
            <span className="mr-1.5 text-[11px] font-medium text-[#9CA3AF]">Gender</span>
            <select
              value={gender}
              onChange={(e) => onChangeGender(e.target.value as GenderFilter)}
              className="cursor-pointer bg-transparent pr-1 text-[12.5px] font-medium text-[#111827] focus:outline-none"
              aria-label="Gender Filter"
            >
              <option value="All">All</option>
              <option value="Boys">Boys</option>
              <option value="Girls">Girls</option>
            </select>
          </label>

          {/* Filter / Reset button */}
          <button
            onClick={hasActiveFilters ? onResetFilters : undefined}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12.5px] font-medium transition ${
              hasActiveFilters
                ? 'border-[#111827] bg-[#111827] text-white hover:bg-[#1F2937]'
                : 'border-[#EAECEF] bg-white text-[#374151] hover:bg-[#F7F8FA]'
            }`}
            title={hasActiveFilters ? 'Reset all filters' : 'Filters active'}
          >
            {hasActiveFilters ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </>
            ) : (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#6B7280]" />
                Filter
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
