import React, { useState } from 'react';
import { Calendar, Clock, IndianRupee, MapPin, Play, RotateCcw, Sparkles, Users } from 'lucide-react';
import type { EventInput, EventType, VenueType } from '../types/planner';

interface EventFormProps {
  value: EventInput;
  onChange: (next: EventInput) => void;
  onSubmit: (validInput: EventInput) => void;
  onLoadSample: () => void;
  isPlanning: boolean;
  hasPlan: boolean;
  isSamplePlan: boolean;
}

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'college fest', label: 'College Fest' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'birthday party', label: 'Birthday Party' },
  { value: 'wedding function', label: 'Wedding Function' },
  { value: 'other', label: 'Other Event' },
];

export function getFutureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export const EventForm: React.FC<EventFormProps> = ({
  value,
  onChange,
  onSubmit,
  onLoadSample,
  isPlanning,
  hasPlan,
  isSamplePlan,
}) => {
  const [errors, setErrors] = useState<Partial<Record<keyof EventInput, string>>>({});
  const todayISO = new Date().toISOString().slice(0, 10);

  const validate = (input: EventInput): boolean => {
    const nextErrors: Partial<Record<keyof EventInput, string>> = {};
    if (!input.date) {
      nextErrors.date = 'Select an event date.';
    } else if (input.date < todayISO) {
      nextErrors.date = 'Event date cannot be in the past.';
    }

    if (!Number.isFinite(input.totalBudget) || input.totalBudget <= 0) {
      nextErrors.totalBudget = 'Budget must be greater than ₹0.';
    }

    if (!Number.isFinite(input.guests) || input.guests < 1) {
      nextErrors.guests = 'At least 1 guest is required.';
    }

    if (input.durationHours !== undefined && (input.durationHours < 1 || input.durationHours > 72)) {
      nextErrors.durationHours = 'Duration must be between 1 and 72 hours.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate(value)) {
      onSubmit(value);
    }
  };

  const perGuest =
    value.guests > 0 && value.totalBudget > 0
      ? Math.round(value.totalBudget / value.guests)
      : 0;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="glass-card p-6 space-y-4 hover-lift"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-700/60">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Event Brief
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Instant sample or live Gemini trio
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setErrors({});
            onLoadSample();
          }}
          disabled={isPlanning}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-indigo-200 dark:border-indigo-700/70 bg-indigo-50/80 dark:bg-indigo-950/50 text-[#3B2FBF] dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Example event
        </button>
      </div>

      {/* Event Name */}
      <div>
        <label
          htmlFor="event-name"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Event title <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          id="event-name"
          type="text"
          value={value.eventName || ''}
          onChange={(e) => onChange({ ...value, eventName: e.target.value })}
          placeholder="e.g. Aarohan Tech & Cultural Night"
          disabled={isPlanning}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
        />
      </div>

      {/* Event Type */}
      <div>
        <label
          htmlFor="event-type"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Event type
        </label>
        <select
          id="event-type"
          value={value.eventType}
          onChange={(e) => onChange({ ...value, eventType: e.target.value as EventType })}
          disabled={isPlanning}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
        >
          {EVENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* Date & Duration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="event-date"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-[#3B2FBF] dark:text-indigo-300" />
            Event date
          </label>
          <input
            id="event-date"
            type="date"
            min={todayISO}
            value={value.date}
            onChange={(e) => {
              setErrors((prev) => ({ ...prev, date: undefined }));
              onChange({ ...value, date: e.target.value });
            }}
            disabled={isPlanning}
            className="w-full px-3 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
          />
          {errors.date && (
            <p className="mt-1 text-xs text-[#E5384F] font-medium">{errors.date}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-duration"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-[#F5A623]" />
            Duration (hrs)
          </label>
          <input
            id="event-duration"
            type="number"
            min={1}
            max={72}
            value={value.durationHours ?? 5}
            onChange={(e) =>
              onChange({
                ...value,
                durationHours: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            disabled={isPlanning}
            className="w-full px-3 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
          />
          {errors.durationHours && (
            <p className="mt-1 text-xs text-[#E5384F] font-medium">{errors.durationHours}</p>
          )}
        </div>
      </div>

      {/* Budget INR & Guests */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="event-budget"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Total budget (INR)
          </label>
          <input
            id="event-budget"
            type="number"
            min={1}
            step={100}
            value={value.totalBudget || ''}
            onChange={(e) => {
              setErrors((prev) => ({ ...prev, totalBudget: undefined }));
              onChange({ ...value, totalBudget: Number(e.target.value) });
            }}
            disabled={isPlanning}
            className="w-full px-3 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
          />
          {errors.totalBudget && (
            <p className="mt-1 text-xs text-[#E5384F] font-medium">{errors.totalBudget}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="event-guests"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            <Users className="w-3.5 h-3.5 text-[#E5384F]" />
            Guests
          </label>
          <input
            id="event-guests"
            type="number"
            min={1}
            value={value.guests || ''}
            onChange={(e) => {
              setErrors((prev) => ({ ...prev, guests: undefined }));
              onChange({ ...value, guests: Math.floor(Number(e.target.value)) });
            }}
            disabled={isPlanning}
            className="w-full px-3 py-2 text-sm font-mono-tabular rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
          />
          {errors.guests && (
            <p className="mt-1 text-xs text-[#E5384F] font-medium">{errors.guests}</p>
          )}
        </div>
      </div>

      {perGuest > 0 && (
        <div className="flex items-center justify-between text-xs px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200/60 dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">Per-guest cap</span>
          <span
            className={`font-mono-tabular font-bold ${
              perGuest < 150
                ? 'text-[#D97706] dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            ₹{perGuest.toLocaleString('en-IN')} / guest
          </span>
        </div>
      )}

      {/* City & Venue Type */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="event-city"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            City <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            id="event-city"
            type="text"
            value={value.city || ''}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
            placeholder="e.g. Pune, Bengaluru"
            disabled={isPlanning}
            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B2FBF]/30 focus:border-[#3B2FBF]"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Venue setting
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['indoor', 'outdoor'] as VenueType[]).map((vt) => (
              <button
                key={vt}
                type="button"
                disabled={isPlanning}
                onClick={() => onChange({ ...value, venueType: vt })}
                className={`py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                  value.venueType === vt
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {vt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Action */}
      <button
        type="submit"
        disabled={isPlanning}
        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#3B2FBF] to-[#5243E8] hover:from-[#3227A8] hover:to-[#4335D1] text-white text-sm font-bold shadow-md shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isPlanning ? (
          'Agents collaborating...'
        ) : isSamplePlan ? (
          <>
            <Play className="w-4 h-4" />
            Generate Live with AI Agents
          </>
        ) : hasPlan ? (
          <>
            <RotateCcw className="w-4 h-4" />
            Regenerate Live Plan
          </>
        ) : (
          <>
            <Play className="w-4 h-4" />
            Generate Live Plan
          </>
        )}
      </button>
    </form>
  );
};
