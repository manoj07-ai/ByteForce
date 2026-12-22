import { ArrowDownRight, ArrowUpRight, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TrajectoryPoint } from '../../utils/analytics';

interface LongitudinalTrajectoryCardProps {
  points: TrajectoryPoint[];
  gradeAverages: {
    grade4: { value: number; delta: number };
    grade5: { value: number; delta: number };
    grade6: { value: number; delta: number };
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { payload: TrajectoryPoint }[];
  label?: string;
}

function TrajectoryTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div className="min-w-[190px] rounded-xl border border-[#EAECEF] bg-white p-3 shadow-[0_12px_28px_-8px_rgba(17,24,39,0.14)]">
      <div className="mb-2 flex items-center justify-between border-b border-[#F3F4F6] pb-1.5">
        <span className="text-[12px] font-semibold text-[#111827]">{label}</span>
        {pt.isPredicted && (
          <span className="rounded-full bg-[#F5F3FF] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#7C3AED]">
            Forecast
          </span>
        )}
      </div>
      <div className="space-y-1.5 text-[12px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#4B5563]">
            <span className="h-2 w-2 rounded-full bg-[#F97316]" />
            Grade 4 Score
          </span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {pt.grade4Display}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#4B5563]">
            <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
            Grade 5 Score
          </span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {pt.grade5Display}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#4B5563]">
            <span className="h-2 w-2 rounded-full bg-[#64748B]" />
            Grade 6 Score
          </span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {pt.grade6Display}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function LongitudinalTrajectoryCard({
  points,
  gradeAverages,
}: LongitudinalTrajectoryCardProps) {
  const miniStats = [
    {
      label: 'Grade 4 Avg',
      color: 'bg-[#F97316]',
      value: gradeAverages.grade4.value,
      delta: gradeAverages.grade4.delta,
    },
    {
      label: 'Grade 5 Avg',
      color: 'bg-[#8B5CF6]',
      value: gradeAverages.grade5.value,
      delta: gradeAverages.grade5.delta,
    },
    {
      label: 'Grade 6 Avg',
      color: 'bg-[#64748B]',
      value: gradeAverages.grade6.value,
      delta: gradeAverages.grade6.delta,
    },
  ];

  return (
    <section className="bento-card bento-card-hover flex h-full flex-col p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
            Longitudinal Learning Trajectory
          </h2>
          <p className="text-[12px] text-[#6B7280]">
            All grades, 2020–2025 · Latest averages vs 2024
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#EAECEF] bg-[#FAFAFB] px-3 py-1.5 text-[11px] font-medium text-[#4B5563]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-[2px] w-4 rounded-full bg-[#111827]" />
            Actual
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0 w-4 border-t-2 border-solid border-[#8B5CF6]" />
            2020–25
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[235px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 10, right: 18, left: -12, bottom: 2 }}>
            <CartesianGrid stroke="#F1F3F5" vertical={false} />
            <XAxis
              dataKey="period"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6B7280', fontWeight: 500 }}
              dy={8}
            />
            <YAxis
              domain={[0, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11.5, fill: '#9CA3AF' }}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              content={<TrajectoryTooltip />}
              cursor={{ stroke: '#E5E7EB', strokeWidth: 1, strokeDasharray: '4 4' }}
            />

            {/* Solid Actual Lines */}
            <Line
              type="monotone"
              dataKey="grade4Actual"
              stroke="#F97316"
              strokeWidth={2.6}
              dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#F97316', strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: '#F97316', stroke: '#FFFFFF', strokeWidth: 2 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="grade5Actual"
              stroke="#8B5CF6"
              strokeWidth={2.2}
              dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#8B5CF6', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#8B5CF6', stroke: '#FFFFFF', strokeWidth: 2 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="grade6Actual"
              stroke="#64748B"
              strokeWidth={2}
              dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#64748B', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#64748B', stroke: '#FFFFFF', strokeWidth: 2 }}
              connectNulls={false}
            />

          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom 3 mini KPI callouts matching Reference 1 */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#F1F3F5] pt-4">
        {miniStats.map((stat, idx) => {
          const positive = stat.delta >= 0;
          return (
            <div
              key={stat.label}
              className={`flex flex-col ${
                idx > 0 ? 'border-l border-[#EAECEF] pl-4' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280]">
                  <span className={`h-2 w-2 rounded-full ${stat.color}`} />
                  {stat.label}
                </span>
                <span
                  className={`tabular-nums inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                    positive ? 'text-[#10B981]' : 'text-[#EF4444]'
                  }`}
                >
                  {Math.abs(stat.delta).toFixed(1)} pt
                  {positive ? (
                    <ArrowUpRight className="h-3 w-3" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3" />
                  )}
                </span>
              </div>
              <div className="tabular-nums mt-1 flex items-center gap-1.5 text-[20px] font-bold tracking-tight text-[#111827]">
                {stat.value.toFixed(1)}%
                {idx === 0 && (
                  <TrendingUp className="h-3.5 w-3.5 text-[#10B981]/80" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
