import { SchoolList, TeacherView } from './pages/Schools';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  LayoutDashboard,
  MapPin,
  Target,
} from 'lucide-react';
import { HeaderFilterBar } from './components/HeaderFilterBar';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import {
  
  workspace, switchWorkspace, EDUCATION_HIERARCHY,
  WATCHLIST_ENTRIES,
} from './data/education';
import { InterventionsPage } from './pages/InterventionsPage';
import { OverviewPage } from './pages/OverviewPage';
import { RegionalDiagnosticsPage } from './pages/RegionalDiagnosticsPage';
import { WatchlistPage } from './pages/WatchlistPage';
import type {
  GenderFilter,
  GradeFilter,
  RegionSelection,
  TabId, Reviews,

  YearFilter,
} from './types/education';
import {
  aggregateMetrics,
  buildHierarchyTree,
  computeGenderSummary,
  previousYear,
  computeLongitudinalTrajectory,
  computeMaxGenderGap,
  computePriorityClustersCount,
  filterRecords,

  getFilteredClusters,
  getRegionBreadcrumbNames,
} from './utils/analytics';

export function App() {
  return workspace.role === 'Teacher' ? <TeacherView /> : <OfficerView />;
}

function OfficerView() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [reviews, setReviews] = useState<Reviews>({});
  const role = workspace.role;

  const [region, setRegion] = useState<RegionSelection>({
    divisionId: 'all',
    districtId: 'all',
    blockId: 'all',
    clusterId: 'all',
  });
  const [year, setYear] = useState<YearFilter>('2025');
  const [grade, setGrade] = useState<GradeFilter>('All');
  const [gender, setGender] = useState<GenderFilter>('All');

  const hasActiveFilters =
    region.divisionId !== 'all' ||
    region.districtId !== 'all' ||
    region.blockId !== 'all' ||
    region.clusterId !== 'all' ||
    year !== '2025' ||
    grade !== 'All' ||
    gender !== 'All';

  const resetFilters = () => {
    setRegion({
      divisionId: 'all',
      districtId: 'all',
      blockId: 'all',
      clusterId: 'all',
    });
    setYear('2025');
    setGrade('All');
    setGender('All');
  };

  // Filtered clusters based on breadcrumb region selection
  const scopedClusters = useMemo(() => getFilteredClusters(region), [region]);

  // Filtered records for current Year + Grade + Gender
  const currentRecords = useMemo(
    () => filterRecords(scopedClusters, year, grade, gender),
    [scopedClusters, year, grade, gender]
  );

  const currentAgg = useMemo(
    () => aggregateMetrics(currentRecords),
    [currentRecords]
  );

  // Previous year comparison for crisp deltas
  const prevYearKey = previousYear(year);
  const compareYearKey: YearFilter = year === 'all' ? '2025' : year;

  const prevAgg = useMemo(
    () => aggregateMetrics(filterRecords(scopedClusters, prevYearKey, grade, gender)),
    [scopedClusters, prevYearKey, grade, gender]
  );
  const currYearAgg = useMemo(
    () =>
      aggregateMetrics(filterRecords(scopedClusters, compareYearKey, grade, gender)),
    [scopedClusters, compareYearKey, grade, gender]
  );

  const masteryDelta =
    Math.round((currYearAgg.masteryRate - prevAgg.masteryRate) * 10) / 10;

  const highRiskStudents =
    currentAgg.riskCounts.highRisk + currentAgg.riskCounts.criticalDrop;
  const prevHighRisk =
    prevAgg.riskCounts.highRisk + prevAgg.riskCounts.criticalDrop;
  const currHighRiskForDelta =
    currYearAgg.riskCounts.highRisk + currYearAgg.riskCounts.criticalDrop;
  const highRiskDelta = year === '2020' ? NaN : currHighRiskForDelta - prevHighRisk;

  const priorityClusters = useMemo(
    () => computePriorityClustersCount(scopedClusters, year, grade, gender),
    [scopedClusters, year, grade, gender]
  );
  const prevPriorityClusters = useMemo(
    () => computePriorityClustersCount(scopedClusters, prevYearKey, grade, gender),
    [scopedClusters, prevYearKey, grade, gender]
  );
  const priorityDelta = year === '2020' ? NaN : computePriorityClustersCount(scopedClusters,compareYearKey,grade,gender)-prevPriorityClusters;

  const maxGenderGap = useMemo(
    () => computeMaxGenderGap(scopedClusters, year, grade),
    [scopedClusters, year, grade]
  );

  const genderSummary = useMemo(
    () => computeGenderSummary(scopedClusters, year, grade),
    [scopedClusters, year, grade]
  );

  const trajectory = useMemo(
    () => computeLongitudinalTrajectory(scopedClusters, gender),
    [scopedClusters, gender]
  );

  const hierarchyTree = useMemo(
    () => buildHierarchyTree(year, grade, gender, scopedClusters),
    [year, grade, gender, scopedClusters]
  );

  const filteredWatchlist = useMemo(() => {
    return WATCHLIST_ENTRIES.filter((entry) => {
      if (region.divisionId !== 'all' && entry.divisionId !== region.divisionId) {
        return false;
      }
      if (region.districtId !== 'all' && entry.districtId !== region.districtId) {
        return false;
      }
      if (region.blockId !== 'all' && entry.blockId !== region.blockId) {
        return false;
      }
      if (region.clusterId !== 'all' && entry.clusterId !== region.clusterId) {
        return false;
      }
      if (grade !== 'All' && entry.grade !== grade) return false;
      if (gender !== 'All' && entry.gender !== gender) return false;
      if (year !== 'all' && year !== entry.year) return false;
      return true;
    });
  }, [region, grade, gender, year]);

  const interventionCards = filteredWatchlist.filter(e => e.warning);
  const interventionComparison = (['Grade 4','Grade 5','Grade 6'] as const)
    .filter(g => grade === 'All' || grade === g)
    .map(g => {
      const score = (y:YearFilter) => aggregateMetrics(filterRecords(scopedClusters,y,g,gender)).masteryRate;
      const baseline = score('2024'), post = score('2025');
      return {grade:g, baseline, post, lift:post-baseline};
    });

  // High-risk cluster alerts for top bar notification bell
  const highRiskClusterAlerts = useMemo(() => {
    const blockMap = new Map<string, string>();
    EDUCATION_HIERARCHY.forEach((d) =>
      d.districts.forEach((dist) =>
        dist.blocks.forEach((b) => blockMap.set(b.id, b.name))
      )
    );

    return scopedClusters.map((cls) => {
      const agg = aggregateMetrics(filterRecords([cls], year, grade, gender));
      const gs = computeGenderSummary([cls], year, grade);
      return {
        id: cls.id,
        name: cls.name,
        blockName: blockMap.get(cls.blockId) ?? '',
        genderGap: gs.gap,
        masteryRate: Number(agg.masteryRate.toFixed(1)),
        divisionId: cls.divisionId,
        districtId: cls.districtId,
        blockId: cls.blockId,
      };
    })
      .filter((c) => c.genderGap > 10 || c.masteryRate < 55)
      .sort((a, b) => b.genderGap - a.genderGap);
  }, [scopedClusters, year, grade, gender]);

  // Page header title & subtitle matched to region/tab
  const regionNames = getRegionBreadcrumbNames(region);
  const scopeTitle =
    region.clusterId !== 'all'
      ? `${regionNames.clusterName}`
      : region.blockId !== 'all'
          ? regionNames.blockName
      : region.districtId !== 'all'
      ? `${regionNames.districtName} District`
      : region.divisionId !== 'all'
      ? `${regionNames.divisionName}`
      : workspace.assignment + (role === 'Block Officer' ? ' District' : '');

  const pageSubtitle =
    activeTab === 'overview'
      ? `${role} view · ${scopedClusters.length} clusters · ${grade === 'All' ? 'Grades 4–6' : grade} · ${gender === 'All' ? 'All students' : gender}`
      : activeTab === 'regional'
      ? 'Choose a district or mandal to find its schools'
      : activeTab === 'watchlist'
      ? 'Predictive risk scoring with plain-English SHAP explanations and CSV export'
      : '2025 teacher review · Suggested practice only · No measured intervention effects';

  const scopeSublabel =
    grade === 'All' && gender === 'All' ? 'All Cohorts' : `${grade} · ${gender}`;

  const scrollToCompetencies = () => {
    const el = document.getElementById('competencies-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex min-h-screen bg-[#F7F8FA] text-[#111827]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onScrollToCompetencies={scrollToCompetencies}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        highRiskClusterCount={highRiskClusterAlerts.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          region={region}
          onChangeRegion={setRegion}
          role={role}
          onChangeRole={switchWorkspace}
          highRiskClusters={highRiskClusterAlerts}
          onNavigateTab={setActiveTab}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-20 pt-5 md:px-7 md:pb-8">
          <HeaderFilterBar
            title={scopeTitle}
            subtitle={'Synthetic data / 55% is an experimental cutoff · ' + pageSubtitle}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            year={year}
            onChangeYear={setYear}
            grade={grade}
            onChangeGrade={setGrade}
            gender={gender}
            onChangeGender={setGender}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
          />

          {activeTab === 'overview' && (
            <OverviewPage
              masteryRate={currentAgg.masteryRate}
              masteryDelta={masteryDelta}
              highRiskStudents={highRiskStudents}
              highRiskDelta={highRiskDelta}
              priorityClusters={priorityClusters}
              priorityDelta={priorityDelta}
              maxGenderGap={maxGenderGap}
              predictedNextYearRisk={currentAgg.predictedNextYearRisk}
              predictedRiskDelta={interventionCards.length}
              scopeSublabel={year === 'all' ? 'All group-years' : scopeSublabel}
              trajectoryPoints={trajectory.points}
              gradeAverages={trajectory.gradeAverages}
              genderSummary={genderSummary}
              competencies={currentAgg.competencies}
              riskCounts={currentAgg.riskCounts}
            />
          )}

          {activeTab === 'regional' && <SchoolList clusters={scopedClusters} year={year} grade={grade} gender={gender} />}
          {activeTab === 'regional' && (
            <RegionalDiagnosticsPage
              tree={hierarchyTree} allYears={year === 'all'}
              region={region}
              onSelectRegion={setRegion}
            />
          )}

          {(activeTab === 'watchlist' || activeTab === 'interventions') && year !== 'all' && year !== '2025' &&
            <div className="bento-card p-5">Predictions and practice plans are available for 2025 only.
              <button className="ml-3 font-semibold underline" onClick={() => setYear('2025')}>Show 2025</button>
            </div>}
          {activeTab === 'watchlist' && (year === 'all' || year === '2025') && (
            <WatchlistPage entries={filteredWatchlist} reviews={reviews} onReview={setReviews} />
          )}

          {activeTab === 'interventions' && (year === 'all' || year === '2025') && (
            <InterventionsPage
              cards={interventionCards} reviews={reviews} onReview={setReviews}
              comparisonData={interventionComparison}
              scopeTitle={scopeTitle}
            />
          )}
        </main>

        {/* Mobile bottom nav */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#EAECEF] bg-white/95 py-2 backdrop-blur-sm md:hidden">
          {[
            { id: 'overview' as TabId, label: 'Overview', icon: LayoutDashboard },
            { id: 'regional' as TabId, label: 'Schools', icon: MapPin },
            { id: 'watchlist' as TabId, label: 'Alerts', icon: AlertTriangle },
            { id: 'interventions' as TabId, label: 'Actions', icon: Target },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10.5px] font-medium ${
                  active ? 'text-[#111827]' : 'text-[#9CA3AF]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={active ? 2.3 : 1.8} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default App;
