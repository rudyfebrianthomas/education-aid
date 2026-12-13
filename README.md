# education-aid

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle&logoColor=black)](https://orm.drizzle.team/)

Student financial aid intake, document anomaly detection, and multi-stage assessment dashboard built with Next.js App Router, Drizzle ORM, and SQLite via `@libsql/client`. Automatically scores incoming applications on a 100-point rubric and guides school staff through document verification, home survey scoring, and final eligibility decisions.

🔗 **Live Demo:** [education-aid.vercel.app](https://education-aid.vercel.app)

![EduAid Dashboard Preview](public/preview.webp)

## ✨ Features

- **Dashboard Overview (`/` & `DashboardView`)**:
  - Live aggregate stat cards covering total applications, system recommendations (`Recommended for Survey`, `Needs Verification`, `Not Eligible`), workflow stages, document anomalies, final eligible count, and average score.
  - Paginated student table (`20` rows per page) displaying NISN, grade, per-capita IDR income, dependents, SKTM/KIP document badges, score progress bars, workflow stages, and assessor override indicators.
  - Multi-filter toolbar with 250 ms debounced search across student ID (NISN), name, and grade, plus SKTM anomaly toggle, sorting (`totalScore`, `incomePerCapita`, `createdAt`, `fullName`), and dropdown filters for recommendation, workflow stage, and final decision.
- **Application Intake Form (`ApplicationForm`)**:
  - Client- and server-validated inputs (Zod) for 10-digit NISN, full name, searchable `GradeCombobox`, 10–14 digit phone number, address, IDR parent income, dependents (`1–20`), housing status, and family condition.
  - Supports `Fill Random Data` generation via `generateDummyApplicantDraft`, simulated SKTM attachment toggles with anomaly warnings when an attachment is omitted, duplicate NISN (`409`) rejection, and inline field-level error messages.
- **Three-Step Review Drawer (`ApplicationDrawer` & `DrawerSteps`)**:
  - **Step 1: Operator Check & Initial Assessment**: Enforces operator document verification before approving `PROCEED_TO_SURVEY` (clearing missing-SKTM anomalies and recalculating scores) and requires a written reason (`>= 5` characters) when overriding the system recommendation.
  - **Step 2: Home Survey**: Locked until Step 1 sets `PROCEED_TO_SURVEY`; records registered survey officer, 1–5 field condition score, and field notes (`5–600` characters).
  - **Step 3: Final Eligibility Decision**: Locked until Step 2 sets `SURVEY_COMPLETED`; highlights low survey scores (`<= 2`) and records `ELIGIBLE` or `NOT_ELIGIBLE`.

## 🧱 Architecture

`HomePage` renders on the server (`force-dynamic`), queries SQLite through `src/lib/applications-service.ts`, and passes initial items, pagination, and stats to the client `DashboardView`. All mutations and filter updates flow through Next.js Route Handlers under `src/app/api/applications/`, validated with Zod schemas and persisted with Drizzle ORM.

```mermaid
flowchart LR
  UI["Client Dashboard & Drawer"] -->|"GET / POST / PATCH"| API["Next.js Route Handlers"]
  API -->|"Zod Schemas"| VAL["src/lib/validation.ts"]
  API -->|"Scoring Rubric"| SCORE["src/lib/scoring.ts"]
  API -->|"Drizzle Queries"| DB["@libsql/client (SQLite)"]
  DB -->|"Auto-seed 1,050 rows"| SEED["src/db/seed-data.ts"]

  style UI fill:#eff6ff,stroke:#3b82f6,color:#1e3a8a
  style API fill:#ecfdf5,stroke:#10b981,color:#065f46
  style VAL fill:#fefce8,stroke:#eab308,color:#713f12
  style SCORE fill:#fefce8,stroke:#eab308,color:#713f12
  style DB fill:#f5f3ff,stroke:#8b5cf6,color:#4c1d95
  style SEED fill:#f8fafc,stroke:#64748b,color:#334155
```

> [!NOTE]
> `src/db/index.ts` stores the SQLite database file in `os.tmpdir()/education-aid.db` and automatically creates tables, indexes, and 1,050 deterministic seed rows on first access via `ensureDbReady()`. In serverless environments, the database resets when the ephemeral temp filesystem is recycled.

> [!IMPORTANT]
> Scoring weights total 100 points: income per capita (`40`), hardship letter and aid card (`25`), dependents (`15`), housing status (`10`), and family condition (`10`). Scores `>= 70` recommend a home survey unless an unverified SKTM anomaly caps the recommendation at `NEEDS_VERIFICATION`.

## 🛠️ Tech Stack

| Category | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (`16.5.1`) | App Router, Server Components, API Route Handlers |
| UI Library | React (`19.3.1`) | Interactive dashboard, form, and review drawer |
| Language | TypeScript (`^5`) | Strict static typing across UI, API, and DB layers |
| Styling | Tailwind CSS (`4.3.3`) | Utility-first styling with `@tailwindcss/turbopack` |
| Icons | Lucide React (`^1.90.0`) | Dashboard, status, and workflow icons |
| Database | Drizzle ORM (`^0.45.4`) + `@libsql/client` (`^0.18.0`) | Typed SQLite schema, indexes, and queries |
| Validation | Zod (`^4.6.7`) | Request payload and workflow transition validation |
| Testing | Vitest (`^5.1.2`) + Testing Library | Unit, API route, hook, and jsdom component tests |
| Linting | ESLint (`^10`) + `eslint-config-next` | Static code quality and Next.js rules |

## 🚀 Getting Started

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Start the development server**:

   ```bash
   npm run dev
   ```

3. **Optional manual database seed or reset**:

   ```bash
   npm run seed
   npm run seed:reset
   ```

## 📜 Scripts

```bash
npm run dev           # Start Next.js development server
npm run build         # Build production bundle
npm run start         # Start production server
npm run lint          # Run ESLint
npm run test          # Run Vitest suite once
npm run test:run      # Alias for single-pass Vitest run
npm run test:watch    # Run Vitest in watch mode
npm run test:coverage # Run Vitest with V8 coverage report
npm run seed          # Initialize and seed database if empty
npm run seed:reset    # Truncate and re-seed 1,050 deterministic rows
```

## 🔌 API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/applications` | List paginated, filtered, sorted applications and dashboard stats |
| `POST` | `/api/applications` | Validate, score, and create a new student application (`201` / `400` / `409`) |
| `GET` | `/api/applications/[id]` | Fetch single application record (`200` / `400` / `404`) |
| `PATCH` | `/api/applications/[id]/review` | Save Step 1 verification, recommendation override, and recalculate score |
| `PATCH` | `/api/applications/[id]/survey` | Save Step 2 home survey findings (`409` if not approved for survey) |
| `PATCH` | `/api/applications/[id]/decision` | Record Step 3 final eligibility decision (`409` if survey incomplete) |

## 🧪 Testing

Vitest runs unit, database, API route, hook, and React component tests from `tests/` (using an in-memory LibSQL test helper for API/service tests and `jsdom` for UI/hook tests):

```bash
npm run test:coverage
```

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
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── applications/
│   │   ├── ui/
│   │   └── views/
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
│   ├── setup.ts
│   ├── api/
│   ├── app/
│   ├── components/
│   ├── db/
│   ├── helpers/
│   ├── hooks/
│   └── lib/
├── next.config.ts
├── tsconfig.json
└── vitest.config.mts
```
