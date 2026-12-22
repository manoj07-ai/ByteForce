import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronRight,
  Layers,
  MapPin,
  School,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { HierarchyMetricsRow, RegionSelection } from '../types/education';

interface RegionalDiagnosticsPageProps {
  tree: HierarchyMetricsRow[];
  allYears: boolean;
  region: RegionSelection;
  onSelectRegion: (next: RegionSelection) => void;
}

interface ScatterPoint {
  id: string;
  name: string;
  studentsAffected: number;
  riskSeverity: number;
  masteryRate: number;
  genderGap: number;
  hasGenderDisparity: boolean;
  divisionId: string;
  districtId: string;
  blockId: string;
}

function PriorityTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: ScatterPoint }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  return (
    <div className="min-w-[195px] rounded-xl border border-[#EAECEF] bg-white p-3 shadow-xl">
      <div className="text-[12.5px] font-semibold text-[#111827]">{pt.name}</div>
      <div className="mt-2 space-y-1 text-[11.5px]">
        <div className="flex justify-between gap-4">
          <span className="text-[#6B7280]">Groups below 55%</span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {pt.studentsAffected.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#6B7280]">Share below 55%</span>
          <span className="tabular-nums font-semibold text-[#EF4444]">
            {pt.riskSeverity.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#6B7280]">Mean score</span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {pt.masteryRate.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#6B7280]">Gender Gap</span>
          <span
            className={`tabular-nums font-semibold ${
              pt.hasGenderDisparity ? 'text-[#EF4444]' : 'text-[#10B981]'
            }`}
          >
            {pt.genderGap.toFixed(1)} pts
          </span>
        </div>
      </div>
    </div>
  );
}

const LEVEL_ICON = {
  division: Building2,
  district: Layers,
  block: MapPin,
  cluster: School,
};

export function RegionalDiagnosticsPage({
  tree, allYears,
  region,
  onSelectRegion,
}: RegionalDiagnosticsPageProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    ...Object.fromEntries(tree.map(row => [row.id, true]))
  });

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    const walk = (nodes: HierarchyMetricsRow[]) => {
      nodes.forEach((n) => {
        if (n.children && n.children.length > 0) {
          next[n.id] = true;
          walk(n.children);
        }
      });
    };
    walk(tree);
    setExpanded(next);
  };

  const collapseAll = () => setExpanded({});

  const scatterPoints = useMemo<ScatterPoint[]>(() => {
    const pts: ScatterPoint[] = [];
    tree.forEach((div) => {
      if (region.divisionId !== 'all' && div.id !== region.divisionId) return;
      div.children?.forEach((dist) => {
        if (region.districtId !== 'all' && dist.id !== region.districtId) return;
        dist.children?.forEach((blk) => {
          if (region.blockId !== 'all' && blk.id !== region.blockId) return;
          blk.children?.forEach((cls) => {
            if (region.clusterId !== 'all' && cls.id !== region.clusterId) return;
            pts.push({
              id: cls.id,
              name: cls.name,
              studentsAffected: cls.highRiskCount,
              riskSeverity: cls.riskSeverity,
              masteryRate: cls.masteryRate,
              genderGap: cls.genderGap,
              hasGenderDisparity: cls.hasGenderDisparity,
              divisionId: cls.divisionId,
              districtId: cls.districtId ?? '',
              blockId: cls.blockId ?? '',
            });
          });
        });
      });
    });
    return pts;
  }, [tree, region]);

  const disparityCount = scatterPoints.filter((p) => p.hasGenderDisparity).length;

  const renderRows = (nodes: HierarchyMetricsRow[], depth = 0): React.ReactNode[] => {
    const rows: React.ReactNode[] = [];
    nodes.forEach((node) => {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const isExpanded = Boolean(expanded[node.id]);
      const Icon = LEVEL_ICON[node.level];
      const isSelected =
        (node.level === 'division' && region.divisionId === node.id && region.districtId === 'all') ||
        (node.level === 'district' && region.districtId === node.id && region.blockId === 'all') ||
        (node.level === 'block' && region.blockId === node.id && region.clusterId === 'all') ||
        (node.level === 'cluster' && region.clusterId === node.id);

      rows.push(
        <tr
          key={node.id}
          className={`group border-b border-[#F3F4F6] text-[12.5px] transition-colors ${
            isSelected ? 'bg-[#FFF3EB]/60' : 'hover:bg-[#FAFAFB]'
          }`}
        >
          <td className="py-2.5 pl-3 pr-2">
            <div
              className="flex items-center gap-1.5"
              style={{ paddingLeft: depth * 18 }}
            >
              {hasChildren ? (
                <button
                  onClick={() => toggleExpand(node.id)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#EAECEF] hover:text-[#111827]"
                  aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <span className="h-5 w-5 shrink-0" />
              )}
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  node.level === 'division'
                    ? 'text-[#111827]'
                    : node.level === 'district'
                    ? 'text-[#8B5CF6]'
                    : node.level === 'block'
                    ? 'text-[#38BDF8]'
                    : 'text-[#F97316]'
                }`}
              />
              <button
                onClick={() =>
                  onSelectRegion({
                    divisionId: node.divisionId,
                    districtId: node.districtId ?? 'all',
                    blockId: node.blockId ?? 'all',
                    clusterId: node.clusterId ?? 'all',
                  })
                }
                className={`truncate text-left hover:underline ${
                  node.level === 'division'
                    ? 'font-bold text-[#111827]'
                    : node.level === 'district'
                    ? 'font-semibold text-[#1F2937]'
                    : 'font-medium text-[#374151]'
                }`}
              >
                {node.name}
              </button>
              {node.level === 'cluster' && node.hasGenderDisparity && (
                <span className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[10px] font-semibold text-[#EF4444]">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  Gender Disparity Flag
                </span>
              )}
            </div>
          </td>
          <td className="tabular-nums px-2 py-2.5 text-right font-medium text-[#374151]">
            {node.studentsAssessed.toLocaleString()}
          </td>
          <td className="px-2 py-2.5 text-right">
            <div className="inline-flex items-center gap-2">
              <span className="tabular-nums font-semibold text-[#111827]">
                {node.masteryRate.toFixed(1)}%
              </span>
              {Number.isFinite(node.yoyDelta) && <span
                className={`tabular-nums inline-flex items-center text-[10.5px] font-semibold ${
                  node.yoyDelta >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {node.yoyDelta >= 0 ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {Math.abs(node.yoyDelta).toFixed(1)} pts
              </span>}
            </div>
          </td>
          <td className="tabular-nums hidden px-2 py-2.5 text-right text-[#4B5563] sm:table-cell">
            {node.boysMastery.toFixed(1)}% / {node.girlsMastery.toFixed(1)}%
          </td>
          <td className="tabular-nums px-2 py-2.5 text-right">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                node.genderGap > 10
                  ? 'bg-[#FEF2F2] text-[#EF4444]'
                  : node.genderGap > 7
                  ? 'bg-[#FEFCE8] text-[#A16207]'
                  : 'bg-[#ECFDF5] text-[#059669]'
              }`}
            >
              {node.genderGap.toFixed(1)} pts
            </span>
          </td>
          <td className="tabular-nums px-3 py-2.5 text-right font-semibold text-[#EF4444]">
            {node.highRiskCount.toLocaleString()}
          </td>
        </tr>
      );

      if (hasChildren && isExpanded && node.children) {
        rows.push(...renderRows(node.children, depth + 1));
      }
    });
    return rows;
  };

  return (
    <div className="animate-fade-in grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Hierarchy Tree / Drill-Down Table */}
      <section className="bento-card flex flex-col overflow-hidden xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAECEF] px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
              Administrative Hierarchy Drill-Down
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              Click arrows to expand Division → District → Mandal → Cluster ·{' '}
              <span className="font-semibold text-[#EF4444]">
                {disparityCount} clusters flagged
              </span>{' '}
              for gender gap &gt; 10 pts
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={expandAll}
              className="rounded-lg border border-[#EAECEF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Expand all
            </button>
            <button
              onClick={collapseAll}
              className="rounded-lg border border-[#EAECEF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA]"
            >
              Collapse
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse">
            <thead>
              <tr className="border-b border-[#EAECEF] bg-[#FAFAFB] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                <th className="py-2.5 pl-4 pr-2 text-left">Region Hierarchy</th>
                <th className="px-2 py-2.5 text-right">{allYears ? 'Student-years' : 'Students'}</th>
                <th className="px-2 py-2.5 text-right">Mean score</th>
                <th className="hidden px-2 py-2.5 text-right sm:table-cell">
                  Boys / Girls
                </th>
                <th className="px-2 py-2.5 text-right">Gap</th>
                <th className="px-3 py-2.5 text-right">Groups below 55%</th>
              </tr>
            </thead>
            <tbody>{renderRows(tree)}</tbody>
          </table>
        </div>
      </section>

      {/* Priority Matrix Scatter Plot */}
      <section className="bento-card bento-card-hover flex flex-col p-5 xl:col-span-5">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
              Cluster Priority Matrix
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              Groups below 55% by cluster
            </p>
          </div>
          <span className="rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#EF4444]">
            Top-Right = Urgent
          </span>
        </div>

        <div className="h-[340px] w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 16, bottom: 16, left: -8 }}>
              <CartesianGrid stroke="#F1F3F5" />
              <XAxis
                type="number"
                dataKey="studentsAffected"
                name="Groups below 55%"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#6B7280' }}
                label={{
                  value: 'Groups below 55% →',
                  position: 'insideBottom',
                  offset: -8,
                  style: { fontSize: 11, fill: '#9CA3AF', fontWeight: 500 },
                }}
              />
              <YAxis
                type="number"
                dataKey="riskSeverity"
                name="Share below 55%"
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#6B7280' }}
                label={{
                  value: 'Share below 55%',
                  angle: -90,
                  position: 'insideLeft',
                  offset: 16,
                  style: { fontSize: 11, fill: '#9CA3AF', fontWeight: 500 },
                }}
              />
              <ZAxis type="number" dataKey="genderGap" range={[90, 320]} />
              <ReferenceLine y={45} stroke="#CBD5E1" strokeDasharray="4 4" />
              <Tooltip content={<PriorityTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter
                data={scatterPoints}
                onClick={(pt) => {
                  const data = pt?.payload as ScatterPoint | undefined;
                  if (data) {
                    onSelectRegion({
                      divisionId: data.divisionId,
                      districtId: data.districtId,
                      blockId: data.blockId,
                      clusterId: data.id,
                    });
                  }
                }}
                className="cursor-pointer"
              >
                {scatterPoints.map((entry) => (
                  <Cell
                    key={entry.id}
                    fill={
                      entry.hasGenderDisparity
                        ? '#EF4444'
                        : entry.riskSeverity >= 45
                        ? '#F97316'
                        : '#10B981'
                    }
                    fillOpacity={0.88}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#F1F3F5] pt-3 text-[11.5px] text-[#6B7280]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
            Gender Disparity (&gt;10 pts)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F97316]" />
            At least 45% below cutoff
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Under 45% below cutoff
          </span>
        </div>
      </section>
    </div>
  );
}
