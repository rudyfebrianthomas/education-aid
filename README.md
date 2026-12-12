# education-aid

Full-stack Next.js application for automating student financial aid intake, document anomaly detection, and pre-survey eligibility scoring for schools managing 1,000+ applicants. Built with Next.js App Router, TypeScript, Drizzle ORM, and SQLite (`education-aid.db` in `os.tmpdir()`) to replace manual Microsoft Excel workflows while keeping human review for home surveys and final decisions.

## Problem Understanding

A school with more than 1,000 students manages financial aid through a 6-stage manual pipeline:

1. Students submit personal data and supporting documents, including a Financial Hardship Letter (SKTM).
2. Students hand physical forms and documents to school operators.
3. Operators manually check and re-type each student's data into Microsoft Excel.
4. Assessors review and score student records manually to shortlist home-survey candidates.
5. Recommended students advance to an on-site home survey.
6. School staff decide final aid eligibility based on home survey findings.

At a 1,000+ student scale, spreadsheet-driven intake and manual scoring create four recurring issues:

- **High manual workload**: Re-keying forms into spreadsheets and sorting candidates by hand delays aid distribution.
- **Data entry errors and duplicates**: Without strict input rules, typos in student IDs (NISN), income amounts, or household sizes skew rankings.
- **Inconsistent initial assessments**: Manual scoring without standardized weights or audit trails produces uneven pre-survey decisions across assessors.
- **Missed document anomalies**: Unattached or unverified SKTM claims are easy to overlook inside large Excel sheets.

## Solution Approach

`education-aid` digitizes intake, validation, and pre-survey ranking while separating automated triage from accountable staff sign-off:

- **Automate Stages 1-4 (Intake to Pre-Survey Triage)**: Strict Zod input validation, duplicate NISN checks, automatic `incomePerCapita` calculation, standardized 100-point scoring, and automatic anomaly detection eliminate spreadsheet math errors.
- **Prioritize 1,000+ Applicants Fast**: Server-side pagination, search, sorting, and column-aligned filters surface top-priority and anomalous cases immediately on the dashboard.
- **Keep Humans in Control for Stages 5-6 (Verification, Survey, Final Decision)**: A guided 3-step review drawer requires operator document verification before home surveys, logs justification notes whenever staff override system recommendations, records field survey observations, and guides final eligibility decisions.

## Features

- **Student Application Intake (`src/components/applications/ApplicationForm.tsx`, `GradeCombobox.tsx`)**: Validates 10-digit Student ID (NISN), full name, searchable/free-typeable class (`GRADE_OPTIONS`), address, 10-14 digit phone number, comma-formatted monthly parent income (`IDR`), household dependents (`1-20`), housing status, family condition, simulated SKTM attachment checkbox, Aid Card (`KIP / PKH`) status, and a `Fill Random Data` generator.
- **Automated Initial Scoring & Anomaly Flagging (`src/lib/scoring.ts`)**: Computes `incomePerCapita`, scores 5 weighted criteria out of 100 (`scoreBreakdownJson`), flags declared SKTM claims lacking an attachment or operator verification (`documentAnomaly`), and assigns `RECOMMENDED_FOR_SURVEY` (`>= 70` without anomaly), `NEEDS_VERIFICATION` (`50-69` or anomaly), or `NOT_ELIGIBLE` (`< 50`).
- **Ranked Assessment Queue (`src/components/views/DashboardView.tsx`, `ApplicationsFilterBar.tsx`, `ApplicationsTable.tsx`)**: Paginated table (`20` rows per page) with debounced search (NISN, name, class), column-aligned filters (`SKTM Anomaly Only`, system recommendation, workflow stage, final decision), sorting (score, per-capita income, submission date, name), and live KPI summary cards (`StatsCards.tsx`).
- **3-Step Review & Eligibility Drawer (`src/components/applications/ApplicationDrawer.tsx`, `DrawerSteps.tsx`)**:
  1. **Operator Check & Initial Assessment**: Selects a registered assessor (`ASSESSOR_OPTIONS`), enforces operator document verification before `PROCEED_TO_SURVEY` (resolving missing-SKTM anomalies and recalculating score), and requires `>= 5` character notes when overriding system recommendations.
  2. **Home Survey**: Unlocks once `PROCEED_TO_SURVEY` is saved; records a registered survey officer (`SURVEYOR_OPTIONS`), 1-5 field condition score, and `>= 5` character field notes (`SURVEY_COMPLETED`).
  3. **Final Eligibility Decision**: Unlocks once `SURVEY_COMPLETED`; defaults to `NOT_ELIGIBLE` when `surveyScore <= 2` and saves `ELIGIBLE` or `NOT_ELIGIBLE`.

## Assumptions & Technical Decisions

| Topic | Decision | Rationale |
| --- | --- | --- |
| **Application Architecture** | Single Next.js App Router codebase (`src/app/` FE + `/api/*` BE) | Keeps deployment simple for a 24-hour deliverable while sharing TypeScript types and Zod validation rules directly between UI and API routes. |
| **Database** | SQLite in `os.tmpdir()` (`/tmp/education-aid.db` on Vercel) with `@libsql/client` and Drizzle ORM (optional `TURSO_DATABASE_URL` / `DATABASE_URL`) | Requires zero external database server or repo `data/` folder so reviewers can run locally or on Vercel immediately, while 8 SQLite indexes keep filtering/sorting fast across 1,050+ records. |
| **Sample Data** | Deterministic 1,050-row synthetic seed (`createRng(20261212)` in `src/db/seed-data.ts`) | Matches the 1,000+ student case scale across all workflow stages and auto-seeds on first request via `ensureDbReady()` (`src/db/index.ts`). |
| **Document Verification** | Simulated SKTM filename/size metadata (`documentsVerified` checkbox) | Technical guidelines allow simulated documents without external integrations; still tests anomaly detection (`hasHardshipLetter && !hasFile && !documentsVerified`) and operator sign-off rules. |
| **Scoring vs. Automation Boundary** | Transparent rule-based scoring (`0-100`) + locked staff dropdowns (`ASSESSOR_OPTIONS`, `SURVEYOR_OPTIONS`) | Schools need explainable criteria over black-box decisions; fixed staff lists prevent typoed reviewer names, and required override/survey notes maintain audit accountability. |
| **Final Eligibility Default** | Pre-selects `NOT_ELIGIBLE` when `surveyScore <= 2`, saved only on explicit click | Speeds up routine survey outcomes without removing school authority to exercise judgment on edge cases. |

## Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (`16.5.1`) | App Router SSR dashboard and REST API route handlers |
| UI & Styling | React (`19.3.1`), Tailwind CSS (`4.3.3`), Lucide React (`^1.90.0`) | Dashboard views, intake form, review drawer, and badges |
| Language & Validation | TypeScript (`^5`), Zod (`^4.6.7`) | Strict typing and schema validation for forms and APIs |
| Database & ORM | SQLite via `@libsql/client` (`^0.18.0`), Drizzle ORM (`^0.45.4`) | Local persistence, indexed queries, and seeding |
| Testing & Tooling | Vitest (`^5.1.2`), ESLint (`^10`), `tsx` (`^4.23.15`) | Unit tests, linting, and CLI seeding scripts |

## Getting Started

Prerequisites: Node.js 20+ and npm.

1. Install dependencies:

```bash
npm install
```

2. Start the development server (automatically creates `education-aid.db` in the OS temp folder, indexes, and 1,050 synthetic student records on first page/API request):

```bash
npm run dev
```

3. Open `http://localhost:3000` in your browser.

## Scripts

```bash
npm run dev         # Start Next.js development server
npm run build       # Build production bundle
npm run start       # Start production server
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run seed        # Pre-create SQLite tables/indexes and seed if empty
npm run seed:reset  # Clear all rows and re-seed 1,050 synthetic records
```

## Database & Scoring Model

- **SQLite Persistence (`src/db/index.ts`, `src/db/schema.ts`)**: Stores records in the `applications` table (`education-aid.db` inside `os.tmpdir()`, or `TURSO_DATABASE_URL` / `DATABASE_URL` when set) with 8 indexes on sort columns (`total_score`, `income_per_capita`, `created_at`, `full_name`) and filter columns (`document_anomaly`, `workflow_status`, `system_recommendation`, `final_decision`).
- **Scoring Weights (`src/lib/constants.ts`, `src/lib/scoring.ts`)**:
  - `incomePerCapita`: 40 pts (`<= 400,000` IDR = 40 down to `> 2,000,000` IDR = 0)
  - `hardshipAndAidCard`: 25 pts (SKTM attached or operator-verified = 18, unverified SKTM claim = 8, Aid Card `KIP / PKH` = 7)
  - `dependents`: 15 pts (`>= 5` = 15, `3-4` = 10, `2` = 5, `1` = 2)
  - `housingStatus`: 10 pts (`uninhabitable` = 10, `staying_with_family` = 8, `rented` = 6, `owned` = 2)
  - `familyCondition`: 10 pts (`orphan_both` = 10, `orphan_father`/`orphan_mother` = 7, `complete` = 0)

## API

- `GET /api/applications`: Paginated list with search (`q`), filters (`workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`), sorting (`sortBy`, `sortDir`), and aggregate `stats`.
- `POST /api/applications`: Validates payload, enforces unique 10-digit `studentId`, computes initial score, and inserts a new application.
- `GET /api/applications/[id]`: Returns full application details for the review drawer.
- `PATCH /api/applications/[id]/review`: Saves operator document verification (required for `PROCEED_TO_SURVEY`, recalculating score/anomalies) and assessor decision (`PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, `REJECTED_INITIAL`).
- `PATCH /api/applications/[id]/survey`: Records survey officer, 1-5 field score, and field notes, advancing `workflowStatus` to `SURVEY_COMPLETED`.
- `PATCH /api/applications/[id]/decision`: Records final eligibility (`ELIGIBLE` or `NOT_ELIGIBLE`) after survey completion.

## Limitations & Future Improvements

- **Simulated Document Uploads**: SKTM attachments currently store simulated file metadata rather than real uploaded PDFs/images; production should use object storage (e.g., S3 or R2) with file preview in the review drawer and optional OCR/external verification.
- **No Authentication or RBAC**: API routes currently operate without login or role enforcement; production should separate Operator, Assessor, and Surveyor permissions with session auth and server-side user attribution.
- **Single-File / Ephemeral SQLite**: Default OS temp SQLite persistence (`os.tmpdir()/education-aid.db`, `/tmp/education-aid.db` on Vercel) fits single-school demos; configure `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` (or migrate to PostgreSQL) for persistent multi-instance deployments.
- **Static Staff Rosters & Scoring Rules**: `ASSESSOR_OPTIONS`, `SURVEYOR_OPTIONS`, `GRADE_OPTIONS`, and scoring thresholds live in `src/lib/constants.ts`; future iterations can move these into admin-managed database tables and add CSV/Excel batch import/export for school reporting.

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
