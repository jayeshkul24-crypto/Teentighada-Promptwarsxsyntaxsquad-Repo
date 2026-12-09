import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gavel,
  MessageSquareWarning,
  XCircle,
} from 'lucide-react';
import type { AgentLogEntry, MastermindStep, ReviewIssue } from '../types/planner';
import { AgentAvatar } from './AgentAvatar';
import { TeenTigadaLogo } from './TeenTigadaLogo';

interface AgentActivityFeedProps {
  logs: AgentLogEntry[];
  steps: MastermindStep[];
  isPlanning: boolean;
  verified: boolean;
  revisionsCount: number;
  hasPlan: boolean;
  isSample?: boolean;
  onAppealIssue: (appealText: string) => void;
}

const AGENT_BUBBLE_THEME: Record<
  AgentLogEntry['agent'],
  { bubble: string; nameColor: string }
> = {
  Mastermind: {
    bubble:
      'bg-indigo-50/90 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/60',
    nameColor: 'text-[#3B2FBF] dark:text-indigo-300',
  },
  Workhorse: {
    bubble:
      'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60',
    nameColor: 'text-[#B45309] dark:text-amber-300',
  },
  "Devil's Advocate": {
    bubble:
      'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/80 dark:border-rose-800/60',
    nameColor: 'text-[#E5384F] dark:text-rose-300',
  },
  Verifier: {
    bubble:
      'bg-slate-100/90 dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-700/70',
    nameColor: 'text-slate-700 dark:text-slate-200',
  },
};

export const AgentActivityFeed: React.FC<AgentActivityFeedProps> = ({
  logs,
  steps,
  isPlanning,
  verified,
  revisionsCount,
  hasPlan,
  isSample,
  onAppealIssue,
}) => {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [customAppeal, setCustomAppeal] = useState('');

  const latestRound = logs.reduce((max, l) => Math.max(max, l.round), 0);

  return (
    <section
      aria-label="Live Agent Activity"
      className="glass-card p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-700/60">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Agent War Room
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mastermind, Workhorse, and Devil&apos;s Advocate live chat feed
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-300">
          {isSample && (
            <span className="font-semibold text-[#3B2FBF] dark:text-indigo-300">
              Sample plan
            </span>
          )}
          {latestRound > 0 && (
            <>
              {isSample && <span aria-hidden="true">·</span>}
              <span className="font-mono-tabular">Round {latestRound} / 2</span>
            </>
          )}
          {hasPlan && !isPlanning && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Revisions made: {revisionsCount}</span>
            </>
          )}
        </div>
      </div>

      {/* Skeleton Shimmer Loader during live planning */}
      {isPlanning && (
        <div className="my-4 p-4 rounded-2xl border border-indigo-200/70 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 space-y-3">
          <div className="flex items-center gap-4">
            <TeenTigadaLogo state="working" size="sm" showWordmark={true} showTagline={false} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Agents collaborating in real time...
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Schedule &amp; budget appear as soon as Workhorse finishes Draft 1.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="h-3 rounded-full bg-indigo-200/70 dark:bg-indigo-900/50 skeleton-shimmer" />
            <div className="h-3 rounded-full bg-amber-200/70 dark:bg-amber-900/50 skeleton-shimmer" />
            <div className="h-3 rounded-full bg-rose-200/70 dark:bg-rose-900/50 skeleton-shimmer" />
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isPlanning && logs.length === 0 && (
        <div className="py-10 text-center max-w-md mx-auto space-y-3">
          <div className="flex justify-center gap-3">
            <AgentAvatar agent="Mastermind" size={44} />
            <AgentAvatar agent="Workhorse" size={44} />
            <AgentAvatar agent="Devil's Advocate" size={44} />
          </div>
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Your three-agent planning team is on standby
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Tap <strong className="text-slate-800 dark:text-slate-200">Example event</strong> to preview a complete verified fest plan instantly, or click <strong className="text-slate-800 dark:text-slate-200">Generate Live Plan</strong> to run Gemini in real time.
          </p>
        </div>
      )}

      {/* Mastermind Workstreams */}
      {steps.length > 0 && (
        <div className="mt-4 mb-4 pb-4 border-b border-slate-200/70 dark:border-slate-700/60">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Mastermind Blueprint ({steps.length} tracks)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {steps.map((step, idx) => (
              <div
                key={step.id || idx}
                className="p-2.5 rounded-xl bg-white/60 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                    {idx + 1}. {step.title}
                  </span>
                  <span className="text-[11px] font-semibold text-[#3B2FBF] dark:text-indigo-300 shrink-0">
                    {step.assigned_to}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                  {step.instructions}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Bubbles Feed */}
      {logs.length > 0 && (
        <div className="mt-3 space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {logs.map((entry) => {
            const theme = AGENT_BUBBLE_THEME[entry.agent];
            const hasIssues = entry.issues && entry.issues.length > 0;
            const isExpanded = expandedLogId === entry.id;

            return (
              <div key={entry.id} className="flex items-start gap-3">
                <AgentAvatar agent={entry.agent} size={38} />

                <div
                  className={`flex-1 min-w-0 p-3.5 rounded-2xl rounded-tl-sm border ${theme.bubble}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${theme.nameColor}`}>{entry.agent}</span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {entry.round === 0 ? 'Strategy' : `Round ${entry.round}`}
                      </span>
                      <span className="text-slate-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-slate-400 dark:text-slate-500">
                        {entry.timestamp}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {entry.status === 'working' && (
                        <span className="inline-flex items-center gap-1 text-[#3B2FBF] dark:text-indigo-300">
                          <span className="inline-flex gap-0.5 items-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot-1" />
                            <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot-2" />
                            <span className="w-1.5 h-1.5 rounded-full bg-current typing-dot-3" />
                          </span>
                          <span className="ml-1">Typing</span>
                        </span>
                      )}
                      {entry.status === 'done' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Done
                        </span>
                      )}
                      {entry.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approved
                        </span>
                      )}
                      {entry.status === 'warning' && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Flagged
                        </span>
                      )}
                      {entry.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 text-[#E5384F] dark:text-rose-400">
                          <XCircle className="w-3.5 h-3.5" />
                          Challenged
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                    {entry.headline}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    {entry.detail}
                  </p>

                  {hasIssues && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setExpandedLogId(isExpanded ? null : entry.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B2FBF] dark:text-indigo-300 hover:underline cursor-pointer"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5" />
                        {isExpanded
                          ? 'Hide details'
                          : `Inspect ${entry.issues!.length} issue(s)`}
                      </button>

                      {isExpanded && (
                        <div className="mt-2 space-y-2">
                          {entry.issues!.map((issue: ReviewIssue) => (
                            <div
                              key={issue.id}
                              className="p-2.5 rounded-xl bg-white/85 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                                    <span className="uppercase text-[10px] tracking-wide text-[#E5384F] dark:text-rose-400">
                                      {issue.severity}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="capitalize">{issue.section}</span>
                                    {issue.confirmed_by_code && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-slate-500 dark:text-slate-400">
                                          Code check
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <p className="text-slate-700 dark:text-slate-300">
                                    {issue.problem}
                                  </p>
                                  <p className="text-slate-500 dark:text-slate-400">
                                    Fix: {issue.suggested_fix}
                                  </p>
                                </div>

                                {hasPlan && !isPlanning && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAppealIssue(
                                        `Appeal regarding "${issue.problem}": keep/allow this with a safe workaround`
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    <Gavel className="w-3 h-3" />
                                    Appeal
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Appeal Bar */}
      {hasPlan && !isPlanning && (
        <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-slate-700/60">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customAppeal}
              onChange={(e) => setCustomAppeal(e.target.value)}
              placeholder='Appeal to the trio (e.g. "I really want a DJ" or "Keep outdoor lights")'
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
            />
            <button
              type="button"
              disabled={!customAppeal.trim()}
              onClick={() => {
                onAppealIssue(customAppeal.trim());
                setCustomAppeal('');
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/80 dark:bg-rose-950/40 text-[#E5384F] dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Gavel className="w-3.5 h-3.5" />
              Appeal
            </button>
          </div>
          {!verified && (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
              Finalized after 2 rounds with remaining warnings. Use Appeal or Agent Court to patch any open risk.
            </p>
          )}
        </div>
      )}
    </section>
  );
};
