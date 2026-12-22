import type { CompetencyScores } from '../../types/education';

interface CompetencyPerformanceCardProps {
  competencies: CompetencyScores;
}

interface BarRow {
  label: string;
  value: number;
  barClass: string;
  segClass: string;
  textColor: string;
  note: string;
}

export function CompetencyPerformanceCard({
  competencies,
}: CompetencyPerformanceCardProps) {
  const palette = ['bg-[#10B981]', 'bg-[#FACC15]', 'bg-[#F97316]', 'bg-hatch-purple', 'bg-[#38BDF8]'];
  const rows: BarRow[] = Object.entries(competencies).map(([label,value], i) => ({
    label,value, barClass:palette[i%5], segClass:palette[i%5],
    textColor: [1,4].includes(i%5) ? 'text-[#111827]' : 'text-white',
    note: value < 55 ? 'Below 55%' : 'At least 55%'
  }));

  return (
    <section
      id="competencies-section"
      className="bento-card bento-card-hover flex h-full flex-col p-5"
    >
      <div className="mb-5 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
            Competency Performance
          </h2>
          <p className="text-[12px] text-[#6B7280]">
            Average group score by skill
          </p>
        </div>
        <span className="rounded-full border border-[#EAECEF] bg-[#FAFAFB] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]">
          8 Skills
        </span>
      </div>

      {/* Reference 2 segmented horizontal rounded bars */}
      <div className="flex flex-1 flex-col justify-center space-y-2">
        {rows.map((row) => {
          const clamped = Math.max(22, Math.min(100, row.value));
          // Two small pill segments on the left + main pill bar matching Reference 2
          const mainWidth = Math.max(12, clamped - 13);

          return (
            <div
              key={row.label}
              className="group grid grid-cols-[118px_1fr] items-center gap-3 sm:grid-cols-[132px_1fr]"
            >
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-[#374151] group-hover:text-[#111827]">
                  {row.label}
                </div>
                <div className="text-[10.5px] text-[#9CA3AF]">{row.note}</div>
              </div>

              <div className="relative flex h-9 w-full items-center gap-1 rounded-xl bg-[#F5F6F8] p-1">
                {/* Small pill segment 1 */}
                <div
                  className={`h-full w-3.5 shrink-0 rounded-md transition-transform duration-200 group-hover:scale-y-105 ${row.segClass}`}
                />
                {/* Small pill segment 2 */}
                <div
                  className={`h-full w-5 shrink-0 rounded-md transition-transform duration-200 group-hover:scale-y-105 ${row.segClass}`}
                />
                {/* Main wide pill with value label inside */}
                <div
                  className={`flex h-full items-center justify-end rounded-lg px-2.5 transition-all duration-500 ${row.barClass}`}
                  style={{ width: `${mainWidth}%` }}
                >
                  <span
                    className={`tabular-nums text-[12px] font-bold tracking-tight ${row.textColor}`}
                  >
                    {row.value.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
