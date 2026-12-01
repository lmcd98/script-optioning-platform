# script-optioning-platform

Working scaffold for a script optioning marketplace where screenwriters upload scripts and filmmakers purchase exclusive 12-month options.

> **Note:** `script-optioning-platform` is a temporary working name. Update `src/lib/config/domain.ts` once the final brand name is chosen.

## Stack

- **Framework:** Next.js (App Router, TypeScript, `src/` directory)
- **UI:** Tailwind CSS + `shadcn/ui`
- **Database:** Neon serverless Postgres (`@neondatabase/serverless`) + Drizzle ORM (`drizzle-orm`, `drizzle-kit`)
- **Authentication:** Better Auth (email/password + Drizzle adapter, gated by single-use invite codes)
- **Validation:** Zod
- **Deployment target:** Vercel (not yet deployed)

## Prerequisites

- Node.js **24+** (used for native TypeScript script execution and `--env-file-if-exists=.env`)
- A Neon (or local Postgres) database URL

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`:
   ```bash
   cp .env.example .env
   ```
   Generate a secret with:
   ```bash
   openssl rand -base64 32
   ```
3. Run database migrations (once `DATABASE_URL` is configured):
   ```bash
   npm run db:migrate
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## Database Workflow

- Generate migrations after editing `src/db/schema/`:
  ```bash
  npm run db:generate
  ```
- Apply migrations to your configured database:
  ```bash
  npm run db:migrate
  ```
- Inspect tables locally with Drizzle Studio:
  ```bash
  npm run db:studio
  ```

## Invite Code Seeding Workflow

Signup requires an email, password, and a single-use invite code tied to the tester's email. Plaintext codes are never stored in the database (only SHA-256 hashes are stored in `invite_codes.code`).

1. Copy the template tester list to a git-ignored local file:
   ```bash
   cp scripts/testers.example.json scripts/testers.local.json
   ```
2. Edit `scripts/testers.local.json` with each tester's `name` and `email`.
3. Run the seed script (or pass a custom JSON path as an argument):
   ```bash
   npm run seed:invites
   ```
4. Share the generated invite codes from `scripts/generated-invites.local.csv` (git-ignored, `0600` permissions), then delete the CSV once distributed.

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```

## Current Status & Open Decisions

- **Implemented:** Project tooling, `AGENTS.md` / `CLAUDE.md`, Drizzle + Better Auth schemas and initial migration, invite-gated signup (`/signup` & `POST /api/signup`) with atomic redemption and rollback, login (`/login`), protected dashboard (`/dashboard`), `seed:invites` script, and centralized domain config/rules.
- **Stubbed:** Stripe Connect payments (`src/lib/payments/stripe-connect.ts`), full script storage/upload, and multi-user organization management UI.
- **Open decisions:** Exact preview percentage for scripts over 10 pages (`DOMAIN_CONFIG.previewPercentage`), final brand name, and Stripe Connect processing-fee/payout specifics.
