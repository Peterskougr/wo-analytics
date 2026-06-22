# UDEFlow

A production-oriented MVP for managing and producing Greek **ΥΔΕ** files
(Υπεύθυνη Δήλωση Εγκαταστάτη) at high volume (1,000+ cases/month).

UDEFlow is **not** a CAD system. It is a workflow / data / document-generation
platform: structured intake, a deterministic QC validation engine, an auditable
status workflow, and template-based PDF generation.

## Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS** with hand-rolled shadcn/ui-style primitives
- **PostgreSQL** + **Prisma**
- **pdf-lib** for template-based PDF generation (no headless browser)
- Pluggable **file storage** abstraction (local disk now, S3 later)
- Simple **role-based** session auth for the MVP

## Features

- **Dashboard** — ΥΔΕ today / this month, pending review, corrections required,
  completed, average completion time, rejection rate.
- **Job management** — create/edit/view/list jobs linking customer, property,
  supply, electrician, measurements, attachments, documents and workflow status.
- **Reference data** — customers, properties, supplies, electricians.
- **Measurements** — ground/insulation/loop/RCD readings, continuity result.
- **Attachments** — upload/list/delete board/meter/instrument photos, plans and
  signed documents (jpg/png/pdf only).
- **QC validation engine** — deterministic, extensible rule set (no AI). Rules
  can be global or gated to a specific workflow action.
- **Workflow** — each action checks the current status, runs the required QC
  gate, writes an audit entry + a QC snapshot, and updates status atomically.
- **Document generation** — `UDE_DECLARATION`, `DELIVERY_REPORT`,
  `INSPECTION_PROTOCOL`, `COVER_PAGE` rendered to PDF and stored.
- **Audit trail** — every create/update/status-change/generation/upload is logged.

### Roles & statuses

Roles: `ADMIN`, `OPERATOR`, `ELECTRICIAN`, `REVIEWER`.

Statuses: `DRAFT → WAITING_MEASUREMENTS → WAITING_REVIEW → CORRECTIONS_REQUIRED →
APPROVED → SIGNED → SUBMITTED → COMPLETED → ARCHIVED`.

## Running locally

### Prerequisites
- Node.js 20+ and npm
- A PostgreSQL database (use the bundled Docker one below)

### 1. Start PostgreSQL

```bash
docker compose up -d db
```

### 2. Configure environment

```bash
cp .env.example .env
# The default DATABASE_URL already matches the docker-compose Postgres.
```

### 3. Install, migrate, seed

```bash
npm install
npm run db:migrate     # creates the schema
npm run db:seed        # 3 users, 3 electricians, 10 customers, 10 jobs
```

### 4. Run the dev server

```bash
npm run dev
# http://localhost:3000
```

Sign in (no password — MVP) as `admin@udeflow.gr`, `operator@udeflow.gr`
or `reviewer@udeflow.gr`.

### Run everything in Docker

```bash
docker compose up --build
# app on :3000, postgres on :5432. Migrations run on boot.
# Seed once the stack is up:
docker compose exec app npx tsx prisma/seed.ts
```

## Database setup steps

| Step | Command |
| --- | --- |
| Create/apply schema (dev) | `npm run db:migrate` |
| Apply migrations (prod) | `npm run db:migrate:deploy` |
| Seed sample data | `npm run db:seed` |
| Reset (drop + migrate + seed) | `npm run db:reset` |
| Regenerate Prisma client | `npm run db:generate` |

## Tests

```bash
npm test
```

Covers the QC validation rules, workflow status transitions, the document
generation service, and audit-entry construction. Tests run against the pure
business logic — **no database required**.

## API

REST-like route handlers under `/api`:

- `GET/POST /api/jobs`, `GET/PATCH/DELETE /api/jobs/:id`
- `GET/POST /api/customers|properties|supplies|electricians` (+ `/:id`)
- `PUT /api/jobs/:id/measurement`
- `GET/POST /api/jobs/:id/attachments`, `GET/DELETE /api/attachments/:id`
- `GET/POST /api/jobs/:id/documents`, `GET /api/documents/:id`
- `GET/POST /api/jobs/:id/qc`
- `POST /api/jobs/:id/workflow` `{ "action": "APPROVE" }`
- `GET /api/audit?jobId=...`

The UI uses Next.js server actions (`src/app/actions.ts`) backed by the same
service layer (`src/lib/services`).

## Extending the QC engine

Add a rule object to `RULES` in `src/lib/qc/rules.ts` (or call `registerRule`).
Each rule is a pure predicate over a `JobSnapshot`, with a `severity` and an
optional `appliesTo` list scoping it to specific workflow actions. The workflow
service automatically enforces error-severity rules for QC-gated transitions.

## Known limitations

- **Auth is MVP-grade**: a cookie holding the user id, no passwords, minimal
  role enforcement. Replace with real auth (e.g. Auth.js) before production.
- **No gov.gr / ΔΕΔΔΗΕ integration** — out of scope by design.
- **No CAD / plan editing** — attachments only.
- PDF documents are clean template renders, not legally formatted ΥΔΕ forms.
- Storage is local disk; the S3 provider is stubbed by the interface only.
- Average completion time is computed as created→updated for finished jobs as a
  proxy (no explicit completion timestamp yet).

## Recommended next steps

1. Real authentication & per-role authorization middleware.
2. S3-compatible storage provider implementing `StorageProvider`.
3. Background queue for bulk PDF generation at 1,000+/month scale.
4. Official ΥΔΕ PDF templates + digital signature integration.
5. Dedicated `completedAt`/`submittedAt` timestamps for accurate SLA metrics.
6. Optimistic-locking on status transitions for concurrent reviewers.
7. E2E tests (Playwright) and DB-level integration tests.
