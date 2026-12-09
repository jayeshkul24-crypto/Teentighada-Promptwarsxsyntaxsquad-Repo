# TeenTigada — तीन तिगाडा

> **"Teen tigada, kaam banaya."**  
> A three-agent AI Event Planner where **Mastermind**, **Workhorse**, and **Devil's Advocate** collaborate to deliver verified schedules, INR budgets, checklists, and live execution tools for Indian events.

**Live Deployment:** [https://teentighada-repo.vercel.app/](https://teentighada-repo.vercel.app/)

---

## 1. Project Overview & Problem Statement

**TeenTigada** is a full-stack AI event operations studio powered by three specialized Gemini agents (**Mastermind**, **Workhorse**, and **Devil's Advocate**) backed by deterministic verification code.

### Problem Statement
Planning events in India—from ₹15,000 college fests to workshops, birthdays, and wedding functions—commonly breaks down due to:
- **Unverified AI math & timelines:** Single-prompt planners frequently return budgets that overshoot caps or fail to sum to 100%, overlapping schedule slots, and task deadlines falling *after* the event date.
- **Missed local compliance & safety basics:** Organizers often overlook 10:00 PM outdoor loudspeaker curfews, college/police/fire NOCs, monsoon rain backups, drinking water quantities, first-aid kits, and inverter/generator power backups.
- **Fragmented day-of execution:** Teams still juggle scattered spreadsheets for vendor RFQs, sponsor tiers, live expense tracking, emcee cues, guest invites, and schedule delays.

---

## 2. Our Solution & Target Users

### Solution
TeenTigada pairs a **fast multi-agent SSE workflow** with **deterministic verification**:
1. **Mastermind** breaks the event brief into 4–5 focused execution workstreams.
2. **Workhorse** generates the complete schedule, INR budget split (`min` / `likely` / `max` / `%`), and volunteer checklist in a single pass, streaming a progressive draft immediately.
3. **Deterministic Code Checks & Schema Validators** run before AI auditing to catch overspends, overlapping times, late deadlines, missing 10% contingency reserves, and India-specific risks.
4. **Devil's Advocate** audits the plan alongside code-check findings and routes any issues back to Workhorse (up to 2 rounds). Only plans passing Devil's Advocate approval, code checks, and schema validation earn the **Plan Verified** badge.
5. **Lazy-Loaded Execution Suite & Client-Side Exports:** Secondary simulators and organizer tools run on demand, cache in memory, and export client-side (PDF, `.ics` calendars, `.csv`, and QR PNG invites).

### Target Users
- **College Fest & Student Club Committees** working with tight per-guest INR budgets and campus NOC rules.
- **Workshop, Meetup & Hackathon Organizers** coordinating speakers, power/AV, and schedules.
- **Birthday, Wedding Function & Community Hosts** managing vendors, catering counts, guest accessibility, and multilingual volunteer teams.

---

## 3. Key Features & Functionality

- **Core Planner & Verification:** Validated event brief + instant 150-guest ₹15,000 Pune college fest sample (`Sample plan` / `Generate live`), live SSE agent activity feed, issue appeal debates (**Appeal Modal**), and Draft 1 vs Final **Plan Diff**.
- **Plan Health Dashboard:** Default post-generation overview displaying 5 gauges (*Quality Gate*, *Budget Health*, *Resilience Score*, *Guest Happiness*, *Readiness %*) and **Top 3 things to fix next**.
- **Stress Tests & Simulators (Lazy-Loaded):**
  - **Agent Court** (prosecutor vs defense trial + 1-click plea checklist fixes)
  - **Murphy Mode** (rain, vendor drop-out, +40% guest surge, power cut + 1-click patch)
  - **Guest Personas** (5 guest archetypes + 1-click schedule/checklist fixes)
  - **Crowd Energy & Queue Curve** (SVG energy vs bottleneck chart)
  - **Tomorrow's Headline** (pre-mortem broadsheet + prevention checklist)
  - **Budget Tug-of-War** (10–30% cut simulator with Regret Meter) & **Swap Market** (cheaper/same/premium vendor swaps)
  - **Live Day Mode** (re-time remaining schedule slots around +15/+30/+45/+60 min delays while protecting the 10 PM curfew)
- **Event Toolkit & Share Studio:**
  - **Vendor Quote Kit** (WhatsApp & Email RFQs + 3-vendor Best Value comparator)
  - **Sponsor Pitch Builder** (Bronze/Silver/Gold INR tiers, pitch email & Funds Raised vs Gap bar)
  - **Live Spend Tracker** (actual INR expense logging with overspend flags & AI category rebalance)
  - **T-Minus Countdown Board** (T-14 / T-7 / T-1 / Event Day buckets, critical blockers & `.ics` with `VALARM` reminders)
  - **Emcee Script & Presenter Mode** (spoken cues + full-screen high-contrast teleprompter)
  - **Invite Studio** (*Fun* / *Formal* / *Hype* in *English* / *Hinglish* / *Marathi* + client-side QR PNG card download)
  - **Safety & Accessibility Pack** (editable emergency contacts, crowd choke-points, fire/medical plan & checklist)
  - **Volunteer Run-Sheets** (English / Hinglish / Marathi) & **Plan Library** (save, rename, duplicate, export/import JSON & side-by-side 2-plan comparison)
- **Themes, Exports & Self-Test:**
  - 6 WCAG-checked Light/Dark CSS-variable themes (*Classic Trio*, *Midnight Neon*, *Sunset Mela*, *Paper & Ink*, *Forest Calm*, *Retro Arcade*) + *Auto-theme*, keeping the SVG logo colors fixed.
  - Client-side **PDF** (`jsPDF` + `autoTable`), **Calendar (`.ics`)**, **Checklist (`.csv`)**, text copy, and printable fallback.
  - **8-Point Self-Test & Health Check** (`Run Self-Test` footer button, header health dot, or `?selftest=1`), per-section React Error Boundaries, and keyboard shortcuts (`G` Generate, `T` Theme Picker, `S` Self-Test, `?` Help).

---

## 4. Technologies & Tools Used

| Category | Stack |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, `canvas-confetti`, `motion` |
| **Backend** | Node.js 22, Express 4, Server-Sent Events (SSE), `dotenv`, `tsx` |
| **AI & Models** | Google GenAI SDK (`@google/genai` `^3.8.0`) — `gemini-3.1-flash-lite` (Mastermind, Workhorse & fast tools) and `gemini-4-hydrogen` (Devil's Advocate & audits) |
| **Exports & QR** | `jspdf`, `jspdf-autotable`, `qrcode`, HTML Canvas (PNG invite cards), RFC 5545 `.ics` & UTF-8 `.csv` |
| **Verification** | Isomorphic deterministic math/timing/India-compliance engine (`src/utils/planChecks.ts`), strict schema validators, browser Self-Test suite |

---

## 5. Local Installation & Running Instructions

### Prerequisites
- **Node.js `>= 22.0.0`**
- **npm**
- A **Gemini API Key**

### Steps
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables** (see [Section 6](#6-environment-variables-setup) below).
3. **Run the development server** (Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` (or `http://localhost:3000/?selftest=1` to auto-run diagnostics).
4. **Type-check & build for production:**
   ```bash
   npm run lint
   npm run build
   ```
5. **Start the production server:**
   ```bash
   NODE_ENV=production npm start
   ```

---

## 6. Environment Variables Setup

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

`.env.example` defines:

```env
# GEMINI_API_KEY: Required for Gemini AI API calls.
# AI Studio automatically injects this at runtime from user secrets.
# Users configure this via the Secrets panel in the AI Studio UI.
GEMINI_API_KEY="MY_GEMINI_API_KEY"

# APP_URL: The URL where this applet is hosted.
# AI Studio automatically injects this at runtime with the Cloud Run service URL.
# Used for self-referential links, OAuth callbacks, and API endpoints.
APP_URL="MY_APP_URL"
```

Replace `"MY_GEMINI_API_KEY"` with your actual Gemini API key (kept strictly server-side in `server/geminiClient.ts`) and set `APP_URL` to `http://localhost:3000` for local runs.

---

## 7. Live Deployment & Repository Links

- **Live Deployment:** [https://teentighada-repo.vercel.app/](https://teentighada-repo.vercel.app/)
- **GitHub Repository:** `TBD — Add your connected GitHub repository URL here`
- **Development Prompts Log:** [`PROMPTS.md`](./PROMPTS.md)

---

## 8. Acknowledgement

Built for **PromptWars × Syntax Squad 2026**.
