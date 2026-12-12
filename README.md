# EduAid (bantuan-pendidikan)

Fullstack Next.js and SQLite web application that automates student financial aid intake, document validation, and deterministic pre-survey scoring for schools managing 1,000+ students. Runs locally with zero external services and auto-seeds 1,050 synthetic student applications on first boot.

## Features

- **Initial Assessment & Selection Dashboard**: Server-side paginated table (20 rows/page) across 1,050+ student records with search (`studentId`, `fullName`, `grade`), filters (workflow stage, system recommendation, final decision, SKTM document anomalies), multi-column sorting, and KPI summary cards.
- **Student Application Form (`Student Application Form` tab)**: Validated intake form with live weighted initial score preview (0-100), per-capita income calculation, validation warnings, and simulated Financial Hardship Certificate (SKTM) attachment.
- **Batch CSV Import (`CSV Import (Batch)` tab)**: Comma and semicolon CSV parser (up to 500 rows/batch) that detects in-file and database `studentId` duplicates, validates fields with Zod, auto-scores valid rows, and reports invalid rows.
- **Assessor Review & Override (`ApplicationDrawer`)**: Detailed criterion score breakdown, operator document verification toggle, assessor decision (`PROCEED_TO_SURVEY`, `NEEDS_VERIFICATION`, `REJECTED_INITIAL`), mandatory written justification on system overrides, and persistent audit trail.
- **Home Survey Queue & CSV Export (`Home Survey Queue` tab)**: Dedicated view for students cleared for home visits to record field scores (1-5), condition verification, field notes, and final eligibility (`ELIGIBLE` / `NOT_ELIGIBLE`), plus filtered CSV report export.
- **Role Simulation Switcher**: Client-side role switcher (`ADMIN`, `STUDENT`, `OPERATOR`, `ASSESSOR`) to demonstrate each stakeholder's workflow without login overhead.

## Tech Stack

| Category | Technology | Role |
| :--- | :--- | :--- |
| Framework | Next.js `16.5.1` (App Router) | Fullstack UI and REST Route Handlers |
| Language | TypeScript `^5`, React `19.3.1` | Type-safe UI and server logic |
| Database | SQLite (`@libsql/client` `^0.18.0`) + Drizzle ORM `^0.45.4` | Local relational storage, indexing, and server-side pagination |
| Validation | Zod `^4.6.7` | Shared schema validation for forms, API payloads, and CSV rows |
| Styling & Icons | Tailwind CSS `4.3.3`, Lucide React `^1.90.0` | Responsive dashboard, badges, and slide-over drawer UI |
| Testing | Vitest `^5.1.2` | Unit tests for scoring engine, Zod schemas, and CSV parsing |

## Getting Started

### Prerequisites

- **Node.js** 20+ and **npm**

### Install and Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a browser. On the first request, `data/education-aid.db` is created automatically and seeded with 1,050 deterministic student applications across all workflow stages.

To load the included 10-row sample CSV via the **CSV Import (Batch)** tab, upload [`sample-data/student-applications-sample.csv`](sample-data/student-applications-sample.csv) or click **Load Sample CSV (5 Students)**.

## Scripts

```bash
npm run dev         # Start development server
npm run build       # Create production build
npm start           # Run production server
npm run lint        # Run ESLint
npm test            # Run Vitest unit tests
npm run seed        # Seed database if empty
npm run seed:reset  # Reset and re-seed 1,050 synthetic records
```

## Problem Understanding & Solution Approach

### Problem Understanding

A school with more than 1,000 students faces four operational bottlenecks in a manual financial aid workflow:

1. **Manual Excel data entry**: Operators inspect paper documents and re-type student records into spreadsheets, causing high clerical workload, typos, and duplicate Student IDs.
2. **Inconsistent initial scoring**: Assessors evaluate applicants manually without standardized weights, leading to inconsistent survey recommendations across similar households.
3. **Fragmented stage tracking**: Application intake, SKTM verification, home survey scheduling, and final decisions lack a single source of truth and decision audit log.
4. **Unprioritized home surveys**: Survey teams need an objectively ranked shortlist before conducting field visits.

### Solution Approach

EduAid digitizes Stages 1-4 while keeping human oversight for document verification, overrides, and final post-survey decisions (Stages 5-6):

1. **Standardized Intake & Validation**: Enforces 10-digit unique Student IDs (`studentId`), numeric bounds, and required fields on both single submissions and CSV batch imports.
2. **Deterministic Weighted Scoring Engine (`src/lib/scoring.ts`)**: Computes a 0-100 score across five transparent criteria:
   - **Income per Capita** (`parentIncome / dependentsCount`): up to **40 pts**
   - **Hardship Letter (SKTM) & Aid Card (KIP/PKH)**: up to **25 pts** (18 pts for SKTM with attached file, 8 pts if declared without file + anomaly flag; +7 pts for KIP/PKH)
   - **Family Dependents**: up to **15 pts**
   - **Housing Status** (`uninhabitable`, `staying_with_family`, `rented`, `owned`): up to **10 pts**
   - **Family Condition** (`orphan_both`, `orphan_father`, `orphan_mother`, `complete`): up to **10 pts**
3. **Automated Triage Thresholds**:
   - `RECOMMENDED_FOR_SURVEY`: total score >= 70 with no SKTM file anomaly.
   - `NEEDS_VERIFICATION`: total score 50-69, or >= 50 with a missing SKTM attachment.
   - `NOT_ELIGIBLE`: total score < 50.
4. **Assessor Override & Audit Trail**: Assessors can override any system recommendation by providing a mandatory reason stored in `audit_logs`.

## Assumptions & Technical Decisions

| Area | Decision | Rationale |
| :--- | :--- | :--- |
| Architecture | Next.js App Router monolith + Route Handlers | Keeps UI, validation, and scoring API in one codebase with a single `npm run dev` command and zero CORS setup. |
| Database | Local SQLite via `@libsql/client` + Drizzle ORM | Zero-config setup for reviewers (no Postgres or Docker required) while supporting SQL indexes, filtering, and pagination for 1,000+ rows. |
| Auto-Seeding | Deterministic 1,050-row seed on first boot | Immediately demonstrates realistic scale, SKTM anomalies, pre-reviewed cases, and completed surveys. |
| Document Verification | Simulated SKTM file metadata (`hardshipFileName`, `hardshipFileSize`) | Follows case-study guidelines avoiding external OCR/verification APIs while still flagging missing attachments. |
| Currency Calibration | Income brackets calibrated in IDR | Matches the Indonesian school context (SKTM, KIP/PKH) while formatting display labels in English (`IDR`). |
| Access Control | Simulated UI role switcher | Lets evaluators test Student, Operator, Assessor, and Admin perspectives without managing login credentials. |

### Domain Assumptions

- Monthly parent income is normalized per capita (`parentIncome / dependentsCount`) so larger households with the same gross income receive higher priority.
- Applicants who claim to have an SKTM without uploading a file are not auto-rejected; they are flagged as `documentAnomaly = true` and routed to `NEEDS_VERIFICATION` for operator follow-up.

## API

- `GET /api/applications` — Paginated, filtered, and sorted application list plus aggregate KPI stats (`page`, `pageSize`, `q`, `workflowStatus`, `recommendation`, `finalDecision`, `anomalyOnly`, `sortBy`, `sortDir`).
- `POST /api/applications` — Validate, check duplicate `studentId`, compute initial score, and create a new application.
- `GET /api/applications/[id]` — Fetch application details, score breakdown, and `audit_logs`.
- `PATCH /api/applications/[id]/review` — Record operator document check and assessor decision/override.
- `PATCH /api/applications/[id]/survey` — Record home survey score, field verification match, notes, and final decision.
- `POST /api/applications/import` — Batch validate, deduplicate, and score CSV rows (max 500 per request).
- `GET /api/applications/export` — Export filtered applications to UTF-8 CSV (`student-financial-aid-report.csv`).

## Limitations & Future Improvements

### Current Limitations

1. **Simulated role switcher only**: No server-side authentication, sessions, or enforced RBAC permissions.
2. **Metadata-only document handling**: Attachment filenames and sizes are stored without binary file storage (S3) or external civil/social registry verification.
3. **Static scoring weights**: Weights and thresholds are defined in `src/lib/constants.ts` rather than a dynamic admin settings panel.
4. **Single-file SQLite storage**: Suitable for local demos and single-instance school usage, not multi-server concurrent writes.

### Future Improvements

1. Add authenticated RBAC accounts (Student/Parent, Operator, Assessor, Surveyor, Principal).
2. Integrate object storage (S3/R2) and OCR extraction for uploaded SKTM and income documents.
3. Provide an admin UI to configure scoring weights, survey thresholds, and semester aid quotas.
4. Send automated status and home-survey schedule notifications via email or messaging gateways.

## Project Structure

```text
sample-data/
  student-applications-sample.csv       # 10-row sample CSV ready for batch import
src/
  app/
    api/applications/
      [id]/
        review/route.ts                 # Assessor review & override endpoint
        survey/route.ts                 # Home survey & final decision endpoint
        route.ts                        # Single application detail endpoint
      export/route.ts                   # Filtered CSV export endpoint
      import/route.ts                   # Batch CSV import endpoint
      route.ts                          # List & create applications endpoint
    globals.css                         # Tailwind CSS v4 entry
    layout.tsx                          # Root layout and metadata
    page.tsx                            # Server-rendered initial dashboard
  components/
    ApplicationDrawer.tsx               # Detail drawer with review, survey, and audit log
    ApplicationForm.tsx                 # Application form with live score preview
    CsvImportPanel.tsx                  # Batch CSV paste/upload and import report
    DashboardClient.tsx                 # Main dashboard, KPIs, filters, and table
    StatusBadges.tsx                    # Status badges and score bar
  db/
    index.ts                            # SQLite client, schema init, and auto-seeding
    schema.ts                           # Drizzle tables (applications, audit_logs)
    seed-data.ts                        # Deterministic 1,050-student generator
    seed.ts                             # CLI seed / reset entrypoint
  lib/
    __tests__/
      scoring.test.ts                   # Scoring engine unit tests
      validation-csv.test.ts            # CSV parser and Zod validation tests
    applications-service.ts             # Query filters, stats, and pagination service
    constants.ts                        # Domain enums, labels, weights, and thresholds
    csv.ts                              # CSV parser, row mapper, and cell escaper
    format.ts                           # Currency, date, and enum label formatters
    scoring.ts                          # Weighted scoring engine and anomaly detector
    validation.ts                       # Zod input schemas
```
