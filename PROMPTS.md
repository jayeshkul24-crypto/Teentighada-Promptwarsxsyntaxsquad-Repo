# Development Prompts Log

This document records the actual prompts used to design, build, and upgrade **TeenTigada** (*तीन तिगाडा — "Teen tigada, kaam banaya."*).

> **Note on completeness:** Earlier long engineering prompts from initial turns were condensed in session history at points marked `(truncated in session history)`. Only the actual prompt text and requirements preserved from development are documented below—no synthetic or invented prompts have been added.

---

## Prompt 1 — Initial Application Build (Core Three-Agent Event Planner)

```text
Build a polished, deployable web app called "TeenTigada" with the tagline
"Teen tigada, kaam banaya." (Hindi/Marathi wordplay: three agents, and the
work gets fixed.) It is an AI Event Planner where three Gemini-powered agents
work as a team to produce a SCHEDULE, BUDGET SPLIT and CHECKLIST.

=== LOGO & BRAND ===
Create the logo as an inline SVG (no external images) and use it in the header,
the loading screen, the favicon and the printed/PDF plan header.
- Icon: three overlapping circles arranged in a triangle, each representing
  an agent: indigo (Mastermind), amber (Workhorse), crimson (Devil's Advocate).
  In the center where they overlap, place a bold white checkmark.
- Wordmark: "TeenTigada" in a bold rounded font, with small Devanagari text
  "तीन तिगाडा" beneath it and the tagline under that.
- Brand palette: deep indigo #3B2FBF, amber #F5A623, crimson #E5384F, off-white
  background, dark mode supported.
- Add a subtle animation: the three circles orbit slowly while agents are
  working, and snap together with the checkmark when the plan is approved.

=== INPUTS (form, with validation) ===
Event type (college fest / workshop / birthday party / wedding function /
other), date (not in the past), total budget in INR (> 0), number of guests
(>= 1). Optional: city, venue type (indoor/outdoor), duration in hours.
Include an "Example event" button that fills a 150-guest college fest with a
tight Rs 15,000 budget.

=== THE THREE AGENTS (each is a separate Gemini call with its own system prompt) ===
1. MASTERMIND: takes the inputs and breaks the task into 4-6 steps (schedule,
   budget allocation, vendor/venue tasks, checklist, contingency). Returns
   JSON: [{id, title, instructions, assigned_to}].
2. WORKHORSE: executes each step and returns structured JSON:
   - schedule: [{start_time, end_time, activity, owner}]
   - budget: [{category, min, likely, max, percent, notes}] in INR
   - checklist: [{task, deadline, priority, assignee, done:false}]
3. DEVIL'S ADVOCATE: reviews the combined draft and hunts for problems:
   overspending, budget not summing to total, overlapping or impossible
   timings, missing essentials (permissions, food, water, safety, first aid,
   power backup), unrealistic costs for the guest count, deadlines after the
   event date. Returns JSON: {approved: boolean, risk_score: 0-100,
   issues: [{severity, section, problem, suggested_fix}]}.

WORKFLOW LOOP: Mastermind -> Workhorse -> Devil's Advocate. If approved is
false, send the issues back to the Workhorse to revise, ... (truncated in session history)
```

---

## Prompt 2 — Speed Optimization, Working Exports & Visual Redesign

```text
Upgrade the existing TeenTigada app. DO NOT change the logo SVG, name or
tagline in any way. Apply ALL of the following changes.

=== 1. SPEED FIXES (target: first full plan in under 20 seconds) ===
- Merge the Workhorse steps into ONE Gemini call that returns schedule, budget
  and checklist together as a single JSON object, instead of one call per step.
- Use the fastest Gemini Flash model for Mastermind and Workhorse, with low or
  minimal thinking. Use a Flash model for the Devil's Advocate too, with
  a short, focused prompt.
- Run the plain code checks (budget sum, overlaps, deadlines) FIRST. Only call
  the Devil's Advocate once per round, with the code-check results included.
- Maximum 2 revision rounds (not 3).
- Show results progressively: render the schedule tab as soon as the Workhorse
  returns, and mark it "Under review by Devil's Advocate" until approved.
- Murphy Mode, Plan Diff, Budget Tug-of-War, and all new features below must be
  LAZY: only run when the user clicks their tab/button, never during the main
  plan generation. Run their Gemini calls in parallel where possible.
- Cache results in memory so switching tabs never re-calls the API.
- The "Example event" button should instantly load a pre-generated sample plan
  (clearly labelled "Sample plan") and also offer "Generate live" to run the
  real agents.

=== 2. DOWNLOAD / EXPORT THAT ACTUALLY WORKS ===
The current download fails, so rebuild it using client-side methods that work
inside an iframe (no window.print dependency):
- "Download PDF": build the PDF with jsPDF (+ html2canvas or jsPDF autoTable),
  with the TeenTigada logo header, event details, schedule table, budget table
  and checklist. Trigger the download with a Blob and a hidden anchor tag.
- "Download Calendar (.ics)": one calendar event per schedule item.
- "Download Checklist (.csv)" and "Copy plan as text".
- Show a toast "Downloaded!" on success, and a clear error toast with a
  fallback ("Open printable version in new tab") if anything fails.

=== 3. VISUAL REDESIGN (the current look is boring) ===
Keep the brand palette (indigo #3B2FBF, amber #F5A623, crimson #E5384F) but
make it feel like a premium product:
- Animated gradient-mesh background with soft floating blobs in brand colors.
- Glassmorphism cards (blur, thin translucent borders, soft shadows), generous
  spacing, rounded 20px corners, Poppins or Plus Jakarta Sans for text.
- Hero section with the logo, tagline, and a large friendly form card.
- Give each agent a cartoon-style SVG avatar with personality ... (truncated in session history)
```

*(Also expanded the lazy simulator suite: Murphy Mode, Agent Court, Tomorrow's Headline, Guest Personas, Crowd Energy Curve, Swap Market, Appeal Debate, Live Day Mode, and Volunteer Run-Sheet translation.)*

---

## Prompt 3 — Theme System, Self-Test Diagnostic & 9-Tool Event Suite

```text
Upgrade the existing TeenTigada app again. DO NOT change the logo SVG, name or
tagline. The logo keeps its own fixed colors in every theme. Keep all lazy
loading and speed rules from before: none of the new features may slow the main
plan generation. Apply ALL of the following.

=== 1. THEME SYSTEM ===
Add a theme picker (a palette icon in the header that opens a small popover
with live color-swatch previews). Implement every theme with CSS variables so
switching is instant and needs no API calls. Each theme has a light and a dark
variant, and the picker has a separate light/dark toggle.
Themes:
1. Classic Trio: current indigo / amber / crimson look.
2. Midnight Neon: near-black background, cyan and magenta glow, subtle grid
   lines, monospaced accents (hackathon / cyberpunk feel).
3. Sunset Mela: saffron, pink and deep maroon gradients with a faint rangoli
   pattern (Indian festival feel).
4. Paper & Ink: off-white paper texture, black serif headlines, one red accent
   (newspaper / editorial feel).
5. Forest Calm: sage green, cream and terracotta, soft and relaxed.
6. Retro Arcade: pixel-style borders, chunky fonts, bright primary colors,
   scanline overlay.
Also add:
- "Auto-theme" option: picks a theme to match the event type (birthday ->
  Sunset Mela, college fest -> Midnight Neon, workshop -> Paper & Ink,
  wedding -> Sunset Mela).
- Remember the chosen theme (wrap storage in try/catch and fall back to
  memory if storage is blocked).
- Smooth 300ms color transitions, and respect prefers-reduced-motion.
- Charts, the timeline, avatars, the PDF export header and the newspaper in
  "Tomorrow's Headline" must all follow the active theme (the PDF always uses
  a print-safe light version of the theme).

=== 2. SELF-TEST & HEALTH CHECK (make the app verify itself) ===
Add a "Run Self-Test" button in the footer (also auto-open via ?selftest=1).
It opens a panel that runs these checks one by one with a live pass/fail
status, timing for each, and a final summary ("14/14 passed"):
1. Gemini API reachable (one tiny ping call) and the response is valid JSON.
2. Unit tests for the code checks using fixed sample data: budget-sum check
   catches an overspend, overlap detector catches two clashing slots,
   deadline check catches a task after the event date. Each must also PASS
   on clean data.
3. Schema validation: each agent's output is validated against its schema.
   Run with a mocked good response and a mocked broken response, and confirm
   the retry/repair logic recovers.
4. Export tests: generate the PDF blo... (truncated in session history)
```

*(Also included: Quality Gate, per-section Error Boundaries, 9 lazy-loaded organizer tools — Plan Health Dashboard, Vendor Quote Kit, Sponsor Pitch Builder, Live Spend Tracker, T-Minus Countdown Board, Emcee Script & Presenter Mode, Invite Studio + QR PNG, Safety & Accessibility Pack, Plan Library & Side-by-Side Compare — grouped scrollable tab bar, and keyboard shortcuts `G`, `T`, `S`, `?`.)*

---

## Prompt 4 — README Documentation

```text
Create a professional README.md file for this project.

Include:
1. Project overview
2. Problem statement
3. Proposed solution
4. Key features
5. Technology stack
6. How the application works
7. Installation and running instructions
8. Prompts actually used during development
9. Live deployment URL

Keep the documentation clear and professional.
```

---

## Prompt 5 — GitHub Readiness Check, README Update & PROMPTS.md

```text
Check my current project and GitHub integration.

1. Create a complete README.md file in the root directory of my project.
2. Include the project name, problem statement, solution, features, technologies used, setup instructions, and how to run the project.
3. Include a section for the live deployment URL, which I will add later.
4. Create a PROMPTS.md file documenting the actual prompts used during development. Do not invent prompts.
5. Check that all application source files are included and ready to be pushed to my connected GitHub repository.
6. Do not delete, overwrite, or break any working application features.
7. Tell me exactly which files were created or modified.
```
