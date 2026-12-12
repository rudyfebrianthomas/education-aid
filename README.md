# education-aid

Full-stack Next.js application that automates student financial aid intake, document anomaly checks, and pre-survey scoring for schools with 1,000+ applicants. Built with Next.js App Router, TypeScript, Drizzle ORM, and SQLite (`os.tmpdir()/education-aid.db`) to replace manual Microsoft Excel entry while keeping human review for home surveys and final decisions.

Live Demo: https://education-aid.vercel.app

## Problem Understanding

A school with 1,000+ students currently handles financial aid manually:

1. Students submit personal data and supporting documents, including a Financial Hardship Letter (SKTM).
2. Students hand physical forms and documents to school operators.
3. Operators manually check and type every record into Microsoft Excel.
4. Assessors review and score records by hand to shortlist candidates for a home survey.
5. Recommended students undergo an on-site home survey.
6. School staff decide final aid eligibility from the survey findings.

At this scale, manual Excel workflows create four problems:

- **Heavy administrative workload**: Re-typing forms and sorting candidates manually slows down aid review.
- **Data entry errors and duplicates**: Typos in Student IDs (NISN), income values, or dependent counts corrupt rankings.
- **Inconsistent initial scoring**: Without fixed criteria and audit logs, manual screening varies across assessors.
- **Overlooked document issues**: Declared SKTM entries without attached files or verification are easy to miss in spreadsheets.

## Solution Approach

`education-aid` replaces manual Excel entry and scoring with automated triage, while keeping staff in charge of verification and final approval:

- **Automated Intake & Validation**: Validates inputs with Zod, prevents duplicate 10-digit Student IDs (NISN), calculates per-capita income automatically, and flags missing SKTM documents.
- **Standardized Pre-Survey Scoring**: Scores every application from 0 to 100 across five transparent criteria and recommends `Recommended for Survey`, `Needs Manual Verification`, or `Not Eligible`.
- **Fast Search & Filtering for 1,000+ Records**: Server-side pagination, search, sorting, and column-aligned filters help assessors find priority and flagged cases immediately.
- **Guided Review Drawer**: Separates **Initial Assessment & Operator Check**, **Home Survey**, and **Final Eligibility Decision** with clear status labels (`System Recommendation`, `Workflow Status`, `Final Decision`).

## Features

- **Student Application Intake**: Captures 10-digit Student ID (NISN), full name, searchable/typeable class selector, address, phone number, comma-formatted monthly parent income (`IDR`), household dependents (`1-20`), housing status, family condition, SKTM attachment status, and Aid Card (`KIP / PKH`), plus a `Fill Random Data` helper.
- **Automated Scoring & Anomaly Checks**: Computes `incomePerCapita`, generates a 0-100 score breakdown, and flags missing SKTM attachments or IDR `0` income anomalies.
- **Ranked Assessment Dashboard**: Paginated table (`20` rows/page) with debounced search (NISN, name, class), filters (`SKTM Anomaly Only`, recommendation, review status, final decision), sorting, and KPI summary cards.
- **Three-Part Review Workflow**:
  - **Operator Check & Initial Assessment**: Select registered assessor, require operator document verification before home survey approval (clearing missing-SKTM anomalies), and require written notes (`>= 5` chars) when overriding the system recommendation.
  - **Home Survey**: Unlocks once approved for survey; records survey officer, 1-5 field condition score, and field notes (`>= 5` chars).
  - **Final Eligibility**: Unlocks after survey completion; pre-selects `Not Eligible` when field score is `<= 2`, and saves `Eligible for Aid` or `Not Eligible`.

## Assumptions & Technical Decisions

| Topic | Decision | Rationale |
| --- | --- | --- |
| **Architecture** | Single Next.js App Router app (`FE` + `/api/*` `BE`) | Keeps setup simple while sharing TypeScript types and Zod validation schemas across client and server. |
| **Database** | SQLite in OS temp folder (`os.tmpdir()/education-aid.db`) via `@libsql/client` + Drizzle ORM | Needs zero external database server, env vars, or `data/` folder locally or on Vercel; 8 indexes keep sorting/filtering fast across 1,050 rows. |
| **Sample Data** | Deterministic 1,050-row synthetic dataset auto-seeded on first request | Demonstrates the 1,000+ student scale across all review outcomes immediately on startup. |
| **Document Uploads** | Simulated SKTM attachment metadata + operator verification checkbox | Matches case study scope without external registry/storage setup while still testing anomaly handling. |
| **Staff & Decisions** | Fixed assessor/surveyor dropdowns + rule-based scoring + manual final decision | Prevents free-text typos in staff names, keeps scoring explainable, and ensures staff stay accountable for overrides and final approval. |

## Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (`16.5.1`) | App Router SSR dashboard and REST API route handlers |
| UI & Styling | React (`19.3.1`), Tailwind CSS (`4.3.3`), Lucide React (`^1.90.0`) | Dashboard, intake form, review drawer, and status badges |
| Language & Validation | TypeScript (`^5`), Zod (`^4.6.7`) | Strict typing and form/API schema validation |
| Database & ORM | SQLite via `@libsql/client` (`^0.18.0`), Drizzle ORM (`^0.45.4`) | Local/temp persistence, indexed queries, and seeding |
| Testing & Tooling | Vitest (`^5.1.2`), ESLint (`^10`), `tsx` (`^4.23.15`) | Unit tests, linting, and CLI database seeding |

## Getting Started

Prerequisites: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app automatically creates `education-aid.db` in your OS temp folder and seeds 1,050 synthetic student records on the first request.

## Scripts

```bash
npm run dev         # Start development server
npm run build       # Build production bundle
npm run start       # Start production server
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run seed        # Pre-create SQLite table/indexes and seed if empty
npm run seed:reset  # Clear all rows and re-seed 1,050 synthetic records
```

## Scoring Weights

Total score is `0-100` (`>= 70` without anomalies = `Recommended for Survey`, `50-69` or anomaly = `Needs Manual Verification`, `< 50` = `Not Eligible`):

| Criterion | Max Points | Rule Summary |
| --- | --- | --- |
| Income per Capita | `40` | `<= 400,000` IDR (`40`) down to `> 2,000,000` IDR (`0`) |
| Hardship Letter & Aid Card | `25` | SKTM attached/verified (`18`), unverified SKTM claim (`8`), Aid Card `KIP / PKH` (`7`) |
| Family Dependents | `15` | `>= 5` (`15`), `3-4` (`10`), `2` (`5`), `1` (`2`) |
| Housing Status | `10` | Uninhabitable (`10`), Staying with Relatives (`8`), Rented (`6`), Owned (`2`) |
| Family Condition | `10` | Both Parents Deceased (`10`), One Parent Deceased (`7`), Both Living (`0`) |

## API Endpoints

- `GET /api/applications`: Paginated list with search (`q`), filters (`workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`), sorting, and dashboard `stats`.
- `POST /api/applications`: Validates payload, checks unique 10-digit `studentId`, computes initial score, and saves a new application.
- `GET /api/applications/[id]`: Fetches full details for a single application.
- `PATCH /api/applications/[id]/review`: Saves operator document verification, recalculated score, and assessor decision.
- `PATCH /api/applications/[id]/survey`: Saves survey officer, 1-5 field condition score, and field notes.
- `PATCH /api/applications/[id]/decision`: Saves final eligibility (`ELIGIBLE` or `NOT_ELIGIBLE`) after survey completion.

## Limitations & Future Improvements

- **Simulated Documents**: SKTM uploads simulate file metadata rather than storing real files; production should add object storage (S3/R2), file previews, and optional OCR verification.
- **No Authentication or RBAC**: Routes currently run without login; production should enforce role-based access for Operators, Assessors, and Surveyors.
- **Ephemeral SQLite Storage**: Storing `education-aid.db` in `os.tmpdir()` (`/tmp` on Vercel) works for demos, but serverless cold starts reset data; production should use PostgreSQL or hosted libSQL/Turso.
- **Static Config Lists**: Staff options, class lists, and scoring rules live in `src/lib/constants.ts`; future versions can move them into admin settings and add Excel/CSV import and export.

## Project Structure

```text
public/
  preview.webp
src/
  app/
    api/applications/          # REST API route handlers (list, create, detail, review, survey, decision)
    globals.css
    layout.tsx
    page.tsx
  components/
    applications/              # Intake form, table, filters, drawer, and score cards
    ui/                        # Shared badges and styling tokens
    views/                     # Dashboard layout and KPI summary cards
  db/
    index.ts                   # SQLite connection, table/index bootstrap, auto-seeding
    schema.ts                  # Drizzle table definition and row types
    seed-data.ts               # Deterministic 1,050-row synthetic generator
    seed.ts                    # Optional CLI seeding entrypoint
  hooks/                       # Client state hooks for list, intake form, and detail drawer
  lib/                         # Scoring, Zod validation, formatting, constants, unit tests
```
