import { ThinkingLevel, Type } from '@google/genai';
import type {
  AgentCourtResult,
  AgentLogEntry,
  AppealResult,
  BudgetItem,
  ChecklistItem,
  CodeCheckResult,
  CrowdEnergyResult,
  DevilsAdvocateReview,
  EmceeScriptResult,
  EventInput,
  FullPlanResult,
  GuestPersonaReview,
  GuestPersonasResult,
  InviteStudioResult,
  LiveDelayResult,
  MastermindStep,
  MurphyReport,
  MurphyScenario,
  PlanDraft,
  ReviewIssue,
  SafetyPackResult,
  ScheduleItem,
  SpendRebalanceResult,
  SponsorPitchResult,
  SwapMarketResult,
  TomorrowHeadlineResult,
  TranslatedVolunteerBundle,
  TugOfWarResult,
  VendorQuoteKitResult,
  VolunteerLanguage,
} from '../src/types/planner.ts';
import { getGeminiClient, MODELS, safeParseJson, withRetry } from './geminiClient.ts';
import {
  passesQualityGate,
  runDeterministicChecks,
  validateDevilsAdvocateSchema,
  validateMastermindSchema,
  validateWorkhorseSchema,
} from './verification.ts';

const TODAY_ISO = () => new Date().toISOString().slice(0, 10);

function formatInputBrief(input: EventInput): string {
  const perGuest = Math.round(input.totalBudget / Math.max(1, input.guests));
  return [
    `Event: ${input.eventName?.trim() || input.eventType} (${input.eventType})`,
    `Date: ${input.date} (Today: ${TODAY_ISO()}) | Duration: ${input.durationHours || 5}h`,
    `Budget: ₹${input.totalBudget} INR (₹${perGuest}/guest) | Guests: ${input.guests}`,
    `City: ${input.city?.trim() || 'India'} | Setting: ${input.venueType || 'indoor'}`,
  ].join('\n');
}

export async function pingGeminiHealth(): Promise<{ ok: boolean; pong: string; model: string }> {
  const ai = getGeminiClient();
  const response = await withRetry(async () => {
    const res = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: 'Respond with JSON {"ok": true, "pong": "teentigada"}.',
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ok: { type: Type.BOOLEAN },
            pong: { type: Type.STRING },
          },
          required: ['ok', 'pong'],
        },
      },
    });
    return safeParseJson<{ ok: boolean; pong: string }>(res.text, 'Gemini Ping');
  }, 'Gemini Ping', 2);

  return { ok: Boolean(response.ok), pong: response.pong || 'teentigada', model: MODELS.WORKHORSE };
}

export async function runMastermind(input: EventInput): Promise<MastermindStep[]> {
  const ai = getGeminiClient();
  const prompt = `Break down this Indian event into 4-5 concise execution steps (schedule, INR budget, vendor/venue, checklist, permissions/contingency).
${formatInputBrief(input)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.MASTERMIND,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are Mastermind, Indian event strategist. Return 4-5 crisp JSON steps. Keep instructions under 18 words each.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              instructions: { type: Type.STRING },
              assigned_to: { type: Type.STRING },
            },
            required: ['id', 'title', 'instructions', 'assigned_to'],
          },
        },
      },
    });
    const steps = safeParseJson<MastermindStep[]>(response.text, 'Mastermind');
    const schemaCheck = validateMastermindSchema(steps);
    if (!schemaCheck.valid) {
      throw new Error(`Mastermind schema error: ${schemaCheck.errors.join('; ')}`);
    }
    return steps.slice(0, 5);
  }, 'Mastermind');
}

export async function runWorkhorseMerged(
  input: EventInput,
  steps: MastermindStep[],
  previousDraft?: {
    schedule: ScheduleItem[];
    budget: BudgetItem[];
    checklist: ChecklistItem[];
  },
  issuesToFix?: ReviewIssue[]
): Promise<{
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  checklist: ChecklistItem[];
}> {
  const ai = getGeminiClient();
  const revisionBlock =
    previousDraft && issuesToFix && issuesToFix.length > 0
      ? `\nPREVIOUS DRAFT TO FIX:\n${JSON.stringify(previousDraft)}\nISSUES TO RESOLVE:\n${issuesToFix
          .map((i) => `- [${i.severity}] (${i.section}) ${i.problem} -> ${i.suggested_fix}`)
          .join('\n')}`
      : '';

  const prompt = `Produce the complete event plan JSON ({ schedule, budget, checklist }) in ONE pass.
${formatInputBrief(input)}
Steps: ${steps.map((s) => `${s.title} (${s.assigned_to})`).join('; ')}

Strict rules:
- schedule: 5-8 sequential, strictly NON-OVERLAPPING 24h "HH:MM" slots within ${input.durationHours || 5}h (amplified sound ends <= 22:00 if outdoor).
- budget: 5-7 realistic Indian INR categories. min <= likely <= max. CRITICAL: sum(likely) MUST be <= ${input.totalBudget} (target ${Math.round(
    input.totalBudget * 0.95
  )}-${input.totalBudget}). Include "Contingency Reserve" at ~10% (₹${Math.round(
    input.totalBudget * 0.1
  )}). percent values must sum to 100.
- checklist: 7-10 practical tasks with YYYY-MM-DD deadlines <= ${input.date} and >= ${TODAY_ISO()}, named Indian volunteers (Rahul, Priya, Aman, Sneha, Rohan), explicitly covering permissions/NOC, drinking water, first aid, and power backup.${revisionBlock}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are Workhorse, a fast Indian event operations builder. Return ONE valid JSON object with schedule, budget, and checklist arrays.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  start_time: { type: Type.STRING },
                  end_time: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  owner: { type: Type.STRING },
                },
                required: ['start_time', 'end_time', 'activity', 'owner'],
              },
            },
            budget: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  min: { type: Type.INTEGER },
                  likely: { type: Type.INTEGER },
                  max: { type: Type.INTEGER },
                  percent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['category', 'min', 'likely', 'max', 'percent', 'notes'],
              },
            },
            checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                  assignee: { type: Type.STRING },
                  done: { type: Type.BOOLEAN },
                },
                required: ['task', 'deadline', 'priority', 'assignee', 'done'],
              },
            },
          },
          required: ['schedule', 'budget', 'checklist'],
        },
      },
    });

    const parsed = safeParseJson<{
      schedule: ScheduleItem[];
      budget: BudgetItem[];
      checklist: Omit<ChecklistItem, 'id'>[];
    }>(response.text, 'Workhorse');

    const normalized = {
      schedule: parsed.schedule,
      budget: parsed.budget,
      checklist: (parsed.checklist || []).map((item, idx) => ({
        id: `task-${idx + 1}`,
        task: item.task,
        deadline: item.deadline,
        priority: item.priority || 'medium',
        assignee: item.assignee || 'Coordinator',
        done: false,
      })),
    };

    const schemaCheck = validateWorkhorseSchema(normalized);
    if (!schemaCheck.valid) {
      throw new Error(`Workhorse schema error: ${schemaCheck.errors.join('; ')}`);
    }

    return normalized;
  }, 'Workhorse');
}

export async function runDevilsAdvocate(
  input: EventInput,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[],
  codeChecks: CodeCheckResult,
  round: number
): Promise<DevilsAdvocateReview> {
  const ai = getGeminiClient();

  const confirmedSummary =
    codeChecks.confirmedIssues.length > 0
      ? codeChecks.confirmedIssues
          .map((ci) => `- [${ci.severity.toUpperCase()}] (${ci.section}) ${ci.problem}`)
          .join('\n')
      : 'None (code checks passed).';

  const prompt = `Audit Round ${round} event plan. Be crisp and realistic for India.
${formatInputBrief(input)}
Confirmed code issues (MUST address):
${confirmedSummary}
India alerts: ${codeChecks.indiaFlags
    .filter((f) => f.level !== 'ok')
    .map((f) => f.title)
    .join('; ') || 'None'}

Schedule: ${JSON.stringify(schedule)}
Budget (₹${codeChecks.likelyTotal}/${input.totalBudget}): ${JSON.stringify(budget)}
Checklist: ${JSON.stringify(checklist.map((c) => `${c.task} (${c.deadline})`))}`;

  const aiReview = await withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.DEVILS_ADVOCATE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "You are Devil's Advocate, an Indian event risk auditor. Approve only if confirmed code checks pass and no critical/high flaws exist (cost realism, permissions, water, power backup, timings). Return concise JSON.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            approved: { type: Type.BOOLEAN },
            risk_score: { type: Type.INTEGER },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: { type: Type.STRING, enum: ['critical', 'high', 'medium', 'low'] },
                  section: {
                    type: Type.STRING,
                    enum: ['schedule', 'budget', 'checklist', 'permissions', 'safety', 'general'],
                  },
                  problem: { type: Type.STRING },
                  suggested_fix: { type: Type.STRING },
                },
                required: ['severity', 'section', 'problem', 'suggested_fix'],
              },
            },
          },
          required: ['approved', 'risk_score', 'issues'],
        },
      },
    });
    const parsed = safeParseJson<{
      approved: boolean;
      risk_score: number;
      issues: Array<Omit<ReviewIssue, 'id'>>;
    }>(response.text, "Devil's Advocate");

    const schemaCheck = validateDevilsAdvocateSchema(parsed);
    if (!schemaCheck.valid) {
      throw new Error(`Devil's Advocate schema error: ${schemaCheck.errors.join('; ')}`);
    }
    return parsed;
  }, "Devil's Advocate");

  const normalizedIssues: ReviewIssue[] = (aiReview.issues || []).map((issue, idx) => ({
    id: `da-r${round}-${idx + 1}`,
    severity: issue.severity || 'medium',
    section: issue.section || 'general',
    problem: issue.problem,
    suggested_fix: issue.suggested_fix,
  }));

  if (!codeChecks.passed) {
    for (const ci of codeChecks.confirmedIssues) {
      if (ci.severity === 'critical' || ci.severity === 'high') {
        const alreadyMentioned = normalizedIssues.some((ni) =>
          ni.problem.toLowerCase().includes(ci.section)
        );
        if (!alreadyMentioned) {
          normalizedIssues.unshift(ci);
        }
      }
    }
  }

  const hasBlockingAiIssue = normalizedIssues.some(
    (i) => i.severity === 'critical' || i.severity === 'high'
  );
  const finalApproved = Boolean(aiReview.approved) && codeChecks.passed && !hasBlockingAiIssue;
  const clampedRisk = Math.max(
    0,
    Math.min(100, Number.isFinite(aiReview.risk_score) ? aiReview.risk_score : finalApproved ? 22 : 64)
  );

  return {
    approved: finalApproved,
    risk_score: finalApproved ? Math.min(clampedRisk, 34) : Math.max(clampedRisk, 45),
    issues: normalizedIssues,
  };
}

export type StreamEmitter = (event: {
  type: 'log' | 'steps' | 'partial_draft' | 'draft' | 'complete' | 'error';
  payload: unknown;
}) => void;

export async function orchestratePlanning(
  input: EventInput,
  emit: StreamEmitter
): Promise<FullPlanResult> {
  const logs: AgentLogEntry[] = [];
  const drafts: PlanDraft[] = [];
  const maxRounds = 2;

  const pushLog = (entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) => {
    const fullEntry: AgentLogEntry = {
      ...entry,
      id: `log-${Date.now()}-${logs.length + 1}`,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
    };
    logs.push(fullEntry);
    emit({ type: 'log', payload: fullEntry });
  };

  pushLog({
    round: 0,
    agent: 'Mastermind',
    headline: 'Charting event strategy & workstreams',
    detail: `Planning for ${input.guests} guests with a ₹${input.totalBudget.toLocaleString('en-IN')} cap.`,
    status: 'working',
  });

  const steps = await runMastermind(input);
  emit({ type: 'steps', payload: steps });

  pushLog({
    round: 0,
    agent: 'Mastermind',
    headline: `Defined ${steps.length} execution tracks`,
    detail: steps.map((s) => s.title).join(' · '),
    status: 'done',
  });

  let previousDraftData:
    | { schedule: ScheduleItem[]; budget: BudgetItem[]; checklist: ChecklistItem[] }
    | undefined;
  let pendingIssues: ReviewIssue[] | undefined;

  for (let round = 1; round <= maxRounds; round++) {
    pushLog({
      round,
      agent: 'Workhorse',
      headline:
        round === 1
          ? 'Building Schedule, INR Budget & Checklist in one pass'
          : `Revising draft to resolve ${pendingIssues?.length || 0} issue(s)`,
      detail:
        round === 1
          ? 'Assembling timeline, Indian vendor ranges, and volunteer checklist.'
          : 'Applying fixes across timings, INR allocations, and compliance items.',
      status: 'working',
    });

    const draftData = await runWorkhorseMerged(
      input,
      steps,
      previousDraftData,
      pendingIssues
    );

    const codeChecks = runDeterministicChecks(
      input,
      draftData.schedule,
      draftData.budget,
      draftData.checklist
    );

    emit({
      type: 'partial_draft',
      payload: {
        round,
        schedule: draftData.schedule,
        budget: draftData.budget,
        checklist: draftData.checklist,
        codeChecks,
      },
    });

    pushLog({
      round,
      agent: 'Verifier',
      headline: codeChecks.passed
        ? 'Hybrid code checks & schema validation passed'
        : `Code checks flagged ${codeChecks.confirmedIssues.length} issue(s)`,
      detail: `Likely ₹${codeChecks.likelyTotal.toLocaleString('en-IN')} / ₹${input.totalBudget.toLocaleString('en-IN')} · Contingency ${codeChecks.contingencyPercent}%.`,
      status: codeChecks.passed ? 'done' : 'warning',
      issues: codeChecks.confirmedIssues,
    });

    pushLog({
      round,
      agent: "Devil's Advocate",
      headline: `Auditing Round ${round} draft`,
      detail: 'Checking cost realism, permissions, power backup, and curfew risks.',
      status: 'working',
    });

    const review = await runDevilsAdvocate(
      input,
      draftData.schedule,
      draftData.budget,
      draftData.checklist,
      codeChecks,
      round
    );

    const isLastRound = round === maxRounds;
    const label = review.approved || isLastRound ? (round === 1 ? 'Draft 1 (Final)' : 'Final') : `Draft ${round}`;

    const planDraft: PlanDraft = {
      round,
      label,
      schedule: draftData.schedule,
      budget: draftData.budget,
      checklist: draftData.checklist,
      codeChecks,
      review,
      createdAt: new Date().toISOString(),
    };
    drafts.push(planDraft);
    emit({ type: 'draft', payload: planDraft });

    pushLog({
      round,
      agent: "Devil's Advocate",
      headline: review.approved
        ? `Round ${round} Approved (Risk ${review.risk_score}/100)`
        : `Round ${round} Challenged — ${review.issues.length} issue(s) (Risk ${review.risk_score}/100)`,
      detail: review.approved
        ? 'Budget, schedule, safety, and India compliance cleared.'
        : review.issues.map((i) => i.problem).slice(0, 2).join(' | '),
      status: review.approved ? 'approved' : 'rejected',
      issues: review.issues,
    });

    if (review.approved) {
      break;
    }

    previousDraftData = draftData;
    pendingIssues = [
      ...codeChecks.confirmedIssues,
      ...review.issues.filter((i) => !i.confirmed_by_code),
    ];
  }

  if (drafts.length > 1) {
    drafts.forEach((d, idx) => {
      if (idx === drafts.length - 1) d.label = 'Final';
      else d.label = `Draft ${idx + 1}`;
    });
  }

  const finalDraft = drafts[drafts.length - 1];
  const gate = passesQualityGate(finalDraft);
  const revisionsCount = Math.max(0, drafts.length - 1);

  const result: FullPlanResult = {
    input,
    steps,
    drafts,
    finalDraft,
    verified: gate.passed,
    schemaValid: gate.schemaValid,
    revisionsCount,
    logs,
  };

  emit({ type: 'complete', payload: result });
  return result;
}

// === EXISTING LAZY FEATURES ===

export async function runMurphyStressTest(
  input: EventInput,
  draft: PlanDraft
): Promise<MurphyReport> {
  const ai = getGeminiClient();
  const surgeGuests = Math.round(input.guests * 1.4);
  const prompt = `Stress-test this Indian event plan against 4 scenarios:
1. Heavy unseasonal rain
2. Key vendor cancels 2 days before
3. +40% guests (${surgeGuests} instead of ${input.guests})
4. Grid power cut at peak time

${formatInputBrief(input)}
Schedule: ${JSON.stringify(draft.schedule)}
Budget: ${JSON.stringify(draft.budget)}
Checklist: ${JSON.stringify(draft.checklist.map((c) => c.task))}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.DEVILS_ADVOCATE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          "You are Devil's Advocate running Murphy Mode. Return resilience_score (0-100) and 4 concise disaster scenarios.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resilience_score: { type: Type.INTEGER },
            scenarios: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  scenario: { type: Type.STRING },
                  survives: { type: Type.BOOLEAN },
                  impact: { type: Type.STRING },
                  fallback_plan: { type: Type.STRING },
                },
                required: ['id', 'scenario', 'survives', 'impact', 'fallback_plan'],
              },
            },
          },
          required: ['resilience_score', 'scenarios'],
        },
      },
    });
    const parsed = safeParseJson<MurphyReport>(response.text, 'Murphy Mode');
    return {
      resilience_score: Math.max(0, Math.min(100, parsed.resilience_score ?? 55)),
      scenarios: (parsed.scenarios || []).slice(0, 4),
    };
  }, 'Murphy Mode');
}

export async function patchMurphyScenario(
  input: EventInput,
  draft: PlanDraft,
  scenario: MurphyScenario
): Promise<{
  budget: BudgetItem[];
  checklist: ChecklistItem[];
  schedule: ScheduleItem[];
  patch_note: string;
}> {
  const ai = getGeminiClient();
  const prompt = `Patch this plan to survive "${scenario.scenario}" within ₹${input.totalBudget}:
Fallback needed: ${scenario.fallback_plan}
Schedule: ${JSON.stringify(draft.schedule)}
Budget: ${JSON.stringify(draft.budget)}
Checklist: ${JSON.stringify(draft.checklist)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are Workhorse patching a disaster fallback into the plan while keeping sum(likely) <= totalBudget and deadlines <= event date.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            patch_note: { type: Type.STRING },
            schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  start_time: { type: Type.STRING },
                  end_time: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  owner: { type: Type.STRING },
                },
                required: ['start_time', 'end_time', 'activity', 'owner'],
              },
            },
            budget: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  min: { type: Type.INTEGER },
                  likely: { type: Type.INTEGER },
                  max: { type: Type.INTEGER },
                  percent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['category', 'min', 'likely', 'max', 'percent', 'notes'],
              },
            },
            checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                  assignee: { type: Type.STRING },
                  done: { type: Type.BOOLEAN },
                },
                required: ['task', 'deadline', 'priority', 'assignee', 'done'],
              },
            },
          },
          required: ['patch_note', 'schedule', 'budget', 'checklist'],
        },
      },
    });
    const parsed = safeParseJson<{
      patch_note: string;
      schedule: ScheduleItem[];
      budget: BudgetItem[];
      checklist: Omit<ChecklistItem, 'id'>[];
    }>(response.text, 'Murphy Patch');

    return {
      patch_note: parsed.patch_note,
      schedule: parsed.schedule,
      budget: parsed.budget,
      checklist: parsed.checklist.map((c, idx) => ({
        id: `patch-task-${idx + 1}`,
        task: c.task,
        deadline: c.deadline,
        priority: c.priority || 'high',
        assignee: c.assignee || 'Coordinator',
        done: false,
      })),
    };
  }, 'Murphy Patch');
}

export async function runTugOfWar(
  input: EventInput,
  currentBudget: BudgetItem[],
  cutPercent: number
): Promise<TugOfWarResult> {
  const ai = getGeminiClient();
  const targetTotal = Math.round(input.totalBudget * (1 - cutPercent / 100));

  const prompt = `Cut budget by ${cutPercent}% (₹${input.totalBudget} -> ₹${targetTotal}) for ${input.guests} guests (${input.eventType}).
Current Budget: ${JSON.stringify(currentBudget)}
Return updated_budget (sum likely <= ₹${targetTotal}, sum percent == 100) and cuts_explained sorted by lowest regret_score (0=painless, 100=severe).`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are Workhorse negotiating a budget cut. Protect drinking water, safety, and permissions; rank cuts by regret_score.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cut_percent: { type: Type.NUMBER },
            new_budget_total: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            updated_budget: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  min: { type: Type.INTEGER },
                  likely: { type: Type.INTEGER },
                  max: { type: Type.INTEGER },
                  percent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['category', 'min', 'likely', 'max', 'percent', 'notes'],
              },
            },
            cuts_explained: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  old_likely: { type: Type.INTEGER },
                  new_likely: { type: Type.INTEGER },
                  saved_inr: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                  regret_score: { type: Type.INTEGER },
                },
                required: [
                  'category',
                  'old_likely',
                  'new_likely',
                  'saved_inr',
                  'reason',
                  'regret_score',
                ],
              },
            },
          },
          required: [
            'cut_percent',
            'new_budget_total',
            'summary',
            'updated_budget',
            'cuts_explained',
          ],
        },
      },
    });
    const parsed = safeParseJson<TugOfWarResult>(response.text, 'Budget Tug-of-War');
    parsed.cuts_explained.sort((a, b) => a.regret_score - b.regret_score);
    return parsed;
  }, 'Budget Tug-of-War');
}

export async function runAppealDebate(
  input: EventInput,
  draft: PlanDraft,
  appealText: string
): Promise<AppealResult> {
  const ai = getGeminiClient();
  const prompt = `Organizer Appeal: "${appealText}"
${formatInputBrief(input)}
Budget: ${JSON.stringify(draft.budget)}
Stage a 3-turn debate (Workhorse, Devil's Advocate, Mastermind), exact_cost_delta_inr, risk_delta, proposed_compromise, and updated_budget.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.DEVILS_ADVOCATE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'Simulate the TeenTigada trio debating an organizer appeal with realistic INR trade-offs.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            appeal_text: { type: Type.STRING },
            verdict: {
              type: Type.STRING,
              enum: ['conceded', 'conditional', 'rejected_with_tradeoff'],
            },
            debate: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  agent: {
                    type: Type.STRING,
                    enum: ['Mastermind', 'Workhorse', "Devil's Advocate"],
                  },
                  message: { type: Type.STRING },
                },
                required: ['agent', 'message'],
              },
            },
            exact_cost_delta_inr: { type: Type.INTEGER },
            risk_delta: { type: Type.STRING },
            proposed_compromise: { type: Type.STRING },
            updated_budget: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  min: { type: Type.INTEGER },
                  likely: { type: Type.INTEGER },
                  max: { type: Type.INTEGER },
                  percent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['category', 'min', 'likely', 'max', 'percent', 'notes'],
              },
            },
          },
          required: [
            'appeal_text',
            'verdict',
            'debate',
            'exact_cost_delta_inr',
            'risk_delta',
            'proposed_compromise',
            'updated_budget',
          ],
        },
      },
    });
    return safeParseJson<AppealResult>(response.text, 'Appeal Debate');
  }, 'Appeal Debate');
}

export async function runLiveDelayReplan(
  input: EventInput,
  schedule: ScheduleItem[],
  delayMinutes: number,
  currentSlotIndex: number
): Promise<LiveDelayResult> {
  const ai = getGeminiClient();
  const prompt = `LIVE DELAY: +${delayMinutes} minutes starting at slot ${currentSlotIndex} (${schedule[currentSlotIndex]?.activity || 'start'}).
${formatInputBrief(input)}
Schedule: ${JSON.stringify(schedule)}
Keep completed slots prior to ${currentSlotIndex}, shift/compress remaining slots with zero overlaps, protect 22:00 sound curfew.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are Workhorse in Live Day Mode. Re-time the remaining schedule cleanly with zero overlaps.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            delay_minutes: { type: Type.INTEGER },
            impact_summary: { type: Type.STRING },
            adjusted_schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  start_time: { type: Type.STRING },
                  end_time: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  owner: { type: Type.STRING },
                  status: {
                    type: Type.STRING,
                    enum: ['completed', 'shifted', 'compressed', 'unchanged'],
                  },
                  change_note: { type: Type.STRING },
                },
                required: ['start_time', 'end_time', 'activity', 'owner', 'status', 'change_note'],
              },
            },
          },
          required: ['delay_minutes', 'impact_summary', 'adjusted_schedule'],
        },
      },
    });
    return safeParseJson<LiveDelayResult>(response.text, 'Live Day Mode');
  }, 'Live Day Mode');
}

export async function runAgentCourt(
  input: EventInput,
  draft: PlanDraft
): Promise<AgentCourtResult> {
  const ai = getGeminiClient();
  const prompt = `Stage a dramatic Agent Court hearing on this event plan:
- Devil's Advocate (Prosecutor) brings the 3 sharpest charges against the plan.
- Workhorse (Defense Counsel) defends each charge realistically.
- Mastermind (Judge) delivers verdict: "Guilty", "Not guilty", or "Plea deal with fixes", plus 1-3 optional plea_checklist items (deadlines <= ${input.date}).
${formatInputBrief(input)}
Schedule: ${JSON.stringify(draft.schedule)}
Budget: ${JSON.stringify(draft.budget)}
Checklist: ${JSON.stringify(draft.checklist.map((c) => c.task))}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.DEVILS_ADVOCATE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction:
          'Simulate TeenTigada Agent Court: prosecution by Devil\'s Advocate, defense by Workhorse, verdict by Mastermind.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            verdict: {
              type: Type.STRING,
              enum: ['Guilty', 'Not guilty', 'Plea deal with fixes'],
            },
            verdict_summary: { type: Type.STRING },
            plea_fixes_note: { type: Type.STRING },
            charges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  charge_title: { type: Type.STRING },
                  severity: { type: Type.STRING, enum: ['critical', 'high', 'medium'] },
                  prosecution_argument: { type: Type.STRING },
                  workhorse_defense: { type: Type.STRING },
                },
                required: [
                  'id',
                  'charge_title',
                  'severity',
                  'prosecution_argument',
                  'workhorse_defense',
                ],
              },
            },
            plea_checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                  assignee: { type: Type.STRING },
                  done: { type: Type.BOOLEAN },
                },
                required: ['task', 'deadline', 'priority', 'assignee', 'done'],
              },
            },
          },
          required: ['verdict', 'verdict_summary', 'plea_fixes_note', 'charges', 'plea_checklist'],
        },
      },
    });
    const parsed = safeParseJson<{
      verdict: AgentCourtResult['verdict'];
      verdict_summary: string;
      plea_fixes_note: string;
      charges: AgentCourtResult['charges'];
      plea_checklist: Omit<ChecklistItem, 'id'>[];
    }>(response.text, 'Agent Court');

    return {
      verdict: parsed.verdict,
      verdict_summary: parsed.verdict_summary,
      plea_fixes_note: parsed.plea_fixes_note,
      charges: (parsed.charges || []).slice(0, 3),
      plea_checklist: (parsed.plea_checklist || []).map((c, idx) => ({
        id: `court-plea-${idx + 1}`,
        task: c.task,
        deadline: c.deadline,
        priority: c.priority || 'high',
        assignee: c.assignee || 'Coordinator',
        done: false,
      })),
    };
  }, 'Agent Court');
}

export async function runTomorrowHeadline(
  input: EventInput,
  draft: PlanDraft
): Promise<TomorrowHeadlineResult> {
  const ai = getGeminiClient();
  const prompt = `Write a realistic pre-mortem Indian newspaper front page ("Tomorrow's Headline") showing the single most plausible failure for this event, plus how TeenTigada prevents it.
${formatInputBrief(input)}
Schedule: ${JSON.stringify(draft.schedule)}
Budget: ${JSON.stringify(draft.budget)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'Generate a vivid Indian campus/local newspaper pre-mortem story plus concrete prevention safeguards.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            masthead: { type: Type.STRING },
            issue_line: { type: Type.STRING },
            dateline: { type: Type.STRING },
            headline: { type: Type.STRING },
            subheadline: { type: Type.STRING },
            story_paragraphs: { type: Type.ARRAY, items: { type: Type.STRING } },
            prevention_title: { type: Type.STRING },
            prevention_fixes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'masthead',
            'issue_line',
            'dateline',
            'headline',
            'subheadline',
            'story_paragraphs',
            'prevention_title',
            'prevention_fixes',
          ],
        },
      },
    });
    return safeParseJson<TomorrowHeadlineResult>(response.text, "Tomorrow's Headline");
  }, "Tomorrow's Headline");
}

export async function runGuestPersonas(
  input: EventInput,
  draft: PlanDraft
): Promise<GuestPersonasResult> {
  const ai = getGeminiClient();
  const prompt = `Simulate 5 synthetic guests walking through this schedule and budget:
1. Strict vegetarian guest
2. Guest with mobility needs
3. Late arriver (+45 mins)
4. Bored first-year student / young guest
5. Parent or faculty VIP guest
${formatInputBrief(input)}
Schedule: ${JSON.stringify(draft.schedule)}
Budget: ${JSON.stringify(draft.budget)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'Simulate 5 realistic Indian event guests auditing accessibility, food, pacing, and hospitality.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overall_happiness_score: { type: Type.NUMBER },
            personas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  persona_name: { type: Type.STRING },
                  archetype: { type: Type.STRING },
                  review: { type: Type.STRING },
                  happiness_score: { type: Type.NUMBER },
                  complaint: { type: Type.STRING },
                  fix_suggestion: { type: Type.STRING },
                },
                required: [
                  'id',
                  'persona_name',
                  'archetype',
                  'review',
                  'happiness_score',
                  'complaint',
                  'fix_suggestion',
                ],
              },
            },
          },
          required: ['overall_happiness_score', 'personas'],
        },
      },
    });
    const parsed = safeParseJson<GuestPersonasResult>(response.text, 'Guest Personas');
    return {
      overall_happiness_score: Number((parsed.overall_happiness_score || 7.2).toFixed(1)),
      personas: (parsed.personas || []).slice(0, 5),
    };
  }, 'Guest Personas');
}

export async function fixGuestComplaint(
  input: EventInput,
  draft: PlanDraft,
  persona: GuestPersonaReview
): Promise<{
  schedule: ScheduleItem[];
  checklist: ChecklistItem[];
  fix_note: string;
}> {
  const ai = getGeminiClient();
  const prompt = `Patch schedule and checklist to fix this guest complaint (deadlines <= ${input.date}, no overlaps):
Guest: ${persona.persona_name} (${persona.archetype})
Complaint: ${persona.complaint}
Fix: ${persona.fix_suggestion}
Schedule: ${JSON.stringify(draft.schedule)}
Checklist: ${JSON.stringify(draft.checklist)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Patch schedule and checklist to resolve the guest experience complaint.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fix_note: { type: Type.STRING },
            schedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  start_time: { type: Type.STRING },
                  end_time: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  owner: { type: Type.STRING },
                },
                required: ['start_time', 'end_time', 'activity', 'owner'],
              },
            },
            checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
                  assignee: { type: Type.STRING },
                  done: { type: Type.BOOLEAN },
                },
                required: ['task', 'deadline', 'priority', 'assignee', 'done'],
              },
            },
          },
          required: ['fix_note', 'schedule', 'checklist'],
        },
      },
    });
    const parsed = safeParseJson<{
      fix_note: string;
      schedule: ScheduleItem[];
      checklist: Omit<ChecklistItem, 'id'>[];
    }>(response.text, 'Persona Fix');

    return {
      fix_note: parsed.fix_note,
      schedule: parsed.schedule,
      checklist: parsed.checklist.map((c, idx) => ({
        id: `persona-fix-${idx + 1}`,
        task: c.task,
        deadline: c.deadline,
        priority: c.priority || 'medium',
        assignee: c.assignee || 'Coordinator',
        done: false,
      })),
    };
  }, 'Persona Fix');
}

export async function runCrowdEnergyCurve(
  input: EventInput,
  draft: PlanDraft
): Promise<CrowdEnergyResult> {
  const ai = getGeminiClient();
  const prompt = `Analyze crowd energy (0-100) and queue pressure (0-100) across EVERY slot in this schedule.
${formatInputBrief(input)}
Schedule: ${JSON.stringify(draft.schedule)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Predict crowd energy curve and queue pressure across each schedule slot.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            points: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time_label: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  energy_score: { type: Type.INTEGER },
                  queue_pressure: { type: Type.INTEGER },
                  zone_type: {
                    type: Type.STRING,
                    enum: ['peak', 'steady', 'dead_zone', 'rush_point'],
                  },
                  alert_note: { type: Type.STRING },
                },
                required: [
                  'time_label',
                  'activity',
                  'energy_score',
                  'queue_pressure',
                  'zone_type',
                  'alert_note',
                ],
              },
            },
            suggested_tweaks: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['points', 'suggested_tweaks'],
        },
      },
    });
    return safeParseJson<CrowdEnergyResult>(response.text, 'Crowd Energy Curve');
  }, 'Crowd Energy Curve');
}

export async function runSwapMarket(
  input: EventInput,
  budget: BudgetItem[]
): Promise<SwapMarketResult> {
  const ai = getGeminiClient();
  const prompt = `For EACH budget category, generate 3 alternatives: "cheaper", "same", "premium" tailored to Indian vendors.
${formatInputBrief(input)}
Budget: ${JSON.stringify(budget)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'Generate realistic Indian Swap Market alternatives (cheaper / same / premium) for each budget line item.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  current_likely: { type: Type.INTEGER },
                  options: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        tier: { type: Type.STRING, enum: ['cheaper', 'same', 'premium'] },
                        label: { type: Type.STRING },
                        new_likely: { type: Type.INTEGER },
                        cost_delta_inr: { type: Type.INTEGER },
                        happiness_delta: { type: Type.STRING },
                        risk_delta: { type: Type.STRING },
                        notes: { type: Type.STRING },
                      },
                      required: [
                        'tier',
                        'label',
                        'new_likely',
                        'cost_delta_inr',
                        'happiness_delta',
                        'risk_delta',
                        'notes',
                      ],
                    },
                  },
                },
                required: ['category', 'current_likely', 'options'],
              },
            },
          },
          required: ['categories'],
        },
      },
    });
    return safeParseJson<SwapMarketResult>(response.text, 'Swap Market');
  }, 'Swap Market');
}

export async function runVolunteerTranslation(
  checklist: ChecklistItem[],
  schedule: ScheduleItem[],
  language: VolunteerLanguage
): Promise<TranslatedVolunteerBundle> {
  if (language === 'English') {
    const tasks: Record<string, string> = {};
    checklist.forEach((c) => (tasks[c.id] = c.task));
    const schedule_labels: Record<string, string> = {};
    schedule.forEach((s) => (schedule_labels[s.activity] = s.activity));
    return {
      language: 'English',
      tasks,
      schedule_labels,
      runsheet_header: 'Volunteer Event-Day Run-Sheet',
    };
  }

  const ai = getGeminiClient();
  const prompt = `Translate these volunteer tasks and schedule titles into clear ${language}. Preserve exact IDs and keys.
Tasks: ${JSON.stringify(checklist.map((c) => ({ id: c.id, task: c.task })))}
Activities: ${JSON.stringify(schedule.map((s) => s.activity))}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: `Translate event volunteer tasks cleanly into ${language}.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            runsheet_header: { type: Type.STRING },
            translated_tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: { id: { type: Type.STRING }, text: { type: Type.STRING } },
                required: ['id', 'text'],
              },
            },
            translated_activities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: { original: { type: Type.STRING }, translated: { type: Type.STRING } },
                required: ['original', 'translated'],
              },
            },
          },
          required: ['runsheet_header', 'translated_tasks', 'translated_activities'],
        },
      },
    });
    const parsed = safeParseJson<{
      runsheet_header: string;
      translated_tasks: Array<{ id: string; text: string }>;
      translated_activities: Array<{ original: string; translated: string }>;
    }>(response.text, 'Volunteer Translation');

    const tasks: Record<string, string> = {};
    for (const t of parsed.translated_tasks || []) tasks[t.id] = t.text;
    const schedule_labels: Record<string, string> = {};
    for (const a of parsed.translated_activities || []) schedule_labels[a.original] = a.translated;

    return {
      language,
      tasks,
      schedule_labels,
      runsheet_header: parsed.runsheet_header || 'Volunteer Run-Sheet',
    };
  }, 'Volunteer Translation');
}

// === 6 NEW LAZY TOOLS ===

export async function runVendorQuoteKit(
  input: EventInput,
  budget: BudgetItem[]
): Promise<VendorQuoteKitResult> {
  const ai = getGeminiClient();
  const vendorLines = budget.filter((b) => !/contingency|reserve|buffer/i.test(b.category));
  const prompt = `Generate ready-to-send WhatsApp & Email Request-for-Quote (RFQ) templates for each vendor category below. Include date (${input.date}), guest count (${input.guests}), INR budget range, city (${input.city || 'India'}), and 3 crisp requirements.
${formatInputBrief(input)}
Categories: ${JSON.stringify(vendorLines)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Create concise Indian vendor RFQ templates for WhatsApp and Email.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            templates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  budget_range_inr: { type: Type.STRING },
                  whatsapp_rfq: { type: Type.STRING },
                  email_subject: { type: Type.STRING },
                  email_body: { type: Type.STRING },
                  key_requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'category',
                  'budget_range_inr',
                  'whatsapp_rfq',
                  'email_subject',
                  'email_body',
                  'key_requirements',
                ],
              },
            },
          },
          required: ['templates'],
        },
      },
    });
    return safeParseJson<VendorQuoteKitResult>(response.text, 'Vendor Quote Kit');
  }, 'Vendor Quote Kit');
}

export async function runSponsorPitch(
  input: EventInput,
  budget: BudgetItem[]
): Promise<SponsorPitchResult> {
  const ai = getGeminiClient();
  const prompt = `Create 3 sponsorship tiers (Bronze, Silver, Gold) with realistic Indian INR amounts scaled to this ₹${input.totalBudget} event for ${input.guests} guests, plus a concise 1-page pitch email.
${formatInputBrief(input)}
Budget summary: ${JSON.stringify(budget.map((b) => `${b.category}: ₹${b.likely}`))}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Create practical local sponsorship tiers and pitch email for Indian events.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            target_sponsorship_inr: { type: Type.INTEGER },
            pitch_subject: { type: Type.STRING },
            pitch_email: { type: Type.STRING },
            tiers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tier: { type: Type.STRING, enum: ['Bronze', 'Silver', 'Gold'] },
                  suggested_inr: { type: Type.INTEGER },
                  benefits: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['tier', 'suggested_inr', 'benefits'],
              },
            },
          },
          required: ['target_sponsorship_inr', 'pitch_subject', 'pitch_email', 'tiers'],
        },
      },
    });
    return safeParseJson<SponsorPitchResult>(response.text, 'Sponsor Pitch Builder');
  }, 'Sponsor Pitch Builder');
}

export async function runSpendRebalance(
  input: EventInput,
  budget: BudgetItem[],
  actualSpend: Record<string, number>
): Promise<SpendRebalanceResult> {
  const ai = getGeminiClient();
  const actualTotal = Object.values(actualSpend).reduce((s, v) => s + (Number(v) || 0), 0);
  const prompt = `Live spend rebalance needed! Budget cap: ₹${input.totalBudget}. Total spent/committed so far: ₹${actualTotal}.
Planned vs Actual per category:
${budget
  .map(
    (b) =>
      `- ${b.category}: Planned ₹${b.likely}, Actual ₹${actualSpend[b.category] ?? 0}`
  )
  .join('\n')}
Suggest practical INR trims from remaining categories that have NOT yet overspent so the event finishes within ₹${input.totalBudget}.`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Rebalance overspent event categories by suggesting realistic trims elsewhere.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overspend_total_inr: { type: Type.INTEGER },
            summary: { type: Type.STRING },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  trim_category: { type: Type.STRING },
                  trim_by_inr: { type: Type.INTEGER },
                  new_likely_inr: { type: Type.INTEGER },
                  rationale: { type: Type.STRING },
                },
                required: ['trim_category', 'trim_by_inr', 'new_likely_inr', 'rationale'],
              },
            },
          },
          required: ['overspend_total_inr', 'summary', 'suggestions'],
        },
      },
    });
    return safeParseJson<SpendRebalanceResult>(response.text, 'Spend Rebalance');
  }, 'Spend Rebalance');
}

export async function runEmceeScript(
  input: EventInput,
  schedule: ScheduleItem[]
): Promise<EmceeScriptResult> {
  const ai = getGeminiClient();
  const prompt = `Write a minute-by-minute Emcee Script & Run-of-Show aligned to this schedule, including energetic spoken lines, transitions, food/water announcements, and safety cues.
${formatInputBrief(input)}
Schedule: ${JSON.stringify(schedule)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Create an engaging Indian event host script with clear spoken cues and stage notes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  time: { type: Type.STRING },
                  segment: { type: Type.STRING },
                  cue_type: {
                    type: Type.STRING,
                    enum: ['opening', 'transition', 'food', 'safety', 'spotlight', 'closing'],
                  },
                  spoken_line: { type: Type.STRING },
                  stage_note: { type: Type.STRING },
                },
                required: ['time', 'segment', 'cue_type', 'spoken_line', 'stage_note'],
              },
            },
          },
          required: ['cues'],
        },
      },
    });
    return safeParseJson<EmceeScriptResult>(response.text, 'Emcee Script');
  }, 'Emcee Script');
}

export async function runInviteStudio(
  input: EventInput,
  tone: 'fun' | 'formal' | 'hype',
  language: VolunteerLanguage
): Promise<InviteStudioResult> {
  const ai = getGeminiClient();
  const prompt = `Write an event invitation in "${tone}" tone and "${language}" language (for Hinglish use natural Roman Hindi + English; for Marathi use Devanagari Marathi).
${formatInputBrief(input)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Craft a crisp, share-ready event invite copy in the requested tone and language.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tone: { type: Type.STRING, enum: ['fun', 'formal', 'hype'] },
            language: { type: Type.STRING, enum: ['English', 'Hinglish', 'Marathi'] },
            headline: { type: Type.STRING },
            invite_text: { type: Type.STRING },
            dress_code_or_note: { type: Type.STRING },
            rsvp_line: { type: Type.STRING },
          },
          required: [
            'tone',
            'language',
            'headline',
            'invite_text',
            'dress_code_or_note',
            'rsvp_line',
          ],
        },
      },
    });
    return safeParseJson<InviteStudioResult>(response.text, 'Invite Studio');
  }, 'Invite Studio');
}

export async function runSafetyPack(
  input: EventInput,
  schedule: ScheduleItem[]
): Promise<SafetyPackResult> {
  const ai = getGeminiClient();
  const prompt = `Generate a customized one-page Safety & Accessibility Pack for this Indian event (${input.guests} guests, ${input.venueType || 'indoor'}).
Include emergency contact roles, crowd control choke-points, fire/first-aid plan, and accessibility checklist (ramps, reserved seating, allergy labeling, quiet area).
${formatInputBrief(input)}
Schedule: ${JSON.stringify(schedule)}`;

  return withRetry(async () => {
    const response = await ai.models.generateContent({
      model: MODELS.WORKHORSE,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction: 'Create an actionable emergency, crowd safety, and accessibility pack.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            emergency_contacts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  role: { type: Type.STRING },
                  placeholder: { type: Type.STRING },
                },
                required: ['role', 'placeholder'],
              },
            },
            crowd_control_points: { type: Type.ARRAY, items: { type: Type.STRING } },
            fire_and_medical_plan: { type: Type.ARRAY, items: { type: Type.STRING } },
            accessibility_checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  item: { type: Type.STRING },
                  checked: { type: Type.BOOLEAN },
                },
                required: ['id', 'item', 'checked'],
              },
            },
          },
          required: [
            'emergency_contacts',
            'crowd_control_points',
            'fire_and_medical_plan',
            'accessibility_checklist',
          ],
        },
      },
    });
    return safeParseJson<SafetyPackResult>(response.text, 'Safety & Accessibility Pack');
  }, 'Safety & Accessibility Pack');
}
