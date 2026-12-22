import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Reviews, WatchlistEntry } from '../types/education';

interface InterventionsPageProps {
  cards: WatchlistEntry[];
  reviews: Reviews;
  onReview: (reviews: Reviews) => void;
  comparisonData: {
    grade: string;
    baseline: number;
    post: number;
    lift: number;
  }[];
  scopeTitle: string;
}

function ComparisonTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { payload: { baseline: number; post: number; lift: number } }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="min-w-[180px] rounded-xl border border-[#EAECEF] bg-white p-3 shadow-xl">
      <div className="mb-1.5 text-[12px] font-semibold text-[#111827]">{label}</div>
      <div className="space-y-1 text-[12px]">
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#6B7280]">
            <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
            2024
          </span>
          <span className="tabular-nums font-semibold text-[#111827]">
            {row.baseline.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#6B7280]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            2025
          </span>
          <span className="tabular-nums font-semibold text-[#10B981]">
            {row.post.toFixed(1)}%
          </span>
        </div>
        <div className="border-t border-[#F1F3F5] pt-1 text-right">
          <span className="tabular-nums text-[11px] font-bold text-[#8B5CF6]">
            {row.lift.toFixed(1)} points
          </span>
        </div>
      </div>
    </div>
  );
}

export function InterventionsPage({
  cards, reviews, onReview,
  comparisonData,
  scopeTitle,
}: InterventionsPageProps) {
  const [limit, setLimit] = useState(6);
  const avgLift =
    comparisonData.reduce((sum, d) => sum + d.lift, 0) /
    Math.max(1, comparisonData.length);

  return (
    <div className="animate-fade-in grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Recommended Intervention Cards */}
      <section className="space-y-4 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[#111827]">
              Teacher practice plans
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3EB] px-2 py-0.5 text-[10.5px] font-semibold text-[#F97316]">
                <Sparkles className="h-3 w-3" />
                2025
              </span>
            </h2>
            <p className="text-[12px] text-[#6B7280]">
              {cards.length} suggested plans for <span className="font-medium text-[#111827]">{scopeTitle}</span>. Reviews last until refresh. Export them from the watchlist.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {cards.slice(0,limit).map((card,index) => {
            const {status, activity} = reviews[card.id] ?? {status:'Pending', activity:card.recommendedAction};
            const launched = status === 'Approved';
            const update = (status: Reviews[string]['status'], text = activity) =>
              onReview({...reviews,[card.id]:{status, activity:text}});
            return (
              <article
                key={card.id}
                className="bento-card bento-card-hover flex flex-col justify-between overflow-hidden"
              >
                <div>
                  {/* Vibrant top accent strip matching Reference 2 */}
                  <div className={`h-1.5 w-full ${['bg-[#F97316]', 'bg-hatch-purple','bg-[#38BDF8]'][index%3]}`} />
                  <div className="p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10.5px] font-semibold text-[#4B5563]">
                        {card.label}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold bg-orange-50 text-orange-700`}
                      >
                        {status}
                      </span>
                    </div>

                    <h3 className="text-[14.5px] font-bold tracking-tight text-[#111827]">
                      {card.clusterName} / {card.grade} / {card.gender}
                    </h3>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#6B7280]">
                      {card.firstCheck}
                    </p>

                    <div className="mt-3.5 space-y-1.5 border-t border-[#F3F4F6] pt-3 text-[11.5px] text-[#4B5563]">
                      <div className="flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-[#9CA3AF]" />
                        <span className="truncate"><textarea aria-label={'Practice for '+card.id} rows={4} className="w-full resize-y rounded border border-gray-200 p-1 text-xs" value={activity} onChange={e => update('Pending', e.target.value)} /></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#9CA3AF]" />
                        <span>{card.followUp}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#9CA3AF]" />
                        <span className="tabular-nums font-medium text-[#111827]">
                          {card.validScores.toLocaleString()}
                        </span>{' '}
                        observed scores in 2024
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#F3F4F6] bg-[#FAFAFB] px-4 py-2.5">
                  <span className="tabular-nums inline-flex items-center gap-0.5 text-[12px] font-bold text-[#10B981]">
                    {card.riskScore}% risk
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>

                  <button className="text-xs" onClick={() => update(status === 'Skipped' ? 'Pending' : 'Skipped')}>{status === 'Skipped' ? 'Restore' : 'Skip'}</button>
                  <button disabled={!activity.trim()} onClick={() => update(launched ? 'Pending' : 'Approved')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
                      launched
                        ? 'bg-[#ECFDF5] text-[#059669]'
                        : 'bg-[#111827] text-white hover:bg-[#1F2937]'
                    }`}
                  >
                    {launched ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approved
                      </>
                    ) : (
                      'Approve'
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      {cards.length > limit && <button className="mt-3 text-sm underline" onClick={() => setLimit(limit+6)}>Show more plans</button>}
      </section>

      {/* Before vs After Intervention Rounded Vertical Bar Chart */}
      <section className="bento-card bento-card-hover flex flex-col justify-between p-5 xl:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                Observed scores by grade
              </h2>
              <p className="text-[12px] text-[#6B7280]">
                Grey shows 2024 and purple shows 2025 for all selected groups. Changes do not measure the effect of practice.
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11.5px] font-bold text-[#059669]">
              {avgLift.toFixed(1)} points on average
            </span>
          </div>

          <div className="mt-5 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                barGap={10}
                margin={{ top: 24, right: 8, left: -16, bottom: 4 }}
              >
                <defs>
                  <pattern
                    id="purpleStripe"
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <rect width="8" height="8" fill="#8B5CF6" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="3.5"
                    />
                  </pattern>
                </defs>
                <CartesianGrid stroke="#F1F3F5" vertical={false} />
                <XAxis
                  dataKey="grade"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#374151', fontWeight: 600 }}
                  dy={8}
                />
                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11.5, fill: '#9CA3AF' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip content={<ComparisonTooltip />} cursor={{ fill: '#F7F8FA' }} />
                <Bar
                  dataKey="baseline"
                  name="2024"
                  fill="#E2E8F0"
                  radius={[10, 10, 10, 10]}
                  maxBarSize={44}
                >
                  <LabelList
                    dataKey="baseline"
                    position="top"
                    formatter={(v) => `${Number(v).toFixed(0)}%`}
                    style={{ fontSize: 11, fontWeight: 600, fill: '#64748B' }}
                  />
                </Bar>
                <Bar
                  dataKey="post"
                  name="2025"
                  fill="url(#purpleStripe)"
                  radius={[10, 10, 10, 10]}
                  maxBarSize={44}
                >
                  <LabelList
                    dataKey="post"
                    position="top"
                    formatter={(v) => `${Number(v).toFixed(0)}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#6D28D9' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Grade lift summary pills */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-[#F1F3F5] pt-4">
          {comparisonData.map((item) => (
            <div
              key={item.grade}
              className="rounded-xl border border-[#F1F3F5] bg-[#FAFAFB] p-2.5 text-center"
            >
              <div className="text-[11px] font-medium text-[#6B7280]">
                {item.grade}
              </div>
              <div className="tabular-nums mt-0.5 text-[16px] font-bold text-[#10B981]">
                {item.lift.toFixed(1)} pts
              </div>
              <div className="tabular-nums text-[10px] text-[#9CA3AF]">
                {item.baseline.toFixed(0)}% → {item.post.toFixed(0)}%
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
