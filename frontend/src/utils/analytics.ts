import { allClusters, EDUCATION_HIERARCHY } from '../data/education';
import type {
  ClusterNode,
  CompetencyScores,
  GenderFilter,
  GradeFilter,
  GradeGenderRecord,
  HierarchyMetricsRow,

  RegionSelection,
  RiskCounts,
  YearFilter,
} from '../types/education';

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getFilteredClusters(region: RegionSelection): ClusterNode[] {
  return allClusters().filter((c) => {
    if (region.divisionId !== 'all' && c.divisionId !== region.divisionId) {
      return false;
    }
    if (region.districtId !== 'all' && c.districtId !== region.districtId) {
      return false;
    }
    if (region.blockId !== 'all' && c.blockId !== region.blockId) {
      return false;
    }
    if (region.clusterId !== 'all' && c.id !== region.clusterId) {
      return false;
    }
    return true;
  });
}

export function filterRecords(
  clusters: ClusterNode[],
  year: YearFilter,
  grade: GradeFilter,
  gender: GenderFilter
): GradeGenderRecord[] {
  const out: GradeGenderRecord[] = [];
  for (const cluster of clusters) {
    for (const r of cluster.records) {
      if (year !== 'all' && r.year !== year) continue;
      if (grade !== 'All' && r.grade !== grade) continue;
      if (gender !== 'All' && r.gender !== gender) continue;
      out.push(r);
    }
  }
  return out;
}

export function aggregateMetrics(records: GradeGenderRecord[]) {
  const sums: CompetencyScores = {};
  const riskCounts: RiskCounts = {onTrack:0, watchlist:0, highRisk:0, criticalDrop:0, noData:0};
  let studentsAssessed = 0;
  const risks: number[] = [];
  for (const row of records) {
    studentsAssessed += row.studentsAssessed;
    if (row.predictedNextYearRisk !== null) risks.push(row.predictedNextYearRisk);
    for (const [name, value] of Object.entries(row.competencies)) sums[name] = (sums[name] ?? 0) + value;
    for (const key of Object.keys(riskCounts) as (keyof RiskCounts)[]) riskCounts[key] += row.riskCounts[key];
  }
  const competencies = Object.fromEntries(Object.entries(sums).map(([name,sum]) => [name,sum/records.length]));
  const mean = (a:number[]) => a.reduce((total,value) => total+value,0)/a.length;
  return { studentsAssessed, competencies, riskCounts,
    masteryRate: mean(Object.values(competencies)), predictedNextYearRisk: mean(risks) };
}

export function previousYear(year:YearFilter): YearFilter {
  return year === 'all' ? '2024' : String(Number(year)-1) as YearFilter;
}

export function computeGenderSummary(
  clusters: ClusterNode[],
  year: YearFilter,
  grade: GradeFilter
) {
  const boysRecs = filterRecords(clusters, year, grade, 'Boys');
  const girlsRecs = filterRecords(clusters, year, grade, 'Girls');
  const boysAgg = aggregateMetrics(boysRecs);
  const girlsAgg = aggregateMetrics(girlsRecs);
  const gap = round1(Math.abs(boysAgg.masteryRate - girlsAgg.masteryRate));

  return {
    totalAssessed: boysAgg.studentsAssessed + girlsAgg.studentsAssessed,
    boysRate: boysAgg.masteryRate,
    girlsRate: girlsAgg.masteryRate,
    boysCount: boysAgg.studentsAssessed,
    girlsCount: girlsAgg.studentsAssessed,
    gap,
    hasAlert: gap > 10,
    favors: boysAgg.masteryRate >= girlsAgg.masteryRate ? 'Boys' : 'Girls',
  };
}

export function computeMaxGenderGap(
  clusters: ClusterNode[],
  year: YearFilter,
  grade: GradeFilter
): number {
  let maxGap = 0;
  for (const cluster of clusters) {
    const boys = aggregateMetrics(filterRecords([cluster], year, grade, 'Boys'));
    const girls = aggregateMetrics(filterRecords([cluster], year, grade, 'Girls'));
    const gap = Math.abs(boys.masteryRate - girls.masteryRate);
    if (gap > maxGap) maxGap = gap;
  }
  return round1(maxGap);
}

export function computePriorityClustersCount(
  clusters: ClusterNode[],
  year: YearFilter,
  grade: GradeFilter,
  gender: GenderFilter
): number {
  return clusters.filter((cluster) => {
    const agg = aggregateMetrics(filterRecords([cluster], year, grade, gender));
    const genderSummary = computeGenderSummary([cluster], year, grade);
    return agg.masteryRate < 55 || genderSummary.gap > 10;
  }).length;
}

export interface TrajectoryPoint {
  period: string;
  isPredicted: boolean;
  grade4Actual: number | null;
  grade5Actual: number | null;
  grade6Actual: number | null;
  grade4Pred: number | null;
  grade5Pred: number | null;
  grade6Pred: number | null;
  grade4Display: number;
  grade5Display: number;
  grade6Display: number;
}

export function computeLongitudinalTrajectory(
  clusters: ClusterNode[],
  gender: GenderFilter
): {
  points: TrajectoryPoint[];
  gradeAverages: {
    grade4: { value: number; delta: number };
    grade5: { value: number; delta: number };
    grade6: { value: number; delta: number };
  };
} {
  const years = ['2020','2021','2022','2023','2024','2025'] as const;
  const points = years.map(period => {
    const score = (grade: GradeFilter) => round1(aggregateMetrics(filterRecords(clusters,period,grade,gender)).masteryRate);
    const a=score('Grade 4'), b=score('Grade 5'), c=score('Grade 6');
    return {period, isPredicted:false, grade4Actual:a, grade5Actual:b, grade6Actual:c,
      grade4Display:a, grade5Display:b, grade6Display:c, grade4Pred:null, grade5Pred:null, grade6Pred:null};
  });
  const stat = (key:'grade4Actual'|'grade5Actual'|'grade6Actual') =>
    ({value:points[5][key], delta:round1(points[5][key]-points[4][key])});
  return {points, gradeAverages:{grade4:stat('grade4Actual'),grade5:stat('grade5Actual'),grade6:stat('grade6Actual')}};
}

function summarizeClustersAsRow(
  id: string,
  name: string,
  level: HierarchyMetricsRow['level'],
  clusters: ClusterNode[],
  year: YearFilter,
  grade: GradeFilter,
  gender: GenderFilter,
  ids: { divisionId: string; districtId?: string; blockId?: string; clusterId?: string },
  children?: HierarchyMetricsRow[]
): HierarchyMetricsRow {
  const agg = aggregateMetrics(filterRecords(clusters, year, grade, gender));
  const genderSummary = computeGenderSummary(clusters, year, grade);
  const y2 = aggregateMetrics(filterRecords(clusters, previousYear(year), grade, gender));
  const y3 = aggregateMetrics(filterRecords(clusters, year === 'all' ? '2025' : year, grade, gender));
  const highRiskCount = agg.riskCounts.highRisk + agg.riskCounts.criticalDrop;
  const schoolsCount = clusters.reduce((s, c) => s + c.schoolsCount, 0);
  const riskSeverity = round1(100 * highRiskCount / (8 * filterRecords(clusters,year,grade,gender).length));

  return {
    id,
    name,
    level,
    divisionId: ids.divisionId,
    districtId: ids.districtId,
    blockId: ids.blockId,
    clusterId: ids.clusterId,
    studentsAssessed: agg.studentsAssessed,
    masteryRate: agg.masteryRate,
    boysMastery: genderSummary.boysRate,
    girlsMastery: genderSummary.girlsRate,
    genderGap: genderSummary.gap,
    hasGenderDisparity: genderSummary.gap > 10,
    highRiskCount,
    riskSeverity,
    predictedNextYearRisk: agg.predictedNextYearRisk,
    yoyDelta: year === "2020" || year === "all" ? NaN : round1(y3.masteryRate - y2.masteryRate),
    schoolsCount,
    children,
  };
}

export function buildHierarchyTree(
  year: YearFilter,
  grade: GradeFilter,
  gender: GenderFilter,
  scoped: ClusterNode[]
): HierarchyMetricsRow[] {
  const selected = new Set(scoped.map(c => c.id));
  const tree = EDUCATION_HIERARCHY.map(div => ({
    ...div, districts: div.districts.map(dist => ({
      ...dist, blocks: dist.blocks.map(block => ({
        ...block, clusters: block.clusters.filter(c => selected.has(c.id))
      })).filter(b => b.clusters.length)
    })).filter(d => d.blocks.length)
  })).filter(d => d.districts.length);
  return tree.map((div) => {
    const distRows = div.districts.map((dist) => {
      const blkRows = dist.blocks.map((blk) => {
        const clsRows = blk.clusters.map((cls) =>
          summarizeClustersAsRow(
            cls.id,
            cls.name,
            'cluster',
            [cls],
            year,
            grade,
            gender,
            {
              divisionId: div.id,
              districtId: dist.id,
              blockId: blk.id,
              clusterId: cls.id,
            }
          )
        );
        return summarizeClustersAsRow(
          blk.id,
          blk.name,
          'block',
          blk.clusters,
          year,
          grade,
          gender,
          { divisionId: div.id, districtId: dist.id, blockId: blk.id },
          clsRows
        );
      });
      const distClusters = dist.blocks.flatMap((b) => b.clusters);
      return summarizeClustersAsRow(
        dist.id,
        dist.name,
        'district',
        distClusters,
        year,
        grade,
        gender,
        { divisionId: div.id, districtId: dist.id },
        blkRows
      );
    });
    const divClusters = div.districts.flatMap((d) => d.blocks.flatMap((b) => b.clusters));
    return summarizeClustersAsRow(
      div.id,
      div.name,
      'division',
      divClusters,
      year,
      grade,
      gender,
      { divisionId: div.id },
      distRows
    );
  });
}

export function getRegionBreadcrumbNames(region: RegionSelection) {
  const div = EDUCATION_HIERARCHY.find((d) => d.id === region.divisionId);
  const dist = div?.districts.find((d) => d.id === region.districtId);
  const blk = dist?.blocks.find((b) => b.id === region.blockId);
  const cls = blk?.clusters.find((c) => c.id === region.clusterId);
  return {
    divisionName: div?.name ?? 'All Divisions',
    districtName: dist?.name ?? 'All Districts',
    blockName: blk?.name ?? 'All Mandals',
    clusterName: cls?.name ?? 'All Clusters',
  };
}
