# TeenTigada — तीन तिगाडा

> **"Teen tigada, kaam banaya."**  
> A three-agent AI Event Planner where **Mastermind**, **Workhorse**, and **Devil's Advocate** collaborate to produce verified schedules, INR budgets, checklists, disaster stress tests, and execution tools for Indian events.

---

## 1. Project Overview

**TeenTigada** is a full-stack AI event operations studio built with React, TypeScript, Express, and the Google GenAI SDK (`@google/genai`). Instead of relying on a single unverified LLM response, TeenTigada simulates a coordinated three-specialist team—**Mastermind** (strategist), **Workhorse** (operations builder), and **Devil's Advocate** (risk & compliance auditor)—paired with deterministic code verification to plan college fests, workshops, birthday parties, weddings, and community events in under 20 seconds.

---

## 2. Problem Statement

Organizing live events—especially student fests, community gatherings, and tight-budget celebrations in India—breaks down in predictable ways:

- **Fragile single-prompt plans:** Standard AI generators often produce budgets whose categories fail to sum to the cap, overlapping schedule slots, or checklist deadlines scheduled *after* the event date.
- **Hidden local compliance gaps:** Organizers frequently overlook 10:00 PM outdoor loudspeaker curfews, college/police/fire NOCs, monsoon rain fallbacks, inverter/DG power backups, drinking water quantities, and first-aid kits.
- **No execution or day-of tooling:** Once a draft plan exists, hosts still have to write vendor RFQs, draft sponsor decks, track live receipts against estimates, script an emcee run-of-show, build invites, and scramble when schedules slip by 30+ minutes on event day.
- **Broken exports in embedded environments:** Browser `window.print()` flows often fail inside hosted iframes.

---

## 3. Proposed Solution

TeenTigada solves these issues with a **Hybrid Multi-Agent + Deterministic Verification Architecture**:

1. **Multi-Agent Team Collaboration:**
   - **Mastermind** decomposes the event brief into 4–5 focused execution workstreams.
   - **Workhorse** builds the complete **Schedule**, **INR Budget Split**, and **Volunteer Checklist** in a single structured JSON call.
   - **Isomorphic Code Verifier** deterministically validates budget sums, `min <= likely <= max` bounds, 10% contingency reserves, time-slot overlaps, post-event deadlines, and Indian contextual risks (monsoon, exam windows, festival surges, 10 PM sound curfew, power backup, hydration/safety).
   - **Devil's Advocate** audits the draft alongside the deterministic code-check findings and either approves or triggers targeted Workhorse revisions (up to 2 rounds).
2. **Strict Quality Gate:** A plan receives the **Plan Verified** stamp only when Devil's Advocate approves, deterministic code checks pass, and strict schema validation succeeds for all agent outputs.
3. **Sub-20s Streaming & Lazy Execution:** Results stream progressively over Server-Sent Events (SSE) while secondary simulations and organizer tools run strictly on demand and cache in memory.
4. **Iframe-Safe Client Exports:** PDF, `.ics` calendars (with `VALARM` reminders), `.csv` checklists, and PNG QR invite cards are generated 100% client-side using Blob URLs.

---

## 4. Key Features

### Core Multi-Agent Planner
- **Validated Event Brief + Instant Sample Mode:** Supports College Fest, Workshop, Birthday Party, Wedding Function, and Other, with an instant 150-guest / ₹15,000 Pune College Fest sample plan and 1-click **Generate live** trigger.
- **Live Agent Activity Feed & Plan Diff:** Real-time SSE progress stepper, animated agent SVG avatars, issue appeal debates (**Appeal Modal**), and side-by-side **Plan Diff** comparing Draft 1 vs Final.
- **Plan Health Dashboard:** Default post-generation landing view with 5 visual gauges (*Quality Gate*, *Budget Health*, *Resilience Score*, *Guest Happiness*, *Readiness %*) and **Top 3 things to fix next** with 1-click navigation.

### Stress Tests & Simulators (Lazy-Loaded)
- **Agent Court:** Prosecutor (Devil's Advocate) vs Defense (Workhorse) trial with Judge (Mastermind) verdict and 1-click plea checklist fixes.
- **Murphy Mode:** Tests the plan against heavy rain, vendor cancellation, +40% guest surge, and peak power cuts—plus 1-click disaster patching.
- **Guest Personas:** Evaluates guest experience across 5 archetypes (strict vegetarian, mobility needs, late arriver, young/student guest, VIP/parent) with 1-click fixes.
- **Crowd Energy & Queue Curve:** SVG curve modeling audience energy vs entry/food queue pressure across every time slot.
- **Tomorrow's Headline:** Pre-mortem front-page newspaper article highlighting plausible failures and the safeguards preventing them.
- **Budget Tug-of-War & Swap Market:** Interactive 10%–30% budget-cut simulation ranked by a Regret Meter, plus Cheaper / Same / Premium Indian vendor swaps.

### Event Execution & Share Toolkit
- **Vendor Quote Kit:** WhatsApp & Email RFQs per category plus an interactive 3-vendor **Best Value** quote comparator.
- **Sponsor Pitch Builder:** Bronze / Silver / Gold INR tiers, copyable pitch email, and an interactive **Funds Raised vs Gap** progress bar.
- **Live Spend Tracker:** Enter actual INR receipts against planned budgets with red overspend flags and 1-click AI category rebalancing.
- **T-Minus Countdown Board:** Live countdown timer, T-14 / T-7 / T-1 / Event Day milestone buckets, critical-path filter, and `.ics` download with `VALARM` reminders.
- **Emcee Script & Presenter Mode:** Minute-by-minute host script with a full-screen, high-contrast teleprompter and keyboard cue navigation.
- **Invite Studio:** Generates invites in *Fun*, *Formal*, or *Hype* tones across *English*, *Hinglish*, and *Marathi*, rendered onto a themed card with a client-side QR code and PNG download.
- **Safety & Accessibility Pack:** Editable emergency contacts, crowd control choke-points, fire/medical protocols, and an interactive accessibility checklist.
- **Volunteer Run-Sheets:** Translated schedules and task lists in English, Hinglish, and Marathi.
- **Plan Library & Side-by-Side Compare:** Save, rename, duplicate, delete, export/import JSON backups, and compare any two saved plans side by side.

### Themes, Resilience & Built-In Self-Test
- **6 CSS-Variable Themes (Light & Dark):** *Classic Trio*, *Midnight Neon*, *Sunset Mela*, *Paper & Ink*, *Forest Calm*, and *Retro Arcade*—all WCAG `>= 4.5:1` contrast compliant, plus **Auto-theme** matching the event type (while preserving fixed brand colors on the SVG logo).
- **8-Point Self-Test & Health Check:** Accessible from the header health dot, footer **Run Self-Test** button, or `?selftest=1` URL parameter—verifies Gemini API connectivity, dirty/clean code checks, schema validation & malformed JSON repair, PDF/ICS/CSV export integrity, safe storage fallback, library serialization, 12-variant WCAG contrast, and server health.
- **Resilience & Accessibility:** Per-section React Error Boundaries, `prefers-reduced-motion` support, and keyboard shortcuts (`G` Generate, `T` Theme Picker, `S` Self-Test, `?` Help Overlay).

---

## 5. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, `canvas-confetti`, `motion` |
| **Backend** | Node.js 22, Express 4, Server-Sent Events (SSE), `dotenv`, `tsx` |
| **AI & Models** | Google GenAI SDK (`@google/genai` v3.8) — `gemini-3.1-flash-lite` (Mastermind, Workhorse & fast lazy tools, minimal thinking) & `gemini-4-hydrogen` (Devil's Advocate & deep audits, low thinking) |
| **Client Exports & Utilities** | `jspdf`, `jspdf-autotable` (PDF), `qrcode` + HTML Canvas (QR & PNG invites), RFC 5545 `.ics` & UTF-8 `.csv` generators |
| **Verification & Quality** | Isomorphic deterministic math/timing/India-rules engine (`src/utils/planChecks.ts`), strict JSON schema validators, and browser Self-Test suite |

---

## 6. How the Application Works

```
  [EventForm / Sample]
          │
          ▼  POST /api/plan/stream (SSE)
  [1. Mastermind] ──► Breaks event into 4–5 tracks (gemini-3.1-flash-lite)
          │
          ▼
  [2. Workhorse]  ──► Single-pass JSON: Schedule + INR Budget + Checklist
          │           (streams "partial_draft" immediately to UI)
          ▼
  [3. Code Checks & Schema Validators]
          │           Checks budget cap, min/likely/max, 10% reserve,
          │           slot overlaps, deadlines <= event date, India rules
          ▼
  [4. Devil's Advocate] ──► Audits draft + code-check flags (gemini-4-hydrogen)
          │
          ├── Rejected (Round 1) ──► Loops issues back to Workhorse (Max 2 rounds)
          │
          ▼
  [5. Quality Gate] ──► Requires DA Approved + Code Checks Passed + Schema Valid
          │
          ▼
  [6. Workspace Tabs] ──► Lazy /api/* calls (Quotes, Sponsors, Murphy, Emcee, etc.)
                          Cached in memory + Client-side PDF / ICS / CSV / PNG
```

### Security & Privacy Architecture
- `GEMINI_API_KEY` is stored and read strictly server-side (`server/geminiClient.ts`); no keys are exposed in client bundles or UI inputs.
- All `POST /api/*` routes validate dates, numeric bounds, enums, and payload shapes before invoking Gemini.
- Storage reads/writes wrap `localStorage` in `try/catch` with an in-memory `Map` fallback for strict iframe environments, and JSON Library imports validate file size and object schemas before ingestion.

---

## 7. Installation and Running Instructions

### Prerequisites
- **Node.js `>= 22.0.0`** (supports native TypeScript execution via `node server.ts`)
- **npm**
- A valid **Gemini API Key**

### Setup & Local Development

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**  
   Copy `.env.example` to `.env` and add your Gemini API key:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   APP_URL="http://localhost:3000"
   ```

3. **Start the development server (Express + Vite middleware on port 3000):**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Verify TypeScript & Production Build:**
   ```bash
   npm run lint
   npm run build
   ```

5. **Run in production mode:**
   ```bash
   NODE_ENV=production npm start
   ```

6. **Run Built-In Self-Test Diagnostics:**  
   Click **Run Self-Test** in the app footer (or visit `http://localhost:3000/?selftest=1`) to run all 8 automated live checks.

---

## 8. Prompts Actually Used During Development

TeenTigada was built iteratively across a sequence of product and engineering prompts. The documented prompts and requirements used throughout development are recorded in [`PROMPTS.md`](./PROMPTS.md).

---

## 9. Live Deployment URL

> **Live Deployment URL:** `TBD — Add your live deployment URL here after publishing`

<!-- Example once deployed:
- **Live App:** https://your-deployment-url.run.app
- **Self-Test Mode:** https://your-deployment-url.run.app/?selftest=1
-->

