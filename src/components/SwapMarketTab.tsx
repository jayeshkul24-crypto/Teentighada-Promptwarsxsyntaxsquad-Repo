import React, { useState } from 'react';
import { ArrowLeftRight, Check } from 'lucide-react';
import type { BudgetItem, EventInput, SwapMarketResult, SwapOption } from '../types/planner';

interface SwapMarketTabProps {
  input: EventInput;
  budget: BudgetItem[];
  cachedResult: SwapMarketResult | null;
  onCacheResult: (res: SwapMarketResult) => void;
  onApplySwap: (categoryName: string, option: SwapOption) => void;
}

export const SwapMarketTab: React.FC<SwapMarketTabProps> = ({
  input,
  budget,
  cachedResult,
  onCacheResult,
  onApplySwap,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSwaps = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/swaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, budget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Swap Market failed.');
      onCacheResult(data as SwapMarketResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Swap Market failed.');
    } finally {
      setLoading(false);
    }
  };

  const liveBudgetMap = new Map(budget.map((b) => [b.category, b.likely]));

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-[#F5A623]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Vendor &amp; Budget Swap Market
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Compare Cheaper, Current, and Premium alternatives per category. Clicking any swap updates your live budget and donut chart immediately.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={loadSwaps}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5A623] hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <ArrowLeftRight className="w-4 h-4" />
          {loading
            ? 'Fetching market rates...'
            : cachedResult
            ? 'Refresh Swap Options'
            : 'Open Swap Market'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass-card p-5 h-36 skeleton-shimmer" />
          ))}
        </div>
      )}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Lazy-loaded: click <strong className="text-slate-800 dark:text-slate-200">Open Swap Market</strong> to explore Cheaper, Same, and Premium Indian vendor trade-offs.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="space-y-4">
          {cachedResult.categories.map((cat) => {
            const currentVal = liveBudgetMap.get(cat.category) ?? cat.current_likely;

            return (
              <div key={cat.category} className="glass-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {cat.category}
                  </h4>
                  <span className="font-mono-tabular text-xs font-bold text-[#3B2FBF] dark:text-indigo-300">
                    Active: ₹{currentVal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {cat.options.map((opt) => {
                    const isSelected = currentVal === opt.new_likely;
                    const tierColor =
                      opt.tier === 'cheaper'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : opt.tier === 'premium'
                        ? 'text-[#3B2FBF] dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-300';

                    return (
                      <button
                        key={opt.tier}
                        type="button"
                        onClick={() => onApplySwap(cat.category, opt)}
                        className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#3B2FBF] dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-[#3B2FBF]/20'
                            : 'border-slate-200/90 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-bold uppercase ${tierColor}`}>
                            {opt.tier}
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />}
                        </div>

                        <p className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                          {opt.label}
                        </p>

                        <div className="mt-2 flex items-center justify-between font-mono-tabular text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            ₹{opt.new_likely.toLocaleString('en-IN')}
                          </span>
                          <span
                            className={
                              opt.cost_delta_inr < 0
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : opt.cost_delta_inr > 0
                                ? 'text-[#E5384F] dark:text-rose-400 font-semibold'
                                : 'text-slate-400'
                            }
                          >
                            {opt.cost_delta_inr > 0
                              ? `+₹${opt.cost_delta_inr.toLocaleString('en-IN')}`
                              : opt.cost_delta_inr < 0
                              ? `-₹${Math.abs(opt.cost_delta_inr).toLocaleString('en-IN')}`
                              : '±₹0'}
                          </span>
                        </div>

                        <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                          <div>Happiness: {opt.happiness_delta} · Risk: {opt.risk_delta}</div>
                          <div className="line-clamp-2">{opt.notes}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
