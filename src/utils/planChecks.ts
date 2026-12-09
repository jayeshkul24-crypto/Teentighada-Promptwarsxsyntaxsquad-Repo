import type {
  BudgetItem,
  ChecklistItem,
  CodeCheckResult,
  DevilsAdvocateReview,
  EventInput,
  IndiaFlag,
  MastermindStep,
  PlanDraft,
  ReviewIssue,
  ScheduleItem,
} from '../types/planner';

export function parseTimeToMinutes(timeStr: string): number | null {
  const clean = String(timeStr || '').trim().toUpperCase();
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) return h * 60 + m;
    return null;
  }
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2]);
    const meridiem = match12[3];
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    if (meridiem === 'PM' && h !== 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  return null;
}

export function analyzeIndiaContextClientSafe(
  input: EventInput,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[]
): IndiaFlag[] {
  const flags: IndiaFlag[] = [];
  const eventDate = new Date(`${input.date}T00:00:00`);
  const month = eventDate.getMonth() + 1;
  const day = eventDate.getDate();

  const allText = [
    ...schedule.map((s) => `${s.activity} ${s.owner}`),
    ...budget.map((b) => `${b.category} ${b.notes}`),
    ...checklist.map((c) => `${c.task}`),
  ]
    .join(' ')
    .toLowerCase();

  if (month >= 6 && month <= 9) {
    const hasRainPlan =
      /rain|monsoon|waterproof|tarpaulin|tarp|tent|pandals?|backup indoor|covered/.test(allText);
    flags.push({
      category: 'weather',
      level: input.venueType === 'outdoor' && !hasRainPlan ? 'alert' : 'advisory',
      title: `Monsoon Window (${eventDate.toLocaleString('en-IN', { month: 'long' })})`,
      detail:
        input.venueType === 'outdoor'
          ? hasRainPlan
            ? 'Outdoor event during Indian monsoon; waterproof shelter/backup plan noted.'
            : 'Outdoor venue in monsoon season without explicit waterproof pandal or indoor backup venue.'
          : 'Monsoon season: budget extra travel buffer for guests and vendors.',
    });
  } else {
    flags.push({
      category: 'weather',
      level: 'ok',
      title: 'Weather Window Clear',
      detail: `${eventDate.toLocaleString('en-IN', { month: 'long' })} is outside peak Indian monsoon months.`,
    });
  }

  if (
    (input.eventType === 'college fest' || input.eventType === 'workshop') &&
    (month === 2 || month === 3 || month === 5 || month === 11 || month === 12)
  ) {
    flags.push({
      category: 'academic',
      level: 'advisory',
      title: 'University / Exam Season Overlap',
      detail:
        month === 11 || month === 12 || month === 5
          ? 'Coincides with common Indian semester exams — verify college academic calendar and attendance NOC.'
          : 'Coincides with board/internal exam prep — confirm student turnout & faculty sign-off.',
    });
  }

  const holidayNotes: string[] = [];
  if (month === 1 && day >= 24 && day <= 27) holidayNotes.push('Republic Day weekend (Jan 26)');
  if (month === 3 && day >= 10 && day <= 28) holidayNotes.push('Possible Holi / financial year-end window');
  if (month === 8 && day >= 13 && day <= 17) holidayNotes.push('Independence Day (Aug 15) / Raksha Bandhan window');
  if (month === 10 && day >= 1 && day <= 4) holidayNotes.push('Gandhi Jayanti (Oct 2) dry-day & holiday window');
  if (month === 10 && day >= 15) holidayNotes.push('Navratri / Dussehra festive rush (higher vendor rates)');
  if (month === 11 && day <= 20) holidayNotes.push('Diwali festive season (vendor surge & traffic)');
  if (month === 12 && day >= 22 && day <= 31) holidayNotes.push('Christmas / New Year peak venue demand');

  if (holidayNotes.length > 0) {
    flags.push({
      category: 'festival',
      level: 'advisory',
      title: 'Festival / Holiday Pricing & Availability',
      detail: `${holidayNotes.join('; ')}. Lock vendors early and verify dry-day or noise rules.`,
    });
  }

  const needsCollegeApproval = input.eventType === 'college fest' || input.eventType === 'workshop';
  const needsCrowdNoc = input.guests >= 100 || input.venueType === 'outdoor';
  const hasPermissionTask = /permission|noc|approval|police|fire|dean|principal|authority|license|sound/.test(
    allText
  );
  const lateSlot = schedule.some((s) => {
    const end = parseTimeToMinutes(s.end_time);
    return end !== null && end > 22 * 60;
  });

  if ((needsCollegeApproval || needsCrowdNoc) && !hasPermissionTask) {
    flags.push({
      category: 'permissions',
      level: 'alert',
      title: 'Missing Mandatory Permissions / NOC',
      detail: `${needsCollegeApproval ? 'College authority approval' : 'Venue & local police/fire NOC'} and loudspeaker curfew (10:00 PM under Noise Rules) must be in the checklist.`,
    });
  } else if (lateSlot) {
    flags.push({
      category: 'permissions',
      level: 'alert',
      title: '10:00 PM Sound Curfew Risk',
      detail: 'Schedule runs past 22:00. Outdoor/amplified music in India requires strict 10 PM cut-off unless indoor soundproofed with permit.',
    });
  } else {
    flags.push({
      category: 'permissions',
      level: 'ok',
      title: 'Permissions & Curfew Accounted',
      detail: 'Permissions/approvals and evening timings align with standard local guidelines.',
    });
  }

  const hasPower = /power|generator|dg|ups|inverter|backup|battery|extension/.test(allText);
  const hasSafety = /first aid|medical|water|hydrat|drinking|security|marshal|fire/.test(allText);

  flags.push(
    hasPower
      ? {
          category: 'power',
          level: 'ok',
          title: 'Power Backup Planned',
          detail: 'Power backup / inverter / extension logistics are covered.',
        }
      : {
          category: 'power',
          level: 'alert',
          title: 'No Power Backup Specified',
          detail: 'Sound, lighting, and projector setups require inverter/UPS or DG backup.',
        }
  );

  flags.push(
    hasSafety
      ? {
          category: 'safety',
          level: 'ok',
          title: 'Guest Hydration & Safety Covered',
          detail: 'Drinking water and first-aid/safety checks are included.',
        }
      : {
          category: 'safety',
          level: 'alert',
          title: 'Water & First Aid Missing',
          detail: `For ${input.guests} guests, drinking water stations and a first-aid kit are essential.`,
        }
  );

  return flags;
}

export function runCodeChecksIsomorphic(
  input: EventInput,
  schedule: ScheduleItem[],
  budget: BudgetItem[],
  checklist: ChecklistItem[]
): CodeCheckResult {
  const confirmedIssues: ReviewIssue[] = [];
  let issueIdx = 1;
  const nextId = () => `code-${issueIdx++}`;

  const minTotal = Math.round(budget.reduce((sum, item) => sum + (Number(item.min) || 0), 0));
  const likelyTotal = Math.round(budget.reduce((sum, item) => sum + (Number(item.likely) || 0), 0));
  const maxTotal = Math.round(budget.reduce((sum, item) => sum + (Number(item.max) || 0), 0));
  const percentTotal =
    Math.round(budget.reduce((sum, item) => sum + (Number(item.percent) || 0), 0) * 10) / 10;

  if (budget.length === 0) {
    confirmedIssues.push({
      id: nextId(),
      severity: 'critical',
      section: 'budget',
      problem: 'Budget breakdown is empty.',
      suggested_fix: `Create itemized INR categories summing to <= ₹${input.totalBudget.toLocaleString('en-IN')}.`,
      confirmed_by_code: true,
    });
  } else {
    if (likelyTotal > input.totalBudget) {
      const overBy = likelyTotal - input.totalBudget;
      confirmedIssues.push({
        id: nextId(),
        severity: 'critical',
        section: 'budget',
        problem: `Likely budget total (₹${likelyTotal.toLocaleString('en-IN')}) exceeds the total budget (₹${input.totalBudget.toLocaleString('en-IN')}) by ₹${overBy.toLocaleString('en-IN')}.`,
        suggested_fix: `Trim likely allocations by at least ₹${overBy.toLocaleString('en-IN')}.`,
        confirmed_by_code: true,
      });
    }

    if (likelyTotal < input.totalBudget * 0.85) {
      confirmedIssues.push({
        id: nextId(),
        severity: 'medium',
        section: 'budget',
        problem: `Likely budget total (₹${likelyTotal.toLocaleString('en-IN')}) leaves >15% unallocated.`,
        suggested_fix: 'Allocate remaining funds across event quality or contingency.',
        confirmed_by_code: true,
      });
    }

    if (maxTotal > input.totalBudget * 1.15) {
      confirmedIssues.push({
        id: nextId(),
        severity: 'high',
        section: 'budget',
        problem: `Worst-case max total (₹${maxTotal.toLocaleString('en-IN')}) exceeds budget by >15%.`,
        suggested_fix: 'Lock fixed vendor caps to keep max overrun risk under 15%.',
        confirmed_by_code: true,
      });
    }

    if (Math.abs(percentTotal - 100) > 2) {
      confirmedIssues.push({
        id: nextId(),
        severity: 'medium',
        section: 'budget',
        problem: `Budget percentages sum to ${percentTotal}% instead of 100%.`,
        suggested_fix: 'Recalculate percents to sum to 100%.',
        confirmed_by_code: true,
      });
    }

    for (const item of budget) {
      if (item.min > item.likely || item.likely > item.max) {
        confirmedIssues.push({
          id: nextId(),
          severity: 'high',
          section: 'budget',
          problem: `Invalid INR range in "${item.category}": min <= likely <= max violated.`,
          suggested_fix: `Fix "${item.category}" bounds.`,
          confirmed_by_code: true,
        });
      }
    }
  }

  const contingencyItems = budget.filter((b) =>
    /contingency|buffer|emergency|reserve/i.test(b.category)
  );
  const contingencyLikely = contingencyItems.reduce((s, b) => s + (Number(b.likely) || 0), 0);
  const contingencyPercent =
    input.totalBudget > 0 ? Math.round((contingencyLikely / input.totalBudget) * 1000) / 10 : 0;

  if (contingencyPercent < 8) {
    confirmedIssues.push({
      id: nextId(),
      severity: 'high',
      section: 'budget',
      problem: `Contingency reserve is ${contingencyPercent}%, below recommended 10%.`,
      suggested_fix: 'Include ~10% Contingency Reserve line item.',
      confirmed_by_code: true,
    });
  }

  if (schedule.length === 0) {
    confirmedIssues.push({
      id: nextId(),
      severity: 'critical',
      section: 'schedule',
      problem: 'Schedule has no time slots.',
      suggested_fix: 'Generate sequential non-overlapping schedule slots.',
      confirmed_by_code: true,
    });
  } else {
    const parsedSlots = schedule.map((slot, index) => ({
      index,
      slot,
      start: parseTimeToMinutes(slot.start_time),
      end: parseTimeToMinutes(slot.end_time),
    }));

    for (const p of parsedSlots) {
      if (p.start === null || p.end === null) {
        confirmedIssues.push({
          id: nextId(),
          severity: 'high',
          section: 'schedule',
          problem: `Schedule slot "${p.slot.activity}" has unparseable time "${p.slot.start_time} - ${p.slot.end_time}".`,
          suggested_fix: 'Use strict 24-hour HH:MM timestamps.',
          confirmed_by_code: true,
        });
      } else if (p.end <= p.start) {
        confirmedIssues.push({
          id: nextId(),
          severity: 'critical',
          section: 'schedule',
          problem: `Schedule slot "${p.slot.activity}" ends (${p.slot.end_time}) at or before start (${p.slot.start_time}).`,
          suggested_fix: 'Set end_time strictly after start_time.',
          confirmed_by_code: true,
        });
      }
    }

    const validSlots = parsedSlots
      .filter(
        (p): p is { index: number; slot: ScheduleItem; start: number; end: number } =>
          p.start !== null && p.end !== null && p.end > p.start
      )
      .sort((a, b) => a.start - b.start);

    for (let i = 0; i < validSlots.length - 1; i++) {
      const curr = validSlots[i];
      const next = validSlots[i + 1];
      if (next.start < curr.end) {
        confirmedIssues.push({
          id: nextId(),
          severity: 'critical',
          section: 'schedule',
          problem: `Overlapping schedule slots: "${curr.slot.activity}" (${curr.slot.start_time}–${curr.slot.end_time}) overlaps "${next.slot.activity}" (${next.slot.start_time}–${next.slot.end_time}).`,
          suggested_fix: `Start "${next.slot.activity}" at or after ${curr.slot.end_time}.`,
          confirmed_by_code: true,
        });
      }
    }
  }

  const eventDateMs = new Date(`${input.date}T23:59:59`).getTime();
  for (const item of checklist) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.deadline)) {
      confirmedIssues.push({
        id: nextId(),
        severity: 'high',
        section: 'checklist',
        problem: `Checklist task "${item.task}" has invalid deadline "${item.deadline}".`,
        suggested_fix: `Use YYYY-MM-DD on or before ${input.date}.`,
        confirmed_by_code: true,
      });
      continue;
    }
    const deadlineMs = new Date(`${item.deadline}T12:00:00`).getTime();
    if (deadlineMs > eventDateMs) {
      confirmedIssues.push({
        id: nextId(),
        severity: 'critical',
        section: 'checklist',
        problem: `Checklist task "${item.task}" has deadline ${item.deadline}, which is AFTER event date (${input.date}).`,
        suggested_fix: `Move deadline on or before ${input.date}.`,
        confirmed_by_code: true,
      });
    }
  }

  const indiaFlags = analyzeIndiaContextClientSafe(input, schedule, budget, checklist);
  for (const flag of indiaFlags) {
    if (flag.level === 'alert') {
      const mappedSection =
        flag.category === 'permissions'
          ? 'permissions'
          : flag.category === 'safety' || flag.category === 'power'
          ? 'safety'
          : 'general';
      confirmedIssues.push({
        id: nextId(),
        severity: 'high',
        section: mappedSection,
        problem: `[India Check] ${flag.title}: ${flag.detail}`,
        suggested_fix: `Add checklist/budget item for ${flag.title.toLowerCase()}.`,
        confirmed_by_code: true,
      });
    }
  }

  const hasBlockingFailure = confirmedIssues.some(
    (issue) => issue.severity === 'critical' || issue.severity === 'high'
  );

  return {
    passed: !hasBlockingFailure,
    likelyTotal,
    minTotal,
    maxTotal,
    percentTotal,
    contingencyPercent,
    confirmedIssues,
    indiaFlags,
  };
}

// === STRICT SCHEMA VALIDATORS (Quality Gate & Self-Test #3) ===

export interface SchemaValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateMastermindSchema(data: unknown): SchemaValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(data) || data.length === 0) {
    return { valid: false, errors: ['Mastermind output must be a non-empty array of steps.'] };
  }
  (data as MastermindStep[]).forEach((s, idx) => {
    if (!s || typeof s !== 'object') {
      errors.push(`Step ${idx + 1} is not an object.`);
      return;
    }
    if (typeof s.id !== 'string' || !s.id.trim()) errors.push(`Step ${idx + 1} missing id.`);
    if (typeof s.title !== 'string' || !s.title.trim()) errors.push(`Step ${idx + 1} missing title.`);
    if (typeof s.instructions !== 'string' || !s.instructions.trim())
      errors.push(`Step ${idx + 1} missing instructions.`);
    if (typeof s.assigned_to !== 'string' || !s.assigned_to.trim())
      errors.push(`Step ${idx + 1} missing assigned_to.`);
  });
  return { valid: errors.length === 0, errors };
}

export function validateWorkhorseSchema(data: unknown): SchemaValidationResult {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Workhorse output must be an object.'] };
  }
  const obj = data as {
    schedule?: unknown;
    budget?: unknown;
    checklist?: unknown;
  };

  if (!Array.isArray(obj.schedule) || obj.schedule.length === 0) {
    errors.push('Workhorse schedule must be a non-empty array.');
  } else {
    (obj.schedule as ScheduleItem[]).forEach((s, i) => {
      if (
        !s ||
        typeof s.start_time !== 'string' ||
        typeof s.end_time !== 'string' ||
        typeof s.activity !== 'string' ||
        typeof s.owner !== 'string'
      ) {
        errors.push(`Schedule row ${i + 1} missing required fields.`);
      }
    });
  }

  if (!Array.isArray(obj.budget) || obj.budget.length === 0) {
    errors.push('Workhorse budget must be a non-empty array.');
  } else {
    (obj.budget as BudgetItem[]).forEach((b, i) => {
      if (
        !b ||
        typeof b.category !== 'string' ||
        !Number.isFinite(Number(b.min)) ||
        !Number.isFinite(Number(b.likely)) ||
        !Number.isFinite(Number(b.max)) ||
        !Number.isFinite(Number(b.percent))
      ) {
        errors.push(`Budget row ${i + 1} has invalid numeric fields.`);
      }
    });
  }

  if (!Array.isArray(obj.checklist) || obj.checklist.length === 0) {
    errors.push('Workhorse checklist must be a non-empty array.');
  } else {
    (obj.checklist as ChecklistItem[]).forEach((c, i) => {
      if (
        !c ||
        typeof c.task !== 'string' ||
        typeof c.deadline !== 'string' ||
        !['high', 'medium', 'low'].includes(c.priority) ||
        typeof c.assignee !== 'string'
      ) {
        errors.push(`Checklist row ${i + 1} missing required fields.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateDevilsAdvocateSchema(data: unknown): SchemaValidationResult {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ["Devil's Advocate output must be an object."] };
  }
  const obj = data as DevilsAdvocateReview;
  if (typeof obj.approved !== 'boolean') errors.push('approved must be boolean.');
  if (!Number.isFinite(Number(obj.risk_score)) || obj.risk_score < 0 || obj.risk_score > 100) {
    errors.push('risk_score must be 0-100.');
  }
  if (!Array.isArray(obj.issues)) {
    errors.push('issues must be an array.');
  } else {
    obj.issues.forEach((iss, idx) => {
      if (!iss || typeof iss.problem !== 'string' || typeof iss.suggested_fix !== 'string') {
        errors.push(`Issue ${idx + 1} missing problem/suggested_fix.`);
      }
    });
  }
  return { valid: errors.length === 0, errors };
}

// Quality Gate: Verified stamp requires DA approval + code checks passed + full schema valid
export function passesQualityGate(draft: PlanDraft): {
  passed: boolean;
  schemaValid: boolean;
  errors: string[];
} {
  const whCheck = validateWorkhorseSchema({
    schedule: draft.schedule,
    budget: draft.budget,
    checklist: draft.checklist,
  });
  const daCheck = validateDevilsAdvocateSchema(draft.review);
  const errors = [...whCheck.errors, ...daCheck.errors];
  const schemaValid = whCheck.valid && daCheck.valid;
  const passed = Boolean(draft.review.approved && draft.codeChecks.passed && schemaValid);
  return { passed, schemaValid, errors };
}

// Deterministic JSON repair simulation for Self-Test #3
export function repairMalformedJsonText(brokenRaw: string): unknown {
  const stripped = brokenRaw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/,\s*([}\]])/g, '$1') // remove trailing commas
    .trim();
  return JSON.parse(stripped);
}
