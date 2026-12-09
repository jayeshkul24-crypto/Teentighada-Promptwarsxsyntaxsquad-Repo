import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  CopyPlus,
  Download,
  FolderOpen,
  GitCompare,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import type { FullPlanResult, SavedPlanRecord } from '../types/planner';
import { safeGetStorage, safeSetStorage } from '../themes/themes';

const LIBRARY_KEY = 'teentigada_saved_plans_v1';

export function loadSavedPlans(): SavedPlanRecord[] {
  try {
    const raw = safeGetStorage(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedPlanRecord[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedPlans(records: SavedPlanRecord[]): void {
  try {
    safeSetStorage(LIBRARY_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
}

interface PlanLibraryTabProps {
  currentPlan: FullPlanResult | null;
  happinessScore?: number | null;
  resilienceScore?: number | null;
  onLoadPlan: (plan: FullPlanResult) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const PlanLibraryTab: React.FC<PlanLibraryTabProps> = ({
  currentPlan,
  happinessScore = null,
  resilienceScore = null,
  onLoadPlan,
  onToast,
}) => {
  const [records, setRecords] = useState<SavedPlanRecord[]>(() => loadSavedPlans());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitRecords = (next: SavedPlanRecord[]) => {
    setRecords(next);
    persistSavedPlans(next);
  };

  const handleSaveCurrent = () => {
    if (!currentPlan) return;
    const baseName =
      currentPlan.input.eventName?.trim() ||
      `${currentPlan.input.eventType} (${currentPlan.input.date})`;
    const rec: SavedPlanRecord = {
      id: `plan-${Date.now()}`,
      name: baseName,
      savedAt: new Date().toISOString(),
      plan: currentPlan,
      happinessScore,
      resilienceScore,
    };
    const next = [rec, ...records];
    commitRecords(next);
    if (!compareLeftId) setCompareLeftId(rec.id);
    else if (!compareRightId) setCompareRightId(rec.id);
    onToast('success', 'Saved plan to library!');
  };

  const handleDuplicate = (rec: SavedPlanRecord) => {
    const copy: SavedPlanRecord = {
      ...rec,
      id: `plan-${Date.now()}`,
      name: `${rec.name} (Copy)`,
      savedAt: new Date().toISOString(),
    };
    commitRecords([copy, ...records]);
    onToast('success', 'Plan duplicated!');
  };

  const handleDelete = (id: string) => {
    commitRecords(records.filter((r) => r.id !== id));
    if (compareLeftId === id) setCompareLeftId('');
    if (compareRightId === id) setCompareRightId('');
  };

  const handleRenameSubmit = (id: string) => {
    const clean = editingName.trim();
    if (!clean) return;
    commitRecords(records.map((r) => (r.id === id ? { ...r, name: clean } : r)));
    setEditingId(null);
  };

  const handleExportAllJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `teentigada-plan-library-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 800);
    onToast('success', 'Exported library JSON!');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      onToast('error', 'Import file too large (max 2 MB).');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        throw new Error('JSON must be an array of saved plans.');
      }
      const valid: SavedPlanRecord[] = parsed.filter(
        (r) =>
          r &&
          typeof r.id === 'string' &&
          typeof r.name === 'string' &&
          r.plan &&
          r.plan.input &&
          r.plan.finalDraft &&
          Array.isArray(r.plan.finalDraft.schedule) &&
          Array.isArray(r.plan.finalDraft.budget) &&
          Array.isArray(r.plan.finalDraft.checklist)
      );
      if (valid.length === 0) {
        throw new Error('No valid TeenTigada plan records found in JSON.');
      }
      const existingIds = new Set(records.map((r) => r.id));
      const merged = [
        ...valid.map((v) =>
          existingIds.has(v.id) ? { ...v, id: `${v.id}-${Date.now()}` } : v
        ),
        ...records,
      ];
      commitRecords(merged);
      onToast('success', `Imported ${valid.length} plan(s)!`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Invalid JSON file.');
    }
  };

  const leftRec = records.find((r) => r.id === compareLeftId) || records[0] || null;
  const rightRec =
    records.find((r) => r.id === compareRightId) ||
    (records.length > 1 ? records[1] : null);

  const calcLikely = (r: SavedPlanRecord) =>
    r.plan.finalDraft.budget.reduce((s, b) => s + (Number(b.likely) || 0), 0);

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="glass-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4" style={{ color: 'var(--tt-primary)' }} />
            <h3 className="font-display text-base font-bold">Plan Library &amp; Compare</h3>
          </div>
          <p className="text-xs" style={{ color: 'var(--tt-muted)' }}>
            Save multiple event plans locally, compare any two side by side, or export/import JSON backups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentPlan && (
            <button
              type="button"
              onClick={handleSaveCurrent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl tt-btn-primary text-xs font-bold cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save Current Plan
            </button>
          )}

          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportAllJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40"
            style={{ borderColor: 'var(--tt-border)' }}
          >
            <Download className="w-3.5 h-3.5" />
            Export All JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
            style={{ borderColor: 'var(--tt-border)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </div>

      {/* Saved Plans List */}
      {records.length === 0 ? (
        <div className="glass-card p-8 text-center text-xs" style={{ color: 'var(--tt-muted)' }}>
          No saved plans yet. Generate or load a plan, then click <strong>Save Current Plan</strong> to store &amp; compare variations.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {records.map((rec) => {
            const likely = calcLikely(rec);
            const isEditing = editingId === rec.id;
            return (
              <div key={rec.id} className="glass-card p-4 space-y-3 hover-lift">
                <div className="flex items-start justify-between gap-2">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRenameSubmit(rec.id);
                      }}
                      className="flex items-center gap-1.5 flex-1"
                    >
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        autoFocus
                        className="flex-1 px-2.5 py-1 rounded-lg border bg-transparent text-xs font-bold"
                        style={{ borderColor: 'var(--tt-border)' }}
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded-lg tt-btn-primary text-[11px] font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold truncate">{rec.name}</h4>
                      <p className="text-[11px] font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
                        {rec.plan.input.date} · {rec.plan.input.guests} guests · ₹{likely.toLocaleString('en-IN')}
                      </p>
                    </div>
                  )}

                  <span
                    className={`text-[11px] font-bold shrink-0 ${
                      rec.plan.verified ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {rec.plan.verified ? 'Verified' : 'Warnings'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t" style={{ borderColor: 'var(--tt-border)' }}>
                  <button
                    type="button"
                    onClick={() => onLoadPlan(rec.plan)}
                    className="px-3 py-1.5 rounded-lg tt-btn-primary text-[11px] font-bold cursor-pointer"
                  >
                    Open Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(rec.id);
                      setEditingName(rec.name);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--tt-border)' }}
                  >
                    <Pencil className="w-3 h-3" />
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(rec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--tt-border)' }}
                  >
                    <CopyPlus className="w-3 h-3" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(rec.id)}
                    aria-label={`Delete ${rec.name}`}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-[#E5384F] hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison */}
      {records.length >= 2 && leftRec && rightRec && (
        <div className="glass-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4" style={{ color: 'var(--tt-secondary)' }} />
              <h4 className="font-display text-sm font-bold">Compare Any 2 Plans Side by Side</h4>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={leftRec.id}
                onChange={(e) => setCompareLeftId(e.target.value)}
                aria-label="Compare left plan"
                className="px-2.5 py-1.5 rounded-xl border bg-white/80 dark:bg-slate-900/80 font-semibold"
                style={{ borderColor: 'var(--tt-border)' }}
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    A: {r.name}
                  </option>
                ))}
              </select>
              <span>vs</span>
              <select
                value={rightRec.id}
                onChange={(e) => setCompareRightId(e.target.value)}
                aria-label="Compare right plan"
                className="px-2.5 py-1.5 rounded-xl border bg-white/80 dark:bg-slate-900/80 font-semibold"
                style={{ borderColor: 'var(--tt-border)' }}
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    B: {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-muted)' }}>
                  <th className="py-2 px-3">Metric</th>
                  <th className="py-2 px-3">{leftRec.name}</th>
                  <th className="py-2 px-3">{rightRec.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono-tabular" style={{ borderColor: 'var(--tt-border)' }}>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Event Type &amp; Setting</td>
                  <td className="py-2 px-3">{leftRec.plan.input.eventType} ({leftRec.plan.input.venueType})</td>
                  <td className="py-2 px-3">{rightRec.plan.input.eventType} ({rightRec.plan.input.venueType})</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Guests</td>
                  <td className="py-2 px-3">{leftRec.plan.input.guests}</td>
                  <td className="py-2 px-3">{rightRec.plan.input.guests}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Budget Cap / Likely</td>
                  <td className="py-2 px-3">
                    ₹{leftRec.plan.input.totalBudget.toLocaleString('en-IN')} / ₹{calcLikely(leftRec).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2 px-3">
                    ₹{rightRec.plan.input.totalBudget.toLocaleString('en-IN')} / ₹{calcLikely(rightRec).toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Per-Guest Spend</td>
                  <td className="py-2 px-3">
                    ₹{Math.round(calcLikely(leftRec) / Math.max(1, leftRec.plan.input.guests)).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2 px-3">
                    ₹{Math.round(calcLikely(rightRec) / Math.max(1, rightRec.plan.input.guests)).toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Risk Score &amp; Gate</td>
                  <td className="py-2 px-3">
                    {leftRec.plan.finalDraft.review.risk_score}/100 · {leftRec.plan.verified ? 'Verified' : 'Warn'}
                  </td>
                  <td className="py-2 px-3">
                    {rightRec.plan.finalDraft.review.risk_score}/100 · {rightRec.plan.verified ? 'Verified' : 'Warn'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Schedule Slots / Tasks</td>
                  <td className="py-2 px-3">
                    {leftRec.plan.finalDraft.schedule.length} slots · {leftRec.plan.finalDraft.checklist.length} tasks
                  </td>
                  <td className="py-2 px-3">
                    {rightRec.plan.finalDraft.schedule.length} slots · {rightRec.plan.finalDraft.checklist.length} tasks
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
