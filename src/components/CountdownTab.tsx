import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BellPlus,
  CalendarClock,
  CheckSquare,
  Square,
} from 'lucide-react';
import type { ChecklistItem, FullPlanResult } from '../types/planner';
import { downloadCountdownMilestonesIcs } from '../utils/exporters';

interface CountdownTabProps {
  plan: FullPlanResult;
  onToggleTask: (taskId: string) => void;
  onToastSuccess: (msg: string) => void;
}

function getTimeLeft(dateISO: string) {
  const target = new Date(`${dateISO}T09:00:00`).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, mins };
}

function daysBeforeEvent(eventISO: string, deadlineISO: string): number {
  const e = new Date(`${eventISO}T00:00:00`).getTime();
  const d = new Date(`${deadlineISO}T00:00:00`).getTime();
  return Math.round((e - d) / (1000 * 60 * 60 * 24));
}

export const CountdownTab: React.FC<CountdownTabProps> = ({
  plan,
  onToggleTask,
  onToastSuccess,
}) => {
  const { input, finalDraft } = plan;
  const [countdown, setCountdown] = useState(() => getTimeLeft(input.date));
  const [showCriticalOnly, setShowCriticalOnly] = useState(false);

  useEffect(() => {
    setCountdown(getTimeLeft(input.date));
    const timer = setInterval(() => setCountdown(getTimeLeft(input.date)), 60_000);
    return () => clearInterval(timer);
  }, [input.date]);

  const tasks = showCriticalOnly
    ? finalDraft.checklist.filter((c) => !c.done && c.priority === 'high')
    : finalDraft.checklist;

  const buckets: Array<{ id: string; title: string; subtitle: string; items: ChecklistItem[] }> = [
    {
      id: 't14',
      title: 'T-14 Days & Earlier · Foundation & Permissions',
      subtitle: 'NOCs, primary venue & anchor vendor locks',
      items: tasks.filter((c) => daysBeforeEvent(input.date, c.deadline) >= 10),
    },
    {
      id: 't7',
      title: 'T-7 Days · Headcount, Catering & Backup',
      subtitle: 'Confirm quantities, rain/power fallbacks & passes',
      items: tasks.filter((c) => {
        const d = daysBeforeEvent(input.date, c.deadline);
        return d >= 3 && d < 10;
      }),
    },
    {
      id: 't1',
      title: 'T-1 Day · Tech Check & Kits',
      subtitle: 'Sound check, badges, first-aid & volunteer brief',
      items: tasks.filter((c) => {
        const d = daysBeforeEvent(input.date, c.deadline);
        return d >= 1 && d < 3;
      }),
    },
    {
      id: 'day0',
      title: 'Event Day · Showtime Execution',
      subtitle: 'On-ground setup, gate open & curfew wrap',
      items: tasks.filter((c) => daysBeforeEvent(input.date, c.deadline) <= 0),
    },
  ];

  const criticalBlockers = finalDraft.checklist.filter(
    (c) => !c.done && c.priority === 'high'
  );

  const handleDownloadMilestones = () => {
    downloadCountdownMilestonesIcs(plan);
    onToastSuccess('Downloaded milestone reminders (.ics)!');
  };

  return (
    <div className="space-y-5">
      {/* Live Countdown Banner */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-base font-bold">T-Minus Countdown Board</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Event Date: <span className="font-mono-tabular font-semibold">{input.date}</span> · {criticalBlockers.length} critical-path blocker(s) open
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="px-4 py-2 rounded-xl border font-mono-tabular text-center"
            style={{ borderColor: 'var(--tt-border)' }}
          >
            <span className="block text-lg font-extrabold" style={{ color: 'var(--tt-primary)' }}>
              T-{countdown.days}d {countdown.hours}h {countdown.mins}m
            </span>
          </div>

          <button
            type="button"
            onClick={handleDownloadMilestones}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl tt-btn-primary text-xs font-bold cursor-pointer"
          >
            <BellPlus className="w-4 h-4" />
            Milestones (.ics + VALARM)
          </button>
        </div>
      </div>

      {/* Filter & Critical Path Callout */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#E5384F]" />
          <span className="font-semibold">
            Critical Path Sequence: NOC &amp; Venue → Vendor Advance → Hydration/Power → Stage Check
          </span>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
          <input
            type="checkbox"
            checked={showCriticalOnly}
            onChange={(e) => setShowCriticalOnly(e.target.checked)}
            style={{ accentColor: 'var(--tt-primary)' }}
          />
          <span>Show open critical blockers only</span>
        </label>
      </div>

      {/* T-14 / T-7 / T-1 / Event Day Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {buckets.map((bucket) => (
          <div key={bucket.id} className="glass-card p-5 space-y-3">
            <div>
              <h4 className="font-display text-sm font-bold">{bucket.title}</h4>
              <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                {bucket.subtitle}
              </p>
            </div>

            {bucket.items.length === 0 ? (
              <p className="text-xs py-3 border-t" style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-muted)' }}>
                No tasks in this window{showCriticalOnly ? ' matching filter.' : '.'}
              </p>
            ) : (
              <ul className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--tt-border)' }}>
                {bucket.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(item.id)}
                      className="w-full text-left flex items-start gap-2.5 text-xs cursor-pointer hover:opacity-85"
                    >
                      {item.done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--tt-muted)' }} />
                      )}
                      <div className="min-w-0 flex-1">
                        <span className={item.done ? 'line-through opacity-60' : 'font-medium'}>
                          {item.task}
                        </span>
                        <span
                          className="block text-[11px] font-mono-tabular mt-0.5"
                          style={{ color: 'var(--tt-muted)' }}
                        >
                          Due {item.deadline} · {item.assignee} · {item.priority.toUpperCase()}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
