import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Mic,
  X,
} from 'lucide-react';
import type { EmceeScriptResult, EventInput, ScheduleItem } from '../types/planner';

interface EmceeScriptTabProps {
  input: EventInput;
  schedule: ScheduleItem[];
  cachedResult: EmceeScriptResult | null;
  onCacheResult: (res: EmceeScriptResult) => void;
}

export const EmceeScriptTab: React.FC<EmceeScriptTabProps> = ({
  input,
  schedule,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [presenterOpen, setPresenterOpen] = useState(false);
  const [cueIdx, setCueIdx] = useState(0);

  const cues = cachedResult?.cues ?? [];

  useEffect(() => {
    if (!presenterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresenterOpen(false);
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setCueIdx((i) => Math.min(cues.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCueIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenterOpen, cues.length]);

  const generateScript = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/emcee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, schedule }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Emcee script generation failed.');
      onCacheResult(data as EmceeScriptResult);
      setCueIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Emcee script failed.');
    } finally {
      setLoading(false);
    }
  };

  const activeCue = cues[cueIdx];

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-base font-bold">Emcee Script &amp; Run-of-Show</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Minute-by-minute host script synced to your schedule, with a full-screen teleprompter Presenter Mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cues.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCueIdx(0);
                setPresenterOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer hover:opacity-85"
              style={{ borderColor: 'var(--tt-border)' }}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Presenter Mode
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={generateScript}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
            {loading ? 'Writing cues...' : cachedResult ? 'Regenerate Script' : 'Generate Emcee Script'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && <div className="glass-card p-6 h-56 skeleton-shimmer" />}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs" style={{ color: 'var(--tt-muted)' }}>
          Lazy-loaded: click <strong>Generate Emcee Script</strong> to draft spoken lines, stage transitions &amp; Presenter Mode cues.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="space-y-3">
          {cues.map((cue, idx) => (
            <div key={idx} className="glass-card p-4 space-y-2 hover-lift">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-lg font-mono-tabular font-bold text-white"
                    style={{ backgroundColor: 'var(--tt-primary)' }}
                  >
                    {cue.time}
                  </span>
                  <span className="font-bold">{cue.segment}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] uppercase font-bold" style={{ color: 'var(--tt-secondary)' }}>
                    {cue.cue_type}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCueIdx(idx);
                      setPresenterOpen(true);
                    }}
                    className="text-[11px] font-semibold underline cursor-pointer"
                    style={{ color: 'var(--tt-primary)' }}
                  >
                    Present from here
                  </button>
                </div>
              </div>

              <p className="text-sm font-medium leading-relaxed">&ldquo;{cue.spoken_line}&rdquo;</p>
              <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                Stage Note: {cue.stage_note}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Full-Screen Presenter Mode */}
      {presenterOpen && activeCue && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Emcee Presenter Mode"
          className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col justify-between p-6 sm:p-10"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-mono-tabular uppercase tracking-widest text-amber-400">
                Cue {cueIdx + 1} of {cues.length} · {activeCue.time} · {activeCue.cue_type.toUpperCase()}
              </span>
              <h3 className="font-display text-lg font-bold mt-1">{activeCue.segment}</h3>
            </div>
            <button
              type="button"
              onClick={() => setPresenterOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              Exit Presenter
            </button>
          </div>

          <div className="max-w-4xl mx-auto my-auto space-y-6 text-center">
            <p className="font-display text-2xl sm:text-4xl font-bold leading-snug text-balance">
              &ldquo;{activeCue.spoken_line}&rdquo;
            </p>
            <p className="text-sm sm:text-base text-slate-400">
              Stage Cue: {activeCue.stage_note}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-800 pt-4">
            <button
              type="button"
              disabled={cueIdx === 0}
              onClick={() => setCueIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold cursor-pointer disabled:opacity-40"
            >
              <ChevronLeft className="w-5 h-5" />
              Prev Cue
            </button>

            <span className="text-xs text-slate-400 hidden sm:inline">
              Use Left / Right arrows or Spacebar to advance
            </span>

            <button
              type="button"
              disabled={cueIdx >= cues.length - 1}
              onClick={() => setCueIdx((i) => Math.min(cues.length - 1, i + 1))}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#3B2FBF] hover:bg-[#4F46E5] text-sm font-bold cursor-pointer disabled:opacity-40"
            >
              Next Cue
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
