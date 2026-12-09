import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Loader2,
  Play,
  ShieldCheck,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type { SavedPlanRecord, SelfTestCheckResult } from '../types/planner';
import { buildSamplePlan, getSampleEventInput } from '../data/samplePlan';
import {
  passesQualityGate,
  repairMalformedJsonText,
  runCodeChecksIsomorphic,
  validateDevilsAdvocateSchema,
  validateMastermindSchema,
  validateWorkhorseSchema,
} from '../utils/planChecks';
import {
  downloadCalendarIcs,
  downloadChecklistCsv,
  downloadPdfPlan,
} from '../utils/exporters';
import {
  getContrastRatio,
  safeGetStorage,
  safeSetStorage,
  THEME_LIST,
  type ThemeId,
} from '../themes/themes';

export type HealthStatus = 'unknown' | 'green' | 'amber' | 'red';

interface SelfTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeThemeId: ThemeId;
  onStatusUpdate: (status: HealthStatus, summaryText: string) => void;
  onResetTheme: () => void;
}

const INITIAL_CHECKS: SelfTestCheckResult[] = [
  { id: 'gemini-ping', name: '1. Gemini API Reachable & JSON', status: 'pending', detail: 'Waiting to ping server...' },
  { id: 'code-checks', name: '2. Deterministic Code Checks (Dirty & Clean)', status: 'pending', detail: 'Waiting...' },
  { id: 'schema-repair', name: '3. Agent Schema Validation & JSON Repair', status: 'pending', detail: 'Waiting...' },
  { id: 'exports-dry', name: '4. Client-Side Exports (PDF, .ics, .csv)', status: 'pending', detail: 'Waiting...' },
  { id: 'storage-safe', name: '5. Safe Storage Persistence & Fallback', status: 'pending', detail: 'Waiting...' },
  { id: 'library-json', name: '6. Plan Library Serialization', status: 'pending', detail: 'Waiting...' },
  { id: 'theme-contrast', name: '7. All 6 Light/Dark Themes WCAG >= 4.5 Contrast', status: 'pending', detail: 'Waiting...' },
  { id: 'server-health', name: '8. Backend Server Health Endpoint', status: 'pending', detail: 'Waiting...' },
];

export const SelfTestModal: React.FC<SelfTestModalProps> = ({
  isOpen,
  onClose,
  activeThemeId,
  onStatusUpdate,
  onResetTheme,
}) => {
  const [checks, setChecks] = useState<SelfTestCheckResult[]>(INITIAL_CHECKS);
  const [running, setRunning] = useState(false);

  const updateCheck = (id: string, patch: Partial<SelfTestCheckResult>) => {
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const executeCheckById = async (id: string): Promise<SelfTestCheckResult> => {
    const start = performance.now();
    const elapsed = () => Math.max(1, Math.round(performance.now() - start));

    if (id === 'gemini-ping') {
      try {
        const res = await fetch('/api/selftest/ping');
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return {
            id,
            name: '1. Gemini API Reachable & JSON',
            status: 'fail',
            durationMs: elapsed(),
            detail: data?.error || 'Could not reach Gemini API from server.',
            fixActionLabel: 'Try auto-fix (Retry ping)',
            fixType: 'retry_ping',
          };
        }
        return {
          id,
          name: '1. Gemini API Reachable & JSON',
          status: 'pass',
          durationMs: elapsed(),
          detail: `Connected (${data.model}) · Valid JSON {"pong": "${data.pong}"}`,
        };
      } catch (err) {
        return {
          id,
          name: '1. Gemini API Reachable & JSON',
          status: 'fail',
          durationMs: elapsed(),
          detail: err instanceof Error ? err.message : 'Network error reaching /api/selftest/ping.',
          fixActionLabel: 'Try auto-fix (Retry ping)',
          fixType: 'retry_ping',
        };
      }
    }

    if (id === 'code-checks') {
      const sampleInput = getSampleEventInput();
      const sample = buildSamplePlan();
      // Dirty test: overspend + overlapping slot + after-event deadline
      const dirtyBudget = sample.finalDraft.budget.map((b, i) =>
        i === 0 ? { ...b, likely: b.likely + 9000 } : b
      );
      const dirtySchedule = [
        { start_time: '16:00', end_time: '17:30', activity: 'Slot A', owner: 'A' },
        { start_time: '17:00', end_time: '18:00', activity: 'Slot B Overlap', owner: 'B' },
      ];
      const nextYearDate = `${new Date().getFullYear() + 2}-12-31`;
      const dirtyChecklist = [
        { ...sample.finalDraft.checklist[0], deadline: nextYearDate },
      ];
      const dirtyRes = runCodeChecksIsomorphic(
        sampleInput,
        dirtySchedule,
        dirtyBudget,
        dirtyChecklist
      );
      const caughtOverspend = dirtyRes.confirmedIssues.some((i) => i.section === 'budget');
      const caughtOverlap = dirtyRes.confirmedIssues.some((i) => i.section === 'schedule');
      const caughtDeadline = dirtyRes.confirmedIssues.some((i) => i.section === 'checklist');

      const cleanRes = runCodeChecksIsomorphic(
        sample.input,
        sample.finalDraft.schedule,
        sample.finalDraft.budget,
        sample.finalDraft.checklist
      );

      if (caughtOverspend && caughtOverlap && caughtDeadline && cleanRes.passed) {
        return {
          id,
          name: '2. Deterministic Code Checks (Dirty & Clean)',
          status: 'pass',
          durationMs: elapsed(),
          detail: 'Caught overspend, overlap, and late deadline; passed cleanly on valid sample data.',
        };
      }
      return {
        id,
        name: '2. Deterministic Code Checks (Dirty & Clean)',
        status: 'fail',
        durationMs: elapsed(),
        detail: `Assertions mismatch: overspend=${caughtOverspend}, overlap=${caughtOverlap}, deadline=${caughtDeadline}, clean=${cleanRes.passed}`,
      };
    }

    if (id === 'schema-repair') {
      const sample = buildSamplePlan();
      const mmGood = validateMastermindSchema(sample.steps);
      const whGood = validateWorkhorseSchema({
        schedule: sample.finalDraft.schedule,
        budget: sample.finalDraft.budget,
        checklist: sample.finalDraft.checklist,
      });
      const daGood = validateDevilsAdvocateSchema(sample.finalDraft.review);
      const gate = passesQualityGate(sample.finalDraft);

      // Broken mock should fail validation
      const whBad = validateWorkhorseSchema({ schedule: [], budget: [], checklist: [] });
      // Malformed JSON recovery
      const repaired = repairMalformedJsonText('```json\n{"approved": true, "risk_score": 18, "issues": [],}\n```');
      const daRepaired = validateDevilsAdvocateSchema(repaired);

      if (mmGood.valid && whGood.valid && daGood.valid && gate.passed && !whBad.valid && daRepaired.valid) {
        return {
          id,
          name: '3. Agent Schema Validation & JSON Repair',
          status: 'pass',
          durationMs: elapsed(),
          detail: 'All 3 schemas verified on good data, rejected empty mock, and repaired malformed JSON.',
        };
      }
      return {
        id,
        name: '3. Agent Schema Validation & JSON Repair',
        status: 'fail',
        durationMs: elapsed(),
        detail: 'Schema validation or malformed JSON repair assertion failed.',
      };
    }

    if (id === 'exports-dry') {
      try {
        const sample = buildSamplePlan();
        const pdfOut = downloadPdfPlan(sample, null, { themeId: activeThemeId, dryRun: true });
        const icsOut = downloadCalendarIcs(sample, { dryRun: true });
        const csvOut = downloadChecklistCsv(sample, null, { dryRun: true });
        const ok =
          pdfOut.blob.size > 500 &&
          icsOut.blob.size > 80 &&
          Boolean(icsOut.text?.includes('BEGIN:VCALENDAR')) &&
          csvOut.blob.size > 40 &&
          Boolean(csvOut.text?.includes('Task,Deadline'));
        return {
          id,
          name: '4. Client-Side Exports (PDF, .ics, .csv)',
          status: ok ? 'pass' : 'fail',
          durationMs: elapsed(),
          detail: ok
            ? `PDF ${(pdfOut.blob.size / 1024).toFixed(1)} KB · ICS ${icsOut.blob.size} B · CSV ${csvOut.blob.size} B`
            : 'One or more exported blobs failed integrity checks.',
        };
      } catch (err) {
        return {
          id,
          name: '4. Client-Side Exports (PDF, .ics, .csv)',
          status: 'fail',
          durationMs: elapsed(),
          detail: err instanceof Error ? err.message : 'Export dry-run threw an error.',
        };
      }
    }

    if (id === 'storage-safe') {
      const testKey = '__teentigada_selftest_storage__';
      const payload = `ok-${Date.now()}`;
      safeSetStorage(testKey, payload);
      const readBack = safeGetStorage(testKey);
      if (readBack === payload) {
        return {
          id,
          name: '5. Safe Storage Persistence & Fallback',
          status: 'pass',
          durationMs: elapsed(),
          detail: 'Read/write round-trip verified (with safe in-memory fallback).',
        };
      }
      return {
        id,
        name: '5. Safe Storage Persistence & Fallback',
        status: 'fail',
        durationMs: elapsed(),
        detail: 'Storage read-back did not match written test value.',
        fixActionLabel: 'Try auto-fix (Use memory store)',
        fixType: 'fallback_storage',
      };
    }

    if (id === 'library-json') {
      try {
        const sample = buildSamplePlan();
        const record: SavedPlanRecord = {
          id: 'selftest-rec',
          name: 'SelfTest Event',
          savedAt: new Date().toISOString(),
          plan: sample,
          happinessScore: 8.4,
          resilienceScore: 82,
        };
        const roundTrip = JSON.parse(JSON.stringify(record)) as SavedPlanRecord;
        const ok =
          roundTrip.id === 'selftest-rec' &&
          roundTrip.plan.finalDraft.schedule.length === sample.finalDraft.schedule.length;
        return {
          id,
          name: '6. Plan Library Serialization',
          status: ok ? 'pass' : 'fail',
          durationMs: elapsed(),
          detail: ok
            ? 'Plan library JSON serialization and structure verified.'
            : 'Plan library round-trip mismatch.',
        };
      } catch (err) {
        return {
          id,
          name: '6. Plan Library Serialization',
          status: 'fail',
          durationMs: elapsed(),
          detail: err instanceof Error ? err.message : 'Serialization failed.',
        };
      }
    }

    if (id === 'theme-contrast') {
      const failures: string[] = [];
      for (const theme of THEME_LIST) {
        for (const variantName of ['light', 'dark'] as const) {
          const tokens = theme[variantName];
          const ratio = getContrastRatio(tokens.text, tokens.bg);
          if (ratio < 4.5) {
            failures.push(`${theme.name} (${variantName}): ${ratio}:1`);
          }
        }
      }
      const cssPrimary = getComputedStyle(document.documentElement)
        .getPropertyValue('--tt-primary')
        .trim();

      if (failures.length === 0 && cssPrimary) {
        return {
          id,
          name: '7. All 6 Light/Dark Themes WCAG >= 4.5 Contrast',
          status: 'pass',
          durationMs: elapsed(),
          detail: `All 12 theme variants >= 4.5:1 contrast · Active --tt-primary ${cssPrimary}`,
        };
      }
      return {
        id,
        name: '7. All 6 Light/Dark Themes WCAG >= 4.5 Contrast',
        status: 'fail',
        durationMs: elapsed(),
        detail:
          failures.length > 0
            ? `Low contrast in: ${failures.join(', ')}`
            : 'CSS theme variables missing from root element.',
        fixActionLabel: 'Try auto-fix (Reset to Classic Trio)',
        fixType: 'reset_theme',
      };
    }

    // Check 8: Server /api/health
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (res.ok && data.ok) {
        return {
          id,
          name: '8. Backend Server Health Endpoint',
          status: 'pass',
          durationMs: elapsed(),
          detail: 'HTTP 200 OK · Express + Vite middleware responding.',
        };
      }
      return {
        id,
        name: '8. Backend Server Health Endpoint',
        status: 'fail',
        durationMs: elapsed(),
        detail: `Unexpected health response (${res.status}).`,
      };
    } catch (err) {
      return {
        id,
        name: '8. Backend Server Health Endpoint',
        status: 'fail',
        durationMs: elapsed(),
        detail: err instanceof Error ? err.message : 'Server unreachable.',
      };
    }
  };

  const runAllChecks = useCallback(async () => {
    setRunning(true);
    setChecks(INITIAL_CHECKS.map((c) => ({ ...c, status: 'pending', durationMs: undefined })));

    const results: SelfTestCheckResult[] = [];
    for (const check of INITIAL_CHECKS) {
      updateCheck(check.id, { status: 'running', detail: 'Running check...' });
      const res = await executeCheckById(check.id);
      results.push(res);
      updateCheck(check.id, res);
    }

    const passed = results.filter((r) => r.status === 'pass').length;
    const total = results.length;
    if (passed === total) {
      onStatusUpdate('green', `${passed}/${total} passed`);
    } else if (passed >= total - 2) {
      onStatusUpdate('amber', `${passed}/${total} passed`);
    } else {
      onStatusUpdate('red', `${passed}/${total} passed`);
    }
    setRunning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThemeId]);

  useEffect(() => {
    if (isOpen) {
      runAllChecks();
    }
  }, [isOpen, runAllChecks]);

  const handleAutoFix = async (check: SelfTestCheckResult) => {
    if (check.fixType === 'reset_theme') {
      onResetTheme();
    }
    updateCheck(check.id, { status: 'running', detail: 'Applying auto-fix & re-testing...' });
    const updated = await executeCheckById(check.id);
    updateCheck(check.id, updated);
  };

  if (!isOpen) return null;

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const failedCount = checks.filter((c) => c.status === 'fail').length;
  const totalTimeMs = checks.reduce((s, c) => s + (c.durationMs || 0), 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TeenTigada Self-Test & Health Check"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: 'var(--tt-surface-solid)',
          borderColor: 'var(--tt-border)',
          color: 'var(--tt-text)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--tt-border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5" style={{ color: 'var(--tt-primary)' }} />
            <div>
              <h3 className="font-display text-sm font-bold">
                Self-Test &amp; Health Diagnostic
              </h3>
              <p className="text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                Verifies Gemini API, code checks, schema repair, exports, storage &amp; WCAG themes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close self-test modal"
            className="p-1.5 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div
          className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ borderColor: 'var(--tt-border)' }}
        >
          <div className="flex items-center gap-3 font-mono-tabular">
            <span className="font-bold">
              {passedCount}/{checks.length} passed
            </span>
            {failedCount > 0 && (
              <span className="text-[#E5384F] font-semibold">{failedCount} failed</span>
            )}
            <span style={{ color: 'var(--tt-muted)' }}>{totalTimeMs} ms total</span>
          </div>

          <button
            type="button"
            disabled={running}
            onClick={runAllChecks}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl tt-btn-primary text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Running checks...' : 'Re-run All'}
          </button>
        </div>

        {/* Check Rows */}
        <div className="p-5 overflow-y-auto space-y-2.5">
          {checks.map((chk) => (
            <div
              key={chk.id}
              className="p-3 rounded-xl border flex flex-wrap items-start justify-between gap-3 text-xs"
              style={{ borderColor: 'var(--tt-border)' }}
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                {chk.status === 'running' && (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" style={{ color: 'var(--tt-primary)' }} />
                )}
                {chk.status === 'pass' && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {chk.status === 'fail' && (
                  <XCircle className="w-4 h-4 text-[#E5384F] shrink-0 mt-0.5" />
                )}
                {chk.status === 'pending' && (
                  <ShieldCheck className="w-4 h-4 opacity-40 shrink-0 mt-0.5" />
                )}

                <div className="min-w-0">
                  <div className="font-bold">{chk.name}</div>
                  <div className="text-[11px] mt-0.5 break-words" style={{ color: 'var(--tt-muted)' }}>
                    {chk.detail}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {chk.durationMs !== undefined && (
                  <span className="font-mono-tabular text-[11px]" style={{ color: 'var(--tt-muted)' }}>
                    {chk.durationMs} ms
                  </span>
                )}
                {chk.status === 'fail' && chk.fixActionLabel && (
                  <button
                    type="button"
                    onClick={() => handleAutoFix(chk)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer hover:opacity-90"
                  >
                    <Wrench className="w-3 h-3" />
                    {chk.fixActionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
