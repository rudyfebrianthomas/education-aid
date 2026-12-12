# education-aid

Full-stack Next.js application for automating student financial aid intake, document anomaly checks, and pre-survey eligibility scoring for schools managing 1,000+ applicants. Built with Next.js App Router, Drizzle ORM, and local SQLite (`file:data/education-aid.db`) so school operators and assessors can replace manual Microsoft Excel entry and standardize review before home surveys.

## Features

- **Student Application Intake**: Validated form (`src/components/applications/ApplicationForm.tsx` + `GradeCombobox.tsx`) capturing 10-digit Student ID (NISN), full name, searchable/free-typeable class (`GRADE_OPTIONS`), residential address, phone number, comma-formatted monthly parent income (`IDR`), dependents count, housing status, family condition, simulated SKTM attachment checkbox, Aid Card (`KIP / PKH`) flag, and a `Fill Random Data` Indonesian dummy generator.
- **Automated Initial Scoring & Anomaly Flagging**: Server-side scoring (`calculateInitialScore` in `src/lib/scoring.ts`) calculates `incomePerCapita`, scores 5 weighted criteria out of 100, flags declared SKTM submissions lacking an attachment or operator verification (`documentAnomaly`), and assigns `RECOMMENDED_FOR_SURVEY` (`>= 70` without anomaly), `NEEDS_VERIFICATION` (`50-69` or anomaly), or `NOT_ELIGIBLE` (`< 50`).
- **Ranked Assessment Queue**: Paginated dashboard (`src/components/views/DashboardView.tsx`, `ApplicationsFilterBar.tsx`, `ApplicationsTable.tsx`, `src/hooks/useApplications.ts`) with debounced search (Student ID, name, grade), column-aligned filters (`SKTM Anomaly`, recommendation, workflow stage, final decision), sorting (score, per-capita income, date, name), and summary KPI cards (`StatsCards.tsx`).
- **3-Step Review & Eligibility Workflow**: Slide-over drawer (`src/components/applications/ApplicationDrawer.tsx`, `DrawerSteps.tsx`, `src/hooks/useApplicationDetail.ts`) guiding staff through:
  1. **Operator Check & Initial Assessment**: Locked assessor dropdown (`ASSESSOR_OPTIONS`), mandatory operator document verification before home survey approval (which also resolves missing-SKTM anomalies and recalculates score), and mandatory written notes when overriding the system recommendation.
  2. **Home Survey**: Enabled once approved for survey (`PROCEED_TO_SURVEY` / `SURVEY_COMPLETED`); records locked survey officer (`SURVEYOR_OPTIONS`), 1-5 field condition score, and field notes (`>= 5` chars).
  3. **Final Eligibility Decision**: Enabled once home survey is saved (`SURVEY_COMPLETED`); auto-suggests `NOT_ELIGIBLE` when `surveyScore <= 2` and saves `ELIGIBLE` or `NOT_ELIGIBLE`.

## Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (`16.5.1`) | App Router SSR page and REST API route handlers |
| UI & Styling | React (`19.3.1`), Tailwind CSS (`4.3.3`), Lucide React (`^1.90.0`) | Dashboard, intake form, review drawer, and status badges |
| Language & Validation | TypeScript (`^5`), Zod (`^4.6.7`) | Strict typing and API/form schema validation |
| Database & ORM | SQLite via `@libsql/client` (`^0.18.0`), Drizzle ORM (`^0.45.4`) | Local file persistence, indexed queries, and seeding |
| Testing & Tooling | Vitest (`^5.1.2`), ESLint (`^10`), `tsx` (`^4.23.15`) | Unit tests, linting, and CLI database seeding |

## Getting Started

Prerequisites: Node.js 20+ and npm.

1. Install dependencies:

```bash
npm install
```

2. Start the development server (creates `data/education-aid.db`, indexes, and 1,050 synthetic Indonesian student records automatically on first request):

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev         # Start Next.js development server
npm run build       # Build production bundle
npm run start       # Start production server
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run seed        # Ensure SQLite tables/indexes exist and seed if empty
npm run seed:reset  # Clear and re-seed 1,050 synthetic records
```

## Database & Scoring Model

- **SQLite File (`file:data/education-aid.db`)**: Bootstrapped in `src/db/index.ts` with the `applications` table (`src/db/schema.ts`) and 8 indexes covering all dashboard sort columns (`total_score`, `income_per_capita`, `created_at`, `full_name`) and filter columns (`document_anomaly`, `workflow_status`, `system_recommendation`, `final_decision`).
- **Scoring Weights (`src/lib/constants.ts`)**:
  - `incomePerCapita`: 40 pts
  - `hardshipAndAidCard`: 25 pts (SKTM attached or operator-verified = 18, declared SKTM unverified = 8, Aid Card = 7)
  - `dependents`: 15 pts
  - `housingStatus`: 10 pts
  - `familyCondition`: 10 pts

## API

- `GET /api/applications`: Paginated list with search (`q`), filters (`workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`), sorting (`sortBy`, `sortDir`), and aggregate `stats`.
- `POST /api/applications`: Validates payload, enforces unique 10-digit `studentId`, computes initial score, and inserts the application.
- `GET /api/applications/[id]`: Returns full application details for the review drawer.
- `PATCH /api/applications/[id]/review`: Saves operator document verification (required for `PROCEED_TO_SURVEY`, recalculating score/anomalies) and assessor decision (`PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, `REJECTED_INITIAL`).
- `PATCH /api/applications/[id]/survey`: Records home survey officer, 1-5 field score, and field notes, setting `workflowStatus = "SURVEY_COMPLETED"`.
- `PATCH /api/applications/[id]/decision`: Records final eligibility (`ELIGIBLE` or `NOT_ELIGIBLE`) after survey completion.

## Limitations & Next Steps

- **Document Simulation**: Supporting SKTM attachments simulate filename and byte-size metadata via checkbox without file storage or external registry verification.
- **No Authentication**: API routes run without login or RBAC middleware for local demonstration; production deployment should enforce session authentication and role authorization.
- **Local Single-File SQLite**: `getDatabaseUrl()` in `src/db/index.ts` points strictly to `file:data/education-aid.db`; multi-campus or concurrent production workloads would require a client-server database.

## Project Structure

```text
src/
  app/
    api/
      applications/
        [id]/
          decision/route.ts
          review/route.ts
          survey/route.ts
          route.ts
        route.ts
    globals.css
    layout.tsx
    page.tsx
  components/
    applications/
      ApplicantSummaryCard.tsx
      ApplicationDrawer.tsx
      ApplicationForm.tsx
      ApplicationsFilterBar.tsx
      ApplicationsTable.tsx
      DrawerSteps.tsx
      GradeCombobox.tsx
      ScoreBreakdownCard.tsx
    ui/
      StatusBadges.tsx
      styles.ts
    views/
      DashboardView.tsx
      StatsCards.tsx
  db/
    index.ts
    schema.ts
    seed-data.ts
    seed.ts
  hooks/
    useApplicationDetail.ts
    useApplications.ts
  lib/
    __tests__/
      scoring.test.ts
      validation.test.ts
    api-helpers.ts
    applications-service.ts
    constants.ts
    dummy-application.ts
    format.ts
    scoring.ts
    validation.ts
```
