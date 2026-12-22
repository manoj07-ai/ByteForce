import { CompetencyPerformanceCard } from '../components/overview/CompetencyPerformanceCard';
import { GenderPerformanceCard } from '../components/overview/GenderPerformanceCard';
import { LongitudinalTrajectoryCard } from '../components/overview/LongitudinalTrajectoryCard';
import { PerformanceSummaryStrip } from '../components/overview/PerformanceSummaryStrip';
import { RiskDistributionBubbleCard } from '../components/overview/RiskDistributionBubbleCard';
import type { CompetencyScores, RiskCounts } from '../types/education';
import type { TrajectoryPoint } from '../utils/analytics';

interface OverviewPageProps {
  masteryRate: number;
  masteryDelta: number;
  highRiskStudents: number;
  highRiskDelta: number;
  priorityClusters: number;
  priorityDelta: number;
  maxGenderGap: number;
  predictedNextYearRisk: number;
  predictedRiskDelta: number;
  scopeSublabel: string;
  trajectoryPoints: TrajectoryPoint[];
  gradeAverages: {
    grade4: { value: number; delta: number };
    grade5: { value: number; delta: number };
    grade6: { value: number; delta: number };
  };
  genderSummary: {
    totalAssessed: number;
    boysRate: number;
    girlsRate: number;
    gap: number;
    hasAlert: boolean;
    favors: string;
  };
  competencies: CompetencyScores;
  riskCounts: RiskCounts;
}

export function OverviewPage({
  masteryRate,
  masteryDelta,
  highRiskStudents,
  highRiskDelta,
  priorityClusters,
  priorityDelta,
  maxGenderGap,
  predictedNextYearRisk,
  predictedRiskDelta,
  scopeSublabel,
  trajectoryPoints,
  gradeAverages,
  genderSummary,
  competencies,
  riskCounts,
}: OverviewPageProps) {
  return (
    <div className="animate-fade-in space-y-5">
      {/* Row 1: Full-width Performance Summary Strip */}
      <PerformanceSummaryStrip
        masteryRate={masteryRate}
        masteryDelta={masteryDelta}
        highRiskStudents={highRiskStudents}
        highRiskDelta={highRiskDelta}
        priorityClusters={priorityClusters}
        priorityDelta={priorityDelta}
        maxGenderGap={maxGenderGap}
        predictedNextYearRisk={predictedNextYearRisk}
        predictedRiskDelta={predictedRiskDelta}
        scopeSublabel={scopeSublabel}
      />

      {/* Row 2: Split 8-col / 4-col */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <LongitudinalTrajectoryCard
            points={trajectoryPoints}
            gradeAverages={gradeAverages}
          />
        </div>
        <div className="xl:col-span-4">
          <GenderPerformanceCard
            totalAssessed={genderSummary.totalAssessed}
            boysRate={genderSummary.boysRate}
            girlsRate={genderSummary.girlsRate}
            gap={genderSummary.gap}
            hasAlert={genderSummary.hasAlert}
            favors={genderSummary.favors}
          />
        </div>
      </div>

      {/* Row 3: Split 6-col / 6-col */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <CompetencyPerformanceCard competencies={competencies} />
        </div>
        <div className="xl:col-span-6">
          <RiskDistributionBubbleCard riskCounts={riskCounts} />
        </div>
      </div>
    </div>
  );
}
