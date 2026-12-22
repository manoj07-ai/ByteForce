import { AlertTriangle } from 'lucide-react';

interface GenderPerformanceCardProps {
  totalAssessed: number;
  boysRate: number;
  girlsRate: number;
  gap: number;
  hasAlert: boolean;
  favors: string;
}

export function GenderPerformanceCard({
  totalAssessed,
  boysRate,
  girlsRate,
  gap,
  hasAlert,
  favors,
}: GenderPerformanceCardProps) {
  const columns = [
    {
      label: 'Boys',
      value: `${boysRate.toFixed(1)}%`,
      barWidth: Math.min(100, Math.max(12, boysRate)),
      barColor: 'bg-[#F97316]',
      delta: 'Boys',
      positive: true,
    },
    {
      label: 'Girls',
      value: `${girlsRate.toFixed(1)}%`,
      barWidth: Math.min(100, Math.max(12, girlsRate)),
      barColor: 'bg-[#8B5CF6]',
      delta: 'Girls',
      positive: !hasAlert,
    },
    {
      label: 'Gap',
      value: `${gap.toFixed(1)} pt`,
      barWidth: Math.min(100, Math.max(14, gap * 4.2)),
      barColor: hasAlert ? 'bg-[#EF4444]' : 'bg-[#CBD5E1]',
      delta: hasAlert ? 'High' : 'Low',
      positive: !hasAlert,
      isGap: true,
    },
  ];

  return (
    <section className="bento-card bento-card-hover flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
              Performance by Gender
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              Average scores for both genders
            </p>
          </div>
          {hasAlert && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[10.5px] font-semibold text-[#EF4444]">
              <AlertTriangle className="h-3 w-3" />
              &gt;10% Gap
            </span>
          )}
        </div>

        {/* Total assessed students header matching Reference 1 */}
        <div className="mt-5 flex items-baseline justify-between border-b border-[#F1F3F5] pb-4">
          <div>
            <div className="text-[11.5px] font-medium text-[#6B7280]">
              Students · both genders (per year summed)
            </div>
            <div className="tabular-nums mt-1 text-[30px] font-bold leading-none tracking-tight text-[#111827]">
              {totalAssessed.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="mt-0.5 text-[10.5px] text-[#9CA3AF]">
              Favors {favors}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Proportional Columns with crisp bottom progress bars matching Reference 1 */}
      <div className="mt-5 grid grid-cols-3 gap-0">
        {columns.map((col, idx) => (
          <div
            key={col.label}
            className={`flex flex-col justify-between ${
              idx > 0 ? 'border-l border-dashed border-[#E5E7EB] pl-3' : 'pr-2'
            } ${idx === 1 ? 'pr-2' : ''}`}
          >
            <div>
              <div className="text-[12px] font-medium text-[#6B7280]">
                {col.label}
              </div>
              <div className="tabular-nums mt-1 text-[21px] font-bold tracking-tight text-[#111827]">
                {col.value}
              </div>
            </div>

            <div className="mt-10">
              <div className="mb-2 flex items-center gap-0.5">
                {col.isGap ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      hasAlert
                        ? 'bg-[#FEF2F2] text-[#EF4444]'
                        : 'bg-[#F3F4F6] text-[#6B7280]'
                    }`}
                  >
                    {col.delta}
                  </span>
                ) : (
                  <span
                    className={`tabular-nums inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                      col.positive ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {col.delta}
                  </span>
                )}
              </div>

              {/* Crisp bottom pill bar */}
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${col.barColor}`}
                  style={{ width: `${col.barWidth}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
