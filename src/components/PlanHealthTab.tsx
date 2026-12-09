import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  HeartPulse,
  IndianRupee,
  ListChecks,
  ShieldAlert,
  Smile,
} from 'lucide-react';
import type {
  FullPlanResult,
  GuestPersonasResult,
  MurphyReport,
} from '../types/planner';

interface PlanHealthTabProps {
  plan: FullPlanResult;
  murphyReport: MurphyReport | null;
  personasResult: GuestPersonasResult | null;
  onJumpToTab: (tab: string) => void;
}

interface NextActionItem {
  id: string;
  title: string;
  detail: string;
  actionLabel: string;
  targetTab: string;
  severity: 'critical' | 'warn' | 'good';
}

export const PlanHealthTab: React.FC<PlanHealthTabProps> = ({
  plan,
  murphyReport,
  personasResult,
  onJumpToTab,
}) => {
  const { input, finalDraft, verified } = plan;
  const likelyTotal = finalDraft.budget.reduce((s, b) => s + (Number(b.likely) || 0), 0);
  const budgetUtilization = input.totalBudget > 0 ? Math.round((likelyTotal / input.totalBudget) * 100) : 100;
  const budgetOk = likelyTotal <= input.totalBudget && finalDraft.codeChecks.passed;

  const doneCount = finalDraft.checklist.filter((c) => c.done).length;
  const totalTasks = Math.max(1, finalDraft.checklist.length);
  const readinessPct = Math.round((doneCount / totalTasks) * 100);

  const resilienceScore = murphyReport ? murphyReport.resilience_score : null;
  const happinessScore = personasResult ? personasResult.overall_happiness_score : null;

  // Build dynamic "Top 3 things to fix next"
  const actions: NextActionItem[] = [];

  for (const issue of finalDraft.codeChecks.confirmedIssues) {
    actions.push({
      id: `code-${issue.id}`,
      title: issue.problem,
      detail: issue.suggested_fix,
      actionLabel:
        issue.section === 'budget'
          ? 'Open Budget'
          : issue.section === 'schedule'
          ? 'Open Schedule'
          : 'Fix in Checklist',
      targetTab:
        issue.section === 'budget'
          ? 'budget'
          : issue.section === 'schedule'
          ? 'schedule'
          : 'checklist',
      severity: 'critical',
    });
  }

  for (const iss of finalDraft.review.issues) {
    if (!iss.confirmed_by_code) {
      actions.push({
        id: `da-${iss.id}`,
        title: iss.problem,
        detail: iss.suggested_fix,
        actionLabel: 'Inspect Tab',
        targetTab:
          iss.section === 'budget'
            ? 'budget'
            : iss.section === 'schedule'
            ? 'schedule'
            : 'checklist',
        severity: iss.severity === 'critical' || iss.severity === 'high' ? 'critical' : 'warn',
      });
    }
  }

  const highPending = finalDraft.checklist.filter((c) => !c.done && c.priority === 'high');
  if (highPending.length > 0) {
    actions.push({
      id: 'pending-high',
      title: `${highPending.length} high-priority task(s) still pending`,
      detail: `Next due: "${highPending[0].task}" by ${highPending[0].deadline} (${highPending[0].assignee}).`,
      actionLabel: 'Open Checklist',
      targetTab: 'checklist',
      severity: 'warn',
    });
  }

  if (!murphyReport) {
    actions.push({
      id: 'run-murphy',
      title: 'Stress-test plan against rain, power cuts & vendor drop-outs',
      detail: 'Run Murphy Mode once to verify your Resilience Score and fallback buffers.',
      actionLabel: 'Run Murphy Mode',
      targetTab: 'murphy',
      severity: 'warn',
    });
  }

  if (!personasResult) {
    actions.push({
      id: 'run-personas',
      title: 'Simulate 5 guest archetypes before finalizing',
      detail: 'Check vegetarian catering, accessibility ramps, and late-arriver flow.',
      actionLabel: 'Run Guest Personas',
      targetTab: 'personas',
      severity: 'warn',
    });
  }

  if (actions.length === 0) {
    actions.push({
      id: 'all-clear',
      title: 'All automated gates and audits look healthy',
      detail: 'Send vendor RFQs, prepare your Emcee script, or generate WhatsApp invites.',
      actionLabel: 'Open Vendor Quote Kit',
      targetTab: 'quotes',
      severity: 'good',
    });
  }

  const top3 = actions.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* 5 Health Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        {/* 1. Verified Status */}
        <div className="glass-card p-4 hover-lift flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
              Quality Gate
            </span>
            {verified ? (
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            )}
          </div>
          <div className="mt-2">
            <p className="font-display text-base font-extrabold">
              {verified ? 'Plan Verified' : 'Needs Review'}
            </p>
            <p className="text-[11px] font-mono-tabular mt-0.5" style={{ color: 'var(--tt-muted)' }}>
              Risk {finalDraft.review.risk_score}/100 · {finalDraft.review.approved ? 'DA Approved' : 'DA Flagged'}
            </p>
          </div>
        </div>

        {/* 2. Budget Health */}
        <div className="glass-card p-4 hover-lift flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
              Budget Health
            </span>
            <IndianRupee className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
          </div>
          <div className="mt-2">
            <p
              className={`font-mono-tabular text-lg font-extrabold ${
                budgetOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#E5384F]'
              }`}
            >
              {budgetUtilization}% used
            </p>
            <p className="text-[11px] font-mono-tabular mt-0.5" style={{ color: 'var(--tt-muted)' }}>
              ₹{likelyTotal.toLocaleString('en-IN')} / ₹{input.totalBudget.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* 3. Resilience Score */}
        <div className="glass-card p-4 hover-lift flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
              Resilience Score
            </span>
            <ShieldAlert className="w-4 h-4" style={{ color: 'var(--tt-accent)' }} />
          </div>
          <div className="mt-2">
            {resilienceScore !== null ? (
              <>
                <p className="font-mono-tabular text-lg font-extrabold">{resilienceScore}/100</p>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--tt-muted)' }}>
                  Murphy disaster test
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-sm font-bold">Not tested yet</p>
                <button
                  type="button"
                  onClick={() => onJumpToTab('murphy')}
                  className="text-[11px] font-semibold underline mt-0.5 cursor-pointer"
                  style={{ color: 'var(--tt-primary)' }}
                >
                  Run Murphy Mode
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4. Guest Happiness */}
        <div className="glass-card p-4 hover-lift flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
              Guest Happiness
            </span>
            <Smile className="w-4 h-4" style={{ color: 'var(--tt-secondary)' }} />
          </div>
          <div className="mt-2">
            {happinessScore !== null ? (
              <>
                <p className="font-mono-tabular text-lg font-extrabold">{happinessScore}/10</p>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--tt-muted)' }}>
                  5 guest personas
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-sm font-bold">Not simulated</p>
                <button
                  type="button"
                  onClick={() => onJumpToTab('personas')}
                  className="text-[11px] font-semibold underline mt-0.5 cursor-pointer"
                  style={{ color: 'var(--tt-primary)' }}
                >
                  Run Personas
                </button>
              </>
            )}
          </div>
        </div>

        {/* 5. Readiness % */}
        <div className="glass-card p-4 hover-lift flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
              Readiness %
            </span>
            <ListChecks className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <p className="font-mono-tabular text-lg font-extrabold">{readinessPct}%</p>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.max(4, readinessPct)}%` }}
              />
            </div>
            <p className="text-[11px] font-mono-tabular mt-1" style={{ color: 'var(--tt-muted)' }}>
              {doneCount}/{totalTasks} tasks done
            </p>
          </div>
        </div>
      </div>

      {/* Top 3 Things To Fix Next */}
      <div className="glass-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-sm font-bold">Top 3 Things to Fix Next</h3>
          </div>
          <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
            Live action priority
          </span>
        </div>

        <div className="space-y-2.5">
          {top3.map((item, idx) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3"
              style={{ borderColor: 'var(--tt-border)' }}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {item.severity === 'good' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <span
                    className="w-5 h-5 rounded-full text-white font-mono-tabular text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor:
                        item.severity === 'critical' ? '#E5384F' : 'var(--tt-secondary)',
                    }}
                  >
                    {idx + 1}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold">{item.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--tt-muted)' }}>
                    {item.detail}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onJumpToTab(item.targetTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl tt-btn-primary text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.actionLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Launch Strip for Core & New Tools */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { tab: 'quotes', title: 'Vendor Quote Kit', sub: 'WhatsApp & Email RFQs' },
          { tab: 'spend', title: 'Live Spend Tracker', sub: 'Actuals vs Planned' },
          { tab: 'countdown', title: 'T-Minus Countdown', sub: 'T-14/7/1 + .ics alerts' },
          { tab: 'invite', title: 'Invite Studio', sub: 'Card + QR Code PNG' },
        ].map((card) => (
          <button
            key={card.tab}
            type="button"
            onClick={() => onJumpToTab(card.tab)}
            className="glass-card p-3.5 text-left hover-lift cursor-pointer"
          >
            <span className="block text-xs font-bold">{card.title}</span>
            <span className="block text-[11px] mt-0.5" style={{ color: 'var(--tt-muted)' }}>
              {card.sub}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
