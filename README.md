# education-aid

Web application for automating student financial aid intake, document anomaly checks, and pre-survey eligibility scoring for schools managing 1,000+ applicants. Built with Next.js App Router, Drizzle ORM, and local SQLite so schools can replace manual Microsoft Excel entry and standardize initial assessment before home surveys.

## Features

- **Student Application Intake**: Validated submission form (`src/components/ApplicationForm.tsx`) capturing student identity (`studentId` 10-digit NISN, `fullName`, `grade`, `address`, `phoneNumber`), household finances (`parentIncome`, `dependentsCount`), housing/family condition, and simulated supporting documents (Financial Hardship Certificate / SKTM and Aid Card / KIP-PKH).
- **Automated Initial Scoring & Anomaly Flagging**: Server-side scoring (`calculateInitialScore` in `src/lib/scoring.ts`) computes `incomePerCapita`, scores 5 weighted criteria up to 100 points, flags missing SKTM attachments (`documentAnomaly`), and assigns `RECOMMENDED_FOR_SURVEY` (`>= 70` without anomaly), `NEEDS_VERIFICATION` (`50-69` or anomaly), or `NOT_ELIGIBLE` (`< 50`).
- **Ranked Assessment Queue**: Paginated dashboard (`src/components/DashboardClient.tsx`) supporting search by Student ID, name, or grade, filters by workflow stage, system recommendation, final decision, and SKTM anomalies, plus sorting by score, per-capita income, date, or name.
- **Assessor Pre-Survey Review**: Side drawer (`src/components/ApplicationDrawer.tsx`) showing score breakdowns and validation warnings, allowing assessors to confirm document verification and set `PROCEED_TO_SURVEY`, hold at `INITIAL_ASSESSMENT`, or `REJECTED_INITIAL` (requiring a written note when overriding the system recommendation).
- **Home Survey**: Field survey form enabled for `PROCEED_TO_SURVEY` / `SURVEY_COMPLETED` records to log survey officer, 1-5 field condition score, document match status, and notes (`SURVEY_COMPLETED`).
- **Final Eligibility Decision**: Dedicated decision form enabled once the home survey is completed (`SURVEY_COMPLETED`) to set the school's final `ELIGIBLE` or `NOT_ELIGIBLE` outcome.

## Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (`16.5.1`) | App Router SSR page and REST API route handlers |
| UI & Styling | React (`19.3.1`), Tailwind CSS (`4.3.3`), Lucide React (`^1.90.0`) | Dashboard, form, drawer, and status badges |
| Language & Validation | TypeScript (`^5`), Zod (`^4.6.7`) | Strict typing and request/form schema validation |
| Database & ORM | SQLite via `@libsql/client` (`^0.18.0`), Drizzle ORM (`^0.45.4`) | Local persistence, indexed queries, and seeding |
| Testing & Tooling | Vitest (`^5.1.2`), ESLint (`^10`), `tsx` (`^4.23.15`) | Unit tests, linting, and CLI seed runner |

## Getting Started

Prerequisites: Node.js 20+ and npm.

1. Install dependencies:

```bash
npm install
```

2. Optionally set `DATABASE_URL` in `.env` (defaults to `file:data/education-aid.db`, created automatically on first request).

3. Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000`. On first load, `ensureDbReady()` creates the `applications` table and seeds 1,050 synthetic student records automatically.

## Scripts

```bash
npm run dev         # Start Next.js dev server
npm run build       # Build production bundle
npm run start       # Start production server
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run seed        # Ensure DB tables exist and seed if empty
npm run seed:reset  # Wipe and re-seed 1,050 synthetic records
```

## Database & Scoring Model

- **Table (`applications` in `src/db/schema.ts`)**: Stores student profile, financial data, simulated document metadata, calculated `totalScore`, JSON `scoreBreakdownJson` and `warningsJson`, `systemRecommendation`, `workflowStatus`, assessor review fields, home survey fields, and `finalDecision`.
- **Scoring Weights (`src/lib/constants.ts`)**:
  - `incomePerCapita`: 40 pts
  - `hardshipAndAidCard`: 25 pts (SKTM with attachment = 18, SKTM without file = 8, Aid Card = 7)
  - `dependents`: 15 pts
  - `housingStatus`: 10 pts
  - `familyCondition`: 10 pts

## API

- `GET /api/applications`: Paginated list with search (`q`), filters (`workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`), sorting (`sortBy`, `sortDir`), and aggregate `stats`.
- `POST /api/applications`: Validates input, enforces unique 10-digit `studentId`, computes initial score, and saves a new application.
- `GET /api/applications/[id]`: Returns full application details for the review drawer.
- `PATCH /api/applications/[id]/review`: Saves operator document verification (required before `PROCEED_TO_SURVEY`, resolving missing-SKTM anomalies and recalculating score) and assessor initial decision (`PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, `REJECTED_INITIAL`) with mandatory note on override.
- `PATCH /api/applications/[id]/survey`: Records home survey findings (`surveyScore`, `conditionMatches`, `surveyNotes`) and sets `workflowStatus = "SURVEY_COMPLETED"`; requires `PROCEED_TO_SURVEY` or `SURVEY_COMPLETED` status.
- `PATCH /api/applications/[id]/decision`: Records final eligibility (`ELIGIBLE` or `NOT_ELIGIBLE`); requires `SURVEY_COMPLETED` status.

## Assumptions, Limitations & Next Steps

- **Document Simulation**: Supporting SKTM attachments are simulated via a checkbox generating synthetic filename and byte-size metadata without file uploads or external registry verification.
- **No Authentication**: Endpoints run without login or RBAC middleware for rapid local demonstration; production deployment should add session authentication and role checks on review/survey mutations.
- **Local SQLite**: Single-file SQLite fits local demos and 1,000+ school records; multi-campus or concurrent writes should point `DATABASE_URL` to a managed Turso/libSQL or PostgreSQL instance.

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
    ApplicationDrawer.tsx
    ApplicationForm.tsx
    DashboardClient.tsx
    StatusBadges.tsx
  db/
    index.ts
    schema.ts
    seed-data.ts
    seed.ts
  lib/
    __tests__/
      scoring.test.ts
      validation.test.ts
    applications-service.ts
    constants.ts
    format.ts
    scoring.ts
    validation.ts
```
