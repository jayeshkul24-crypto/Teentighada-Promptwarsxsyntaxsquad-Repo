import React from 'react';
import { CheckCircle2, Gavel, Loader2, X } from 'lucide-react';
import type { AppealResult } from '../types/planner';

interface AppealModalProps {
  isOpen: boolean;
  loading: boolean;
  appealText: string;
  result: AppealResult | null;
  error: string | null;
  onClose: () => void;
  onApplyCompromise: (result: AppealResult) => void;
}

export const AppealModal: React.FC<AppealModalProps> = ({
  isOpen,
  loading,
  appealText,
  result,
  error,
  onClose,
  onApplyCompromise,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appeal-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-[#E5384F]" />
              <h3
                id="appeal-modal-title"
                className="font-display text-base font-bold text-slate-900 dark:text-white"
              >
                Agent Appeal Debate
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Appeal: &ldquo;{appealText}&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appeal modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading && (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#3B2FBF] dark:text-indigo-300" />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Workhorse and Devil&apos;s Advocate are debating your appeal...
            </p>
          </div>
        )}

        {error && <p className="text-xs text-[#E5384F] font-medium">{error}</p>}

        {result && !loading && (
          <div className="space-y-4">
            {/* Debate Transcript */}
            <div className="space-y-2.5">
              {result.debate.map((turn, idx) => {
                const badgeColor =
                  turn.agent === 'Mastermind'
                    ? 'bg-[#3B2FBF]'
                    : turn.agent === 'Workhorse'
                    ? 'bg-[#F5A623]'
                    : 'bg-[#E5384F]';
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-start gap-3"
                  >
                    <span
                      className={`w-6 h-6 rounded-full ${badgeColor} text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5`}
                    >
                      {turn.agent.slice(0, 1)}
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-slate-900 dark:text-white">{turn.agent}</p>
                      <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {turn.message}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Trade-off Verdict */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white uppercase tracking-wide text-[11px]">
                  Verdict: {result.verdict.replace(/_/g, ' ')}
                </span>
                <span className="font-mono-tabular font-bold text-[#E5384F] dark:text-rose-400">
                  Cost Delta:{' '}
                  {result.exact_cost_delta_inr >= 0
                    ? `+₹${result.exact_cost_delta_inr.toLocaleString('en-IN')}`
                    : `-₹${Math.abs(result.exact_cost_delta_inr).toLocaleString('en-IN')}`}
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Risk Trade-off:</strong> {result.risk_delta}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <strong>Compromise:</strong> {result.proposed_compromise}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Dismiss
              </button>
              {result.updated_budget && result.updated_budget.length > 0 && (
                <button
                  type="button"
                  onClick={() => onApplyCompromise(result)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B2FBF] hover:bg-[#3126A3] text-white text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Apply Compromise to Plan
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
