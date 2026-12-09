import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FullPlanResult, TranslatedVolunteerBundle } from '../types/planner';
import { hexToRgb, THEMES, type ThemeId } from '../themes/themes';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'teentigada-event'
  );
}

function pdfSafeRs(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString('en-IN')}`;
}

function hexTuple(hex: string, fallback: [number, number, number]): [number, number, number] {
  const rgb = hexToRgb(hex);
  return rgb ? [rgb.r, rgb.g, rgb.b] : fallback;
}

export interface ExportOutput<T = Blob> {
  blob: T;
  filename: string;
  text?: string;
}

export function downloadPdfPlan(
  plan: FullPlanResult,
  translation?: TranslatedVolunteerBundle | null,
  options?: { themeId?: ThemeId; dryRun?: boolean }
): ExportOutput<Blob> {
  const { input, finalDraft, verified } = plan;
  const themeId = options?.themeId ?? 'classic-trio';
  // Always use print-safe light version of the active theme for PDF exports
  const lightTokens = (THEMES[themeId] || THEMES['classic-trio']).light;
  const primaryRgb = hexTuple(lightTokens.primary, [59, 47, 191]);
  const secondaryRgb = hexTuple(lightTokens.secondary, [245, 166, 35]);
  const accentRgb = hexTuple(lightTokens.accent, [229, 56, 79]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Fixed TeenTigada SVG-matched Triangle Logo Mark in top-left (always fixed brand colors)
  doc.setFillColor(59, 47, 191); // #3B2FBF
  doc.circle(54, 42, 10, 'F');
  doc.setFillColor(245, 166, 35); // #F5A623
  doc.circle(47, 54, 10, 'F');
  doc.setFillColor(229, 56, 79); // #E5384F
  doc.circle(61, 54, 10, 'F');

  // Bold white checkmark in overlap
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(2.4);
  doc.line(50, 50, 53.5, 53.5);
  doc.line(53.5, 53.5, 59.5, 46.5);

  // Wordmark & Tagline
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('TeenTigada', 80, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Teen tigada, kaam banaya.  (${THEMES[themeId]?.name || 'Classic Trio'})`, 80, 62);

  // Verification Stamp on top-right
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  if (verified) {
    doc.setTextColor(22, 163, 74);
    doc.text('PLAN VERIFIED', pageWidth - 40, 46, { align: 'right' });
  } else {
    doc.setTextColor(217, 119, 6);
    doc.text('FINALIZED WITH WARNINGS', pageWidth - 40, 46, { align: 'right' });
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Risk Score: ${finalDraft.review.risk_score}/100`, pageWidth - 40, 60, {
    align: 'right',
  });

  // Theme-tinted Divider line
  doc.setDrawColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
  doc.setLineWidth(1.5);
  doc.line(40, 76, pageWidth - 40, 76);

  // Event Details Box
  const eventTitle = input.eventName?.trim() || input.eventType.toUpperCase();
  const likelyTotal = finalDraft.budget.reduce((s, b) => s + (Number(b.likely) || 0), 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(eventTitle, 40, 98);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Type: ${input.eventType}   |   Date: ${input.date}   |   Guests: ${input.guests}   |   Venue: ${
      input.venueType || 'indoor'
    }${input.city ? ` (${input.city})` : ''}`,
    40,
    115
  );
  doc.text(
    `Budget Cap: ${pdfSafeRs(input.totalBudget)}   |   Likely Total: ${pdfSafeRs(
      likelyTotal
    )}   |   Per Guest: ${pdfSafeRs(Math.round(likelyTotal / Math.max(1, input.guests)))}`,
    40,
    130
  );

  // Schedule Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Event-Day Schedule', 40, 155);

  autoTable(doc, {
    startY: 162,
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: primaryRgb, textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Time', 'Activity', 'Lead / Owner']],
    body: finalDraft.schedule.map((s) => [
      `${s.start_time} - ${s.end_time}`,
      translation?.schedule_labels?.[s.activity] || s.activity,
      s.owner,
    ]),
  });

  // Budget Table
  const afterSchedY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 300;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Budget Allocation (INR)', 40, afterSchedY + 22);

  autoTable(doc, {
    startY: afterSchedY + 28,
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: secondaryRgb, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Category', 'Min', 'Likely', 'Max', 'Share', 'Notes']],
    body: finalDraft.budget.map((b) => [
      b.category,
      pdfSafeRs(b.min),
      pdfSafeRs(b.likely),
      pdfSafeRs(b.max),
      `${b.percent}%`,
      b.notes,
    ]),
  });

  // Checklist Table
  const afterBudgetY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 500;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Pre-Event & Volunteer Checklist', 40, afterBudgetY + 22);

  autoTable(doc, {
    startY: afterBudgetY + 28,
    margin: { left: 40, right: 40 },
    headStyles: { fillColor: accentRgb, textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    head: [['Status', 'Task', 'Deadline', 'Lead', 'Priority']],
    body: finalDraft.checklist.map((c) => [
      c.done ? 'Done' : 'Open',
      translation?.tasks?.[c.id] || c.task,
      c.deadline,
      c.assignee,
      c.priority.toUpperCase(),
    ]),
  });

  const blob = doc.output('blob');
  const filename = `${slugifyName(eventTitle)}-teentigada-plan.pdf`;
  if (!options?.dryRun) {
    triggerBlobDownload(blob, filename);
  }
  return { blob, filename };
}

function toIcsTimestamp(dateISO: string, hhmm: string): string {
  const cleanDate = dateISO.replace(/-/g, '');
  const parts = hhmm.trim().split(':');
  const hh = String(parts[0] || '09').padStart(2, '0');
  const mm = String(parts[1] || '00').padStart(2, '0');
  return `${cleanDate}T${hh}${mm}00`;
}

export function downloadCalendarIcs(
  plan: FullPlanResult,
  options?: { dryRun?: boolean }
): ExportOutput<Blob> {
  const { input, finalDraft } = plan;
  const titleBase = input.eventName?.trim() || input.eventType;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const events = finalDraft.schedule
    .map((slot, idx) => {
      const dtStart = toIcsTimestamp(input.date, slot.start_time);
      const dtEnd = toIcsTimestamp(input.date, slot.end_time);
      const summary = `${slot.activity} — ${titleBase}`.replace(/[,;]/g, ' ');
      const desc = `Owner: ${slot.owner}\\nPlanned with TeenTigada`;
      return [
        'BEGIN:VEVENT',
        `UID:teentigada-${input.date}-${idx + 1}@teentigada.app`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${desc}`,
        input.city ? `LOCATION:${input.city}` : 'LOCATION:Event Venue',
        'END:VEVENT',
      ].join('\r\n');
    })
    .join('\r\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TeenTigada//AI Event Planner//EN',
    'CALSCALE:GREGORIAN',
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const filename = `${slugifyName(titleBase)}-schedule.ics`;
  if (!options?.dryRun) {
    triggerBlobDownload(blob, filename);
  }
  return { blob, filename, text: icsContent };
}

function offsetIsoDate(baseIso: string, deltaDays: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function downloadCountdownMilestonesIcs(
  plan: FullPlanResult,
  options?: { dryRun?: boolean }
): ExportOutput<Blob> {
  const { input } = plan;
  const titleBase = input.eventName?.trim() || input.eventType;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const milestones = [
    {
      label: 'T-14 Lock Venues, Permissions & Key Vendors',
      offset: -14,
      desc: 'Confirm NOC, venue booking, and primary vendors.',
    },
    {
      label: 'T-7 Finalize Catering Headcount & Rain Backup',
      offset: -7,
      desc: 'Lock food/water numbers and fallback covered space.',
    },
    {
      label: 'T-1 Stage Tech Check, Badges & First-Aid Kit',
      offset: -1,
      desc: 'Verify mics, inverter backup, and print volunteer run-sheets.',
    },
    {
      label: `Event Day: ${titleBase}`,
      offset: 0,
      desc: 'Execute schedule on ground — Teen tigada, kaam banaya!',
    },
  ];

  const events = milestones
    .map((m, idx) => {
      const mDate = offsetIsoDate(input.date, m.offset);
      const dtStart = toIcsTimestamp(mDate, '09:00');
      const dtEnd = toIcsTimestamp(mDate, '10:00');
      return [
        'BEGIN:VEVENT',
        `UID:teentigada-milestone-${input.date}-${idx + 1}@teentigada.app`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${m.label.replace(/[,;]/g, ' ')}`,
        `DESCRIPTION:${m.desc}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:Reminder: ${m.label.replace(/[,;]/g, ' ')}`,
        'TRIGGER:-PT30M',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n');
    })
    .join('\r\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TeenTigada//Countdown Milestones//EN',
    'CALSCALE:GREGORIAN',
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const filename = `${slugifyName(titleBase)}-milestones.ics`;
  if (!options?.dryRun) {
    triggerBlobDownload(blob, filename);
  }
  return { blob, filename, text: icsContent };
}

function escapeCsv(val: string): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadChecklistCsv(
  plan: FullPlanResult,
  translation?: TranslatedVolunteerBundle | null,
  options?: { dryRun?: boolean }
): ExportOutput<Blob> {
  const { input, finalDraft } = plan;
  const header = ['Task', 'Deadline', 'Priority', 'Assignee', 'Status'].join(',');
  const rows = finalDraft.checklist.map((c) =>
    [
      escapeCsv(translation?.tasks?.[c.id] || c.task),
      escapeCsv(c.deadline),
      escapeCsv(c.priority.toUpperCase()),
      escapeCsv(c.assignee),
      escapeCsv(c.done ? 'Completed' : 'Pending'),
    ].join(',')
  );
  const csv = '\uFEFF' + [header, ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const filename = `${slugifyName(input.eventName || input.eventType)}-checklist.csv`;
  if (!options?.dryRun) {
    triggerBlobDownload(blob, filename);
  }
  return { blob, filename, text: csv };
}

export function openPrintableFallbackTab(plan: FullPlanResult): void {
  const { input, finalDraft, verified } = plan;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TeenTigada — ${input.eventName || input.eventType}</title>
  <style>
    body { font-family: system-ui, sans-serif; color: #0f172a; max-width: 820px; margin: 32px auto; padding: 0 20px; line-height: 1.5; }
    h1 { margin: 0; font-size: 22px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0 24px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
    th { background: #f1f5f9; }
    .meta { color: #475569; font-size: 13px; margin: 8px 0 20px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 12px; background: ${
      verified ? '#dcfce7; color: #166534' : '#fef3c7; color: #92400e'
    }; }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:12px;">
    <div>
      <h1>TeenTigada — ${input.eventName || input.eventType}</h1>
      <div style="font-size:12px;color:#64748b;">Teen tigada, kaam banaya.</div>
    </div>
    <span class="badge">${verified ? 'PLAN VERIFIED' : 'FINALIZED WITH WARNINGS'}</span>
  </div>
  <div class="meta">Date: ${input.date} · Guests: ${input.guests} · Budget Cap: ₹${input.totalBudget.toLocaleString('en-IN')}</div>
  <h2>Schedule</h2>
  <table><thead><tr><th>Time</th><th>Activity</th><th>Owner</th></tr></thead><tbody>
    ${finalDraft.schedule.map((s) => `<tr><td>${s.start_time}–${s.end_time}</td><td>${s.activity}</td><td>${s.owner}</td></tr>`).join('')}
  </tbody></table>
  <h2>Budget (INR)</h2>
  <table><thead><tr><th>Category</th><th>Min</th><th>Likely</th><th>Max</th><th>%</th></tr></thead><tbody>
    ${finalDraft.budget.map((b) => `<tr><td>${b.category}</td><td>₹${b.min}</td><td><strong>₹${b.likely}</strong></td><td>₹${b.max}</td><td>${b.percent}%</td></tr>`).join('')}
  </tbody></table>
  <h2>Checklist</h2>
  <table><thead><tr><th>Done</th><th>Task</th><th>Deadline</th><th>Lead</th></tr></thead><tbody>
    ${finalDraft.checklist.map((c) => `<tr><td>${c.done ? '✓' : '☐'}</td><td>${c.task}</td><td>${c.deadline}</td><td>${c.assignee}</td></tr>`).join('')}
  </tbody></table>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
}
