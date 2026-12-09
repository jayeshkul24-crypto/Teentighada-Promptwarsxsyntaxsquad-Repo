import React, { useState } from 'react';
import { AlertTriangle, IndianRupee, Loader2, Sparkles } from 'lucide-react';
import type {
  BudgetItem,
  EventInput,
  SpendRebalanceResult,
} from '../types/planner';

interface LiveSpendTabProps {
  input: EventInput;
  budget: BudgetItem[];
  actualSpend: Record<string, number>;
  onUpdateActualSpend: (next: Record<string, number>) => void;
  onApplyRebalance: (nextBudget: BudgetItem[]) => void;
}

export const LiveSpendTab: React.FC<LiveSpendTabProps> = ({
  input,
  budget,
  actualSpend,
  onUpdateActualSpend,
  onApplyRebalance,
}) => {
  const [loading, setLoading] = useState(false);
  const [rebalance, setRebalance] = useState<SpendRebalanceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalActual = budget.reduce(
    (sum, b) => sum + (Number(actualSpend[b.category]) || 0),
    0
  );
  const remainingCap = input.totalBudget - totalActual;
  const overspentCategories = budget.filter(
    (b) => (Number(actualSpend[b.category]) || 0) > b.likely
  );

  const handleRequestRebalance = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/rebalance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, budget, actualSpend }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Rebalance suggestion failed.');
      setRebalance(data as SpendRebalanceResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rebalance failed.');
    } finally {
      setLoading(false);
    }
  };

  const applySuggestions = () => {
    if (!rebalance) return;
    const updated = budget.map((item) => {
      const sug = rebalance.suggestions.find(
        (s) => s.trim_category.toLowerCase() === item.category.toLowerCase()
      );
      if (!sug) return item;
      const newLikely = Math.max(0, sug.new_likely_inr);
      return {
        ...item,
        likely: newLikely,
        min: Math.min(item.min, Math.round(newLikely * 0.9)),
        max: Math.max(newLikely, Math.round(newLikely * 1.1)),
      };
    });
    const total = Math.max(1, updated.reduce((s, b) => s + b.likely, 0));
    onApplyRebalance(
      updated.map((b) => ({
        ...b,
        percent: Math.round((b.likely / total) * 1000) / 10,
      }))
    );
    setRebalance(null);
  };

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-card p-4">
          <p className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
            Total Budget Cap
          </p>
          <p className="mt-1 font-mono-tabular text-lg font-extrabold">
            ₹{input.totalBudget.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="glass-card p-4">
          <p className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
            Logged Actual Spend
          </p>
          <p
            className={`mt-1 font-mono-tabular text-lg font-extrabold ${
              totalActual > input.totalBudget ? 'text-[#E5384F]' : ''
            }`}
          >
            ₹{totalActual.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="glass-card p-4">
          <p className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
            Remaining Safe Headroom
          </p>
          <p
            className={`mt-1 font-mono-tabular text-lg font-extrabold ${
              remainingCap < 0 ? 'text-[#E5384F]' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {remainingCap < 0 ? '-' : ''}₹{Math.abs(remainingCap).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Category Input & Planned vs Actual Bars */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
              <h3 className="font-display text-sm font-bold">Live Spend Tracker</h3>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--tt-muted)' }}>
              Enter actual vendor receipts or deposits. Overspends trigger red flags &amp; smart rebalance options.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRequestRebalance}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {loading ? 'Calculating rebalance...' : 'Rebalance Remaining Categories'}
          </button>
        </div>

        {error && <p className="text-xs text-[#E5384F] font-medium">{error}</p>}

        <div className="space-y-3">
          {budget.map((item) => {
            const actual = Number(actualSpend[item.category]) || 0;
            const isOver = actual > item.likely;
            const barMax = Math.max(item.likely, actual, 1);
            const plannedPct = Math.round((item.likely / barMax) * 100);
            const actualPct = Math.round((actual / barMax) * 100);

            return (
              <div
                key={item.category}
                className="p-3.5 rounded-xl border space-y-2"
                style={{
                  borderColor: isOver ? '#E5384F' : 'var(--tt-border)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">{item.category}</span>
                      {isOver && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E5384F]">
                          <AlertTriangle className="w-3 h-3" />
                          +₹{(actual - item.likely).toLocaleString('en-IN')} overspend
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
                      Planned Likely: ₹{item.likely.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold">Actual ₹</span>
                    <input
                      type="number"
                      min={0}
                      value={actual || ''}
                      placeholder="0"
                      onChange={(e) =>
                        onUpdateActualSpend({
                          ...actualSpend,
                          [item.category]: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      aria-label={`Actual spend for ${item.category}`}
                      className="w-28 px-2.5 py-1.5 rounded-xl border bg-transparent font-mono-tabular text-xs font-bold"
                      style={{ borderColor: 'var(--tt-border)' }}
                    />
                  </div>
                </div>

                {/* Planned vs Actual Dual Bars */}
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full opacity-55"
                      style={{ width: `${plannedPct}%`, backgroundColor: 'var(--tt-primary)' }}
                    />
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${actualPct}%`,
                        backgroundColor: isOver ? '#E5384F' : '#16A34A',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {overspentCategories.length === 0 && totalActual === 0 && (
          <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
            Tip: type an actual amount above Planned Likely in any row to test overspend detection and AI rebalancing.
          </p>
        )}

        {rebalance && (
          <div className="p-4 rounded-xl border space-y-3" style={{ borderColor: 'var(--tt-primary)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-xs font-bold">
                  AI Rebalance Plan (Covers ₹{rebalance.overspend_total_inr.toLocaleString('en-IN')} gap)
                </h4>
                <p className="text-xs mt-0.5" style={{ color: 'var(--tt-muted)' }}>
                  {rebalance.summary}
                </p>
              </div>
              <button
                type="button"
                onClick={applySuggestions}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Apply Trims to Plan
              </button>
            </div>

            <div className="space-y-2">
              {rebalance.suggestions.map((sug, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border text-xs" style={{ borderColor: 'var(--tt-border)' }}>
                  <div className="flex items-center justify-between font-bold">
                    <span>{sug.trim_category}</span>
                    <span className="font-mono-tabular text-[#E5384F]">
                      -₹{sug.trim_by_inr.toLocaleString('en-IN')} → ₹{sug.new_likely_inr.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                    {sug.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
