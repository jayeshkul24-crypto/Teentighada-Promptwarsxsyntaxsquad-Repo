import React, { useState } from 'react';
import {
  CheckSquare,
  Flame,
  Loader2,
  Phone,
  ShieldCheck,
  Square,
  Users,
} from 'lucide-react';
import type { EventInput, SafetyPackResult, ScheduleItem } from '../types/planner';

interface SafetyPackTabProps {
  input: EventInput;
  schedule: ScheduleItem[];
  cachedResult: SafetyPackResult | null;
  onCacheResult: (res: SafetyPackResult) => void;
}

export const SafetyPackTab: React.FC<SafetyPackTabProps> = ({
  input,
  schedule,
  cachedResult,
  onCacheResult,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSafety = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input, schedule }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Safety Pack generation failed.');
      onCacheResult(data as SafetyPackResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Safety Pack failed.');
    } finally {
      setLoading(false);
    }
  };

  const updateContact = (idx: number, val: string) => {
    if (!cachedResult) return;
    const nextContacts = cachedResult.emergency_contacts.map((c, i) =>
      i === idx ? { ...c, placeholder: val } : c
    );
    onCacheResult({ ...cachedResult, emergency_contacts: nextContacts });
  };

  const toggleAccessItem = (id: string) => {
    if (!cachedResult) return;
    const nextList = cachedResult.accessibility_checklist.map((item) =>
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    onCacheResult({ ...cachedResult, accessibility_checklist: nextList });
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display text-base font-bold">Safety &amp; Accessibility Pack</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            One-page emergency contact sheet, crowd choke-points, fire/first-aid plan, and accessibility audit.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={generateSafety}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          {loading ? 'Building safety pack...' : cachedResult ? 'Regenerate Pack' : 'Generate Safety Pack'}
        </button>
      </div>

      {error && <p className="text-xs text-[#E5384F] font-medium px-1">{error}</p>}

      {loading && <div className="glass-card p-6 h-56 skeleton-shimmer" />}

      {!cachedResult && !loading && (
        <div className="glass-card p-8 text-center text-xs" style={{ color: 'var(--tt-muted)' }}>
          Lazy-loaded: click <strong>Generate Safety Pack</strong> to build editable emergency contacts &amp; accessibility checks.
        </div>
      )}

      {cachedResult && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Editable Emergency Contacts */}
          <div className="glass-card p-5 space-y-3">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#E5384F]" />
              Emergency Contacts (Editable)
            </h4>
            <div className="space-y-2.5">
              {cachedResult.emergency_contacts.map((c, idx) => (
                <div key={idx} className="space-y-1">
                  <label className="block text-[11px] font-semibold" style={{ color: 'var(--tt-muted)' }}>
                    {c.role}
                  </label>
                  <input
                    type="text"
                    value={c.placeholder}
                    onChange={(e) => updateContact(idx, e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl border bg-transparent text-xs font-mono-tabular"
                    style={{ borderColor: 'var(--tt-border)' }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Accessibility Checklist */}
          <div className="glass-card p-5 space-y-3">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-600" />
              Accessibility Checklist
            </h4>
            <ul className="space-y-2">
              {cachedResult.accessibility_checklist.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleAccessItem(item.id)}
                    className="w-full text-left flex items-start gap-2.5 text-xs cursor-pointer hover:opacity-85"
                  >
                    {item.checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--tt-muted)' }} />
                    )}
                    <span className={item.checked ? 'line-through opacity-60' : ''}>{item.item}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Crowd Control Points */}
          <div className="glass-card p-5 space-y-2.5">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Users className="w-4 h-4" style={{ color: 'var(--tt-secondary)' }} />
              Crowd Control Choke-Points
            </h4>
            <ul className="space-y-1.5 text-xs list-disc pl-4" style={{ color: 'var(--tt-muted)' }}>
              {cachedResult.crowd_control_points.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>

          {/* Fire & Medical Plan */}
          <div className="glass-card p-5 space-y-2.5">
            <h4 className="font-display text-sm font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#E5384F]" />
              Fire &amp; Medical Plan
            </h4>
            <ul className="space-y-1.5 text-xs list-disc pl-4" style={{ color: 'var(--tt-muted)' }}>
              {cachedResult.fire_and_medical_plan.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
