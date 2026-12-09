import React, { useState } from 'react';
import { AlertOctagon, CheckCircle2, Loader2, ShieldAlert, Wrench } from 'lucide-react';
import type {
  BudgetItem,
  ChecklistItem,
  EventInput,
  MurphyReport,
  MurphyScenario,
  PlanDraft,
  ScheduleItem,
} from '../types/planner';

interface MurphyTabProps {
  input: EventInput;
  draft: PlanDraft;
  report: MurphyReport | null;
  onReportChange: (report: MurphyReport) => void;
  onApplyPatch: (patched: {
    schedule: ScheduleItem[];
    budget: BudgetItem[];
    checklist: ChecklistItem[];
    patchNote: string;
  }) => void;
}

export const MurphyTab: React.FC<MurphyTabProps> = ({
  input,
  draft,
  report,
  onReportChange,
  onApplyPatch,
}) => {
  const [loading, setLoading] = useState(false);
  const [patchingId, setPatchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [patchToast, setPatchToast] = useState<string | null>(null);

  const runStressTest = async () => {
    setLoading(true);
    setError(null);
    setPatchToast(null);
    try {
      const res = await fetch('/api/murphy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Murphy stress test failed.');
      onReportChange(data as MurphyReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Murphy stress test failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePatch = async (scenario: MurphyScenario) => {
    setPatchingId(scenario.id);
    setError(null);
    try {
      const res = await fetch('/api/murphy/patch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft, scenario }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to patch scenario.');
      onApplyPatch({
        schedule: data.schedule,
        budget: data.budget,
        checklist: data.checklist,
        patchNote: data.patch_note,
      });

      if (report) {
        const updatedScenarios = report.scenarios.map((s) =>
          s.id === scenario.id ? { ...s, survives: true, patched: true } : s
        );
        const survivedCount = updatedScenarios.filter((s) => s.survives).length;
        const newScore = Math.min(
          100,
          Math.max(report.resilience_score + 18, Math.round((survivedCount / 4) * 92))
        );
        onReportChange({
          resilience_score: newScore,
          scenarios: updatedScenarios,
        });
      }
      setPatchToast(data.patch_note);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to patch scenario.');
    } finally {
      setPatchingId(null);
    }
  };

  const score = report?.resilience_score ?? 0;
  const gaugeColor =
    score >= 75 ? '#16A34A' : score >= 50 ? '#F5A623' : '#E5384F';
  const radius = 72;
  const semiCircumference = Math.PI * radius;
  const dashOffset = semiCircumference * (1 - score / 100);

  return (
    <div className="space-y-5">
      {/* Header + Gauge */}
      <div className="glass-card p-5 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-lg">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#E5384F]" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Murphy Mode Stress Test
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Devil&apos;s Advocate throws 4 real Indian event-day disasters at your plan: heavy rain, vendor cancellation 2 days out, +40% surprise guests ({Math.round(input.guests * 1.4)} total), and a peak-hour power cut.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={runStressTest}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5384F] hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {loading
                ? 'Running 4 disaster simulations...'
                : report
                ? 'Re-Run Murphy Stress Test'
                : 'Run Murphy Stress Test'}
            </button>
          </div>
          {error && <p className="text-xs text-[#E5384F] font-medium">{error}</p>}
          {patchToast && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              Workhorse patched plan: {patchToast}
            </p>
          )}
        </div>

        {/* SVG Resilience Gauge */}
        <div className="flex flex-col items-center shrink-0">
          <svg
            width={184}
            height={112}
            viewBox="0 0 184 112"
            role="img"
            aria-label={`Resilience Score ${score} out of 100`}
          >
            <path
              d="M 20 96 A 72 72 0 0 1 164 96"
              fill="none"
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth={14}
              strokeLinecap="round"
            />
            {report && (
              <path
                d="M 20 96 A 72 72 0 0 1 164 96"
                fill="none"
                stroke={gaugeColor}
                strokeWidth={14}
                strokeLinecap="round"
                strokeDasharray={semiCircumference}
                strokeDashoffset={dashOffset}
                style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            )}
            <text
              x="92"
              y="82"
              textAnchor="middle"
              className="fill-slate-900 dark:fill-white font-mono text-2xl font-bold"
            >
              {report ? `${score}` : '—'}
            </text>
            <text
              x="92"
              y="102"
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
            >
              Resilience / 100
            </text>
          </svg>
        </div>
      </div>

      {/* Scenarios */}
      {!report && !loading && (
        <div className="p-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          Click <strong className="text-slate-800 dark:text-slate-200">Run Murphy Stress Test</strong> above to simulate all 4 disaster scenarios and get instant Workhorse patches.
        </div>
      )}

      {report && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.scenarios.map((sc) => {
            const isPatching = patchingId === sc.id;
            return (
              <div
                key={sc.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131826] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {sc.scenario}
                    </h4>
                    {sc.survives ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {sc.patched ? 'Patched' : 'Survives'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E5384F] dark:text-rose-400 shrink-0">
                        <AlertOctagon className="w-3.5 h-3.5" />
                        Vulnerable
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">
                      Impact:
                    </strong>{' '}
                    {sc.impact}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="font-semibold text-slate-800 dark:text-slate-200">
                      Fallback:
                    </strong>{' '}
                    {sc.fallback_plan}
                  </p>
                </div>

                {!sc.survives && (
                  <button
                    type="button"
                    disabled={isPatching || patchingId !== null}
                    onClick={() => handlePatch(sc)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F5A623] hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isPatching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wrench className="w-3.5 h-3.5" />
                    )}
                    {isPatching ? 'Workhorse patching plan...' : 'Patch with Workhorse'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
