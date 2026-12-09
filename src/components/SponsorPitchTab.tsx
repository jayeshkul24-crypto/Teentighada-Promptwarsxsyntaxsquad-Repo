import React, { useState } from 'react';
import { Award, Check, Copy, HandCoins, Loader2 } from 'lucide-react';
import type { BudgetItem, EventInput, SponsorPitchResult } from '../types/planner';

interface SponsorPitchTabProps {
  input: EventInput;
  budget: BudgetItem[];
  cachedResult: SponsorPitchResult | null;
  onCacheResult: (res: SponsorPitchResult) => void;
}

export const SponsorPitchTab: React.FC<SponsorPitchTabProps> = ({
  input,
  budget,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [raisedInr, setRaisedInr] = useState<number>(0);

  const generatePitch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/sponsors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, budget }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sponsor pitch generation failed.');
      onCacheResult(data as SponsorPitchResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sponsor pitch failed.');
    } finally {
      setLoading(false);
    }
  };

  const targetGoal = cachedResult?.target_sponsorship_inr || Math.round(input.totalBudget * 0.6);
  const pctRaised = Math.min(100, Math.round((raisedInr / Math.max(1, targetGoal)) * 100));
  const gapInr = Math.max(0, targetGoal - raisedInr);

  const handleCopyPitch = async () => {
    if (!cachedResult) return;
    try {
      await navigator.clipboard.writeText(
        `Subject: ${cachedResult.pitch_subject}\n\n${cachedResult.pitch_email}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <HandCoins className="w-4 h-4" style={{ color: 'var(--tt-secondary)' }} />
            <h3 className="font-display text-base font-bold">Sponsor Pitch Builder</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Create Bronze, Silver &amp; Gold INR packages, a crisp 1-page pitch email, and track funds raised vs budget gap.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={generatePitch}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Award className="w-4 h-4" />}
          {loading ? 'Crafting pitch...' : cachedResult ? 'Regenerate Pitch' : 'Build Sponsor Pitch'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {/* Interactive Funds Raised vs Gap Tracker */}
      <div className="glass-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-sm font-bold">Funds Raised vs Gap</h4>
            <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
              Goal: ₹{targetGoal.toLocaleString('en-IN')} · Remaining Gap: ₹{gapInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="funds-raised-input" className="text-xs font-semibold">
              Confirmed (₹):
            </label>
            <input
              id="funds-raised-input"
              type="number"
              min={0}
              value={raisedInr}
              onChange={(e) => setRaisedInr(Math.max(0, Number(e.target.value)))}
              className="w-28 px-2.5 py-1.5 rounded-xl border bg-transparent font-mono-tabular text-xs font-bold"
              style={{ borderColor: 'var(--tt-border)' }}
            />
          </div>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(3, pctRaised)}%`,
              backgroundColor: pctRaised >= 100 ? '#16A34A' : 'var(--tt-primary)',
            }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
          <span>Raised ₹{raisedInr.toLocaleString('en-IN')} ({pctRaised}%)</span>
          <span>Target ₹{targetGoal.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {loading && <div className="glass-card p-6 h-56 skeleton-shimmer" />}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs" style={{ color: 'var(--tt-muted)' }}>
          Lazy-loaded: click <strong>Build Sponsor Pitch</strong> to generate INR tiers &amp; pitch copy.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="space-y-4">
          {/* 3 Tiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cachedResult.tiers.map((tier) => (
              <div key={tier.tier} className="glass-card p-5 space-y-3 hover-lift flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold">{tier.tier} Sponsor</span>
                    <span className="font-mono-tabular text-sm font-bold" style={{ color: 'var(--tt-primary)' }}>
                      ₹{Number(tier.suggested_inr).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs" style={{ color: 'var(--tt-muted)' }}>
                    {tier.benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setRaisedInr((prev) => prev + Number(tier.suggested_inr || 0))}
                  className="mt-2 w-full py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer hover:opacity-80"
                  style={{ borderColor: 'var(--tt-border)' }}
                >
                  + Log 1 {tier.tier} Pledge
                </button>
              </div>
            ))}
          </div>

          {/* 1-Page Pitch Email */}
          <div className="glass-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold">
                Subject: {cachedResult.pitch_subject}
              </h4>
              <button
                type="button"
                onClick={handleCopyPitch}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl tt-btn-primary text-xs font-semibold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Pitch Email'}
              </button>
            </div>
            <p className="text-xs whitespace-pre-line leading-relaxed" style={{ color: 'var(--tt-muted)' }}>
              {cachedResult.pitch_email}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
