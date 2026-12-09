import React, { useState } from 'react';
import { Newspaper, ShieldCheck } from 'lucide-react';
import type { EventInput, PlanDraft, TomorrowHeadlineResult } from '../types/planner';

interface TomorrowHeadlineTabProps {
  input: EventInput;
  draft: PlanDraft;
  cachedResult: TomorrowHeadlineResult | null;
  onCacheResult: (res: TomorrowHeadlineResult) => void;
}

export const TomorrowHeadlineTab: React.FC<TomorrowHeadlineTabProps> = ({
  input,
  draft,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateHeadline = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/headline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tomorrow's Headline failed.");
      onCacheResult(data as TomorrowHeadlineResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tomorrow's Headline failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#E5384F]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Tomorrow&apos;s Headline (Pre-Mortem)
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            See the worst-case front page if things go sideways — and the exact safeguards keeping it out of the news.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={generateHeadline}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: 'var(--tt-accent)', color: '#FFFFFF' }}
        >
          <Newspaper className="w-4 h-4" />
          {loading
            ? 'Printing pre-mortem...'
            : cachedResult
            ? 'Regenerate Front Page'
            : 'Print Front-Page Pre-Mortem'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && (
        <div className="glass-card p-6 space-y-4">
          <div className="h-8 w-2/3 mx-auto rounded bg-slate-200 dark:bg-slate-800 skeleton-shimmer" />
          <div className="h-12 w-full rounded bg-slate-200 dark:bg-slate-800 skeleton-shimmer" />
          <div className="h-28 w-full rounded bg-slate-200/70 dark:bg-slate-800/70 skeleton-shimmer" />
        </div>
      )}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Lazy-loaded: click <strong className="text-slate-800 dark:text-slate-200">Print Front-Page Pre-Mortem</strong> to generate a realistic newspaper front page for your event.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="space-y-5">
          {/* Newspaper Broadsheet following active theme */}
          <article
            className="rounded-[20px] border-2 p-6 sm:p-8 shadow-lg theme-transition"
            style={{
              backgroundColor: 'var(--tt-surface-solid)',
              color: 'var(--tt-text)',
              borderColor: 'var(--tt-primary)',
            }}
          >
            {/* Masthead */}
            <div
              className="text-center border-b-4 border-double pb-3"
              style={{ borderColor: 'var(--tt-accent)' }}
            >
              <p className="text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: 'var(--tt-muted)' }}>
                {cachedResult.issue_line}
              </p>
              <h2 className="font-newspaper text-3xl sm:text-4xl font-black tracking-tight mt-1">
                {cachedResult.masthead}
              </h2>
              <div
                className="mt-2 pt-1.5 border-t flex items-center justify-between text-[11px] font-mono-tabular"
                style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-muted)' }}
              >
                <span>{cachedResult.dateline}</span>
                <span>SPECIAL EVENT EDITION · ₹5.00</span>
              </div>
            </div>

            {/* Front Page Headline */}
            <div className="py-5 border-b" style={{ borderColor: 'var(--tt-border)' }}>
              <h3 className="font-newspaper text-2xl sm:text-3xl font-black leading-tight text-balance">
                {cachedResult.headline}
              </h3>
              <p className="mt-2 text-sm sm:text-base font-medium italic" style={{ color: 'var(--tt-muted)' }}>
                {cachedResult.subheadline}
              </p>
            </div>

            {/* Multi-column Story */}
            <div className="pt-5 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs sm:text-sm leading-relaxed font-serif">
              {cachedResult.story_paragraphs.map((para, idx) => (
                <p key={idx} className={idx === 0 ? 'first-letter:text-3xl first-letter:font-bold first-letter:mr-1 first-letter:float-left' : ''}>
                  {para}
                </p>
              ))}
            </div>
          </article>

          {/* How TeenTigada Prevents This */}
          <div className="glass-card p-5 border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/25 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {cachedResult.prevention_title || 'How TeenTigada prevents this headline'}
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
              {cachedResult.prevention_fixes.map((fix, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-mono-tabular text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{fix}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
