# EduAid (`education-aid`)

[![Next.js](https://img.shields.io/badge/Next.js_16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=0F172A)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest_5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

A Next.js App Router dashboard for school financial aid intake, automated socioeconomic scoring, document anomaly detection, and gated assessor-to-home-survey review workflows. Applications are validated with Zod, scored server-side on a 100-point rubric, and persisted in a local SQLite database via Drizzle ORM and `@libsql/client`.

**Live Demo:** [https://education-aid.vercel.app](https://education-aid.vercel.app)

![EduAid Dashboard Preview](public/preview.webp)

## ✨ Features

- **Dashboard Overview & Multi-Criteria Filtering (`DashboardView`, `StatsCards`, `ApplicationsFilterBar`, `ApplicationsTable`)**: Displays live aggregate counts (total applications, average initial score, recommended for survey, needs review, document anomalies, home survey queue, survey completed, eligible final) alongside debounced search by 10-digit Student ID (NISN), full name, or grade, an `SKTM Anomaly` toggle, sorting (`totalScore`, `incomePerCapita`, `createdAt`, `fullName`), filters by system recommendation, workflow stage, and final decision, and 20-row server-side pagination.
- **Validated Intake Form (`ApplicationForm`, `GradeCombobox`)**: Collects 10-digit NISN, student name (3–120 chars), grade/class via searchable combobox, address (5–250 chars), phone number (10–14 digits), monthly parent income (`0–100,000,000` IDR), dependents (`1–20`), housing status, family condition, and SKTM/KIP-PKH flags, with a `Fill Random Data` generator and inline per-field Zod error messages.
- **Automated Scoring & Anomaly Detection (`calculateInitialScore`)**: Computes income per capita (`parentIncome / Math.max(1, dependentsCount)`) and scores five weighted criteria totaling 100 points: Income per Capita (40), Hardship Letter & Aid Card (25), Family Dependents (15), Housing Status (10), and Family Condition (10). Flags `documentAnomaly` and caps recommendations at `NEEDS_VERIFICATION` when SKTM is declared without an attached file or operator verification (`>= 70`: `RECOMMENDED_FOR_SURVEY`, `50–69`: `NEEDS_VERIFICATION`, `< 50`: `NOT_ELIGIBLE`).
- **3-Step Review & Decision Drawer (`ApplicationDrawer`, `DrawerSteps`)**:
  - **Step 1 (Operator Check & Initial Assessment)**: Verify supporting documents (clears missing-SKTM anomaly and recalculates score), choose `PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, or `REJECTED_INITIAL`, select a registered assessor, and record mandatory notes (`>= 5` chars) whenever overriding the system recommendation.
  - **Step 2 (Home Survey)**: Unlocks only after `PROCEED_TO_SURVEY`, recording a registered survey officer, 1–5 field condition score, and field notes (`5–600` chars).
  - **Step 3 (Final Eligibility Decision)**: Unlocks only after `SURVEY_COMPLETED`, surfacing a low-need warning when `surveyScore <= 2` and recording `ELIGIBLE` or `NOT_ELIGIBLE`.

## 🧱 Architecture

The server-rendered entrypoint (`src/app/page.tsx`) queries initial paginated records and aggregate statistics directly from SQLite via `applications-service.ts`, then hands off interactive filtering, intake submission, and workflow mutations to client hooks (`useApplications`, `useApplicationForm`, `useApplicationDetail`) backed by Next.js Route Handlers.

```mermaid
flowchart LR
  UI["Client Dashboard & Drawer"] -->|"GET / POST / PATCH"| API["Next.js Route Handlers"]
  SSR["HomePage (Server Component)"] --> Service["applications-service.ts"]
  API --> Zod["Zod Schemas (validation.ts)"]
  API --> Score["Scoring Engine (scoring.ts)"]
  API --> Service
  Service --> DB[("SQLite via Drizzle + @libsql/client")]
```

> [!NOTE]
> **Ephemeral Temp Storage & Simulated Files**: `src/db/index.ts` stores `education-aid.db` inside `os.tmpdir()`, initializes the `applications` table and 8 indexes on first access, and auto-seeds 1,050 deterministic Indonesian student applications (`generateDummyApplications`). SKTM uploads in the intake form track simulated filename and byte size metadata without writing binary files to disk.

> [!IMPORTANT]
> **Workflow Gates**: Server routes enforce state transitions with `409 Conflict` if a survey is submitted before `PROCEED_TO_SURVEY` or a final decision is submitted before `SURVEY_COMPLETED`. Proceeding to home survey requires `documentsVerified: true`, and overriding the system recommendation requires at least 5 characters in `assessorNotes`.

## 🛠️ Tech Stack

| Category | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js (`16.5.1`) | App Router SSR, Turbopack, Route Handlers |
| **UI Library** | React (`19.3.1`), Lucide React (`^1.90.0`) | Interactive client views, drawer, icons |
| **Language** | TypeScript (`^5`) | End-to-end static typing |
| **Styling** | Tailwind CSS (`4.3.3`), `@tailwindcss/turbopack` | Utility-first styling (`@import "tailwindcss"`) |
| **Validation** | Zod (`^4.6.7`) | Request, review, survey, and decision schemas |
| **Database** | Drizzle ORM (`^0.45.4`), `@libsql/client` (`^0.18.0`) | Typed SQLite queries and temp-file persistence |
| **Testing** | Vitest (`^5.1.2`), Testing Library, `jsdom` | Unit, API route, and React component tests |
| **Linting** | ESLint (`^10`), `eslint-config-next` (`16.5.1`) | Core Web Vitals and TypeScript lint rules |

## 🚀 Getting Started

### Prerequisites

- Node.js `24+` (matching `@types/node` `^24.19.5` and Vitest `5`)
- npm

### Installation & Local Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database at `<os.tmpdir()>/education-aid.db` creates tables and seeds 1,050 sample applications automatically on first request.

To manually seed or reset the sample dataset:

```bash
npm run seed
npm run seed:reset
```

## 📜 Scripts

```bash
npm run dev            # Start Next.js development server
npm run build          # Create production build
npm run start          # Start production server
npm run lint           # Run ESLint across repository
npm test               # Run Vitest suite once
npm run test:watch     # Run Vitest in watch mode
npm run test:coverage  # Run Vitest with V8 coverage report
npm run seed           # Ensure DB initialized and seeded
npm run seed:reset     # Clear and re-seed 1,050 sample records
```

## 🔌 API

All endpoints live under `src/app/api/applications`:

| Method & Route | Purpose | Key Responses |
| :--- | :--- | :--- |
| `GET /api/applications` | Paginated, filtered, sorted list + dashboard stats | `200`, `500` |
| `POST /api/applications` | Validate input, compute initial score, insert record | `201`, `400`, `409` (duplicate NISN) |
| `GET /api/applications/[id]` | Load single application record by numeric ID | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/review` | Save verification flag, assessor action, score recalculation | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/survey` | Record field survey officer, score (1–5), and notes | `200`, `400`, `404`, `409` |
| `PATCH /api/applications/[id]/decision` | Record final eligibility (`ELIGIBLE` / `NOT_ELIGIBLE`) | `200`, `400`, `404`, `409` |

## 🧪 Testing

Tests live exclusively in `tests/` (configured in `vitest.config.mts` with `tests/setup.ts`):

- `tests/lib/scoring.test.ts`: 100-point rubric, borderline/ineligible thresholds, missing-SKTM anomaly detection, zero-dependent/zero-income guards, and operator verification recalculation.
- `tests/lib/validation.test.ts`: Zod schema constraints (10-digit NISN, override notes, registered staff enums), default action helpers, and random applicant generator validity.
- `tests/db/seed-data.test.ts`: Deterministic 1,050-row seed generator invariants and stage coverage.
- `tests/api/applications-routes.test.ts`: End-to-end API route integration against an in-memory libSQL database (`tests/helpers/test-db.ts`).
- `tests/components/application-form.test.tsx` & `tests/components/dashboard-and-drawer.test.tsx`: `jsdom` + Testing Library specs for intake form validation/submission, dashboard tab switching, and drawer workflow gating.

## 📁 Project Structure

```text
education-aid/
├── public/
│   └── preview.webp
├── src/
│   ├── app/
│   │   ├── api/applications/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       ├── review/route.ts
│   │   │       ├── survey/route.ts
│   │   │       └── decision/route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── applications/
│   │   │   ├── ApplicantSummaryCard.tsx
│   │   │   ├── ApplicationDrawer.tsx
│   │   │   ├── ApplicationForm.tsx
│   │   │   ├── ApplicationsFilterBar.tsx
│   │   │   ├── ApplicationsTable.tsx
│   │   │   ├── DrawerSteps.tsx
│   │   │   ├── GradeCombobox.tsx
│   │   │   └── ScoreBreakdownCard.tsx
│   │   ├── ui/
│   │   │   ├── StatusBadges.tsx
│   │   │   └── styles.ts
│   │   └── views/
│   │       ├── DashboardView.tsx
│   │       └── StatsCards.tsx
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   ├── seed-data.ts
│   │   └── seed.ts
│   ├── hooks/
│   │   ├── useApplicationDetail.ts
│   │   ├── useApplicationForm.ts
│   │   └── useApplications.ts
│   └── lib/
│       ├── api-helpers.ts
│       ├── applications-service.ts
│       ├── constants.ts
│       ├── dummy-application.ts
│       ├── format.ts
│       ├── scoring.ts
│       └── validation.ts
├── tests/
│   ├── api/applications-routes.test.ts
│   ├── components/
│   │   ├── application-form.test.tsx
│   │   └── dashboard-and-drawer.test.tsx
│   ├── db/seed-data.test.ts
│   ├── helpers/test-db.ts
│   ├── lib/
│   │   ├── scoring.test.ts
│   │   └── validation.test.ts
│   └── setup.ts
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.mts
