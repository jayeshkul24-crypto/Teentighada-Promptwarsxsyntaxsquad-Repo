import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Languages,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import type {
  ChecklistItem,
  IndiaFlag,
  TranslatedVolunteerBundle,
  VolunteerLanguage,
} from '../types/planner';

interface ChecklistTabProps {
  checklist: ChecklistItem[];
  indiaFlags: IndiaFlag[];
  language: VolunteerLanguage;
  translation: TranslatedVolunteerBundle | null;
  translating: boolean;
  onSelectLanguage: (lang: VolunteerLanguage) => void;
  onToggleTask: (taskId: string) => void;
  onUpdateAssignee: (taskId: string, assignee: string) => void;
}

const LANGUAGES: VolunteerLanguage[] = ['English', 'Hinglish', 'Marathi'];

export const ChecklistTab: React.FC<ChecklistTabProps> = ({
  checklist,
  indiaFlags,
  language,
  translation,
  translating,
  onSelectLanguage,
  onToggleTask,
  onUpdateAssignee,
}) => {
  const completedCount = checklist.filter((t) => t.done).length;
  const totalCount = checklist.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Progress Ring SVG math
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - progressPct / 100);

  const grouped = checklist.reduce<Record<string, ChecklistItem[]>>((acc, item) => {
    const key = item.deadline || 'Unscheduled';
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const sortedDeadlines = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

  return (
    <div className="space-y-6">
      {/* Progress Ring + Language Switcher */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 shrink-0">
            <svg width={64} height={64} viewBox="0 0 64 64" role="img" aria-label={`Checklist ${progressPct}% complete`}>
              <circle
                cx={32}
                cy={32}
                r={ringR}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth={6}
              />
              <circle
                cx={32}
                cy={32}
                r={ringR}
                fill="none"
                stroke="#3B2FBF"
                strokeWidth={6}
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 32 32)"
                style={{ transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono-tabular text-xs font-extrabold text-slate-900 dark:text-white">
              {progressPct}%
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Execution Checklist
            </h3>
            <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 mt-0.5">
              {completedCount} of {totalCount} tasks completed
            </p>
          </div>
        </div>

        {/* Language Toggle */}
        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                disabled={translating}
                onClick={() => onSelectLanguage(lang)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  language === lang
                    ? 'bg-white dark:bg-slate-800 text-[#3B2FBF] dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          {translating && (
            <Loader2 className="w-4 h-4 animate-spin text-[#3B2FBF] dark:text-indigo-300" />
          )}
        </div>
      </div>

      {/* India Readiness Checks */}
      {indiaFlags.length > 0 && (
        <div className="glass-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              India Readiness &amp; Compliance Checks
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {indiaFlags.map((flag, i) => (
              <div
                key={`${flag.category}-${i}`}
                className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 flex items-start gap-2.5 text-xs"
              >
                {flag.level === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      flag.level === 'alert'
                        ? 'text-[#E5384F] dark:text-rose-400'
                        : 'text-[#D97706] dark:text-amber-400'
                    }`}
                  />
                )}
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{flag.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{flag.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Checklist Grouped by Deadline */}
      <div className="space-y-4">
        {sortedDeadlines.map((deadline) => (
          <div key={deadline} className="glass-card overflow-hidden">
            <div className="px-4 py-3 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 font-mono-tabular">
                <CalendarClock className="w-3.5 h-3.5 text-[#3B2FBF] dark:text-indigo-300" />
                <span>Due {deadline}</span>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                {grouped[deadline].filter((t) => t.done).length}/{grouped[deadline].length} done
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {grouped[deadline].map((item) => {
                const priorityText =
                  item.priority === 'high'
                    ? 'text-[#E5384F] dark:text-rose-400'
                    : item.priority === 'medium'
                    ? 'text-[#D97706] dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400';

                const displayTask = translation?.tasks?.[item.id] || item.task;

                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-white/60 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(item.id)}
                      className="flex items-start gap-3 text-left flex-1 cursor-pointer group"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all duration-200 ${
                          item.done
                            ? 'bg-emerald-600 border-emerald-600 text-white scale-105'
                            : 'border-slate-300 dark:border-slate-600 group-hover:border-[#3B2FBF]'
                        }`}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 5"
                            style={{
                              opacity: item.done ? 1 : 0,
                              transition: 'opacity 180ms ease',
                            }}
                          />
                        </svg>
                      </span>
                      <div>
                        <p
                          className={`text-sm font-medium transition-colors ${
                            item.done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {displayTask}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] mt-0.5">
                          <span className={`font-semibold uppercase ${priorityText}`}>
                            {item.priority} priority
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={item.assignee}
                        onChange={(e) => onUpdateAssignee(item.id, e.target.value)}
                        aria-label={`Assignee for ${item.task}`}
                        className="w-28 px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#3B2FBF]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
