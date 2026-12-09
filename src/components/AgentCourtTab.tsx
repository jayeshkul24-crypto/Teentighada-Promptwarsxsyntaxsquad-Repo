import React, { useState } from 'react';
import { CheckCircle2, Gavel, Scale, ShieldAlert } from 'lucide-react';
import type { AgentCourtResult, ChecklistItem, EventInput, PlanDraft } from '../types/planner';
import { AgentAvatar } from './AgentAvatar';

interface AgentCourtTabProps {
  input: EventInput;
  draft: PlanDraft;
  cachedResult: AgentCourtResult | null;
  onCacheResult: (res: AgentCourtResult) => void;
  onApplyPleaFixes: (extraTasks: ChecklistItem[]) => void;
}

export const AgentCourtTab: React.FC<AgentCourtTabProps> = ({
  input,
  draft,
  cachedResult,
  onCacheResult,
  onApplyPleaFixes,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pleaApplied, setPleaApplied] = useState(false);

  const conveneCourt = async () => {
    setLoading(true);
    setError(null);
    setPleaApplied(false);
    try {
      const res = await fetch('/api/court', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agent Court failed.');
      onCacheResult(data as AgentCourtResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent Court failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Agent Courtroom Hearing
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Devil&apos;s Advocate prosecutes with 3 sharpest charges, Workhorse defends, and Judge Mastermind delivers the verdict.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={conveneCourt}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B2FBF] hover:bg-[#3126A3] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Gavel className="w-4 h-4" />
          {loading
            ? 'Court in session...'
            : cachedResult
            ? 'Re-Convene Court'
            : 'Convene Agent Court'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && (
        <div className="glass-card p-6 space-y-4">
          <div className="h-5 w-1/3 rounded-full bg-slate-200 dark:bg-slate-800 skeleton-shimmer" />
          <div className="h-24 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 skeleton-shimmer" />
          <div className="h-24 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80 skeleton-shimmer" />
        </div>
      )}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Lazy-loaded: click <strong className="text-slate-800 dark:text-slate-200">Convene Agent Court</strong> to put your event plan on trial.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="space-y-4">
          {/* Charges & Counter-Arguments */}
          <div className="space-y-4">
            {cachedResult.charges.map((ch, idx) => (
              <div key={ch.id || idx} className="glass-card p-5 space-y-3 hover-lift">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-[#E5384F]" />
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Charge {idx + 1}: {ch.charge_title}
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold uppercase text-[#E5384F] dark:text-rose-400">
                    {ch.severity}
                  </span>
                </div>

                {/* Prosecution Bubble */}
                <div className="flex items-start gap-3">
                  <AgentAvatar agent="Devil's Advocate" size={34} />
                  <div className="flex-1 p-3 rounded-2xl rounded-tl-sm bg-rose-50/90 dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-800/60 text-xs">
                    <span className="font-bold text-[#E5384F] dark:text-rose-300 block mb-0.5">
                      Prosecution (Devil&apos;s Advocate)
                    </span>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                      {ch.prosecution_argument}
                    </p>
                  </div>
                </div>

                {/* Defense Bubble */}
                <div className="flex items-start gap-3 justify-end">
                  <div className="flex-1 p-3 rounded-2xl rounded-tr-sm bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 text-xs">
                    <span className="font-bold text-[#B45309] dark:text-amber-300 block mb-0.5">
                      Defense (Workhorse)
                    </span>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                      {ch.workhorse_defense}
                    </p>
                  </div>
                  <AgentAvatar agent="Workhorse" size={34} />
                </div>
              </div>
            ))}
          </div>

          {/* Judge Mastermind Verdict Card */}
          <div className="glass-card p-5 border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <AgentAvatar agent="Mastermind" size={40} />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#3B2FBF] dark:text-indigo-300">
                    Mastermind&apos;s Final Verdict
                  </span>
                  <h4 className="font-display text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Gavel className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
                    {cachedResult.verdict}
                  </h4>
                </div>
              </div>

              {cachedResult.plea_checklist &&
                cachedResult.plea_checklist.length > 0 &&
                !pleaApplied && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPleaFixes(cachedResult.plea_checklist!);
                      setPleaApplied(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Apply {cachedResult.plea_checklist.length} Plea Fix(es) to Checklist
                  </button>
                )}

              {pleaApplied && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Plea fixes added to checklist
                </span>
              )}
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
              {cachedResult.verdict_summary}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong>Plea Conditions:</strong> {cachedResult.plea_fixes_note}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
