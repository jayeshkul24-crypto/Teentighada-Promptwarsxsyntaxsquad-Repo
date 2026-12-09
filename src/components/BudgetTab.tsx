import React, { useState } from 'react';
import {
  Award,
  Coins,
  HeartPulse,
  Loader2,
  Palette,
  Shield,
  SlidersHorizontal,
  Speaker,
  TrendingDown,
  Utensils,
  Zap,
} from 'lucide-react';
import type { BudgetItem, CodeCheckResult, EventInput, TugOfWarResult } from '../types/planner';

interface BudgetTabProps {
  input: EventInput;
  budget: BudgetItem[];
  codeChecks: CodeCheckResult;
  onApplyTrimmedBudget: (nextBudget: BudgetItem[], newCap: number) => void;
}

const CHART_COLORS = [
  'var(--tt-chart-1)',
  'var(--tt-chart-2)',
  'var(--tt-chart-3)',
  'var(--tt-chart-4)',
  'var(--tt-chart-5)',
  'var(--tt-chart-6)',
  '#64748B',
  '#0284C7',
];

function getCategoryIcon(category: string) {
  const lower = category.toLowerCase();
  if (/food|snack|refresh|water|cater|drink/.test(lower)) return Utensils;
  if (/sound|pa|light|av|dj|stage|music/.test(lower)) return Speaker;
  if (/decor|flex|pass|wrist|banner|theme/.test(lower)) return Palette;
  if (/power|backup|ups|dg|inverter/.test(lower)) return Zap;
  if (/first|aid|medical|safety/.test(lower)) return HeartPulse;
  if (/prize|cert|award|gift/.test(lower)) return Award;
  if (/contingen|reserve|buffer|emerg/.test(lower)) return Shield;
  return Coins;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return ['M', start.x, start.y, 'A', r, r, 0, largeArc, 0, end.x, end.y].join(' ');
}

export const BudgetTab: React.FC<BudgetTabProps> = ({
  input,
  budget,
  codeChecks,
  onApplyTrimmedBudget,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [cutPercent, setCutPercent] = useState<number>(20);
  const [tugLoading, setTugLoading] = useState(false);
  const [tugResult, setTugResult] = useState<TugOfWarResult | null>(null);
  const [tugError, setTugError] = useState<string | null>(null);

  const likelyTotal = budget.reduce((s, b) => s + (Number(b.likely) || 0), 0);
  const minTotal = budget.reduce((s, b) => s + (Number(b.min) || 0), 0);
  const maxTotal = budget.reduce((s, b) => s + (Number(b.max) || 0), 0);
  const perGuestLikely = Math.round(likelyTotal / Math.max(1, input.guests));

  const contingencyItem = budget.find((b) =>
    /contingency|buffer|emergency|reserve/i.test(b.category)
  );
  const contingencyAmt = contingencyItem ? contingencyItem.likely : 0;
  const contingencyPct =
    input.totalBudget > 0 ? Math.round((contingencyAmt / input.totalBudget) * 1000) / 10 : 0;

  const totalForChart = Math.max(1, likelyTotal);
  let cursorAngle = 0;
  const slices = budget.map((item, idx) => {
    const share = (item.likely / totalForChart) * 360;
    const startAngle = cursorAngle;
    const endAngle = cursorAngle + Math.max(2, share);
    cursorAngle = endAngle;
    return {
      item,
      idx,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      startAngle,
      endAngle: Math.min(359.9, endAngle),
    };
  });

  const maxCategoryLikely = Math.max(1, ...budget.map((b) => b.likely));

  const handleRunTugOfWar = async () => {
    setTugLoading(true);
    setTugError(null);
    try {
      const res = await fetch('/api/tug-of-war', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input,
          budget,
          cutPercent,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Budget Tug-of-War failed.');
      setTugResult(data as TugOfWarResult);
    } catch (err) {
      setTugError(err instanceof Error ? err.message : 'Budget Tug-of-War failed.');
    } finally {
      setTugLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-metric KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-card p-4 hover-lift">
          <p className="text-xs text-slate-500 dark:text-slate-400">Likely Total</p>
          <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
            ₹{likelyTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
            Cap ₹{input.totalBudget.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="glass-card p-4 hover-lift">
          <p className="text-xs text-slate-500 dark:text-slate-400">Per-Guest Cost</p>
          <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
            ₹{perGuestLikely.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
            {input.guests} guests
          </p>
        </div>

        <div className="glass-card p-4 hover-lift">
          <p className="text-xs text-slate-500 dark:text-slate-400">INR Range (Min–Max)</p>
          <p className="mt-1 font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
            ₹{minTotal.toLocaleString('en-IN')} – ₹{maxTotal.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {codeChecks.passed ? 'Within budget bounds' : 'Needs cap review'}
          </p>
        </div>

        <div className="glass-card p-4 hover-lift">
          <p className="text-xs text-slate-500 dark:text-slate-400">Contingency Line</p>
          <p
            className={`mt-1 font-mono-tabular text-lg font-bold ${
              contingencyPct >= 8
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[#E5384F] dark:text-rose-400'
            }`}
          >
            ₹{contingencyAmt.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
            {contingencyPct}% reserved (target 10%)
          </p>
        </div>
      </div>

      {/* Animated Donut Chart + Coin-Stack Visual */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 glass-card p-5 flex flex-col items-center">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white self-start">
            Allocation Donut &amp; Coin Stacks
          </h3>

          <div className="relative my-4">
            <svg width={200} height={200} viewBox="0 0 200 200" role="img" aria-label="Budget donut chart">
              {slices.map(({ item, idx, color, startAngle, endAngle }) => {
                const isHovered = hoveredIdx === idx;
                return (
                  <path
                    key={item.category}
                    d={describeArc(100, 100, isHovered ? 77 : 72, startAngle, endAngle)}
                    fill="none"
                    stroke={color}
                    strokeWidth={isHovered ? 28 : 23}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer transition-all duration-200"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[115px]">
                {hoveredIdx !== null ? budget[hoveredIdx]?.category : 'Likely Total'}
              </span>
              <span className="font-mono-tabular text-base font-bold text-slate-900 dark:text-white">
                ₹
                {(hoveredIdx !== null
                  ? budget[hoveredIdx]?.likely ?? 0
                  : likelyTotal
                ).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Coin-Stack Bar Visual */}
          <div className="w-full pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Rupee Stack Comparison
            </p>
            <div className="flex items-end justify-between gap-2 h-24 px-2 pt-2">
              {budget.map((item, idx) => {
                const coins = Math.max(1, Math.round((item.likely / maxCategoryLikely) * 6));
                const color = CHART_COLORS[idx % CHART_COLORS.length];
                return (
                  <div
                    key={item.category}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="flex-1 flex flex-col items-center gap-1 cursor-pointer"
                    title={`${item.category}: ₹${item.likely.toLocaleString('en-IN')}`}
                  >
                    <div className="flex flex-col-reverse gap-0.5 w-full max-w-[28px]">
                      {Array.from({ length: coins }).map((_, cIdx) => (
                        <div
                          key={cIdx}
                          className="h-2.5 w-full rounded-xs transition-transform duration-150"
                          style={{
                            backgroundColor: color,
                            opacity: hoveredIdx === idx ? 1 : 0.85,
                            transform: hoveredIdx === idx ? 'scaleX(1.08)' : 'scaleX(1)',
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono-tabular font-semibold text-slate-500 dark:text-slate-400">
                      {item.percent}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* INR Ranges Table with Per-Category Icons */}
        <div className="xl:col-span-7 glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-3.5 font-semibold">Category</th>
                  <th className="py-3 px-3 font-semibold text-right">Min</th>
                  <th className="py-3 px-3 font-semibold text-right">Likely</th>
                  <th className="py-3 px-3 font-semibold text-right">Max</th>
                  <th className="py-3 px-3.5 font-semibold text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {budget.map((row, idx) => {
                  const IconComp = getCategoryIcon(row.category);
                  const color = CHART_COLORS[idx % CHART_COLORS.length];
                  return (
                    <tr
                      key={`${row.category}-${idx}`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className={`transition-colors ${
                        hoveredIdx === idx
                          ? 'bg-indigo-50/50 dark:bg-indigo-950/25'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-900/40'
                      }`}
                    >
                      <td className="py-3 px-3.5">
                        <div className="flex items-start gap-2.5">
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-white"
                            style={{ backgroundColor: color }}
                          >
                            <IconComp className="w-3.5 h-3.5" />
                          </span>
                          <div>
                            <div className="font-bold text-slate-900 dark:text-slate-100">
                              {row.category}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {row.notes}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        ₹{Number(row.min).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        ₹{Number(row.likely).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        ₹{Number(row.max).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {row.percent}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 font-bold text-slate-900 dark:text-white">
                  <td className="py-3 px-3.5">Total (INR)</td>
                  <td className="py-3 px-3 text-right font-mono-tabular">
                    ₹{minTotal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular">
                    ₹{likelyTotal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular">
                    ₹{maxTotal.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono-tabular">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Budget Tug-of-War */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Budget Tug-of-War
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Lazy simulation: cut 10–30% and inspect the Regret Meter before applying.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono-tabular">
            <span className="text-slate-500 dark:text-slate-400">Cut:</span>
            <span className="font-bold text-[#E5384F] dark:text-rose-400">-{cutPercent}%</span>
            <span className="text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              Target ₹{Math.round(input.totalBudget * (1 - cutPercent / 100)).toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="flex-1">
            <input
              type="range"
              min={10}
              max={30}
              step={5}
              value={cutPercent}
              onChange={(e) => setCutPercent(Number(e.target.value))}
              aria-label="Budget cut percentage"
              className="w-full cursor-pointer"
              style={{ accentColor: 'var(--tt-primary)' }}
            />
            <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400 mt-1">
              <span>-10%</span>
              <span>-15%</span>
              <span>-20%</span>
              <span>-25%</span>
              <span>-30%</span>
            </div>
          </div>

          <button
            type="button"
            disabled={tugLoading}
            onClick={handleRunTugOfWar}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {tugLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            {tugLoading ? 'Negotiating cuts...' : `Simulate -${cutPercent}% Cut`}
          </button>
        </div>

        {tugError && <p className="text-xs text-[#E5384F] font-medium">{tugError}</p>}

        {tugResult && (
          <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  Regret Meter Ranking — New Total: ₹{tugResult.new_budget_total.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {tugResult.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onApplyTrimmedBudget(tugResult.updated_budget, tugResult.new_budget_total)
                }
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply Trimmed Budget
              </button>
            </div>

            <div className="space-y-2">
              {tugResult.cuts_explained.map((cut) => {
                const barColor =
                  cut.regret_score <= 33
                    ? 'bg-emerald-600'
                    : cut.regret_score <= 66
                    ? 'bg-[#F5A623]'
                    : 'bg-[#E5384F]';

                return (
                  <div
                    key={cut.category}
                    className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {cut.category}
                      </span>
                      <div className="flex items-center gap-3 font-mono-tabular">
                        <span className="text-slate-500 dark:text-slate-400">
                          ₹{cut.old_likely.toLocaleString('en-IN')} → ₹
                          {cut.new_likely.toLocaleString('en-IN')}
                        </span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Saved ₹{cut.saved_inr.toLocaleString('en-IN')}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Regret: {cut.regret_score}/100
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(4, cut.regret_score)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {cut.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
