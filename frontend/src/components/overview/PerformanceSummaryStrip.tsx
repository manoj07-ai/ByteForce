import { AlertTriangle, ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface PerformanceSummaryStripProps {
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
}

export function PerformanceSummaryStrip({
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
}: PerformanceSummaryStripProps) {
  const columns = [
    {
      label: 'Mean score',
      sublabel: scopeSublabel,
      value: `${masteryRate.toFixed(1)}%`,
      delta: Number.isFinite(masteryDelta) ? Math.abs(masteryDelta).toFixed(1)+" pt" : "",
      positive: masteryDelta >= 0,
      goodWhenPositive: true,
    },
    {
      label: 'Groups below 55%',
      sublabel: 'Observed results',
      value: highRiskStudents.toLocaleString(),
      delta: Number.isFinite(highRiskDelta) ? String(Math.abs(highRiskDelta)) : "",
      positive: highRiskDelta >= 0,
      goodWhenPositive: false,
    },
    {
      label: 'Priority Clusters',
      sublabel: 'Mean <55% or gap >10 pt',
      value: `${priorityClusters}`,
      delta: Number.isFinite(priorityDelta) ? String(Math.abs(priorityDelta)) : "",
      positive: priorityDelta >= 0,
      goodWhenPositive: false,
    },
    {
      label: 'Max gender gap',
      sublabel: maxGenderGap > 10 ? 'Disparity Threshold > 10%' : 'Across clusters',
      value: `${maxGenderGap.toFixed(1)} pt`,
      isAlert: maxGenderGap > 10,
      alertText: maxGenderGap > 10 ? 'Alert' : 'Normal',
    },
    {
      label: 'Mean risk · 2025',
      sublabel: Number.isFinite(predictedNextYearRisk) ? predictedRiskDelta + ' warnings' : '2025 only',
      value: Number.isFinite(predictedNextYearRisk) ? predictedNextYearRisk.toFixed(1)+'%' : '—',
    },
  ];

  return (
    <section className="bento-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
            Performance Summary
          </h2>
          <p className="text-[12px] text-[#6B7280]">
            Group averages · Changes compare the latest selected year with the previous year
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-y-0">
        {columns.map((col, idx) => {
          const isGood =
            col.goodWhenPositive === undefined
              ? true
              : col.goodWhenPositive
              ? col.positive
              : !col.positive;

          return (
            <div
              key={col.label}
              className={`flex flex-col justify-between px-1 lg:px-5 ${
                idx === 0 ? 'lg:pl-0' : ''
              } ${idx === columns.length - 1 ? 'lg:pr-0' : ''} ${
                idx > 0 ? 'lg:border-l lg:border-[#EAECEF]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-[#111827]">
                    {col.label}
                  </div>
                  <div className="text-[11px] text-[#9CA3AF]">
                    {col.sublabel}
                  </div>
                </div>

                {col.isAlert !== undefined ? (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      col.isAlert
                        ? 'bg-[#FEF2F2] text-[#EF4444]'
                        : 'bg-[#ECFDF5] text-[#10B981]'
                    }`}
                  >
                    {col.isAlert && <AlertTriangle className="h-3 w-3" />}
                    {col.alertText}
                  </span>
                ) : (
                  col.delta && <span
                    className={`tabular-nums inline-flex shrink-0 items-center gap-0.5 text-[11.5px] font-semibold ${
                      isGood ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {col.delta}
                    {col.positive ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                  </span>
                )}
              </div>

              <div className="tabular-nums mt-3.5 text-[28px] font-bold leading-none tracking-tight text-[#111827]">
                {col.value}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
