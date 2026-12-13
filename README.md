# EduAid

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](LICENSE)

Student financial aid assessment dashboard for school operators, assessors, and home survey teams. Built with Next.js App Router, Drizzle ORM, and local SQLite via `@libsql/client`, EduAid automates application intake, 100-point rubric scoring, SKTM document anomaly detection, and a gated 3-step review workflow with full auditability.

Live deployment: [https://education-aid.vercel.app](https://education-aid.vercel.app)

![EduAid Dashboard Preview](public/preview.webp)

## ✨ Features

- **Cohort Overview & Statistics (`StatsCards`)**: Displays live aggregate metrics for total applications, average initial score, recommended survey candidates, applications needing manual verification, SKTM document anomalies, active home survey queue, completed surveys, and final eligible recipients.
- **Search, Filter, Sort & Pagination (`ApplicationsFilterBar`, `ApplicationsTable`)**: Supports debounced keyword search (250 ms) across 10-digit Student ID (NISN), full name, and grade, combined with an SKTM anomaly toggle, workflow stage filter, system recommendation filter, final decision filter, multi-column sorting (`totalScore`, `incomePerCapita`, `createdAt`, `fullName`), and 20-row server-side pagination.
- **Intake Form & Deterministic Scoring (`ApplicationForm`, `GradeCombobox`, `DocumentCheckSection`)**: Validates applicant profiles with Zod (`applicationInputSchema`), includes a searchable grade/class combobox and a one-click `Fill Random Data` generator, formats monthly parent income in IDR, simulates SKTM attachment metadata, prevents duplicate NISN registrations (`409 Conflict`), and computes a 100-point initial score breakdown on submission.
- **3-Step Review Drawer (`ApplicationDrawer`, `DrawerSteps`)**:
  - **Step 1 (`InitialReviewStep`)**: Operator document verification checkbox (clears missing-SKTM anomaly and awards full SKTM points), registered assessor selection, initial decision (`PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, `REJECTED_INITIAL`), and mandatory written justification (minimum 5 characters) whenever an assessor overrides the system recommendation.
  - **Step 2 (`HomeSurveyStep`)**: Unlocked only after `PROCEED_TO_SURVEY`, recording registered survey officer, 1 to 5 field condition score, and field visit notes (5 to 600 characters), advancing status to `SURVEY_COMPLETED`.
  - **Step 3 (`FinalDecisionStep`)**: Unlocked only after `SURVEY_COMPLETED`, surfacing low survey score warnings (score 2 or below) and persisting the final school eligibility decision (`ELIGIBLE` or `NOT_ELIGIBLE`).

## 🧱 Architecture

EduAid renders the initial page server-side via `src/app/page.tsx` (`force-dynamic`), querying the first 20 ranked applications and aggregate stats directly from `src/lib/applications-service.ts`. Client interactions in `DashboardView` and `ApplicationDrawer` communicate through Next.js Route Handlers under `src/app/api/applications/`, which validate payloads with Zod and recompute scoring or enforce state transitions server-side before writing to SQLite.

```mermaid
flowchart LR
  A["New Application Intake"] --> B["Zod Validation & 100-pt Rubric"]
  B -->|"Score >= 70 & No Anomaly"| C["RECOMMENDED_FOR_SURVEY"]
  B -->|"Score 50-69 or SKTM Anomaly"| D["NEEDS_VERIFICATION"]
  B -->|"Score < 50"| E["NOT_ELIGIBLE"]
  C --> F["Step 1: Operator & Assessor Review"]
  D --> F
  E --> F
  F -->|"Verified + Proceed"| G["PROCEED_TO_SURVEY"]
  F -->|"Reject"| H["REJECTED_INITIAL (NOT_ELIGIBLE)"]
  G --> I["Step 2: Home Survey (1-5 Score)"]
  I --> J["SURVEY_COMPLETED"]
  J --> K["Step 3: Final Decision (ELIGIBLE / NOT_ELIGIBLE)"]
```

> [!NOTE]
> The initial 100-point rubric (`src/lib/scoring.ts`) allocates up to 40 points for per-capita income, 25 points for SKTM hardship letter (18 with attachment or operator verification, 8 unverified) and KIP/PKH aid card (7), 15 points for family dependents, 10 points for housing status, and 10 points for family condition.

> [!IMPORTANT]
> SKTM attachments are simulated via filename and byte-size metadata (`SKTM_<NISN>.pdf`) with no binary file upload, and no user authentication layer is included. The SQLite database is stored in `os.tmpdir()/education-aid.db`, making persistence ephemeral on serverless hosts.

## 🛠️ Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js `16.5.1` | App Router SSR, Route Handlers, Turbopack build |
| UI Runtime | React `19.3.1` | Interactive client dashboard, form, and review drawer |
| Language | TypeScript `^5` | Strict static typing across API, DB, hooks, and UI |
| Styling | Tailwind CSS `4.3.3` | Utility-first styling with `@tailwindcss/turbopack` |
| Icons | Lucide React `^1.90.0` | Dashboard, status badge, and form iconography |
| Database | Drizzle ORM `^0.45.4` + `@libsql/client` `^0.18.0` | Type-safe SQLite queries, schema, and indexing |
| Validation | Zod `^4.6.7` | Request body parsing, refinements, and field error mapping |
| Testing | Vitest `^5.1.2` + Testing Library `^16.3.3` | Unit, hook, API route, DB, and component tests (`jsdom`) |
| Tooling | ESLint `^10` + `tsx` `^4.23.15` | Next.js linting rules and standalone TypeScript DB seeding |

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ and npm

### Local Setup

```bash
git clone https://github.com/rudyfebrianthomas/education-aid.git
cd education-aid
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. No `.env` file is required; `ensureDbReady()` automatically initializes tables, indexes, and 1,050 deterministic sample applications in `os.tmpdir()/education-aid.db` on first request.

## 📜 Scripts

```bash
npm run dev            # Start Next.js development server
npm run build          # Create production build
npm run start          # Start production server
npm run lint           # Run ESLint across the repository
npm test               # Run Vitest suite once
npm run test:run       # Run Vitest suite once (alias)
npm run test:watch     # Run Vitest in watch mode
npm run test:coverage  # Run Vitest with v8 coverage report
npm run seed           # Initialize and seed database if empty
npm run seed:reset     # Clear existing rows and re-seed 1,050 records
```

## 🔌 API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/applications` | List paginated applications with search (`q`), filters (`workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`), sorting, and dashboard stats |
| `POST` | `/api/applications` | Validate a new student application, reject duplicate NISN (`409`), compute initial score, and insert record (`201`) |
| `GET` | `/api/applications/[id]` | Retrieve a single application record by positive integer `id` (`400` invalid ID, `404` missing) |
| `PATCH` | `/api/applications/[id]/review` | Save Step 1 document verification, recalculate score, and record assessor review or override justification |
| `PATCH` | `/api/applications/[id]/survey` | Save Step 2 field surveyor, score (1 to 5), and notes; requires `PROCEED_TO_SURVEY` or `SURVEY_COMPLETED` (`409` otherwise) |
| `PATCH` | `/api/applications/[id]/decision` | Save Step 3 final decision (`ELIGIBLE` or `NOT_ELIGIBLE`); requires `SURVEY_COMPLETED` (`409` otherwise) |

## 🗄️ Database

- **Schema (`src/db/schema.ts`)**: Single `applications` SQLite table storing applicant profile, financial figures (`parent_income`, `dependents_count`, `income_per_capita`), document flags, JSON score breakdown and warnings, workflow stage, review audit fields, survey fields, and final decision.
- **Indexes (`src/db/index.ts`)**: Dedicated SQLite indexes on `total_score DESC`, `income_per_capita`, `created_at DESC`, `full_name`, `document_anomaly`, `workflow_status`, `system_recommendation`, and `final_decision`.
- **Deterministic Seed (`src/db/seed-data.ts`)**: Uses a seeded PRNG (`SEED_RNG_SEED = 20261212`) to generate 1,050 realistic student records spanning all workflow stages, anomalies, overrides, and final decisions.

## 🧪 Testing

The test suite runs with Vitest (`vitest.config.mts`) using in-memory `@libsql/client` (`:memory:`) via `tests/helpers/test-db.ts` for database and route handler tests, plus `jsdom` and React Testing Library for hooks, components, and the SSR page:

- `tests/lib/`: Unit tests for `scoring`, `validation`, `format`, `applications-service`, and `api-helpers`.
- `tests/db/`: Database table initialization, idempotent seeding, `forceReset`, and deterministic generator tests.
- `tests/api/`: End-to-end Route Handler tests covering intake, duplicate checks, filtering, and workflow transition guards.
- `tests/hooks/`: Hook tests for `useApplications`, `useApplicationForm`, and `useApplicationDetail`.
- `tests/components/` & `tests/app/`: Component interaction tests for `DashboardView`, `ApplicationForm`, `ApplicationDrawer`, `ApplicationsFilterBar`, `ApplicationsTable`, `GradeCombobox`, `StatusBadges`, and `HomePage`.

## 📁 Project Structure

```text
.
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
├── next.config.ts
├── package.json
├── tsconfig.json
└── vitest.config.mts
```

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.
