import React, { useState } from 'react';
import { GitCompareArrows, Minus, Plus } from 'lucide-react';
import type { PlanDraft } from '../types/planner';

interface PlanDiffTabProps {
  drafts: PlanDraft[];
  revisionsCount: number;
}

export const PlanDiffTab: React.FC<PlanDiffTabProps> = ({ drafts, revisionsCount }) => {
  const [fromIdx, setFromIdx] = useState(0);
  const [toIdx, setToIdx] = useState(Math.max(0, drafts.length - 1));

  if (drafts.length === 0) {
    return null;
  }

  const fromDraft = drafts[Math.min(fromIdx, drafts.length - 1)];
  const toDraft = drafts[Math.min(toIdx, drafts.length - 1)];

  // Compute Budget Diff
  const fromBudgetMap = new Map(fromDraft.budget.map((b) => [b.category, b]));
  const toBudgetMap = new Map(toDraft.budget.map((b) => [b.category, b]));
  const allCategories = Array.from(
    new Set([...fromDraft.budget.map((b) => b.category), ...toDraft.budget.map((b) => b.category)])
  );

  // Compute Schedule Diff
  const fromSchedSet = new Set(
    fromDraft.schedule.map((s) => `${s.start_time}-${s.end_time}: ${s.activity}`)
  );
  const toSchedSet = new Set(
    toDraft.schedule.map((s) => `${s.start_time}-${s.end_time}: ${s.activity}`)
  );
  const removedSched = Array.from(fromSchedSet).filter((s) => !toSchedSet.has(s));
  const addedSched = Array.from(toSchedSet).filter((s) => !fromSchedSet.has(s));

  // Compute Checklist Diff
  const fromTasks = new Set(fromDraft.checklist.map((c) => `${c.task} (Due ${c.deadline})`));
  const toTasks = new Set(toDraft.checklist.map((c) => `${c.task} (Due ${c.deadline})`));
  const removedTasks = Array.from(fromTasks).filter((t) => !toTasks.has(t));
  const addedTasks = Array.from(toTasks).filter((t) => !fromTasks.has(t));

  return (
    <div className="space-y-5">
      {/* Header + Draft Selector */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCompareArrows className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Plan Diff Timeline
            </h3>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#3B2FBF] dark:text-indigo-300">
              Revisions made: {revisionsCount}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track what Devil&apos;s Advocate flagged (red) and how Workhorse fixed it (green).
          </p>
        </div>

        {drafts.length > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <select
              aria-label="Compare from draft"
              value={fromIdx}
              onChange={(e) => setFromIdx(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              {drafts.map((d, idx) => (
                <option key={d.round} value={idx}>
                  {d.label} (Risk {d.review.risk_score})
                </option>
              ))}
            </select>
            <span className="text-slate-400">→</span>
            <select
              aria-label="Compare to draft"
              value={toIdx}
              onChange={(e) => setToIdx(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              {drafts.map((d, idx) => (
                <option key={d.round} value={idx}>
                  {d.label} (Risk {d.review.risk_score})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Round-by-Round Timeline Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {drafts.map((d, idx) => (
          <div
            key={d.round}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826]"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-900 dark:text-white">
                {idx === drafts.length - 1 ? d.label : `Draft ${d.round}`}
              </span>
              <span
                className={
                  d.review.approved
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[#E5384F] dark:text-rose-400'
                }
              >
                {d.review.approved ? 'Approved' : `${d.review.issues.length} issue(s)`}
              </span>
            </div>
            <div className="mt-1.5 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
              Budget ₹{d.codeChecks.likelyTotal.toLocaleString('en-IN')} · Risk {d.review.risk_score}/100
            </div>
          </div>
        ))}
      </div>

      {drafts.length === 1 && (
        <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 text-xs text-emerald-800 dark:text-emerald-300">
          Draft 1 passed all deterministic code checks and Devil&apos;s Advocate review on the first round — zero revisions were required.
        </div>
      )}

      {/* Issues Caught in From-Draft vs Resolved */}
      {fromDraft.review.issues.length > 0 && fromIdx !== toIdx && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] p-4 space-y-2">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Problems Flagged in {fromDraft.label}
          </h4>
          {fromDraft.review.issues.map((issue) => (
            <div
              key={issue.id}
              className="flex items-start gap-2 px-3 py-2 rounded-md bg-rose-50/80 dark:bg-rose-950/30 text-xs text-rose-900 dark:text-rose-200"
            >
              <Minus className="w-3.5 h-3.5 text-[#E5384F] shrink-0 mt-0.5" />
              <span>
                <strong>[{issue.section}]</strong> {issue.problem}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Budget Diff */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] p-4 space-y-2">
        <h4 className="text-xs font-bold text-slate-900 dark:text-white">Budget Diff (INR)</h4>
        <div className="space-y-1.5 font-mono-tabular text-xs">
          {allCategories.map((cat) => {
            const oldItem = fromBudgetMap.get(cat);
            const newItem = toBudgetMap.get(cat);
            const changed = !oldItem || !newItem || oldItem.likely !== newItem.likely;

            if (!changed && fromIdx !== toIdx) {
              return (
                <div
                  key={cat}
                  className="px-3 py-1.5 rounded text-slate-500 dark:text-slate-400 flex justify-between"
                >
                  <span>&nbsp;&nbsp;{cat}</span>
                  <span>₹{newItem?.likely.toLocaleString('en-IN')} (unchanged)</span>
                </div>
              );
            }

            return (
              <div key={cat} className="space-y-1">
                {oldItem && (!newItem || oldItem.likely !== newItem.likely) && (
                  <div className="px-3 py-1.5 rounded bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Minus className="w-3.5 h-3.5 text-[#E5384F]" />
                      {cat}
                    </span>
                    <span>₹{oldItem.likely.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {newItem && (!oldItem || oldItem.likely !== newItem.likely) && (
                  <div className="px-3 py-1.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-emerald-600" />
                      {cat}
                    </span>
                    <span>₹{newItem.likely.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {fromIdx === toIdx && newItem && (
                  <div className="px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 flex justify-between">
                    <span>{cat}</span>
                    <span>₹{newItem.likely.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule & Checklist Diff */}
      {(removedSched.length > 0 || addedSched.length > 0 || removedTasks.length > 0 || addedTasks.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Schedule Changes</h4>
            <div className="space-y-1.5 text-xs">
              {removedSched.map((line) => (
                <div
                  key={`rs-${line}`}
                  className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200"
                >
                  <Minus className="w-3.5 h-3.5 text-[#E5384F] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
              {addedSched.map((line) => (
                <div
                  key={`as-${line}`}
                  className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Checklist Changes</h4>
            <div className="space-y-1.5 text-xs">
              {removedTasks.map((line) => (
                <div
                  key={`rt-${line}`}
                  className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200"
                >
                  <Minus className="w-3.5 h-3.5 text-[#E5384F] shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
              {addedTasks.map((line) => (
                <div
                  key={`at-${line}`}
                  className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
