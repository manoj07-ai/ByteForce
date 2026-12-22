import { useState } from 'react';
import type { RiskCounts } from '../../types/education';

interface RiskDistributionBubbleCardProps {
  riskCounts: RiskCounts;
}

interface BubbleItem {
  key: keyof RiskCounts;
  label: string;
  count: number;
  pct: number;
  color: string;
  dotColor: string;
  barColor: string;
  textColor: string;
  // Relative position & diameter inside 290x235 stage
  cx: number;
  cy: number;
  size: number;
  hatch?: boolean;
  pillPos: { top?: number; bottom?: number; left?: number; right?: number };
}

export function RiskDistributionBubbleCard({
  riskCounts,
}: RiskDistributionBubbleCardProps) {
  const [hovered, setHovered] = useState<keyof RiskCounts | null>(null);

  const total =
    riskCounts.onTrack +
    riskCounts.watchlist +
    riskCounts.highRisk +
    riskCounts.criticalDrop +
    riskCounts.noData;

  const pct = (v: number) => (total === 0 ? 0 : Math.round((v / total) * 1000) / 10);

  const bubbles: BubbleItem[] = [
    {
      key: 'onTrack',
      label: '70% or more',
      count: riskCounts.onTrack,
      pct: pct(riskCounts.onTrack),
      color: 'bg-[#10B981]',
      dotColor: 'bg-[#10B981]',
      barColor: 'bg-[#10B981]',
      textColor: 'text-white',
      cx: 172,
      cy: 86,
      size: 108,
      pillPos: { top: 14, right: 8 },
    },
    {
      key: 'watchlist',
      label: '55 to <70%',
      count: riskCounts.watchlist,
      pct: pct(riskCounts.watchlist),
      color: 'bg-[#FACC15]',
      dotColor: 'bg-[#FACC15]',
      barColor: 'bg-[#FACC15]',
      textColor: 'text-[#111827]',
      cx: 96,
      cy: 102,
      size: 100,
      pillPos: { top: 20, left: 10 },
    },
    {
      key: 'highRisk',
      label: '40 to <55%',
      count: riskCounts.highRisk,
      pct: pct(riskCounts.highRisk),
      color: 'bg-[#EF4444]',
      dotColor: 'bg-[#EF4444]',
      barColor: 'bg-[#EF4444]',
      textColor: 'text-white',
      cx: 74,
      cy: 172,
      size: 82,
      pillPos: { bottom: 64, left: -2 },
    },
    {
      key: 'criticalDrop',
      label: 'Below 40%',
      count: riskCounts.criticalDrop,
      pct: pct(riskCounts.criticalDrop),
      color: 'bg-hatch-purple',
      dotColor: 'bg-[#8B5CF6]',
      barColor: 'bg-hatch-purple',
      textColor: 'text-white',
      cx: 142,
      cy: 186,
      size: 64,
      hatch: true,
      pillPos: { bottom: 4, left: 96 },
    },
    {
      key: 'noData',
      label: 'No Data',
      count: riskCounts.noData,
      pct: pct(riskCounts.noData),
      color: 'bg-[#38BDF8]',
      dotColor: 'bg-[#38BDF8]',
      barColor: 'bg-[#38BDF8]',
      textColor: 'text-[#0C4A6E]',
      cx: 196,
      cy: 158,
      size: 56,
      pillPos: { bottom: 38, right: 6 },
    },
  ];

  return (
    <section className="bento-card bento-card-hover flex h-full flex-col p-5">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
            Group Score Distribution
          </h2>
          <p className="text-[12px] text-[#6B7280]">
            One mark per group per selected year
          </p>
        </div>
        <span className="tabular-nums rounded-full border border-[#EAECEF] bg-[#FAFAFB] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]">
          {total.toLocaleString()} total
        </span>
      </div>

      <div className="grid flex-1 grid-cols-1 items-center gap-4 lg:grid-cols-[270px_1fr]">
        {/* Bubble Stage matching Reference 2 */}
        <div className="relative mx-auto h-[235px] w-[268px]">
          {bubbles.map((b) => {
            const isActive = hovered === b.key;
            const dimmed = hovered !== null && !isActive;

            return (
              <button
                key={b.key}
                type="button"
                onMouseEnter={() => setHovered(b.key)}
                onMouseLeave={() => setHovered(null)}
                className={`absolute flex flex-col items-center justify-center rounded-full border-2 border-white shadow-[0_8px_20px_-6px_rgba(17,24,39,0.22)] transition-all duration-200 focus:outline-none ${b.color} ${
                  isActive ? 'z-30 scale-105' : 'z-10'
                } ${dimmed ? 'opacity-50' : 'opacity-100'}`}
                style={{
                  width: b.size,
                  height: b.size,
                  left: b.cx - b.size / 2,
                  top: b.cy - b.size / 2,
                }}
              >
                <span
                  className={`tabular-nums font-bold leading-none tracking-tight ${b.textColor} ${
                    b.size >= 96 ? 'text-[17px]' : b.size >= 76 ? 'text-[14px]' : 'text-[12.5px]'
                  }`}
                >
                  {b.count.toLocaleString()}
                </span>
                <span
                  className={`tabular-nums mt-0.5 text-[10px] font-medium opacity-85 ${b.textColor}`}
                >
                  {b.pct}%
                </span>
              </button>
            );
          })}

          {/* Floating crisp label pills around bubbles */}
          {bubbles.map((b) => (
            <div
              key={`${b.key}-pill`}
              className="pointer-events-none absolute z-20 flex items-center gap-1 rounded-full border border-[#EAECEF] bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#374151] shadow-sm backdrop-blur-sm"
              style={b.pillPos}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${b.dotColor}`} />
              {b.label}
            </div>
          ))}
        </div>

        {/* Clean side legend matching Reference 2 */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {bubbles.map((b) => {
            const isActive = hovered === b.key;
            return (
              <div
                key={`${b.key}-legend`}
                onMouseEnter={() => setHovered(b.key)}
                onMouseLeave={() => setHovered(null)}
                className={`cursor-pointer rounded-xl border p-2.5 transition-all ${
                  isActive
                    ? 'border-[#111827]/20 bg-[#FAFAFB] shadow-sm'
                    : 'border-[#F1F3F5] bg-[#FFFFFF] hover:border-[#EAECEF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium text-[#6B7280]">
                    {b.label}
                  </span>
                  <span className={`h-2 w-2 rounded-full ${b.dotColor}`} />
                </div>
                <div className="tabular-nums mt-1 text-[13.5px] font-bold text-[#111827]">
                  {b.count.toLocaleString()}{' '}
                  <span className="text-[11px] font-medium text-[#9CA3AF]">
                    ({b.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${b.barColor}`}
                    style={{ width: `${b.pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
