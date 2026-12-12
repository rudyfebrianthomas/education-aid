# EduAid (`education-aid`)

[![Next.js](https://img.shields.io/badge/Next.js_16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?style=for-the-badge&logo=drizzle&logoColor=0F172A)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest_5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

A full-stack Next.js App Router dashboard that automates student financial aid intake, document anomaly checks, and pre-survey scoring for schools handling 1,000+ applicants. Built with TypeScript, Zod, Drizzle ORM, and SQLite (`os.tmpdir()/education-aid.db`) to replace manual Microsoft Excel entry while keeping human staff accountable for document verification, home surveys, and final eligibility decisions.

**Live Demo:** [https://education-aid.vercel.app](https://education-aid.vercel.app)

![EduAid Dashboard Preview](public/preview.webp)

## 🎯 Problem Understanding

A school with more than 1,000 students currently manages financial aid manually through six sequential steps:

1. Students collect personal details and supporting documents, including a Financial Hardship Letter (SKTM).
2. Students hand physical forms and documents to school operators.
3. Operators manually check and type every record into Microsoft Excel.
4. Assessors review and score student records manually to shortlist home survey candidates.
5. Recommended students undergo an on-site home survey.
6. School staff determine final financial aid eligibility from the survey findings.

At 1,000+ applicants, manual spreadsheet workflows introduce four operational bottlenecks:

- **Heavy administrative workload**: Re-typing physical forms, sorting rows, and tracking review status in Excel consumes substantial staff time.
- **Data entry errors and duplicates**: Typos in 10-digit Student IDs (NISN), monthly income values, or household dependent counts corrupt candidate rankings.
- **Inconsistent initial scoring**: Without fixed weighted criteria and audit trails, manual screening varies across assessors.
- **Overlooked document issues**: Declared SKTM claims without attached files or verification are easy to miss inside spreadsheets.

## 💡 Solution Approach

`education-aid` automates intake validation, data processing, and initial pre-survey triage while preserving human review at verification, override, survey, and final decision gates:

- **Automated Intake & Validation**: Validates inputs with Zod, rejects duplicate 10-digit Student IDs (NISN) with `409 Conflict`, computes `incomePerCapita` server-side, and flags missing SKTM files or IDR `0` income anomalies.
- **Standardized 100-Point Pre-Survey Scoring**: Scores every application transparently across five weighted criteria (`>= 70` without anomalies: `RECOMMENDED_FOR_SURVEY`, `50-69` or anomaly: `NEEDS_VERIFICATION`, `< 50`: `NOT_ELIGIBLE`).
- **Fast Search & Triage for 1,000+ Records**: Server-side pagination (`20` rows/page), debounced search, column-aligned dropdown filters, and 8 SQLite indexes keep priority and flagged records immediately accessible.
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

- **Dashboard Overview & Multi-Criteria Filtering (`DashboardView`, `StatsCards`, `ApplicationsFilterBar`, `ApplicationsTable`)**: Displays live aggregate counts (total applications, average initial score, recommended for survey, needs review, document anomalies, home survey queue, survey completed, eligible final) alongside debounced search (10-digit NISN, full name, grade), an `SKTM Anomaly` filter, sorting (`totalScore`, `incomePerCapita`, `createdAt`, `fullName`), recommendation/workflow/final-decision dropdowns, and 20-row server-side pagination.
- **Validated Intake Form (`ApplicationForm`, `GradeCombobox`)**: Captures 10-digit NISN, student name (`3-120` chars), searchable/typeable grade combobox, residential address (`5-250` chars), phone number (`10-14` digits), comma-formatted monthly parent income (`0-100,000,000` IDR), dependents (`1-20`), housing status, family condition, and SKTM/KIP-PKH flags, plus a `Fill Random Data` generator and inline Zod validation errors.
- **Automated Anomaly Detection (`calculateInitialScore`)**: Flags `documentAnomaly` and holds `>= 50` scores at `NEEDS_VERIFICATION` when SKTM is declared without an attached file or operator verification, and emits warnings for IDR `0` income or high financial need without SKTM/KIP-PKH attachments.
- **3-Step Review & Decision Drawer (`ApplicationDrawer`, `DrawerSteps`)**:
  - **Step 1 (Operator Check & Initial Assessment)**: Verify supporting documents (required before `PROCEED_TO_SURVEY`; clears missing-SKTM anomaly and recalculates score), select a registered assessor, choose `PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, or `REJECTED_INITIAL`, and record written notes (`>= 5` chars) whenever overriding the system recommendation.
  - **Step 2 (Home Survey)**: Unlocks after `PROCEED_TO_SURVEY`; records a registered survey officer, `1-5` field condition score, and field notes (`5-600` chars).
  - **Step 3 (Final Eligibility Decision)**: Unlocks after `SURVEY_COMPLETED`; surfaces a low-need warning and pre-selects `NOT_ELIGIBLE` when `surveyScore <= 2`, then saves `ELIGIBLE` or `NOT_ELIGIBLE`.

## 🧱 Architecture & Technical Decisions

The server-rendered entrypoint (`src/app/page.tsx`) loads initial paginated applications and aggregate statistics via `applications-service.ts`, while client hooks (`useApplications`, `useApplicationForm`, `useApplicationDetail`) drive search, intake, and gated workflow updates through Next.js Route Handlers.

```mermaid
flowchart LR
  UI["Client Dashboard & Drawer"] -->|"GET / POST / PATCH"| API["Next.js Route Handlers"]
  SSR["HomePage (Server Component)"] --> Service["applications-service.ts"]
  API --> Zod["Zod Schemas (validation.ts)"]
  API --> Score["Scoring Engine (scoring.ts)"]
  API --> Service
  Service --> DB[("SQLite via Drizzle + @libsql/client")]
```

### Assumptions & Technical Decisions

| Topic | Decision | Rationale |
| :--- | :--- | :--- |
| **Architecture** | Single Next.js App Router app (`FE` + `/api/*` `BE`) | Keeps setup lean while sharing TypeScript types and Zod schemas between UI and API routes. |
| **Database** | SQLite in `os.tmpdir()/education-aid.db` via `@libsql/client` + Drizzle ORM | Requires zero external database servers, env vars, or `data/` setup locally or on Vercel; 8 indexes keep filtering and sorting fast across 1,050 rows. |
| **Sample Data** | Deterministic 1,050-row synthetic seed (`generateDummyApplications`) | Auto-populates on first request so 1,000+ scale, overrides, anomalies, and all workflow stages are ready immediately for demonstration. |
| **Document Uploads** | Simulated SKTM metadata + operator verification checkbox | Aligns with study-case scope (no external document verification integration) while still exercising missing-attachment anomaly workflows. |
| **Staff & Decisions** | Registered assessor/surveyor dropdowns + rule-based scoring + manual approval | Prevents free-text typos in staff names, keeps scoring auditable, and leaves overrides and final decisions in human hands. |

> [!NOTE]
> **Ephemeral Temp Storage**: `src/db/index.ts` creates tables and 8 indexes inside `os.tmpdir()/education-aid.db` on startup and seeds 1,050 deterministic Indonesian student rows if empty.

> [!IMPORTANT]
> **Workflow Gates**: Server routes enforce sequence integrity with `409 Conflict` if a survey is submitted before `PROCEED_TO_SURVEY` or a final decision is submitted before `SURVEY_COMPLETED`. Moving to home survey requires `documentsVerified: true`, and overriding the system recommendation requires `assessorNotes` of at least 5 characters.

## 🛠️ Tech Stack

| Category | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js (`16.5.1`) | App Router SSR, Turbopack, Route Handlers |
| **UI Library** | React (`19.3.1`), Lucide React (`^1.90.0`) | Interactive dashboard, intake form, drawer, icons |
| **Language** | TypeScript (`^5`) | End-to-end strict static typing |
| **Styling** | Tailwind CSS (`4.3.3`), `@tailwindcss/turbopack` | Utility-first styling (`@import "tailwindcss"`) |
| **Validation** | Zod (`^4.6.7`) | Application, review, survey, and decision schemas |
| **Database** | Drizzle ORM (`^0.45.4`), `@libsql/client` (`^0.18.0`) | Typed SQLite queries and temp-file persistence |
| **Testing** | Vitest (`^5.1.2`), Testing Library, `jsdom` | Unit, API route, and React component tests |
| **Tooling** | ESLint (`^10`), `eslint-config-next` (`16.5.1`), `tsx` (`^4.23.15`) | Linting and TypeScript CLI database seeding |

## 🚀 Getting Started

### Prerequisites

- Node.js `24+` (matching `@types/node` `^24.19.5` and Vitest `5`)
- npm

### Installation & Local Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The SQLite database at `<os.tmpdir()>/education-aid.db` creates tables and seeds 1,050 synthetic applications automatically on first request.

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
| `POST /api/applications` | Validate input, enforce unique NISN, compute initial score | `201`, `400`, `409` |
| `GET /api/applications/[id]` | Load single application record by numeric ID | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/review` | Save verification flag, assessor action, score recalculation | `200`, `400`, `404` |
| `PATCH /api/applications/[id]/survey` | Record field survey officer, score (`1-5`), and notes | `200`, `400`, `404`, `409` |
| `PATCH /api/applications/[id]/decision` | Record final eligibility (`ELIGIBLE` / `NOT_ELIGIBLE`) | `200`, `400`, `404`, `409` |

## 🧪 Testing

Tests live exclusively in `tests/` (configured in `vitest.config.mts` with `tests/setup.ts`):

- `tests/lib/scoring.test.ts`: 100-point rubric, borderline/ineligible thresholds, missing-SKTM anomaly detection, zero-dependent/zero-income guards, and operator verification recalculation.
- `tests/lib/validation.test.ts`: Zod schema constraints (10-digit NISN, override notes, registered staff enums), default action helpers, and random applicant generator validity.
- `tests/db/seed-data.test.ts`: Deterministic 1,050-row seed generator invariants and stage coverage.
- `tests/api/applications-routes.test.ts`: End-to-end API route integration against an in-memory libSQL database (`tests/helpers/test-db.ts`).
- `tests/components/application-form.test.tsx` & `tests/components/dashboard-and-drawer.test.tsx`: `jsdom` + Testing Library specs for intake form validation/submission, dashboard tab switching, and drawer workflow gating.

## 🚧 Limitations & Future Improvements

- **Simulated Documents**: SKTM uploads store filename and byte-size metadata only; production deployments should integrate object storage (S3/R2), file previews, and optional OCR verification.
- **No Authentication or RBAC**: Routes currently operate without user login; production use should enforce role-based permissions for Operators, Assessors, and Surveyors.
- **Ephemeral SQLite Storage**: Persisting `education-aid.db` in `os.tmpdir()` (`/tmp` on Vercel) works for zero-config demos, but serverless cold starts reset state; production deployments should move to PostgreSQL or hosted libSQL/Turso.
- **Static Configuration & No Bulk I/O**: Staff lists, grades, and scoring thresholds live in `src/lib/constants.ts` and `src/lib/scoring.ts`; future iterations can expose admin configuration and Excel/CSV import and export.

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
```
