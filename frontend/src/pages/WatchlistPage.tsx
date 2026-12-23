import { Fragment, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Download,
  Info,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Reviews, RiskTier, WatchlistEntry } from '../types/education';

interface WatchlistPageProps {
  entries: WatchlistEntry[];
  reviews: Reviews;
  onReview: (reviews: Reviews) => void;
}

type SortKey = 'riskScore' | 'id' | 'grade' | 'tier';

const TIER_BADGE: Record<RiskTier, string> = {
  Missed: 'bg-red-100 text-red-800',
  Caught: 'bg-[#FEF2F2] text-[#DC2626] ring-1 ring-[#EF4444]/15',
  'False alarm': 'bg-[#FEFCE8] text-[#A16207] ring-1 ring-[#FACC15]/30',
  Clear: 'bg-[#ECFDF5] text-[#059669] ring-1 ring-[#10B981]/20',
};

const TIER_ORDER: Record<RiskTier, number> = {
  Missed: 4,
  Caught: 3,
  'False alarm': 2,
  Clear: 1,
};

function outcomeLabel(tier: RiskTier) {
  return tier === 'Missed' ? 'No warning' : tier;
}

export function WatchlistPage({ entries, reviews, onReview }: WatchlistPageProps) {
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'All' | 'Warnings' | RiskTier>('Warnings');
  const [sortKey, setSortKey] = useState<SortKey>('riskScore');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(
    entries[0]?.id ?? null
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (tierFilter === 'Warnings' ? !e.warning : tierFilter !== 'All' && e.tier !== tierFilter) return false;
        if (!q) return true;
        return (
          e.id.toLowerCase().includes(q) ||
          e.label.toLowerCase().includes(q) ||
          e.blockName.toLowerCase().includes(q) ||
          e.clusterName.toLowerCase().includes(q) ||
          e.shapReason.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'riskScore') cmp = a.riskScore - b.riskScore;
        else if (sortKey === 'id') cmp = a.id.localeCompare(b.id);
        else if (sortKey === 'grade') cmp = a.grade.localeCompare(b.grade);
        else if (sortKey === 'tier') cmp = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [entries, search, tierFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'riskScore' || key === 'tier' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#111827]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#111827]" />
    );
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Type',
      'Name',
      'Region (Mandal > Cluster)',
      'Grade',
      'Gender',
      'Risk Score',
      '2025 mean (%)', 'Outcome',
      'Risk explanation (SHAP Reason)',
      'Recommended Action',
      'Status',
    ];
    const escape = (val: string | number) => `"${String(val).replace(/^([\s]*[=+@-])/, "'$1").replace(/"/g, '""')}"`;
    const rows = filtered.map((e) =>
      [
        e.id,
        e.entityType,
        e.label,
        `${e.blockName} > ${e.clusterName}`,
        e.grade,
        e.gender,
        `${e.riskScore}%`,
        e.score, outcomeLabel(e.tier),
        e.shapReason,
        reviews[e.id]?.activity ?? e.recommendedAction,
        reviews[e.id]?.status ?? (e.warning ? 'Pending' : 'Unflagged'),
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'synthetic-2025-early-warning-watchlist.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="animate-fade-in bento-card overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAECEF] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
              Early-Warning Watchlist
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#7C3AED]">
              <Sparkles className="h-3 w-3" />
              SHAP Explainability
            </span>
          </div>
          <p className="mt-0.5 text-[12px] text-[#6B7280]">
            Showing <span className="tabular-nums font-semibold text-[#111827]">{filtered.length}</span> groups in 2025. Caught groups scored below 55%. False alarms scored at least 55%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, cluster, reason..."
              className="h-9 w-56 rounded-xl border border-[#EAECEF] bg-[#FAFAFB] pl-8 pr-3 text-[12.5px] text-[#111827] placeholder-[#9CA3AF] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Tier pills */}
          <div className="flex items-center rounded-xl border border-[#EAECEF] bg-[#FAFAFB] p-0.5">
            {(['Warnings', 'All', 'Caught', 'False alarm', 'Clear'] as const).map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition ${
                  tierFilter === tier
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#111827] px-3.5 text-[12.5px] font-medium text-white transition hover:bg-[#1F2937]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse">
          <thead>
            <tr className="border-b border-[#EAECEF] bg-[#FAFAFB] text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
              <th className="py-3 pl-5 pr-2 text-left">
                <button
                  onClick={() => toggleSort('id')}
                  className="inline-flex items-center gap-1 hover:text-[#111827]"
                >
                  Group / Skill {renderSortIcon('id')}
                </button>
              </th>
              <th className="px-2 py-3 text-left">Region (Mandal &gt; Cluster)</th>
              <th className="px-2 py-3 text-left">
                <button
                  onClick={() => toggleSort('grade')}
                  className="inline-flex items-center gap-1 hover:text-[#111827]"
                >
                  Grade {renderSortIcon('grade')}
                </button>
              </th>
              <th className="px-2 py-3 text-left">Gender</th>
              <th className="px-2 py-3 text-right">
                <button
                  onClick={() => toggleSort('riskScore')}
                  className="inline-flex items-center gap-1 hover:text-[#111827]"
                >
                  Risk Score {renderSortIcon('riskScore')}
                </button>
              </th>
              <th className="px-2 py-3 text-center">
                <button
                  onClick={() => toggleSort('tier')}
                  className="inline-flex items-center gap-1 hover:text-[#111827]"
                >
                  Outcome {renderSortIcon('tier')}
                </button>
              </th>
              <th className="px-2 py-3 text-left">SHAP explanation</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-12 text-center text-[13px] text-[#6B7280]"
                >
                  No watchlist entries match the current filters. Try widening the region, grade, or search term.
                </td>
              </tr>
            ) : (
              filtered.map((entry) => {
                const isExpanded = expandedId === entry.id;
                const assigned = reviews[entry.id]?.status === 'Approved';

                return (
                  <Fragment key={entry.id}>
                    <tr
                      className={`border-b border-[#F3F4F6] text-[12.5px] transition-colors ${
                        isExpanded ? 'bg-[#FAFAFB]' : 'hover:bg-[#FAFAFB]/80'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              entry.warning
                                ? 'bg-[#F5F3FF] text-[#7C3AED]'
                                : 'bg-[#F3F4F6] text-[#4B5563]'
                            }`}
                          >
                            {entry.entityType}
                          </span>
                          <div>
                            <div className="tabular-nums font-semibold text-[#111827]">
                              {entry.id.split('-').slice(0,3).join('-')}
                            </div>
                            <div className="text-[11px] text-[#6B7280]">
                              {entry.label}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-2 py-3 text-[#374151]">
                        <span className="font-medium text-[#6B7280]">
                          {entry.blockName}
                        </span>
                        <span className="mx-1 text-[#9CA3AF]">&gt;</span>
                        <span className="font-medium text-[#111827]">
                          {entry.clusterName}
                        </span>
                      </td>

                      <td className="px-2 py-3 text-[#374151]">{entry.grade}</td>
                      <td className="px-2 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            entry.gender === 'Girls'
                              ? 'bg-[#F5F3FF] text-[#7C3AED]'
                              : 'bg-[#FFF3EB] text-[#EA580C]'
                          }`}
                        >
                          {entry.gender}
                        </span>
                      </td>

                      <td className="px-2 py-3 text-right">
                        <div className="inline-flex flex-col items-end">
                          <span className="tabular-nums font-bold text-[#111827]">
                            {entry.riskScore}%
                          </span>
                          <div className="mt-1 h-1.5 w-14 overflow-hidden rounded-full bg-[#F1F3F5]">
                            <div
                              className={`h-full rounded-full ${
                                entry.warning
                                  ? 'bg-[#EF4444]'
                                  : entry.tier === 'Missed'
                                  ? 'bg-[#FACC15]'
                                  : 'bg-[#10B981]'
                              }`}
                              style={{ width: `${entry.riskScore}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-2 py-3 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TIER_BADGE[entry.tier]}`}
                        >
                          {outcomeLabel(entry.tier)} ({entry.score}%)
                        </span>
                      </td>

                      <td className="max-w-[290px] px-2 py-3">
                        <button
                          onClick={() =>
                            setExpandedId((prev) =>
                              prev === entry.id ? null : entry.id
                            )
                          }
                          className="group flex items-start gap-1.5 text-left text-[12px] leading-snug text-[#374151] hover:text-[#111827]"
                        >
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                          <span className="line-clamp-2">{entry.shapReason}</span>
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {entry.warning && <button
                          onClick={() => onReview({...reviews, [entry.id]: {
                            activity: reviews[entry.id]?.activity ?? entry.recommendedAction,
                            status: assigned ? 'Pending' : 'Approved'
                          }})}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                            assigned
                              ? 'bg-[#ECFDF5] text-[#059669]'
                              : 'border border-[#EAECEF] bg-white text-[#111827] hover:border-[#111827] hover:bg-[#111827] hover:text-white'
                          }`}
                        >
                          {assigned ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approved
                            </>
                          ) : (
                            reviews[entry.id]?.status === 'Skipped' ? 'Skipped' : 'Approve'
                          )}
                        </button>}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="border-b border-[#EAECEF] bg-[#FAFAFB]">
                        <td colSpan={8} className="px-6 py-3">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">
                                SHAP changes in percentage points from {entry.reference}%
                              </span>
                              {entry.shapDrivers.map((d) => (
                                <div
                                  key={d.factor}
                                  className="flex items-center gap-2 rounded-lg border border-[#EAECEF] bg-white px-2.5 py-1 text-[11.5px]"
                                >
                                  <span className="text-[#374151]">{d.factor}</span>
                                  <span
                                    className={`tabular-nums rounded px-1.5 py-0.5 text-[10.5px] font-bold ${
                                      d.impact > 0
                                        ? 'bg-[#FEF2F2] text-[#EF4444]'
                                        : 'bg-[#ECFDF5] text-[#059669]'
                                    }`}
                                  >
                                    {d.impact > 0 ? `+${d.impact}` : d.impact}
                                  </span>
                                </div>
                              ))}
                            </div>
                            <div className="text-[11.5px] text-[#4B5563]">
                              2023 mean {entry.previous.toFixed(1)}% / 2024 mean {entry.current.toFixed(1)}%. Practice suggestion{' '}
                              <span className="font-semibold text-[#111827]">
                                {reviews[entry.id]?.activity || entry.recommendedAction || 'No plan for this group.'}
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
