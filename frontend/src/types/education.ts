export type YearFilter = '2020' | '2021' | '2022' | '2023' | '2024' | '2025' | 'all';
export type GradeFilter = 'All' | 'Grade 4' | 'Grade 5' | 'Grade 6';
export type GenderFilter = 'All' | 'Boys' | 'Girls';
export type TabId = 'overview' | 'regional' | 'watchlist' | 'interventions' | 'forecast';
export type UserRole = 'Divisional Office' | 'Block Officer' | 'Teacher';
export type RiskTier = 'Caught' | 'False alarm' | 'Missed' | 'Clear';
export type Reviews = Record<string, { activity: string; status: 'Pending' | 'Approved' | 'Skipped' }>;

export interface RegionSelection {
  divisionId: string | 'all';
  districtId: string | 'all';
  blockId: string | 'all';
  clusterId: string | 'all';
}

export type CompetencyScores = Record<string, number>;

export interface RiskCounts {
  onTrack: number;
  watchlist: number;
  highRisk: number;
  criticalDrop: number;
  noData: number;
}

export interface GradeGenderRecord {
  year: '2020' | '2021' | '2022' | '2023' | '2024' | '2025';

  grade: 'Grade 4' | 'Grade 5' | 'Grade 6';
  gender: 'Boys' | 'Girls';
  studentsAssessed: number;
  predictedNextYearRisk: number | null;
  competencies: CompetencyScores;
  riskCounts: RiskCounts;
}

export interface ClusterNode {
  id: string;
  name: string;
  code: string;
  blockId: string;
  districtId: string;
  divisionId: string;
  schoolsCount: number;
  schools: string[];
  records: GradeGenderRecord[];
}

export interface BlockNode {
  id: string;
  name: string;
  districtId: string;
  divisionId: string;
  clusters: ClusterNode[];
}

export interface DistrictNode {
  id: string;
  name: string;
  divisionId: string;
  blocks: BlockNode[];
}

export interface DivisionNode {
  id: string;
  name: string;
  districts: DistrictNode[];
}

export interface WatchlistEntry {
  id: string;
  entityType: 'Group';
  label: string;
  divisionId: string;
  districtId: string;
  blockId: string;
  clusterId: string;
  blockName: string;
  clusterName: string;
  grade: 'Grade 4' | 'Grade 5' | 'Grade 6';
  gender: 'Boys' | 'Girls';
  riskScore: number;
  tier: RiskTier;
  year: '2020' | '2021' | '2022' | '2023' | '2024' | '2025';
  shapReason: string;
  shapDrivers: { factor: string; impact: number }[];
  warning: boolean;
  recommendedAction: string;
  firstCheck: string;
  followUp: string;
  previous: number;
  current: number;
  validScores: number;
  score: number;
  reference: number;
}

export interface HierarchyMetricsRow {
  id: string;
  name: string;
  level: 'division' | 'district' | 'block' | 'cluster';
  divisionId: string;
  districtId?: string;
  blockId?: string;
  clusterId?: string;
  studentsAssessed: number;
  masteryRate: number;
  boysMastery: number;
  girlsMastery: number;
  genderGap: number;
  hasGenderDisparity: boolean;
  highRiskCount: number;
  riskSeverity: number;
  predictedNextYearRisk: number;
  yoyDelta: number;
  schoolsCount: number;
  children?: HierarchyMetricsRow[];
}
