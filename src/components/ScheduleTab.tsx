import React, { useState } from 'react';
import {
  Award,
  Clock,
  Coffee,
  Loader2,
  Mic2,
  Music,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Ticket,
  User,
  Wrench,
} from 'lucide-react';
import type { EventInput, LiveDelayResult, ScheduleItem } from '../types/planner';

interface ScheduleTabProps {
  input: EventInput;
  schedule: ScheduleItem[];
  isUnderReview?: boolean;
  onApplyAdjustedSchedule: (next: ScheduleItem[]) => void;
}

const DELAY_OPTIONS = [15, 30, 45, 60];

const TIME_CHIP_STYLES: Array<{ bg: string; color: string }> = [
  { bg: 'var(--tt-chart-1)', color: '#FFFFFF' },
  { bg: 'var(--tt-chart-2)', color: '#FFFFFF' },
  { bg: 'var(--tt-chart-3)', color: '#FFFFFF' },
  { bg: 'var(--tt-chart-4)', color: '#FFFFFF' },
];

function getActivityIcon(activity: string) {
  const lower = activity.toLowerCase();
  if (/sound|mic|check|setup|inverter|stage/.test(lower)) return Wrench;
  if (/entry|check-in|regist|wristband|welcome|gate/.test(lower)) return Ticket;
  if (/food|chai|snack|lunch|dinner|break|refresh|water/.test(lower)) return Coffee;
  if (/music|dj|band|dance|open mic|cultural/.test(lower)) return Music;
  if (/talk|speaker|keynote|workshop|demo|session/.test(lower)) return Mic2;
  if (/award|prize|wrap|closing/.test(lower)) return Award;
  return Sparkles;
}

export const ScheduleTab: React.FC<ScheduleTabProps> = ({
  input,
  schedule,
  isUnderReview = false,
  onApplyAdjustedSchedule,
}) => {
  const [liveModeOpen, setLiveModeOpen] = useState(false);
  const [currentSlotIdx, setCurrentSlotIdx] = useState(0);
  const [loadingDelay, setLoadingDelay] = useState(false);
  const [delayResult, setDelayResult] = useState<LiveDelayResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const triggerDelay = async (minutes: number) => {
    setLoadingDelay(true);
    setError(null);
    try {
      const res = await fetch('/api/live-delay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input,
          schedule,
          delayMinutes: minutes,
          currentSlotIndex: currentSlotIdx,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to re-plan schedule.');
      setDelayResult(data as LiveDelayResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run Live Day Mode.');
    } finally {
      setLoadingDelay(false);
    }
  };

  const activeSlots = delayResult ? delayResult.adjusted_schedule : null;

  return (
    <div className="space-y-5">
      {isUnderReview && (
        <div className="glass-card p-3.5 border-amber-300/80 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Under review by Devil&apos;s Advocate — schedule shown progressively while audit completes</span>
          </div>
          <Loader2 className="w-4 h-4 animate-spin text-amber-700 dark:text-amber-400 shrink-0" />
        </div>
      )}

      {/* Live Day Mode Bar */}
      <div className="glass-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-[#F5A623]" />
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Live Day Mode
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Running behind on event day? Re-time remaining slots while protecting curfews.
            </p>
          </div>

          <button
            type="button"
            disabled={isUnderReview}
            onClick={() => setLiveModeOpen((o) => !o)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {liveModeOpen ? 'Close Live Controls' : "We're running late"}
          </button>
        </div>

        {liveModeOpen && (
          <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-slate-700/60 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
              <div>
                <label
                  htmlFor="live-slot-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Current activity on event day
                </label>
                <select
                  id="live-slot-select"
                  value={currentSlotIdx}
                  onChange={(e) => setCurrentSlotIdx(Number(e.target.value))}
                  disabled={loadingDelay}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  {schedule.map((slot, idx) => (
                    <option key={`${slot.start_time}-${idx}`} value={idx}>
                      {slot.start_time} – {slot.activity}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {DELAY_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    disabled={loadingDelay}
                    onClick={() => triggerDelay(mins)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      mins === 30
                        ? 'bg-[#E5384F] hover:bg-rose-700 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {mins === 30 ? "We're 30 min late" : `+${mins} min`}
                  </button>
                ))}
                {loadingDelay && (
                  <Loader2 className="w-4 h-4 animate-spin text-[#3B2FBF] dark:text-indigo-300" />
                )}
              </div>
            </div>

            {error && <p className="text-xs text-[#E5384F] font-medium">{error}</p>}

            {delayResult && (
              <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Live Re-Plan Ready (+{delayResult.delay_minutes} min shift)
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                    {delayResult.impact_summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDelayResult(null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Revert
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyAdjustedSchedule(
                        delayResult.adjusted_schedule.map(
                          ({ start_time, end_time, activity, owner }) => ({
                            start_time,
                            end_time,
                            activity,
                            owner,
                          })
                        )
                      );
                      setDelayResult(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#3B2FBF] text-white text-xs font-semibold hover:bg-[#3126A3] cursor-pointer"
                  >
                    Apply to Schedule
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vertical Timeline with Activity Icons & Colored Time Chips */}
      <div className="relative pl-8 sm:pl-10 space-y-4">
        <div
          aria-hidden="true"
          className="absolute left-3.5 sm:left-4.5 top-3 bottom-3 w-0.5 opacity-45"
          style={{
            background: 'linear-gradient(to bottom, var(--tt-primary), var(--tt-secondary), var(--tt-accent))',
          }}
        />

        {(activeSlots || schedule).map((item, idx) => {
          const liveItem = activeSlots ? activeSlots[idx] : null;
          const IconComp = getActivityIcon(item.activity);
          const chipStyle = TIME_CHIP_STYLES[idx % TIME_CHIP_STYLES.length];

          return (
            <div key={`${item.start_time}-${idx}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[29px] sm:-left-[33px] top-4 w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-xs"
                style={{
                  backgroundColor: 'var(--tt-surface-solid)',
                  borderColor: 'var(--tt-primary)',
                  color: 'var(--tt-primary)',
                }}
              >
                <IconComp className="w-3.5 h-3.5" />
              </span>

              <div className="glass-card p-4 hover-lift">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono-tabular text-xs font-bold"
                      style={{ backgroundColor: chipStyle.bg, color: chipStyle.color }}
                    >
                      <Clock className="w-3 h-3" />
                      {item.start_time} – {item.end_time}
                    </span>

                    {liveItem && (
                      <span className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400">
                        {liveItem.status}
                      </span>
                    )}
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.owner}</span>
                  </div>
                </div>

                <h4 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                  {item.activity}
                </h4>

                {liveItem?.change_note && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {liveItem.change_note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
