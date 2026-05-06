# Pipeline Manager

## Vision

A centralised web-based dashboard for tracking a strategy practice's project pipeline, active engagements, client relationships, capabilities, and team. Designed as a single source of truth — opportunity tracking through delivery, plus the practice intelligence that surrounds it.

## Guiding Principles

- **Clean, data-dense, professional** — designed for internal power users, not the general public
- **Progressive disclosure** — surface the most critical information immediately; deeper detail on demand
- **Built to grow** — modular architecture that allows new sections to be added without rethinking the foundations
- **Real data, real design** — no placeholder aesthetics; every element earns its place on screen

---

## Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js (App Router, RSC-first) | Server Components by default; fast, production-grade |
| Styling | Tailwind CSS v4 | Utility-first, consistent spacing system, easy theming |
| Animation | Framer Motion | Spring physics, layoutId transitions, performant micro-interactions |
| Icons | Phosphor Icons | Consistent, comprehensive, clean icon set |
| Charts | Recharts | Composable, accessible data visualisation |
| Database | Postgres (RDS-compatible) via Drizzle ORM | Hosted on Neon for the demo; same connection-string shape as AWS RDS, so production migration is a `DATABASE_URL` swap |
| Deployment | Vercel | Native Next.js support, preview deployments |

---

## Design System

Inspired by the Bento 2.0 dashboard paradigm.

### Colour
- Background: `#f9fafb` (near-white grey)
- Cards: Pure white (`#ffffff`) with `border border-slate-200/60`
- **Primary accent: `violet`** — use `violet-600` for interactive elements (buttons, active sort icons, current stage bar), `violet-400` for decorative icons in card headers, `violet-700` for hover states
- Focus rings: `focus:ring-2 focus:ring-violet-500/20 focus:border-violet-300` — never indigo
- Semantic colours (pipeline-specific, do not deviate):
  - **Stage progress**: past = `bg-violet-300`, current = `bg-violet-600`, future = `bg-slate-100`
  - **Won** = `emerald` · **Lost** = `rose` · **Delayed/Cancelled** = `orange`
  - **Confirmed Revenue** = `emerald` · **High Probability** = `blue` · **Moderate Probability** = `amber` · **Low Probability** = `rose`
- Text hierarchy: `slate-900` → `slate-600` → `slate-400`

### Typography
- Font: **Geist** (headings) + **Inter** (body)
- Scale: Large display numbers for KPI tiles (`text-4xl`), tight tracking (`tracking-tighter`)
- No decorative fonts; professional and legible at all sizes

### Layout
- Sidebar navigation (collapsible) — fixed left
- Top bar — search, notifications, user profile
- Main content: responsive CSS Grid with card-based sections
- Cards: `rounded-2xl`, diffused shadow `shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)]`, border `border-slate-200/60`
- Card header pattern: `<violet icon at 15px bold> + <semibold title> + border-b border-slate-100` separator — used consistently on both view and edit pages
- Spacing: generous internal padding, breathing room between sections

### Motion Rules
- Only animate `transform` and `opacity` — never layout properties
- Page transitions: subtle fade/slide
- Card hover: gentle lift (`translateY(-2px)`, shadow depth increase)
- KPI tile count-up animation on load
- Kanban drag-and-drop with spring physics
- No gratuitous animation — every motion serves a functional purpose

### Key Design Rules
- RSC by default; `"use client"` only where needed
- CSS Grid over flexbox for responsive layouts
- `min-h-[100dvh]` not `h-screen`
- No AI clichés: no neon glows, oversaturated blues/purples, generic placeholder copy

### Navigation Structure

```
MAIN
├── Dashboard          ← Practice overview / KPI summary
├── Pipeline           ← Opportunity tracking
│   ├── Kanban View
│   ├── Table View
│   └── [Opportunity Detail]
├── Projects           ← Active delivery tracking
├── Clients            ← Relationship management
└── Reports            ← Analytics & insights

PRACTICE
├── Capabilities       ← Service lines & skills
├── Team               ← People & formations
├── Projections        ← Forecasting & scenarios
└── Settings
```

---

## Established Component Patterns

These patterns are in production — follow them when building new sections.

### Stage progress bar
- 4 horizontal segments (`h-1` in tables, `h-2` on detail pages), one per active pipeline stage
- Colours: past = `bg-violet-300`, current = `bg-violet-600`, future = `bg-slate-100`
- Outcome stages (Won/Lost/Delayed): all 4 segments take the outcome colour; outcome badge shown below
- Labels sit below each segment; current stage label is `font-semibold text-slate-800`
- **Never use numbered circles** for stage display

### Pipeline stages (canonical order)
1. Exploratory Discussions
2. Proposal Under Development
3. Proposal Submitted
4. Invited to Pitch
→ Outcomes: **Project Won** · **Project Lost** · **RfP Delayed/Cancelled**

Won projects that have started delivery move to the **Projects** section, not the pipeline.

### Market display
- Always show flag emoji + 3-letter code (KSA, UAE, QAT, KWT, BHR, OMN, IND)
- Full market name on `title` tooltip only
- Never spell out the full market name in a table cell

### Probability display
- Show `%` in the category's text colour (not slate-800)
- Short label badge: **Confirmed / High / Moderate / Low** — never "High Probability" etc.
- Probability category thresholds: <30% Low · 30–69% Moderate · 70–99% High · 100% Confirmed

### Revenue formatting — universal rule
- **Always format revenue in millions** — `$1.3M`, `$0.6M`. Never K notation (`$500K`).
- Use `formatCurrency(value)` from `lib/utils/formatting.ts` everywhere a revenue figure is displayed.
- `formatMillions` is an alias for `formatCurrency` — they are identical. Prefer `formatCurrency`.
- `formatCurrencyFull` is reserved for raw input display in forms (shows `$1,300,000`). Do not use it in read-only UI.
- Zero/null revenue: use `formatCurrencyOrDash(value)` which returns `—` for zero.

### Revenue display (table)
- Always show both **F** (fixed) and **V** (variable) rows
- V row shows `—` in `slate-300` when no variable component — preserves column alignment
- Tooltips on F/V labels: "Fixed revenue" / "Variable revenue (max)"

---

## Anti-Generic Guardrails

- **Primary accent:** Use `violet`, not `indigo` or `blue`. Never introduce a new accent colour without updating this document.
- **Shadows:** Never use flat `shadow-md`. Use layered, color-tinted shadows with low opacity.
- **Typography:** Never use the same font for headings and body. Pair a display/serif with a clean sans. Apply tight tracking (`-0.03em`) on large headings, generous line-height (`1.7`) on body.
- **Animations:** Only animate `transform` and `opacity`. Never `transition-all`. Use spring-style easing.
- **Interactive states:** Every clickable element needs hover, focus-visible, and active states. No exceptions.
- **Spacing:** Use intentional, consistent spacing tokens — not random Tailwind steps.
- **Depth:** Surfaces should have a layering system (base → elevated → floating), not all sit at the same z-plane.

---

## Local Setup

```bash
cd web
cp .env.example .env.local  # then fill in DATABASE_URL (Neon unpooled URL for migrations)
npm install
npm run db:migrate          # apply schema
npm run db:seed             # populate with demo data
npm run dev                 # http://localhost:3000
```

`DATABASE_URL` must be set before any DB command. Use Neon's **unpooled** connection string for `db:migrate` and the **pooled** URL on Vercel runtime — the postgres client is configured with `prepare: false` so the same value works for both, but pgbouncer-pooled URLs reject `db:migrate`'s prepared-statement DDL.

---

## Screenshot Workflow (Frontend QA)

When making frontend changes, screenshot and iterate before considering work done.

### Setup
- Scripts: `web/puppeteer/`
- Output dir: `web/temporary screenshots/` (auto-incremented, never overwritten)
- Puppeteer is installed in `web/node_modules`

### Commands (run from `web/`)
```bash
node puppeteer/screenshot.mjs http://localhost:3000                    # homepage
node puppeteer/screenshot.mjs http://localhost:3000/pipeline           # pipeline view
node puppeteer/screenshot.mjs http://localhost:3000/pipeline/ID label  # specific page with label
```

### Iterative workflow
1. Make the code change
2. Screenshot the affected page
3. Review the saved PNG against the design system: spacing, font weight/size, colors, alignment, border-radius, shadows, card layout
4. Fix any issues found, then screenshot again to verify
5. Repeat until the result matches the design intent — minimum 2 passes

---

## Usability Test Workflow

After a frontend change, re-run the usability workflow(s) covering the affected page.

| Workflow | Pages / features covered |
|---|---|
| WF01 | `/dashboard`, region filter, KPI tiles, all charts |
| WF02 | `/pipeline` table, search, filters, sort, revenue formatting |
| WF03 | `/pipeline/new`, ProjectForm, opportunity creation |
| WF04 | `/pipeline/[id]`, `/pipeline/[id]/edit`, stage progression, edit form |
| WF05 | Won transition modal, `/projects` list |
| WF06 | `/projects/[id]`, `/projects/[id]/edit`, RAG status, delivery tracking |
| WF07 | `/clients`, account cards, tier filters, account detail, stakeholder org chart |
| WF08 | `/team`, roster view, Gantt view, team member detail, utilization display |
| WF09 | `/capabilities`, capability cards, capability detail |
| WF10 | `/projections`, scenario modelling, waterfall chart |
| WF11 | Cross-entity links, sidebar navigation, active states |
| WF12 | `/settings`, data quality panel |
| WF13 | Empty states, form validation, 404 handling |
| WF14 | Archive/unarchive flow |
| WF15 | Full end-to-end review — run before any milestone or demo |

```bash
node tests/usability/run-all.mjs                  # all 15 workflows
node tests/usability/run-all.mjs --only 2,4,14    # subset by workflow number
```

Screenshots land in `web/usability-reports/`.

---

## Code Architecture Rules

### Single source of truth for constants

All shared constants live in `lib/constants/pipeline.ts`. **Never redefine them elsewhere.**

- `ACTIVE_STAGES` — the 4 pipeline progress-bar stages (Exploratory → Invited to Pitch)
- `ALL_MARKETS` — derive with `[...GCC_MARKETS, ...SOUTH_ASIA_MARKETS]`, never hardcode
- `MARKET_COLORS` — chart colours per market; always import from constants
- `PROB_CONFIG` — probability category labels, colours, and styling; use `PROB_CONFIG[cat].label` instead of writing a local label map
- `KPI_STAGES` (private to `pipeline-calculations.ts`) — the 4 active stages plus 'Project Won', used for pipeline KPI filters

### Shared row mapper

`rowToRaw()` in `lib/data/pipeline.ts` is the **only** mapper for the projects table → `RawProject`. It is exported. Import it in any file that reads the projects table — never duplicate it.

### Private query helpers in `lib/data/team.ts`

Two private helpers exist to avoid repeating complex WHERE clauses:

- `getWonProjectIds()` — returns `string[]` of Won, non-archived project IDs
- `activePipelineCondition()` — returns a Drizzle `and(...)` condition for non-exit, non-archived opportunities

Use these whenever querying project allocations or opportunity team memberships. Do not inline the stage exclusion conditions again.

### No redundant re-exports

Do not re-export a function from a second file just for "co-location". Always import from the canonical source (`getTeamMembers` lives in `lib/data/accounts.ts`).

### KPI aggregation — avoid extra queries

When `getActiveProjects()` (from `lib/data/projects.ts`) has already been called, derive counts from the in-memory result rather than issuing a second SQL query. Example: count distinct team members by using a `Set` over the loaded `team` arrays.
