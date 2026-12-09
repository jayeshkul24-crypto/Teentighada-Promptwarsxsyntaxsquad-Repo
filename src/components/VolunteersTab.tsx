import React, { useState } from 'react';
import { Check, Copy, FileDown, Languages, Loader2, MessageCircle, Users } from 'lucide-react';
import type {
  ChecklistItem,
  EventInput,
  ScheduleItem,
  TranslatedVolunteerBundle,
  VolunteerLanguage,
} from '../types/planner';

interface VolunteersTabProps {
  input: EventInput;
  checklist: ChecklistItem[];
  schedule: ScheduleItem[];
  language: VolunteerLanguage;
  translation: TranslatedVolunteerBundle | null;
  translating: boolean;
  onSelectLanguage: (lang: VolunteerLanguage) => void;
  onDownloadPdfRunSheet: () => void;
}

const LANGUAGES: VolunteerLanguage[] = ['English', 'Hinglish', 'Marathi'];

export const VolunteersTab: React.FC<VolunteersTabProps> = ({
  input,
  checklist,
  schedule,
  language,
  translation,
  translating,
  onSelectLanguage,
  onDownloadPdfRunSheet,
}) => {
  const [copiedPerson, setCopiedPerson] = useState<string | null>(null);

  const eventLabel = input.eventName?.trim() || `${input.eventType} (${input.date})`;

  const byVolunteer = checklist.reduce<Record<string, ChecklistItem[]>>((acc, task) => {
    const person = (task.assignee || 'Coordinator').trim();
    if (!acc[person]) acc[person] = [];
    acc[person].push(task);
    return acc;
  }, {});

  const volunteers = Object.keys(byVolunteer).sort();

  const buildWhatsAppMessage = (person: string, tasks: ChecklistItem[]) => {
    const header =
      language === 'Hinglish'
        ? `Hi ${person}! *${eventLabel}* (${input.date}) ke liye aapke TeenTigada tasks:`
        : language === 'Marathi'
        ? `नमस्कार ${person}! *${eventLabel}* (${input.date}) साठी तुमची TeenTigada कामे:`
        : `Hi ${person}! Here is your TeenTigada briefing for *${eventLabel}* on ${input.date}:`;

    const lines = tasks.map((t) => {
      const taskText = translation?.tasks?.[t.id] || t.task;
      return `• ${person}: ${taskText} (${t.deadline}) [${t.priority.toUpperCase()}]${
        t.done ? ' ✅' : ''
      }`;
    });

    const matchingSlots = schedule.filter((s) =>
      s.owner.toLowerCase().includes(person.toLowerCase())
    );
    const slotSection =
      matchingSlots.length > 0
        ? `\n\n${language === 'Marathi' ? 'कार्यक्रम वेळापत्रक:' : 'Event-day slots:'}\n${matchingSlots
            .map(
              (s) =>
                `• ${s.start_time}–${s.end_time}: ${
                  translation?.schedule_labels?.[s.activity] || s.activity
                }`
            )
            .join('\n')}`
        : '';
    return `${header}\n\n${lines.join('\n')}${slotSection}\n\n— TeenTigada`;
  };

  const copyWhatsApp = async (person: string, tasks: ChecklistItem[]) => {
    const msg = buildWhatsAppMessage(person, tasks);
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedPerson(person);
      setTimeout(() => setCopiedPerson((curr) => (curr === person ? null : curr)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Volunteer Mode ({volunteers.length} Leads)
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Switch between English, Hinglish, and Marathi to copy native WhatsApp briefings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <Languages className="w-4 h-4 text-[#3B2FBF] dark:text-indigo-300" />
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  disabled={translating}
                  onClick={() => onSelectLanguage(lang)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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

          <button
            type="button"
            onClick={onDownloadPdfRunSheet}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3B2FBF] hover:bg-[#3126A3] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download Run-Sheet PDF
          </button>
        </div>
      </div>

      {/* Per-Volunteer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {volunteers.map((person) => {
          const tasks = byVolunteer[person];
          const msg = buildWhatsAppMessage(person, tasks);
          const isCopied = copiedPerson === person;

          return (
            <div
              key={person}
              className="glass-card p-4 flex flex-col justify-between gap-3 hover-lift"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-[#3B2FBF] dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
                      {person.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {person}
                      </h4>
                      <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        {tasks.length} task(s) · {language}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyWhatsApp(person, tasks)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'Copied!' : 'Copy WhatsApp'}
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Message ({language})</span>
                  </div>
                  {msg}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
