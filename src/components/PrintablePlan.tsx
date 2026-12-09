import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { FullPlanResult } from '../types/planner';
import { TeenTigadaLogo } from './TeenTigadaLogo';

interface PrintablePlanProps {
  plan: FullPlanResult | null;
}

export const PrintablePlan: React.FC<PrintablePlanProps> = ({ plan }) => {
  if (!plan) return null;
  const { input, finalDraft, verified } = plan;
  const likelyTotal = finalDraft.budget.reduce((s, b) => s + (Number(b.likely) || 0), 0);

  return (
    <div className="hidden print-only p-6 text-slate-900 bg-white space-y-6">
      {/* Printed PDF Header with TeenTigada SVG Logo */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
        <TeenTigadaLogo
          state={verified ? 'approved' : 'idle'}
          size="md"
          showWordmark={true}
          showTagline={true}
        />
        <div className="text-right text-xs space-y-1">
          <div className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider">
            {verified ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Plan Verified</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Finalized with Warnings</span>
              </>
            )}
          </div>
          <p className="font-mono-tabular text-slate-600">
            Generated {new Date().toLocaleDateString('en-IN')}
          </p>
        </div>
      </div>

      {/* Event Summary */}
      <div className="grid grid-cols-4 gap-3 text-xs border border-slate-200 rounded-lg p-3">
        <div>
          <span className="text-slate-500 block">Event</span>
          <strong className="text-sm">
            {input.eventName || input.eventType}
          </strong>
        </div>
        <div>
          <span className="text-slate-500 block">Date &amp; Setting</span>
          <strong className="font-mono-tabular">
            {input.date} · {input.venueType || 'indoor'}
            {input.city ? ` · ${input.city}` : ''}
          </strong>
        </div>
        <div>
          <span className="text-slate-500 block">Guests</span>
          <strong className="font-mono-tabular">{input.guests}</strong>
        </div>
        <div>
          <span className="text-slate-500 block">Budget (Likely / Cap)</span>
          <strong className="font-mono-tabular">
            ₹{likelyTotal.toLocaleString('en-IN')} / ₹{input.totalBudget.toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      {/* Schedule Run-Sheet */}
      <div className="print-break-inside-avoid">
        <h2 className="font-display text-base font-bold mb-2">Event-Day Schedule &amp; Run-Sheet</h2>
        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="border border-slate-300 px-2.5 py-1.5">Time</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Activity</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Owner</th>
            </tr>
          </thead>
          <tbody>
            {finalDraft.schedule.map((s, i) => (
              <tr key={i}>
                <td className="border border-slate-300 px-2.5 py-1.5 font-mono-tabular whitespace-nowrap">
                  {s.start_time} – {s.end_time}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5">{s.activity}</td>
                <td className="border border-slate-300 px-2.5 py-1.5">{s.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Budget Breakdown */}
      <div className="print-break-inside-avoid">
        <h2 className="font-display text-base font-bold mb-2">INR Budget Split</h2>
        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="border border-slate-300 px-2.5 py-1.5">Category</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right">Min</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right">Likely</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right">Max</th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right">%</th>
            </tr>
          </thead>
          <tbody>
            {finalDraft.budget.map((b, i) => (
              <tr key={i}>
                <td className="border border-slate-300 px-2.5 py-1.5">
                  <strong>{b.category}</strong> — {b.notes}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono-tabular">
                  ₹{b.min.toLocaleString('en-IN')}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono-tabular font-bold">
                  ₹{b.likely.toLocaleString('en-IN')}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono-tabular">
                  ₹{b.max.toLocaleString('en-IN')}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono-tabular">
                  {b.percent}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Checklist */}
      <div className="print-break-inside-avoid">
        <h2 className="font-display text-base font-bold mb-2">Pre-Event &amp; Volunteer Checklist</h2>
        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="border border-slate-300 px-2.5 py-1.5">Done</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Task</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Deadline</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Lead</th>
              <th className="border border-slate-300 px-2.5 py-1.5">Priority</th>
            </tr>
          </thead>
          <tbody>
            {finalDraft.checklist.map((c) => (
              <tr key={c.id}>
                <td className="border border-slate-300 px-2.5 py-1.5 text-center">
                  {c.done ? '✓' : '☐'}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5">{c.task}</td>
                <td className="border border-slate-300 px-2.5 py-1.5 font-mono-tabular whitespace-nowrap">
                  {c.deadline}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5">{c.assignee}</td>
                <td className="border border-slate-300 px-2.5 py-1.5 uppercase">{c.priority}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
