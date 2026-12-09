import React from 'react';
import { Check } from 'lucide-react';

export type WorkflowStage = 'idle' | 'plan' | 'build' | 'challenge' | 'fix' | 'verified';

interface ProgressStepperProps {
  stage: WorkflowStage;
  verified: boolean;
}

const STEPS: { id: Exclude<WorkflowStage, 'idle'>; label: string }[] = [
  { id: 'plan', label: 'Plan' },
  { id: 'build', label: 'Build' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'fix', label: 'Fix' },
  { id: 'verified', label: 'Verified' },
];

export const ProgressStepper: React.FC<ProgressStepperProps> = ({ stage, verified }) => {
  const activeIdx =
    stage === 'idle' ? -1 : STEPS.findIndex((s) => s.id === stage);

  return (
    <div
      aria-label="Planning workflow progress"
      className="glass-card px-4 py-3 flex items-center justify-between gap-2 overflow-x-auto"
    >
      {STEPS.map((step, idx) => {
        const isDone =
          stage === 'verified'
            ? true
            : activeIdx > idx;
        const isCurrent = activeIdx === idx && stage !== 'verified';
        const isVerifiedEnd = step.id === 'verified' && stage === 'verified';

        const circleClass = isVerifiedEnd
          ? verified
            ? 'bg-emerald-600 text-white ring-4 ring-emerald-500/20'
            : 'bg-amber-500 text-white ring-4 ring-amber-500/20'
          : isDone
          ? 'bg-[#3B2FBF] text-white'
          : isCurrent
          ? 'bg-[#F5A623] text-slate-950 ring-4 ring-amber-400/25'
          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400';

        return (
          <React.Fragment key={step.id}>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center transition-all ${circleClass}`}
              >
                {isDone || isVerifiedEnd ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  idx + 1
                )}
              </span>
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  isCurrent || isVerifiedEnd
                    ? 'text-slate-900 dark:text-white'
                    : isDone
                    ? 'text-[#3B2FBF] dark:text-indigo-300'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {step.id === 'verified' && stage === 'verified' && !verified
                  ? 'Finalized'
                  : step.label}
              </span>
            </div>
            {idx < STEPS.length - 1 && (
              <div
                aria-hidden="true"
                className={`h-0.5 flex-1 min-w-[16px] rounded-full transition-colors ${
                  activeIdx > idx || stage === 'verified'
                    ? 'bg-[#3B2FBF] dark:bg-indigo-400'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
