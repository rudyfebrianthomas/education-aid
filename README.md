# EduAid (`education-aid`)

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle&logoColor=0F172A)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](LICENSE)

Full-stack Next.js App Router dashboard for school operators, assessors, and home survey teams managing 1,000+ student financial aid applications. Built with TypeScript, Zod, Drizzle ORM, and local SQLite via `@libsql/client`, EduAid replaces manual Microsoft Excel entry with automated intake validation, 100-point rubric scoring, SKTM document anomaly detection, and a gated 3-step review workflow with full auditability.

**Live Demo:** [https://education-aid.vercel.app](https://education-aid.vercel.app)

![EduAid Dashboard Preview](public/preview.webp)

## 🎯 Problem Understanding

A school with more than 1,000 students managing financial aid manually typically follows six sequential steps:

1. Students collect personal details and supporting documents, including a Financial Hardship Letter (SKTM).
2. Students submit physical forms and documents to school operators.
3. Operators manually check and transcribe every record into Microsoft Excel.
4. Assessors review and score student records manually to shortlist home survey candidates.
5. Recommended students undergo an on-site home survey.
6. School staff determine final financial aid eligibility from the survey findings.

At 1,000+ applicants, manual spreadsheet workflows introduce four operational bottlenecks:

- **Heavy administrative workload**: Re-typing physical forms, sorting rows, and tracking review status in Excel consumes substantial staff time.
- **Data entry errors and duplicates**: Typos in 10-digit Student IDs (NISN), monthly income values, or household dependent counts distort candidate rankings.
- **Inconsistent initial scoring**: Without fixed weighted criteria and audit trails, manual screening varies across assessors.
- **Overlooked document issues**: Declared SKTM claims without attached files or verification are easy to miss inside spreadsheets.

## 💡 Solution Approach

EduAid automates intake validation, data processing, and initial pre-survey triage while preserving human accountability at verification, override, survey, and final decision gates:

- **Automated Intake & Validation**: Validates payloads with Zod, rejects duplicate 10-digit NISN entries (`409 Conflict`), computes `incomePerCapita` server-side, and flags missing SKTM attachments or `IDR 0` income anomalies.
- **Standardized 100-Point Pre-Survey Scoring**: Scores every application transparently across five weighted criteria (`>= 70` without anomalies: `RECOMMENDED_FOR_SURVEY`, `50-69` or anomaly: `NEEDS_VERIFICATION`, `< 50`: `NOT_ELIGIBLE`).
- **Fast Search & Triage for 1,000+ Records**: Server-side pagination (`20` rows/page), 250 ms debounced search, column-aligned dropdown filters, and 8 SQLite indexes keep priority and flagged records immediately accessible.
- **Gated 3-Step Review Drawer**: Separates **Operator Check & Initial Assessment**, **Home Survey**, and **Final Eligibility Decision** with explicit status badges (`System Recommendation`, `Workflow Stage`, `Final Decision`).

### Scoring Rubric (`0-100` Points)

| Criterion | Max Points | Rule Summary (`src/lib/scoring.ts`) |
| :--- | :---: | :--- |
| **Income per Capita** | `40` | `<= 400,000` IDR (`40`), `<= 750,000` (`32`), `<= 1,250,000` (`22`), `<= 2,000,000` (`12`), `> 2,000,000` (`0`) |
| **Hardship Letter & Aid Card** | `25` | SKTM attached or operator-verified (`18`), declared SKTM without file/verification (`8`, triggers anomaly), Aid Card `KIP / PKH` (`7`) |
| **Family Dependents** | `15` | `>= 5` (`15`), `3-4` (`10`), `2` (`5`), `1` (`2`) |
| **Housing Status** | `10` | Uninhabitable (`10`), Staying with Relatives (`8`), Rented (`6`), Self-Owned (`2`) |
| **Family Condition** | `10` | Both Parents Deceased (`10`), Father or Mother Deceased (`7`), Both Parents Living (`0`) |

## ✨ Features

- **Cohort Overview & Statistics (`StatsCards`)**: Live aggregate counts for total applications, average initial score, recommended survey candidates, applications needing manual verification, SKTM document anomalies, active home survey queue, completed surveys, and final eligible recipients.
- **Search, Filter, Sort & Pagination (`ApplicationsFilterBar`, `ApplicationsTable`, `PaginationControls`)**: Debounced search (250 ms) across 10-digit NISN, full name, and grade, combined with an `SKTM Anomaly` toggle, workflow stage filter, system recommendation filter, final decision filter, sorting (`totalScore`, `incomePerCapita`, `createdAt`, `fullName`), and 20-row server-side pagination.
- **Validated Intake Form (`ApplicationForm`, `GradeCombobox`, `DocumentCheckSection`)**: Validates 10-digit NISN, full name (`3-120` chars), searchable grade/class combobox, residential address (`5-250` chars), phone number (`10-14` digits), IDR parent income (`0-100,000,000`), dependents (`1-20`), housing status, family condition, and SKTM/KIP-PKH toggles, plus a `Fill Random Data` generator (`generateDummyApplicantDraft`) and inline field errors.
- **Automated Anomaly Detection (`calculateInitialScore`)**: Sets `documentAnomaly` and caps `>= 50` scores at `NEEDS_VERIFICATION` when SKTM is declared without an attached file or operator verification, and records warnings for `IDR 0` income or `>= 70` scores lacking both SKTM and aid card attachments.
- **3-Step Review & Decision Drawer (`ApplicationDrawer`, `DrawerSteps`)**:
  - **Step 1 (`InitialReviewStep`)**: Requires operator document verification before `PROCEED_TO_SURVEY` (clearing missing-SKTM anomalies and recalculating the score), validates `reviewedBy` against registered assessors (`ASSESSOR_OPTIONS`), and requires written notes (`>= 5` chars) whenever overriding the system recommendation. Selecting `REJECTED_INITIAL` sets `finalDecision` to `NOT_ELIGIBLE`.
  - **Step 2 (`HomeSurveyStep`)**: Unlocked once Step 1 sets `PROCEED_TO_SURVEY` (and editable while `SURVEY_COMPLETED`); records a registered survey officer (`SURVEYOR_OPTIONS`), `1-5` field condition score, and field notes (`5-600` chars).
  - **Step 3 (`FinalDecisionStep`)**: Unlocked after `SURVEY_COMPLETED`; highlights low survey scores (`<= 2`) by pre-selecting `NOT_ELIGIBLE` and persists the final decision (`ELIGIBLE` or `NOT_ELIGIBLE`).

## 🧱 Architecture

`src/app/page.tsx` renders on the server (`force-dynamic`), loading the initial 20 ranked applications and aggregate stats via `src/lib/applications-service.ts`. Client interactions in `DashboardView` and `ApplicationDrawer` communicate through Next.js Route Handlers under `src/app/api/applications/`, which validate payloads with Zod, compute scoring, and enforce state transitions before persisting to SQLite.

```mermaid
flowchart LR
  SSR["HomePage (Server Component)"] --> Service["applications-service.ts"]
  UI["Client Dashboard & Drawer"] -->|"GET / POST / PATCH"| API["Next.js Route Handlers"]
  API --> Zod["Zod Validation (validation.ts)"]
  API --> Score["Scoring Engine (scoring.ts)"]
  API --> Workflow["Workflow Rules (workflow.ts)"]
  API --> Service
  Service --> DB[("SQLite via Drizzle + @libsql/client")]

  style SSR fill:#eff6ff,stroke:#3b82f6,color:#1e3a8a
  style UI fill:#eff6ff,stroke:#3b82f6,color:#1e3a8a
  style API fill:#ecfdf5,stroke:#10b981,color:#065f46
  style Zod fill:#fefce8,stroke:#eab308,color:#713f12
  style Score fill:#fefce8,stroke:#eab308,color:#713f12
  style Workflow fill:#fefce8,stroke:#eab308,color:#713f12
  style Service fill:#f5f3ff,stroke:#8b5cf6,color:#4c1d95
  style DB fill:#f8fafc,stroke:#64748b,color:#334155
```

### Assumptions & Technical Decisions

| Topic | Decision | Rationale |
| :--- | :--- | :--- |
| **Architecture** | Single Next.js App Router app (UI + `/api/*` handlers) | Keeps setup lean while sharing TypeScript types and Zod schemas across client and server boundaries. |
| **Database** | SQLite in `os.tmpdir()/education-aid.db` via `@libsql/client` + Drizzle ORM | Requires zero external database servers or `.env` configuration locally or on Vercel; 8 indexes keep sorting and filtering fast across 1,050 rows. |
| **Sample Data** | Deterministic 1,050-row synthetic seed (`generateDummyApplications`) | Auto-populates on first access so 1,000+ scale, overrides, anomalies, and all workflow stages are ready immediately. |
| **Document Uploads** | Simulated SKTM metadata + operator verification checkbox | Matches prototype scope (no binary object storage) while exercising missing-attachment anomaly detection and clearance. |
| **Staff & Decisions** | Registered staff dropdowns + rubric scoring + manual approval | Prevents free-text typos in staff names, keeps scoring auditable, and keeps overrides and final decisions in human hands. |

> [!NOTE]
> `src/db/index.ts` stores `education-aid.db` in `os.tmpdir()` and initializes tables, 8 SQLite indexes, and 1,050 deterministic rows on first access via `ensureDbReady()`. On serverless hosts, data resets when the temporary filesystem is recycled.

> [!IMPORTANT]
> Route handlers enforce workflow sequence with `409 Conflict` if a survey is submitted before `PROCEED_TO_SURVEY` or a final decision is submitted before `SURVEY_COMPLETED`. Moving to home survey requires `documentsVerified: true`, and overriding the system recommendation requires `assessorNotes` of at least 5 characters.

## 🛠️ Tech Stack

| Category | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js (`16.5.1`) | App Router SSR, Turbopack build, API Route Handlers |
| **UI Library** | React (`19.3.1`), Lucide React (`^1.90.0`) | Interactive dashboard, intake form, review drawer, icons |
| **Language** | TypeScript (`^5`) | End-to-end strict static typing across UI, hooks, API, and DB |
| **Styling** | Tailwind CSS (`4.3.3`), `@tailwindcss/turbopack` | Utility-first styling (`@import "tailwindcss"`) |
| **Validation** | Zod (`^4.6.7`) | Application, review, survey, and decision payload schemas |
| **Database** | Drizzle ORM (`^0.45.4`), `@libsql/client` (`^0.18.0`) | Typed SQLite queries, schema, and indexing |
| **Testing** | Vitest (`^5.1.2`), Testing Library (`^16.3.3`), `jsdom` (`^31.2.0`) | Unit, hook, DB, API route, and React component tests |
| **Tooling** | ESLint (`^10`), `eslint-config-next` (`16.5.1`), `tsx` (`^4.23.15`) | Static linting and TypeScript CLI database seeding |

## 🚀 Getting Started

### Prerequisites

- Node.js `24+` (matching `@types/node` `^24.19.5` and Vitest `5`)
- npm

### Local Setup

```bash
git clone https://github.com/rudyfebrianthomas/education-aid.git
cd education-aid
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file is required; `ensureDbReady()` creates tables, indexes, and 1,050 sample applications automatically in `os.tmpdir()/education-aid.db` on first request.

## 📜 Scripts

```bash
npm run dev            # Start Next.js development server
npm run build          # Create production build
npm run start          # Start production server
npm run lint           # Run ESLint across the repository
npm test               # Run Vitest suite once
npm run test:run       # Run Vitest suite once (alias)
npm run test:watch     # Run Vitest in watch mode
npm run test:coverage  # Run Vitest with V8 coverage report
npm run seed           # Initialize and seed database if empty
npm run seed:reset     # Clear existing rows and re-seed 1,050 sample records
```

## 🔌 API

All endpoints live under `src/app/api/applications`:

| Method & Route | Purpose | Key Responses |
| :--- | :--- | :--- |
| `GET /api/applications` | Paginated, filtered, sorted applications (`q`, `workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`) + dashboard stats | `200`, `500` |
| `POST /api/applications` | Validate intake payload, reject duplicate NISN, compute initial score, and insert record | `201`, `400`, `409` |
| `GET /api/applications/[id]` | Retrieve a single application record by positive integer `id` | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/review` | Save Step 1 verification flag, recalculate score, and persist assessor action or override notes | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/survey` | Record Step 2 field surveyor, score (`1-5`), and notes (requires `PROCEED_TO_SURVEY` or `SURVEY_COMPLETED`) | `200`, `400`, `404`, `409` |
| `PATCH /api/applications/[id]/decision` | Save Step 3 final eligibility (`ELIGIBLE` or `NOT_ELIGIBLE`; requires `SURVEY_COMPLETED`) | `200`, `400`, `404`, `409` |

## 🗄️ Database

- **Schema (`src/db/schema.ts`)**: Single `applications` SQLite table storing applicant profile, financial figures (`parent_income`, `dependents_count`, `income_per_capita`), document flags/metadata, JSON-serialized `score_breakdown_json` and `warnings_json`, workflow stage, review audit fields, survey fields, and `final_decision`.
- **Indexes (`src/db/index.ts`)**: 8 SQLite indexes covering sorting (`total_score DESC`, `income_per_capita`, `created_at DESC`, `full_name`) and filtering (`document_anomaly`, `workflow_status`, `system_recommendation`, `final_decision`).
- **Deterministic Seed (`src/db/seed-data.ts`, `src/constants/dummy-data.ts`)**: Uses a seeded PRNG (`SEED_RNG_SEED = 20261212`) to generate 1,050 realistic Indonesian student applications spanning all workflow stages, anomalies, overrides, and final decisions.

## 🧪 Testing

Tests live in `tests/` (configured in `vitest.config.mts` with `tests/setup.ts`), running against an in-memory `@libsql/client` (`:memory:`) helper (`tests/helpers/test-db.ts`) for API/DB specs and `jsdom` + Testing Library for React specs:

- `tests/lib/`: Unit tests for `scoring`, `validation`, `format`, `applications-service`, and `api-helpers`.
- `tests/db/`: Table initialization, idempotent seeding, `forceReset`, and deterministic generator invariants.
- `tests/api/`: End-to-end Route Handler tests covering intake, duplicate NISN checks, filtering, and `409` workflow guards.
- `tests/hooks/`: Hook specs for `useApplications`, `useApplicationForm`, and `useApplicationDetail`.
- `tests/components/` & `tests/app/`: `jsdom` specs for `DashboardView`, `ApplicationForm`, `ApplicationDrawer`, `ApplicationsFilterBar`, `ApplicationsTable`, `GradeCombobox`, `StatusBadges`, and SSR `HomePage`.

## 🚧 Limitations & Future Improvements

- **Simulated Documents**: SKTM uploads store filename and byte-size metadata (`SKTM_<NISN>.pdf`) only; production deployments should integrate object storage (S3/R2/Vercel Blob), file previews, and optional OCR verification.
- **No Authentication or RBAC**: Routes currently operate without user login; production use should enforce role-based permissions for Operators, Assessors, and Surveyors.
- **Ephemeral SQLite Storage**: Persisting `education-aid.db` in `os.tmpdir()` (`/tmp` on Vercel) works for zero-config demos, but serverless cold starts reset state; production deployments should move to PostgreSQL or hosted libSQL/Turso.
- **Static Configuration & No Bulk I/O**: Staff lists, grades, and scoring thresholds live in `src/constants/application.ts` and `src/constants/scoring.ts`; future iterations can expose admin configuration and Excel/CSV import and export.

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
│   │   │       ├── decision/route.ts
│   │   │       ├── review/route.ts
│   │   │       └── survey/route.ts
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── applications/
│   │   │   ├── drawer/
│   │   │   │   ├── FinalDecisionStep.tsx
│   │   │   │   ├── HomeSurveyStep.tsx
│   │   │   │   └── InitialReviewStep.tsx
│   │   │   ├── ApplicantSummaryCard.tsx
│   │   │   ├── ApplicationDocumentBadges.tsx
│   │   │   ├── ApplicationDrawer.tsx
│   │   │   ├── ApplicationForm.tsx
│   │   │   ├── ApplicationsFilterBar.tsx
│   │   │   ├── ApplicationsTable.tsx
│   │   │   ├── DocumentCheckSection.tsx
│   │   │   ├── DrawerSteps.tsx
│   │   │   ├── GradeCombobox.tsx
│   │   │   ├── PaginationControls.tsx
│   │   │   └── ScoreBreakdownCard.tsx
│   │   ├── ui/
│   │   │   ├── AlertBanner.tsx
│   │   │   ├── FieldError.tsx
│   │   │   ├── FormField.tsx
│   │   │   ├── StatusBadges.tsx
│   │   │   └── StepCard.tsx
│   │   └── views/
│   │       ├── DashboardHeader.tsx
│   │       ├── DashboardView.tsx
│   │       └── StatsCards.tsx
│   ├── constants/
│   │   ├── application.ts
│   │   ├── dummy-data.ts
│   │   ├── scoring.ts
│   │   ├── site.ts
│   │   └── ui.ts
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   ├── seed-data.ts
│   │   └── seed.ts
│   ├── hooks/
│   │   ├── useApplicationDetail.ts
│   │   ├── useApplicationForm.ts
│   │   └── useApplications.ts
│   ├── lib/
│   │   ├── api-client.ts
│   │   ├── api-helpers.ts
│   │   ├── applications-service.ts
│   │   ├── dummy-application.ts
│   │   ├── format.ts
│   │   ├── scoring.ts
│   │   ├── validation.ts
│   │   └── workflow.ts
│   └── types/
│       ├── api.ts
│       ├── application.ts
│       ├── components.ts
│       └── scoring.ts
├── tests/
│   ├── api/
│   ├── app/
│   ├── components/
│   ├── db/
│   ├── helpers/
│   ├── hooks/
│   ├── lib/
│   └── setup.ts
├── AGENTS.md
├── LICENSE
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.mts
```

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.
