import type { EventInput, FullPlanResult, PlanDraft } from '../types/planner';

function offsetDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export function getSampleEventInput(): EventInput {
  return {
    eventName: 'Aarohan Cultural & Tech Night',
    eventType: 'college fest',
    date: offsetDateISO(21),
    totalBudget: 15000,
    guests: 150,
    city: 'Pune',
    venueType: 'outdoor',
    durationHours: 6,
  };
}

export function buildSamplePlan(): FullPlanResult {
  const input = getSampleEventInput();
  const dMinus14 = offsetDateISO(7);
  const dMinus7 = offsetDateISO(14);
  const dMinus3 = offsetDateISO(18);
  const dMinus1 = offsetDateISO(20);

  const draft1: PlanDraft = {
    round: 1,
    label: 'Draft 1',
    schedule: [
      { start_time: '15:30', end_time: '16:30', activity: 'Stage & PA Sound Check', owner: 'Rahul' },
      { start_time: '16:30', end_time: '17:30', activity: 'Guest Check-in & Wristbands', owner: 'Priya' },
      { start_time: '17:30', end_time: '19:00', activity: 'Tech Lightning Talks & Demo Booths', owner: 'Aman' },
      { start_time: '19:00', end_time: '20:00', activity: 'Chai-Samosa Break & Networking', owner: 'Sneha' },
      { start_time: '20:00', end_time: '22:15', activity: 'Cultural Band & Open Mic Finale', owner: 'Rohan' },
    ],
    budget: [
      { category: 'PA Sound & Stage Lights', min: 3500, likely: 4500, max: 5200, percent: 28, notes: 'Campus vendor speaker + 2 mics' },
      { category: 'Refreshments (150 Guests)', min: 4800, likely: 6000, max: 6900, percent: 38, notes: 'Samosa, chai & cold drinks' },
      { category: 'Decor, Flex & Wristbands', min: 1500, likely: 2200, max: 2600, percent: 14, notes: 'DIY origami, fairy lights & stamps' },
      { category: 'Prizes & Mementos', min: 1500, likely: 2000, max: 2500, percent: 12, notes: 'Certificates + vouchers' },
      { category: 'Contingency Reserve', min: 1000, likely: 1300, max: 1500, percent: 8, notes: 'Emergency buffer' },
    ],
    checklist: [
      { id: 'task-1', task: 'Book campus PA vendor and confirm 2 wireless mics', deadline: dMinus14, priority: 'high', assignee: 'Rahul', done: false },
      { id: 'task-2', task: 'Lock wholesale samosa & chai vendor for 150 plates', deadline: dMinus7, priority: 'high', assignee: 'Sneha', done: false },
      { id: 'task-3', task: 'Set up registration desk & UV hand-stamp kit', deadline: dMinus3, priority: 'medium', assignee: 'Priya', done: false },
      { id: 'task-4', task: 'Print certificates and stage backdrop flex', deadline: dMinus1, priority: 'low', assignee: 'Aman', done: false },
    ],
    codeChecks: {
      passed: false,
      likelyTotal: 16000,
      minTotal: 12300,
      maxTotal: 18700,
      percentTotal: 100,
      contingencyPercent: 8.7,
      confirmedIssues: [
        {
          id: 'code-1',
          severity: 'critical',
          section: 'budget',
          problem: 'Likely budget total (₹16,000) exceeds total budget (₹15,000) by ₹1,000.',
          suggested_fix: 'Trim likely allocations by ₹1,000 so total <= ₹15,000.',
          confirmed_by_code: true,
        },
        {
          id: 'code-2',
          severity: 'high',
          section: 'permissions',
          problem: '[India Check] Schedule runs past 22:00 curfew (ends 22:15) & lacks college/power/first-aid items.',
          suggested_fix: 'Wrap outdoor audio by 21:55 and add College NOC, power backup, drinking water, and first-aid tasks.',
          confirmed_by_code: true,
        },
      ],
      indiaFlags: [],
    },
    review: {
      approved: false,
      risk_score: 74,
      issues: [
        {
          id: 'da-r1-1',
          severity: 'critical',
          section: 'budget',
          problem: 'Likely total ₹16,000 breaches ₹15,000 cap, leaving zero room for drinking water drums.',
          suggested_fix: 'Negotiate PA package to ₹3,800 and switch refreshments to bulk vada-pav/chai at ₹5,200.',
          confirmed_by_code: true,
        },
        {
          id: 'da-r1-2',
          severity: 'high',
          section: 'permissions',
          problem: 'Outdoor cultural band runs until 22:15, violating India 10 PM outdoor loudspeaker curfew.',
          suggested_fix: 'End amplified music by 21:45 and finish with acoustic wrap-up by 22:00.',
        },
      ],
    },
    createdAt: new Date().toISOString(),
  };

  const finalDraft: PlanDraft = {
    round: 2,
    label: 'Final',
    schedule: [
      { start_time: '16:00', end_time: '16:45', activity: 'Stage, Inverter Backup & Sound Check', owner: 'Rahul' },
      { start_time: '16:45', end_time: '17:30', activity: 'Student Entry, Wristbands & Hydration Desk', owner: 'Priya' },
      { start_time: '17:30', end_time: '18:45', activity: 'Tech Showcase & Lightning Talks', owner: 'Aman' },
      { start_time: '18:45', end_time: '19:30', activity: 'Bulk Chai-Snack Break & Mixer', owner: 'Sneha' },
      { start_time: '19:30', end_time: '21:45', activity: 'Cultural Band, Dance & Open Mic', owner: 'Rohan' },
      { start_time: '21:45', end_time: '22:00', activity: 'Awards & Acoustic Wrap-Up (10 PM Curfew)', owner: 'Mastermind Desk' },
    ],
    budget: [
      { category: 'PA Sound & LED Wash Lights', min: 3200, likely: 3800, max: 4200, percent: 25.3, notes: 'College-empaneled vendor + 2 cordless mics' },
      { category: 'Snacks & Drinking Water (150 Guests)', min: 4500, likely: 5200, max: 5800, percent: 34.7, notes: 'Bulk vada-pav/samosa + 4x 20L Bisleri jars' },
      { category: 'Decor, DIY Backdrop & Passes', min: 1400, likely: 1800, max: 2100, percent: 12.0, notes: 'Reusable fairy lights + hand stamps' },
      { category: 'Power Backup & First-Aid Kit', min: 900, likely: 1200, max: 1400, percent: 8.0, notes: 'Campus inverter extension + medical box' },
      { category: 'Prizes & Certificates', min: 1200, likely: 1500, max: 1800, percent: 10.0, notes: 'Printed certificates + modest vouchers' },
      { category: 'Contingency Reserve', min: 1200, likely: 1500, max: 1500, percent: 10.0, notes: '10% ring-fenced emergency cash' },
    ],
    checklist: [
      { id: 'task-1', task: 'Obtain Dean / Student Council NOC & 10 PM outdoor sound permission', deadline: dMinus14, priority: 'high', assignee: 'Rahul', done: true },
      { id: 'task-2', task: 'Book campus PA vendor with 10% advance and verify UPS/inverter backup', deadline: dMinus14, priority: 'high', assignee: 'Rahul', done: false },
      { id: 'task-3', task: 'Confirm bulk snacks (150 qty) + 4x 20L drinking water jars with dispensers', deadline: dMinus7, priority: 'high', assignee: 'Sneha', done: false },
      { id: 'task-4', task: 'Arrange covered classroom/audi fallback in case of unexpected rain', deadline: dMinus7, priority: 'high', assignee: 'Aman', done: false },
      { id: 'task-5', task: 'Prepare first-aid kit, ORS packets, and 4 volunteer crowd marshals', deadline: dMinus3, priority: 'medium', assignee: 'Priya', done: false },
      { id: 'task-6', task: 'Set up QR check-in sheet, hand-stamp ink, and reusable fairy lights', deadline: dMinus1, priority: 'medium', assignee: 'Priya', done: false },
      { id: 'task-7', task: 'Print winner certificates and stage run-sheet copies for leads', deadline: dMinus1, priority: 'low', assignee: 'Rohan', done: false },
    ],
    codeChecks: {
      passed: true,
      likelyTotal: 15000,
      minTotal: 12400,
      maxTotal: 16800,
      percentTotal: 100,
      contingencyPercent: 10,
      confirmedIssues: [],
      indiaFlags: [
        {
          category: 'weather',
          level: 'ok',
          title: 'Weather & Rain Backup Ready',
          detail: 'Covered classroom fallback booked in checklist for outdoor quad setup.',
        },
        {
          category: 'permissions',
          level: 'ok',
          title: 'College NOC & 10 PM Curfew Cleared',
          detail: 'Amplified audio wraps cleanly by 21:45 ahead of the 22:00 curfew.',
        },
        {
          category: 'power',
          level: 'ok',
          title: 'Power Backup Planned',
          detail: 'Campus inverter extension line & backup budget line included.',
        },
        {
          category: 'safety',
          level: 'ok',
          title: 'Hydration & First-Aid Covered',
          detail: '80L drinking water + ORS & medical kit provisioned for 150 students.',
        },
      ],
    },
    review: {
      approved: true,
      risk_score: 24,
      issues: [],
    },
    createdAt: new Date().toISOString(),
  };

  return {
    input,
    isSample: true,
    steps: [
      { id: 's1', title: 'Campus NOC & 10 PM Curfew', instructions: 'Secure student council approval & indoor rain backup.', assigned_to: 'Rahul' },
      { id: 's2', title: 'Tight ₹100/Guest Catering', instructions: 'Bulk snacks + 80L drinking water jars under ₹5,200.', assigned_to: 'Sneha' },
      { id: 's3', title: 'AV, Lighting & Inverter Line', instructions: 'College vendor PA + campus UPS backup.', assigned_to: 'Aman' },
      { id: 's4', title: '6-Hour Evening Flow', instructions: 'Tech showcase into cultural showcase ending by 22:00.', assigned_to: 'Rohan' },
    ],
    drafts: [draft1, finalDraft],
    finalDraft,
    verified: true,
    schemaValid: true,
    revisionsCount: 1,
    logs: [
      {
        id: 'sample-1',
        timestamp: '18:01:02',
        round: 0,
        agent: 'Mastermind',
        headline: 'Charted 4 lean workstreams for ₹100/guest campus fest',
        detail: 'Campus NOC & 10 PM Curfew · Tight ₹100/Guest Catering · AV & Inverter · 6-Hour Evening Flow',
        status: 'done',
      },
      {
        id: 'sample-2',
        timestamp: '18:01:05',
        round: 1,
        agent: 'Workhorse',
        headline: 'Built Draft 1 schedule, INR budget, and checklist',
        detail: 'Assembled initial 5-slot program and 5 INR budget categories.',
        status: 'done',
      },
      {
        id: 'sample-3',
        timestamp: '18:01:06',
        round: 1,
        agent: 'Verifier',
        headline: 'Code checks flagged 2 confirmed issue(s)',
        detail: 'Likely ₹16,000 / ₹15,000 cap · 22:15 outdoor curfew warning.',
        status: 'warning',
        issues: draft1.codeChecks.confirmedIssues,
      },
      {
        id: 'sample-4',
        timestamp: '18:01:08',
        round: 1,
        agent: "Devil's Advocate",
        headline: 'Round 1 Challenged — 2 issue(s) (Risk 74/100)',
        detail: 'Over budget by ₹1,000 and outdoor music crosses 10 PM curfew.',
        status: 'rejected',
        issues: draft1.review.issues,
      },
      {
        id: 'sample-5',
        timestamp: '18:01:12',
        round: 2,
        agent: 'Workhorse',
        headline: 'Revised Draft 2 to resolve budget & curfew issues',
        detail: 'Trimmed total to ₹15,000 with 10% reserve and moved wrap-up to 22:00.',
        status: 'done',
      },
      {
        id: 'sample-6',
        timestamp: '18:01:15',
        round: 2,
        agent: "Devil's Advocate",
        headline: 'Round 2 Approved (Risk 24/100)',
        detail: 'Budget, schedule, safety, water, power backup, and India compliance cleared.',
        status: 'approved',
      },
    ],
  };
}
