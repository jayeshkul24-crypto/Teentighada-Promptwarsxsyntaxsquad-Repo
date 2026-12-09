import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  BadgeCheck,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  Copy,
  FileDown,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GitCompareArrows,
  HandCoins,
  HeartPulse,
  HelpCircle,
  IndianRupee,
  ListChecks,
  Mic,
  Newspaper,
  QrCode,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Smile,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AgentCourtResult,
  AgentLogEntry,
  AppealResult,
  BudgetItem,
  ChecklistItem,
  CrowdEnergyResult,
  EmceeScriptResult,
  EventInput,
  FullPlanResult,
  GuestPersonasResult,
  InviteStudioResult,
  MastermindStep,
  MurphyReport,
  PartialDraftPayload,
  PlanDraft,
  SafetyPackResult,
  ScheduleItem,
  SponsorPitchResult,
  SwapMarketResult,
  SwapOption,
  TomorrowHeadlineResult,
  TranslatedVolunteerBundle,
  VendorQuoteKitResult,
  VolunteerLanguage,
} from './types/planner';
import {
  applyThemeToDom,
  getAutoThemeForEventType,
  safeGetStorage,
  safeSetStorage,
  THEMES,
  type ThemeId,
  type ThemeMode,
} from './themes/themes';
import { runCodeChecksIsomorphic } from './utils/planChecks';
import { TeenTigadaLogo } from './components/TeenTigadaLogo';
import { EventForm, getFutureDateISO } from './components/EventForm';
import { ProgressStepper, type WorkflowStage } from './components/ProgressStepper';
import { AgentActivityFeed } from './components/AgentActivityFeed';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemePicker } from './components/ThemePicker';
import { SelfTestModal, type HealthStatus } from './components/SelfTestModal';
import { HelpShortcutsModal } from './components/HelpShortcutsModal';
import { PlanHealthTab } from './components/PlanHealthTab';
import { ScheduleTab } from './components/ScheduleTab';
import { BudgetTab } from './components/BudgetTab';
import { ChecklistTab } from './components/ChecklistTab';
import { MurphyTab } from './components/MurphyTab';
import { PlanDiffTab } from './components/PlanDiffTab';
import { VolunteersTab } from './components/VolunteersTab';
import { AgentCourtTab } from './components/AgentCourtTab';
import { TomorrowHeadlineTab } from './components/TomorrowHeadlineTab';
import { GuestPersonasTab } from './components/GuestPersonasTab';
import { CrowdEnergyTab } from './components/CrowdEnergyTab';
import { SwapMarketTab } from './components/SwapMarketTab';
import { VendorQuoteTab } from './components/VendorQuoteTab';
import { SponsorPitchTab } from './components/SponsorPitchTab';
import { LiveSpendTab } from './components/LiveSpendTab';
import { CountdownTab } from './components/CountdownTab';
import { EmceeScriptTab } from './components/EmceeScriptTab';
import { InviteStudioTab } from './components/InviteStudioTab';
import { SafetyPackTab } from './components/SafetyPackTab';
import { PlanLibraryTab } from './components/PlanLibraryTab';
import { AppealModal } from './components/AppealModal';
import { PrintablePlan } from './components/PrintablePlan';
import { buildSamplePlan, getSampleEventInput } from './data/samplePlan';
import {
  downloadCalendarIcs,
  downloadChecklistCsv,
  downloadPdfPlan,
  openPrintableFallbackTab,
} from './utils/exporters';

type ResultTab =
  | 'health'
  | 'schedule'
  | 'budget'
  | 'checklist'
  | 'diff'
  | 'court'
  | 'murphy'
  | 'personas'
  | 'energy'
  | 'headline'
  | 'swaps'
  | 'quotes'
  | 'sponsors'
  | 'spend'
  | 'countdown'
  | 'emcee'
  | 'safety'
  | 'invite'
  | 'volunteers'
  | 'library';

const STORAGE_KEY_PLAN = 'teentigada_latest_plan_v2';
const STORAGE_KEY_THEME_ID = 'teentigada_theme_id_v1';
const STORAGE_KEY_THEME_MODE = 'teentigada_theme_mode_v1';
const STORAGE_KEY_AUTO_THEME = 'teentigada_auto_theme_v1';

const DEFAULT_INPUT: EventInput = {
  eventName: '',
  eventType: 'college fest',
  date: getFutureDateISO(21),
  totalBudget: 25000,
  guests: 100,
  city: 'Pune',
  venueType: 'indoor',
  durationHours: 5,
};

interface ToastState {
  type: 'success' | 'error';
  message: string;
  showFallback?: boolean;
}

interface TabGroupConfig {
  groupLabel: string;
  items: Array<{
    id: ResultTab;
    label: string;
    tooltip: string;
    icon: React.ReactNode;
    availableWithoutPlan?: boolean;
  }>;
}

export default function App() {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = safeGetStorage(STORAGE_KEY_THEME_ID) as ThemeId | null;
    return saved && THEMES[saved] ? saved : 'classic-trio';
  });

  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = safeGetStorage(STORAGE_KEY_THEME_MODE);
    if (saved === 'dark' || saved === 'light') return saved;
    try {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [autoTheme, setAutoTheme] = useState<boolean>(() => {
    return safeGetStorage(STORAGE_KEY_AUTO_THEME) === 'true';
  });

  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [selfTestOpen, setSelfTestOpen] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('selftest') === '1';
    } catch {
      return false;
    }
  });
  const [helpOpen, setHelpOpen] = useState(false);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('unknown');
  const [healthSummary, setHealthSummary] = useState<string>('Run Self-Test to verify system health');

  const [input, setInput] = useState<EventInput>(DEFAULT_INPUT);
  const [isPlanning, setIsPlanning] = useState(false);
  const [workflowStage, setWorkflowStage] = useState<WorkflowStage>('idle');
  const [liveLogs, setLiveLogs] = useState<AgentLogEntry[]>([]);
  const [liveSteps, setLiveSteps] = useState<MastermindStep[]>([]);
  const [partialDraft, setPartialDraft] = useState<PartialDraftPayload | null>(null);

  const [plan, setPlan] = useState<FullPlanResult | null>(() => {
    try {
      const raw = safeGetStorage(STORAGE_KEY_PLAN);
      return raw ? (JSON.parse(raw) as FullPlanResult) : null;
    } catch {
      return null;
    }
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>('health');
  const [libraryStandaloneOpen, setLibraryStandaloneOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedPlan, setCopiedPlan] = useState(false);

  // Lazy-loaded feature caches
  const [murphyReport, setMurphyReport] = useState<MurphyReport | null>(null);
  const [courtCache, setCourtCache] = useState<AgentCourtResult | null>(null);
  const [headlineCache, setHeadlineCache] = useState<TomorrowHeadlineResult | null>(null);
  const [personasCache, setPersonasCache] = useState<GuestPersonasResult | null>(null);
  const [energyCache, setEnergyCache] = useState<CrowdEnergyResult | null>(null);
  const [swapsCache, setSwapsCache] = useState<SwapMarketResult | null>(null);
  const [quotesCache, setQuotesCache] = useState<VendorQuoteKitResult | null>(null);
  const [sponsorsCache, setSponsorsCache] = useState<SponsorPitchResult | null>(null);
  const [emceeCache, setEmceeCache] = useState<EmceeScriptResult | null>(null);
  const [inviteCache, setInviteCache] = useState<InviteStudioResult | null>(null);
  const [safetyCache, setSafetyCache] = useState<SafetyPackResult | null>(null);

  // Volunteer & Checklist Language Cache
  const [language, setLanguage] = useState<VolunteerLanguage>('English');
  const [translating, setTranslating] = useState(false);
  const [translationCache, setTranslationCache] = useState<
    Partial<Record<VolunteerLanguage, TranslatedVolunteerBundle>>
  >({});

  // Appeal Modal State
  const [appealOpen, setAppealOpen] = useState(false);
  const [appealText, setAppealText] = useState('');
  const [appealLoading, setAppealLoading] = useState(false);
  const [appealResult, setAppealResult] = useState<AppealResult | null>(null);
  const [appealError, setAppealError] = useState<string | null>(null);

  const effectiveThemeId: ThemeId = autoTheme
    ? getAutoThemeForEventType(plan?.input.eventType || input.eventType)
    : themeId;

  useEffect(() => {
    applyThemeToDom(effectiveThemeId, mode);
    safeSetStorage(STORAGE_KEY_THEME_ID, themeId);
    safeSetStorage(STORAGE_KEY_THEME_MODE, mode);
    safeSetStorage(STORAGE_KEY_AUTO_THEME, String(autoTheme));
  }, [effectiveThemeId, themeId, mode, autoTheme]);

  useEffect(() => {
    if (!plan) return;
    setWorkflowStage('verified');
    try {
      safeSetStorage(STORAGE_KEY_PLAN, JSON.stringify(plan));
    } catch {
      // ignore storage quota errors
    }
  }, [plan]);

  const clearFeatureCaches = () => {
    setMurphyReport(null);
    setCourtCache(null);
    setHeadlineCache(null);
    setPersonasCache(null);
    setEnergyCache(null);
    setSwapsCache(null);
    setQuotesCache(null);
    setSponsorsCache(null);
    setEmceeCache(null);
    setInviteCache(null);
    setSafetyCache(null);
    setLanguage('English');
    setTranslationCache({});
  };

  const fireVerifiedConfetti = () => {
    try {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      confetti({
        particleCount: 75,
        spread: 68,
        origin: { y: 0.65 },
        colors: ['#3B2FBF', '#F5A623', '#E5384F', '#10B981'],
      });
    } catch {
      // ignore confetti error
    }
  };

  const showToast = (next: ToastState) => {
    setToast(next);
    if (next.type === 'success') {
      setTimeout(() => {
        setToast((curr) => (curr?.message === next.message ? null : curr));
      }, 2800);
    }
  };

  const handleLoadSample = () => {
    const sampleInput = getSampleEventInput();
    const sample = buildSamplePlan();
    clearFeatureCaches();
    setLibraryStandaloneOpen(false);
    setInput(sampleInput);
    setErrorMsg(null);
    setPartialDraft(null);
    setLiveLogs(sample.logs);
    setLiveSteps(sample.steps);
    setPlan(sample);
    setWorkflowStage('verified');
    setActiveTab('health');
    fireVerifiedConfetti();
  };

  const startPlanning = async (validInput: EventInput) => {
    clearFeatureCaches();
    setLibraryStandaloneOpen(false);
    setIsPlanning(true);
    setWorkflowStage('plan');
    setErrorMsg(null);
    setLiveLogs([]);
    setLiveSteps([]);
    setPartialDraft(null);
    setPlan(null);

    try {
      const response = await fetch('/api/plan/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validInput),
      });

      if (!response.ok || !response.body) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Planning request failed (${response.status}).`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const lines = frame.split('\n');
          let eventType = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventType === 'log') {
            const log = payload as AgentLogEntry;
            setLiveLogs((prev) => [...prev, log]);
            if (log.agent === 'Workhorse') {
              setWorkflowStage(log.round > 1 ? 'fix' : 'build');
            } else if (log.agent === "Devil's Advocate" && log.status === 'working') {
              setWorkflowStage('challenge');
            }
          } else if (eventType === 'steps') {
            setLiveSteps(payload as MastermindStep[]);
          } else if (eventType === 'partial_draft') {
            setPartialDraft(payload as PartialDraftPayload);
            setActiveTab('schedule');
            setWorkflowStage('challenge');
          } else if (eventType === 'complete') {
            const fullResult = payload as FullPlanResult;
            setPartialDraft(null);
            setPlan(fullResult);
            setWorkflowStage('verified');
            setActiveTab('health');
            if (fullResult.verified && fullResult.schemaValid !== false) {
              fireVerifiedConfetti();
            }
          } else if (eventType === 'error') {
            throw new Error(payload?.message || 'Agent orchestration failed.');
          }
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate event plan.');
      setWorkflowStage(plan ? 'verified' : 'idle');
    } finally {
      setIsPlanning(false);
    }
  };

  // Global keyboard shortcuts (G generate, T theme, S self-test, ? help)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setThemePickerOpen((o) => !o);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSelfTestOpen((o) => !o);
      } else if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((o) => !o);
      } else if ((e.key === 'g' || e.key === 'G') && !isPlanning) {
        e.preventDefault();
        const today = new Date().toISOString().slice(0, 10);
        if (input.date >= today && input.totalBudget > 0 && input.guests >= 1) {
          startPlanning(input);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, isPlanning]);

  const updateFinalDraft = (updater: (draft: PlanDraft) => PlanDraft, nextInput?: EventInput) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const effectiveInput = nextInput ?? prev.input;
      const updatedRaw = updater(prev.finalDraft);
      const recomputedChecks = runCodeChecksIsomorphic(
        effectiveInput,
        updatedRaw.schedule,
        updatedRaw.budget,
        updatedRaw.checklist
      );
      const updatedFinal: PlanDraft = {
        ...updatedRaw,
        codeChecks: recomputedChecks,
      };
      const updatedDrafts = [...prev.drafts.slice(0, -1), updatedFinal];
      const gatePassed =
        Boolean(updatedFinal.review.approved) &&
        recomputedChecks.passed &&
        prev.schemaValid !== false;

      return {
        ...prev,
        input: effectiveInput,
        drafts: updatedDrafts,
        finalDraft: updatedFinal,
        verified: gatePassed,
      };
    });
  };

  const handleToggleTask = (taskId: string) => {
    updateFinalDraft((draft) => ({
      ...draft,
      checklist: draft.checklist.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));
  };

  const handleUpdateAssignee = (taskId: string, assignee: string) => {
    updateFinalDraft((draft) => ({
      ...draft,
      checklist: draft.checklist.map((t) => (t.id === taskId ? { ...t, assignee } : t)),
    }));
  };

  const handleApplyAdjustedSchedule = (nextSchedule: ScheduleItem[]) => {
    updateFinalDraft((draft) => ({ ...draft, schedule: nextSchedule }));
    setEnergyCache(null);
    setEmceeCache(null);
  };

  const handleApplyTrimmedBudget = (nextBudget: BudgetItem[], newCap: number) => {
    const nextInput = { ...input, totalBudget: newCap };
    setInput(nextInput);
    updateFinalDraft((draft) => ({ ...draft, budget: nextBudget }), nextInput);
    setSwapsCache(null);
    setQuotesCache(null);
  };

  const handleUpdateActualSpend = (nextSpend: Record<string, number>) => {
    setPlan((prev) => (prev ? { ...prev, actualSpend: nextSpend } : prev));
  };

  const handleApplyRebalanceBudget = (nextBudget: BudgetItem[]) => {
    updateFinalDraft((draft) => ({ ...draft, budget: nextBudget }));
    showToast({ type: 'success', message: 'Applied rebalanced category allocations!' });
  };

  const handleApplyMurphyPatch = (patched: {
    schedule: ScheduleItem[];
    budget: BudgetItem[];
    checklist: ChecklistItem[];
    patchNote: string;
  }) => {
    updateFinalDraft((draft) => ({
      ...draft,
      schedule: patched.schedule,
      budget: patched.budget,
      checklist: patched.checklist,
    }));
  };

  const handleApplyPleaFixes = (extraTasks: ChecklistItem[]) => {
    updateFinalDraft((draft) => ({
      ...draft,
      checklist: [...draft.checklist, ...extraTasks],
    }));
  };

  const handleApplyPersonaFix = (nextSchedule: ScheduleItem[], nextChecklist: ChecklistItem[]) => {
    updateFinalDraft((draft) => ({
      ...draft,
      schedule: nextSchedule,
      checklist: nextChecklist,
    }));
    setEnergyCache(null);
  };

  const handleApplySwap = (categoryName: string, option: SwapOption) => {
    updateFinalDraft((draft) => {
      const updated = draft.budget.map((b) =>
        b.category === categoryName
          ? {
              ...b,
              likely: option.new_likely,
              min: Math.round(option.new_likely * 0.88),
              max: Math.round(option.new_likely * 1.12),
              notes: `${option.label} — ${option.notes}`,
            }
          : b
      );
      const total = Math.max(1, updated.reduce((s, b) => s + b.likely, 0));
      return {
        ...draft,
        budget: updated.map((b) => ({
          ...b,
          percent: Math.round((b.likely / total) * 1000) / 10,
        })),
      };
    });
  };

  const handleLoadLibraryPlan = (loaded: FullPlanResult) => {
    clearFeatureCaches();
    setLibraryStandaloneOpen(false);
    setInput(loaded.input);
    setLiveLogs(loaded.logs || []);
    setLiveSteps(loaded.steps || []);
    setPlan(loaded);
    setActiveTab('health');
    showToast({ type: 'success', message: 'Loaded saved plan!' });
  };

  const handleSelectLanguage = async (lang: VolunteerLanguage) => {
    setLanguage(lang);
    if (!plan || lang === 'English' || translationCache[lang]) return;

    setTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checklist: plan.finalDraft.checklist,
          schedule: plan.finalDraft.schedule,
          language: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Translation failed.');
      setTranslationCache((prev) => ({
        ...prev,
        [lang]: data as TranslatedVolunteerBundle,
      }));
    } catch (err) {
      showToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Translation failed.',
      });
    } finally {
      setTranslating(false);
    }
  };

  const handleOpenAppeal = async (text: string) => {
    if (!plan) return;
    setAppealText(text);
    setAppealOpen(true);
    setAppealLoading(true);
    setAppealResult(null);
    setAppealError(null);
    try {
      const res = await fetch('/api/appeal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: plan.input,
          draft: plan.finalDraft,
          appealText: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Appeal debate failed.');
      setAppealResult(data as AppealResult);
    } catch (err) {
      setAppealError(err instanceof Error ? err.message : 'Appeal debate failed.');
    } finally {
      setAppealLoading(false);
    }
  };

  const handleApplyAppealCompromise = (result: AppealResult) => {
    if (result.updated_budget && result.updated_budget.length > 0) {
      updateFinalDraft((draft) => ({
        ...draft,
        budget: result.updated_budget!,
      }));
    }
    setAppealOpen(false);
  };

  // Client-side iframe-safe Downloads
  const handleDownloadPdf = () => {
    if (!plan) return;
    try {
      downloadPdfPlan(plan, translationCache[language] || null, {
        themeId: effectiveThemeId,
      });
      showToast({ type: 'success', message: 'Downloaded!' });
    } catch (err) {
      showToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'PDF export failed in this browser.',
        showFallback: true,
      });
    }
  };

  const handleDownloadIcs = () => {
    if (!plan) return;
    try {
      downloadCalendarIcs(plan);
      showToast({ type: 'success', message: 'Downloaded!' });
    } catch (err) {
      showToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Calendar export failed.',
        showFallback: true,
      });
    }
  };

  const handleDownloadCsv = () => {
    if (!plan) return;
    try {
      downloadChecklistCsv(plan, translationCache[language] || null);
      showToast({ type: 'success', message: 'Downloaded!' });
    } catch (err) {
      showToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Checklist CSV export failed.',
        showFallback: true,
      });
    }
  };

  const handleCopyFullPlan = async () => {
    if (!plan) return;
    const { input: pInput, finalDraft } = plan;
    const tr = translationCache[language];
    const text = [
      `TEENTIGADA EVENT PLAN — ${pInput.eventName || pInput.eventType}`,
      `Teen tigada, kaam banaya.`,
      `Date: ${pInput.date} | Guests: ${pInput.guests} | Budget Cap: ₹${pInput.totalBudget.toLocaleString('en-IN')}`,
      `Status: ${plan.verified ? 'PLAN VERIFIED' : 'FINALIZED WITH WARNINGS'}`,
      '',
      '--- SCHEDULE ---',
      ...finalDraft.schedule.map(
        (s) => `${s.start_time}-${s.end_time}: ${tr?.schedule_labels?.[s.activity] || s.activity} (${s.owner})`
      ),
      '',
      '--- BUDGET (INR) ---',
      ...finalDraft.budget.map(
        (b) => `${b.category}: ₹${b.likely.toLocaleString('en-IN')} (Min ₹${b.min} – Max ₹${b.max}, ${b.percent}%)`
      ),
      '',
      '--- CHECKLIST ---',
      ...finalDraft.checklist.map(
        (c) => `[${c.done ? 'x' : ' '}] ${tr?.tasks?.[c.id] || c.task} — Due ${c.deadline} (${c.assignee}, ${c.priority})`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlan(true);
      showToast({ type: 'success', message: 'Copied plan text!' });
      setTimeout(() => setCopiedPlan(false), 2000);
    } catch {
      showToast({
        type: 'error',
        message: 'Clipboard access blocked in iframe.',
        showFallback: true,
      });
    }
  };

  const displayedLogs = isPlanning ? liveLogs : plan?.logs ?? liveLogs;
  const displayedSteps = isPlanning ? liveSteps : plan?.steps ?? liveSteps;
  const activeTranslation = language === 'English' ? null : translationCache[language] || null;

  const activeSchedule = plan?.finalDraft.schedule ?? partialDraft?.schedule ?? [];
  const activeBudget = plan?.finalDraft.budget ?? partialDraft?.budget ?? [];
  const activeChecklist = plan?.finalDraft.checklist ?? partialDraft?.checklist ?? [];
  const activeCodeChecks = plan?.finalDraft.codeChecks ?? partialDraft?.codeChecks ?? null;
  const hasVisibleResults = Boolean(plan) || Boolean(partialDraft);
  const isUnderReview = isPlanning && Boolean(partialDraft) && !plan;

  const isQualityGatePassed = Boolean(plan?.verified && plan?.schemaValid !== false);
  const logoState = isPlanning ? 'working' : isQualityGatePassed ? 'approved' : 'idle';
  const activeThemeDef = THEMES[effectiveThemeId] || THEMES['classic-trio'];

  const patternClass =
    activeThemeDef.pattern === 'grid'
      ? 'tt-pattern-grid'
      : activeThemeDef.pattern === 'rangoli'
      ? 'tt-pattern-rangoli'
      : activeThemeDef.pattern === 'paper'
      ? 'tt-pattern-paper'
      : activeThemeDef.pattern === 'scanlines'
      ? 'tt-pattern-scanlines'
      : '';

  const tabGroups: TabGroupConfig[] = [
    {
      groupLabel: 'Plan',
      items: [
        {
          id: 'health',
          label: 'Health',
          tooltip: '5 health gauges and top 3 actions to fix next',
          icon: <HeartPulse className="w-3.5 h-3.5" />,
        },
        {
          id: 'schedule',
          label: 'Schedule',
          tooltip: 'Timeline with Live Day Mode late-delay re-planner',
          icon: <Calendar className="w-3.5 h-3.5" />,
        },
        {
          id: 'budget',
          label: 'Budget',
          tooltip: 'INR breakdown, donut chart & Budget Tug-of-War',
          icon: <IndianRupee className="w-3.5 h-3.5" />,
        },
        {
          id: 'checklist',
          label: 'Checklist',
          tooltip: 'Pre-event tasks, assignees & India safety flags',
          icon: <ListChecks className="w-3.5 h-3.5" />,
        },
        {
          id: 'diff',
          label: 'Plan Diff',
          tooltip: 'Compare Round 1 Draft vs Devil’s Advocate fixes',
          icon: <GitCompareArrows className="w-3.5 h-3.5" />,
        },
      ],
    },
    {
      groupLabel: 'Stress Tests',
      items: [
        {
          id: 'court',
          label: 'Court',
          tooltip: 'Prosecutor vs Defense trial over your plan risks',
          icon: <Scale className="w-3.5 h-3.5" />,
        },
        {
          id: 'murphy',
          label: 'Murphy',
          tooltip: 'Disaster test: rain, vendor drop, +40% guests, blackout',
          icon: <ShieldAlert className="w-3.5 h-3.5" />,
        },
        {
          id: 'personas',
          label: 'Personas',
          tooltip: '5 synthetic guests review food, access & pacing',
          icon: <Smile className="w-3.5 h-3.5" />,
        },
        {
          id: 'energy',
          label: 'Energy',
          tooltip: 'Crowd energy curve vs entry & food queue pressure',
          icon: <Activity className="w-3.5 h-3.5" />,
        },
        {
          id: 'headline',
          label: 'Headline',
          tooltip: 'Pre-mortem front-page newspaper + prevention plan',
          icon: <Newspaper className="w-3.5 h-3.5" />,
        },
        {
          id: 'swaps',
          label: 'Swaps',
          tooltip: 'Cheaper, same & premium Indian vendor options',
          icon: <ArrowLeftRight className="w-3.5 h-3.5" />,
        },
      ],
    },
    {
      groupLabel: 'Tools',
      items: [
        {
          id: 'quotes',
          label: 'Quotes',
          tooltip: 'WhatsApp/Email RFQs & 3-vendor Best Value table',
          icon: <FileText className="w-3.5 h-3.5" />,
        },
        {
          id: 'sponsors',
          label: 'Sponsors',
          tooltip: 'Bronze/Silver/Gold tiers, pitch email & funds gap',
          icon: <HandCoins className="w-3.5 h-3.5" />,
        },
        {
          id: 'spend',
          label: 'Live Spend',
          tooltip: 'Log actual INR spend & rebalance overspent lines',
          icon: <Wallet className="w-3.5 h-3.5" />,
        },
        {
          id: 'countdown',
          label: 'Countdown',
          tooltip: 'T-14/7/1 milestone board + VALARM calendar reminders',
          icon: <CalendarClock className="w-3.5 h-3.5" />,
        },
        {
          id: 'emcee',
          label: 'Emcee',
          tooltip: 'Minute-by-minute host script & Presenter Mode',
          icon: <Mic className="w-3.5 h-3.5" />,
        },
        {
          id: 'safety',
          label: 'Safety',
          tooltip: 'Editable emergency contacts, crowd & access checklist',
          icon: <ShieldCheck className="w-3.5 h-3.5" />,
        },
      ],
    },
    {
      groupLabel: 'Share',
      items: [
        {
          id: 'invite',
          label: 'Invites',
          tooltip: 'English/Hinglish/Marathi invite card + QR PNG download',
          icon: <QrCode className="w-3.5 h-3.5" />,
        },
        {
          id: 'volunteers',
          label: 'Volunteers',
          tooltip: 'Printable & translated volunteer run-sheets',
          icon: <Users className="w-3.5 h-3.5" />,
        },
        {
          id: 'library',
          label: 'Library',
          tooltip: 'Save, rename, duplicate, export & compare 2 plans',
          icon: <FolderOpen className="w-3.5 h-3.5" />,
          availableWithoutPlan: true,
        },
      ],
    },
  ];

  const statusDotColor =
    healthStatus === 'green'
      ? '#16A34A'
      : healthStatus === 'amber'
      ? '#F59E0B'
      : healthStatus === 'red'
      ? '#E5384F'
      : '#94A3B8';

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      {/* Theme Background Pattern & Soft Gradient Blobs */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 overflow-hidden pointer-events-none no-print ${patternClass}`}
      >
        <div
          className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full blur-[120px] opacity-20 animate-blob-1"
          style={{ backgroundColor: 'var(--tt-primary)' }}
        />
        <div
          className="absolute top-1/3 -right-28 w-[420px] h-[420px] rounded-full blur-[120px] opacity-18 animate-blob-2"
          style={{ backgroundColor: 'var(--tt-secondary)' }}
        />
        <div
          className="absolute -bottom-36 left-1/3 w-[440px] h-[440px] rounded-full blur-[120px] opacity-16 animate-blob-1"
          style={{ backgroundColor: 'var(--tt-accent)' }}
        />
      </div>

      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl no-print theme-transition"
        style={{
          backgroundColor: 'var(--tt-surface)',
          borderColor: 'var(--tt-border)',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <TeenTigadaLogo state={logoState} size="sm" showWordmark={true} showTagline={true} />

          <div className="flex items-center gap-2 shrink-0">
            {/* Self-test health status dot */}
            <button
              type="button"
              onClick={() => setSelfTestOpen(true)}
              title={`${healthSummary} (S)`}
              aria-label="Open Self-Test diagnostic"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-85"
              style={{ borderColor: 'var(--tt-border)' }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: statusDotColor }}
              />
              <span className="hidden md:inline text-[11px]">Health</span>
            </button>

            {/* Saved Library shortcut */}
            {!hasVisibleResults && (
              <button
                type="button"
                onClick={() => setLibraryStandaloneOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-85"
                style={{ borderColor: 'var(--tt-border)' }}
              >
                <FolderOpen className="w-4 h-4" style={{ color: 'var(--tt-secondary)' }} />
                <span className="hidden sm:inline">Library</span>
              </button>
            )}

            {/* Theme Picker Popover */}
            <ThemePicker
              isOpen={themePickerOpen}
              onToggleOpen={() => setThemePickerOpen((o) => !o)}
              onClose={() => setThemePickerOpen(false)}
              themeId={effectiveThemeId}
              mode={mode}
              autoTheme={autoTheme}
              onSelectTheme={(id) => {
                setAutoTheme(false);
                setThemeId(id);
              }}
              onToggleAutoTheme={setAutoTheme}
              onToggleMode={setMode}
            />

            {/* Keyboard Help */}
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title="Keyboard Shortcuts & Guide (?)"
              aria-label="Open keyboard shortcuts guide"
              className="p-2 rounded-xl border cursor-pointer hover:opacity-85"
              style={{ borderColor: 'var(--tt-border)' }}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {plan && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl tt-btn-primary text-xs font-bold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 no-print">
        {/* Hero Banner + Stepper */}
        <section className="space-y-4">
          <div className="glass-card p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <TeenTigadaLogo state={logoState} size="lg" showWordmark={true} showTagline={true} />
              <p className="text-sm leading-relaxed pt-1" style={{ color: 'var(--tt-muted)' }}>
                Three Gemini specialists — <strong className="text-[#3B2FBF] dark:text-indigo-300">Mastermind</strong>, <strong className="text-[#B45309] dark:text-amber-300">Workhorse</strong>, and <strong className="text-[#E5384F] dark:text-rose-400">Devil&apos;s Advocate</strong> — collaborate, verify every rupee, and stress-test your Indian event in seconds.
              </p>
            </div>

            {isQualityGatePassed && (
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border border-emerald-400/70 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 verified-glow shrink-0 self-start lg:self-center">
                <BadgeCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <span className="block text-xs font-extrabold uppercase tracking-wider">
                    Plan Verified
                  </span>
                  <span className="block text-[11px] font-mono-tabular">
                    Risk {plan?.finalDraft.review.risk_score}/100 · Schema &amp; Checks OK
                  </span>
                </div>
              </div>
            )}
          </div>

          <ProgressStepper stage={workflowStage} verified={isQualityGatePassed} />
        </section>

        {/* Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-20">
            <ErrorBoundary sectionName="Event Form">
              <EventForm
                value={input}
                onChange={setInput}
                onSubmit={startPlanning}
                onLoadSample={handleLoadSample}
                isPlanning={isPlanning}
                hasPlan={Boolean(plan)}
                isSamplePlan={Boolean(plan?.isSample)}
              />
            </ErrorBoundary>
          </aside>

          <div className="lg:col-span-8 space-y-6">
            {errorMsg && (
              <div
                role="alert"
                className="glass-card p-4 border-rose-400 bg-rose-500/10 text-xs flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-[#E5384F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Could not complete planning</p>
                  <p className="mt-0.5">{errorMsg}</p>
                </div>
              </div>
            )}

            <ErrorBoundary sectionName="Agent Activity">
              <AgentActivityFeed
                logs={displayedLogs}
                steps={displayedSteps}
                isPlanning={isPlanning}
                verified={isQualityGatePassed}
                revisionsCount={plan?.revisionsCount ?? 0}
                hasPlan={Boolean(plan)}
                isSample={plan?.isSample}
                onAppealIssue={handleOpenAppeal}
              />
            </ErrorBoundary>

            {/* Standalone Plan Library before first plan is generated */}
            {!hasVisibleResults && libraryStandaloneOpen && (
              <ErrorBoundary sectionName="Plan Library">
                <PlanLibraryTab
                  currentPlan={null}
                  onLoadPlan={handleLoadLibraryPlan}
                  onToast={(t, m) => showToast({ type: t, message: m })}
                />
              </ErrorBoundary>
            )}

            {/* Results & Export Bar */}
            {hasVisibleResults && (
              <section aria-label="Event Plan Results" className="space-y-4">
                {plan && (
                  <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      {plan.isSample && (
                        <span
                          className="px-2.5 py-1 rounded-lg border font-bold"
                          style={{
                            borderColor: 'var(--tt-primary)',
                            color: 'var(--tt-primary)',
                          }}
                        >
                          Sample plan
                        </span>
                      )}
                      {!isQualityGatePassed && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/50 text-amber-700 dark:text-amber-300 font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Finalized with Warnings
                        </span>
                      )}
                      <span className="font-semibold">
                        {plan.input.eventName || plan.input.eventType}
                      </span>
                      <span aria-hidden="true" style={{ color: 'var(--tt-muted)' }}>
                        ·
                      </span>
                      <span className="font-mono-tabular" style={{ color: 'var(--tt-muted)' }}>
                        {plan.input.date}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startPlanning(input)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ borderColor: 'var(--tt-border)' }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {plan.isSample ? 'Generate live' : 'Regenerate'}
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyFullPlan}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ borderColor: 'var(--tt-border)' }}
                      >
                        {copiedPlan ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedPlan ? 'Copied!' : 'Copy text'}
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadIcs}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ borderColor: 'var(--tt-border)' }}
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Calendar (.ics)
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadCsv}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                        style={{ borderColor: 'var(--tt-border)' }}
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Checklist (.csv)
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl tt-btn-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </div>
                  </div>
                )}

                {/* Grouped Horizontal Scrollable Tab Bar */}
                <div className="glass-card p-2 tab-scroll-wrap">
                  <div className="tab-scroll-strip flex items-center gap-2 overflow-x-auto pb-0.5">
                    {tabGroups.map((grp, gIdx) => (
                      <div key={grp.groupLabel} className="flex items-center gap-1 shrink-0">
                        {gIdx > 0 && (
                          <span
                            aria-hidden="true"
                            className="h-5 w-px mx-1 shrink-0"
                            style={{ backgroundColor: 'var(--tt-border)' }}
                          />
                        )}
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider px-1.5 select-none"
                          style={{ color: 'var(--tt-muted)' }}
                        >
                          {grp.groupLabel}
                        </span>
                        {grp.items.map((tab) => {
                          const isActive = activeTab === tab.id;
                          const disabledDuringReview =
                            isUnderReview &&
                            tab.id !== 'schedule' &&
                            tab.id !== 'budget' &&
                            tab.id !== 'checklist';

                          return (
                            <button
                              key={tab.id}
                              type="button"
                              title={tab.tooltip}
                              disabled={disabledDuringReview}
                              onClick={() => setActiveTab(tab.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                                isActive ? 'tt-btn-primary shadow-sm' : 'hover:opacity-80'
                              }`}
                            >
                              {tab.icon}
                              <span>{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Tab Content (Wrapped in ErrorBoundary) */}
                <ErrorBoundary sectionName={activeTab}>
                  <div className="transition-opacity duration-200">
                    {plan && activeTab === 'health' && (
                      <PlanHealthTab
                        plan={plan}
                        murphyReport={murphyReport}
                        personasResult={personasCache}
                        onJumpToTab={(t) => setActiveTab(t as ResultTab)}
                      />
                    )}
                    {activeTab === 'schedule' && (
                      <ScheduleTab
                        input={plan?.input ?? input}
                        schedule={activeSchedule}
                        isUnderReview={isUnderReview}
                        onApplyAdjustedSchedule={handleApplyAdjustedSchedule}
                      />
                    )}
                    {activeTab === 'budget' && activeCodeChecks && (
                      <BudgetTab
                        input={plan?.input ?? input}
                        budget={activeBudget}
                        codeChecks={activeCodeChecks}
                        onApplyTrimmedBudget={handleApplyTrimmedBudget}
                      />
                    )}
                    {activeTab === 'checklist' && activeCodeChecks && (
                      <ChecklistTab
                        checklist={activeChecklist}
                        indiaFlags={activeCodeChecks.indiaFlags}
                        language={language}
                        translation={activeTranslation}
                        translating={translating}
                        onSelectLanguage={handleSelectLanguage}
                        onToggleTask={handleToggleTask}
                        onUpdateAssignee={handleUpdateAssignee}
                      />
                    )}
                    {plan && activeTab === 'diff' && (
                      <PlanDiffTab
                        drafts={plan.drafts}
                        revisionsCount={plan.revisionsCount}
                      />
                    )}
                    {plan && activeTab === 'court' && (
                      <AgentCourtTab
                        input={plan.input}
                        draft={plan.finalDraft}
                        cachedResult={courtCache}
                        onCacheResult={setCourtCache}
                        onApplyPleaFixes={handleApplyPleaFixes}
                      />
                    )}
                    {plan && activeTab === 'headline' && (
                      <TomorrowHeadlineTab
                        input={plan.input}
                        draft={plan.finalDraft}
                        cachedResult={headlineCache}
                        onCacheResult={setHeadlineCache}
                      />
                    )}
                    {plan && activeTab === 'personas' && (
                      <GuestPersonasTab
                        input={plan.input}
                        draft={plan.finalDraft}
                        cachedResult={personasCache}
                        onCacheResult={setPersonasCache}
                        onApplyPersonaFix={handleApplyPersonaFix}
                      />
                    )}
                    {plan && activeTab === 'energy' && (
                      <CrowdEnergyTab
                        input={plan.input}
                        draft={plan.finalDraft}
                        cachedResult={energyCache}
                        onCacheResult={setEnergyCache}
                      />
                    )}
                    {plan && activeTab === 'swaps' && (
                      <SwapMarketTab
                        input={plan.input}
                        budget={plan.finalDraft.budget}
                        cachedResult={swapsCache}
                        onCacheResult={setSwapsCache}
                        onApplySwap={handleApplySwap}
                      />
                    )}
                    {plan && activeTab === 'murphy' && (
                      <MurphyTab
                        input={plan.input}
                        draft={plan.finalDraft}
                        report={murphyReport}
                        onReportChange={setMurphyReport}
                        onApplyPatch={handleApplyMurphyPatch}
                      />
                    )}
                    {plan && activeTab === 'quotes' && (
                      <VendorQuoteTab
                        input={plan.input}
                        budget={plan.finalDraft.budget}
                        cachedResult={quotesCache}
                        onCacheResult={setQuotesCache}
                      />
                    )}
                    {plan && activeTab === 'sponsors' && (
                      <SponsorPitchTab
                        input={plan.input}
                        budget={plan.finalDraft.budget}
                        cachedResult={sponsorsCache}
                        onCacheResult={setSponsorsCache}
                      />
                    )}
                    {plan && activeTab === 'spend' && (
                      <LiveSpendTab
                        input={plan.input}
                        budget={plan.finalDraft.budget}
                        actualSpend={plan.actualSpend || {}}
                        onUpdateActualSpend={handleUpdateActualSpend}
                        onApplyRebalance={handleApplyRebalanceBudget}
                      />
                    )}
                    {plan && activeTab === 'countdown' && (
                      <CountdownTab
                        plan={plan}
                        onToggleTask={handleToggleTask}
                        onToastSuccess={(msg) => showToast({ type: 'success', message: msg })}
                      />
                    )}
                    {plan && activeTab === 'emcee' && (
                      <EmceeScriptTab
                        input={plan.input}
                        schedule={plan.finalDraft.schedule}
                        cachedResult={emceeCache}
                        onCacheResult={setEmceeCache}
                      />
                    )}
                    {plan && activeTab === 'safety' && (
                      <SafetyPackTab
                        input={plan.input}
                        schedule={plan.finalDraft.schedule}
                        cachedResult={safetyCache}
                        onCacheResult={setSafetyCache}
                      />
                    )}
                    {plan && activeTab === 'invite' && (
                      <InviteStudioTab
                        input={plan.input}
                        themeId={effectiveThemeId}
                        mode={mode}
                        cachedResult={inviteCache}
                        onCacheResult={setInviteCache}
                        onToastSuccess={(msg) => showToast({ type: 'success', message: msg })}
                      />
                    )}
                    {plan && activeTab === 'volunteers' && (
                      <VolunteersTab
                        input={plan.input}
                        checklist={plan.finalDraft.checklist}
                        schedule={plan.finalDraft.schedule}
                        language={language}
                        translation={activeTranslation}
                        translating={translating}
                        onSelectLanguage={handleSelectLanguage}
                        onDownloadPdfRunSheet={handleDownloadPdf}
                      />
                    )}
                    {activeTab === 'library' && (
                      <PlanLibraryTab
                        currentPlan={plan}
                        happinessScore={personasCache?.overall_happiness_score ?? null}
                        resilienceScore={murphyReport?.resilience_score ?? null}
                        onLoadPlan={handleLoadLibraryPlan}
                        onToast={(t, m) => showToast({ type: t, message: m })}
                      />
                    )}
                  </div>
                </ErrorBoundary>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* Footer with Run Self-Test & Shortcuts */}
      <footer
        className="border-t py-4 px-4 sm:px-6 text-xs no-print"
        style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-muted)' }}
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold" style={{ color: 'var(--tt-text)' }}>
              TeenTigada
            </span>
            <span>·</span>
            <span>Teen tigada, kaam banaya.</span>
            <span>·</span>
            <span>Theme: {activeThemeDef.name} ({mode})</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="underline font-semibold cursor-pointer hover:opacity-80"
            >
              Shortcuts (?)
            </button>
            <button
              type="button"
              onClick={() => setSelfTestOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer hover:opacity-85"
              style={{ borderColor: 'var(--tt-border)', color: 'var(--tt-text)' }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: statusDotColor }}
              />
              Run Self-Test
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm glass-card p-4 border shadow-xl flex items-start gap-3 no-print"
        >
          {toast.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#E5384F] shrink-0 mt-0.5" />
          )}
          <div className="text-xs flex-1 space-y-1.5">
            <p className="font-bold">{toast.message}</p>
            {toast.showFallback && plan && (
              <button
                type="button"
                onClick={() => openPrintableFallbackTab(plan)}
                className="font-semibold underline cursor-pointer"
                style={{ color: 'var(--tt-primary)' }}
              >
                Open printable version in new tab
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Close notification"
            className="opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Self-Test & Health Diagnostic Modal */}
      <SelfTestModal
        isOpen={selfTestOpen}
        onClose={() => setSelfTestOpen(false)}
        activeThemeId={effectiveThemeId}
        onStatusUpdate={(st, txt) => {
          setHealthStatus(st);
          setHealthSummary(txt);
        }}
        onResetTheme={() => {
          setAutoTheme(false);
          setThemeId('classic-trio');
          setMode('light');
        }}
      />

      {/* Keyboard Shortcuts Help Modal */}
      <HelpShortcutsModal isOpen={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* Appeal Debate Modal */}
      <AppealModal
        isOpen={appealOpen}
        loading={appealLoading}
        appealText={appealText}
        result={appealResult}
        error={appealError}
        onClose={() => setAppealOpen(false)}
        onApplyCompromise={handleApplyAppealCompromise}
      />

      {/* Fallback Print View */}
      <PrintablePlan plan={plan} />
    </div>
  );
}
