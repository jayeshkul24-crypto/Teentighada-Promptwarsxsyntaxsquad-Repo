import React, { useState } from 'react';
import { CheckCircle2, Loader2, Smile, Users, Wrench } from 'lucide-react';
import type {
  ChecklistItem,
  EventInput,
  GuestPersonaReview,
  GuestPersonasResult,
  PlanDraft,
  ScheduleItem,
} from '../types/planner';

interface GuestPersonasTabProps {
  input: EventInput;
  draft: PlanDraft;
  cachedResult: GuestPersonasResult | null;
  onCacheResult: (res: GuestPersonasResult) => void;
  onApplyPersonaFix: (nextSchedule: ScheduleItem[], nextChecklist: ChecklistItem[]) => void;
}

export const GuestPersonasTab: React.FC<GuestPersonasTabProps> = ({
  input,
  draft,
  cachedResult,
  onCacheResult,
  onApplyPersonaFix,
}) => {
  const [loading, setLoading] = useState(false);
  const [fixingId, setFixingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fixToast, setFixToast] = useState<string | null>(null);

  const simulatePersonas = async () => {
    setLoading(true);
    setError(null);
    setFixToast(null);
    try {
      const res = await fetch('/api/personas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Guest simulation failed.');
      onCacheResult(data as GuestPersonasResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleFixPersona = async (persona: GuestPersonaReview) => {
    setFixingId(persona.id);
    setError(null);
    try {
      const res = await fetch('/api/personas/fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, draft, persona }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fix complaint.');
      onApplyPersonaFix(data.schedule, data.checklist);
      setFixToast(data.fix_note);

      if (cachedResult) {
        const updatedPersonas = cachedResult.personas.map((p) =>
          p.id === persona.id
            ? { ...p, fixed: true, happiness_score: Math.min(10, Number((p.happiness_score + 1.8).toFixed(1))) }
            : p
        );
        const avg =
          updatedPersonas.reduce((s, p) => s + p.happiness_score, 0) /
          Math.max(1, updatedPersonas.length);
        onCacheResult({
          overall_happiness_score: Number(avg.toFixed(1)),
          personas: updatedPersonas,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fix complaint.');
    } finally {
      setFixingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Synthetic Guest Personas (5 Perspectives)
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            5 distinct guests walk through your schedule and budget — vegetarian, mobility needs, late arriver, bored fresher, and faculty/parent VIP.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {cachedResult && (
            <div className="text-right">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                Overall Happiness
              </span>
              <span className="font-mono-tabular text-xl font-extrabold text-[#3B2FBF] dark:text-indigo-300">
                {cachedResult.overall_happiness_score} / 10
              </span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={simulatePersonas}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3B2FBF] hover:bg-[#3126A3] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Smile className="w-4 h-4" />
            {loading
              ? 'Walking through plan...'
              : cachedResult
              ? 'Re-Simulate Guests'
              : 'Simulate 5 Guests'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}
      {fixToast && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold px-1">
          Plan patched: {fixToast}
        </p>
      )}

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="glass-card p-5 h-36 skeleton-shimmer" />
          ))}
        </div>
      )}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Lazy-loaded: click <strong className="text-slate-800 dark:text-slate-200">Simulate 5 Guests</strong> to uncover blind spots before event day.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cachedResult.personas.map((p) => {
            const isFixing = fixingId === p.id;
            const scoreColor =
              p.happiness_score >= 8
                ? 'text-emerald-700 dark:text-emerald-400'
                : p.happiness_score >= 6
                ? 'text-[#D97706] dark:text-amber-400'
                : 'text-[#E5384F] dark:text-rose-400';

            return (
              <div key={p.id} className="glass-card p-5 flex flex-col justify-between gap-3 hover-lift">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {p.persona_name}
                      </h4>
                      <span className="text-[11px] font-medium text-[#3B2FBF] dark:text-indigo-300">
                        {p.archetype}
                      </span>
                    </div>
                    <span className={`font-mono-tabular text-base font-extrabold ${scoreColor}`}>
                      {p.happiness_score}/10
                    </span>
                  </div>

                  <p className="text-xs italic text-slate-700 dark:text-slate-200">
                    &ldquo;{p.review}&rdquo;
                  </p>

                  <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50 text-xs text-slate-700 dark:text-slate-300">
                    <strong className="text-[#E5384F] dark:text-rose-300">Complaint:</strong>{' '}
                    {p.complaint}
                  </div>
                </div>

                {p.fixed ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    Patched into schedule &amp; checklist
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isFixing || fixingId !== null}
                    onClick={() => handleFixPersona(p)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#F5A623] hover:bg-amber-600 text-slate-950 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isFixing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wrench className="w-3.5 h-3.5" />
                    )}
                    {isFixing ? 'Patching plan...' : 'Fix this'}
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
