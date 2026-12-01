# AGENTS.md

## 1. Project overview
`script-optioning-platform` (working name; final brand name TBD) is a marketplace where screenwriters upload scripts and filmmakers (independent directors and producers) purchase exclusive 12-month options on them.

- Public script listings show a logline and synopsis, plus a percentage preview for scripts strictly over 10 pages. Scripts of 10 pages or fewer have no preview; the full script is behind the paywall.
- Option purchases grant exclusive rights for 12 months. Expired options are never automatically relisted; the writer must manually relist them.
- Platform fee is 5% of each option sale (percentage only, no cap), with Stripe processing fees paid by the buyer as a line item. Payments will use Stripe Connect (currently stubbed).
- Signup uses email, password, and a single-use, tester-specific invite code. Copyright registration numbers are optional ("registered" badge); no union/guild requirements exist.
- Users belong to organizations via `organization_members` (solo writers are modeled as an organization of one) to support future company profiles.

## 2. Commands
Requires Node.js 24+ (used for native TypeScript script execution and `--env-file-if-exists=.env`).

- Install dependencies: `npm install`
- Run development server: `npm run dev`
- Production build: `npm run build`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Generate Drizzle migrations: `npm run db:generate`
- Apply Drizzle migrations: `npm run db:migrate`
- Open Drizzle Studio: `npm run db:studio`
- Seed tester invite codes: `npm run seed:invites`

## 3. Architecture
- `src/app/` — Next.js App Router pages, layouts, and API route handlers (`src/app/api/auth/[...all]/route.ts`, `src/app/api/signup/route.ts`).
- `src/components/ui/` — `shadcn/ui` primitive components.
- `src/components/auth/` — Auth UI client components (login, signup, sign-out).
- `src/db/index.ts` — Lazy `@neondatabase/serverless` + Drizzle ORM database client.
- `src/db/schema/auth.ts` — Better Auth tables generated via the Better Auth CLI (do not hand-edit).
- `src/db/schema/domain.ts` — Domain tables (`invite_codes`, `organizations`, `organization_members`, `scripts`, `options`).
- `src/lib/config/domain.ts` — Central config for neutral branding and business constants.
- `src/lib/domain/` — Pure business rules (`fees.ts`, `options.ts`, `preview.ts`) reading from `src/lib/config/domain.ts`.
- `src/lib/invites/service.ts` — Server-side invite validation, atomic redemption, rollback, and personal org creation.
- `src/lib/payments/stripe-connect.ts` — Placeholder module with TODOs for Stripe Connect.
- `src/lib/validation/` — Zod schemas for server boundary input validation.
- `scripts/` — CLI scripts (`seed-invites.ts`, `testers.example.json`).

## 4. Conventions
- TypeScript strict mode (`"strict": true`) is enabled; never use `any`.
- Validate all external inputs with Zod at the server boundary (API routes and server actions).
- Keep business logic in `src/lib/domain/` and `src/lib/`, never inside React components.
- Use `shadcn/ui` components for UI primitives and keep UI/UX consistent.
- Keep commits small, focused, and scoped to one logical step at a time.
- Reference neutral brand strings through `APP_CONFIG` in `src/lib/config/domain.ts` so renaming is centralized.

## 5. Security rules
- **Never log passwords, session tokens, or invite codes.**
- **Validate invite codes on the server before creating an account**, checking expiration, unused status, and a case-insensitive match with `invite_codes.tester_email`.
- **Never store plaintext invite codes in the database**: store only the SHA-256 hex digest of the normalized code in `invite_codes.code`.
- **Redeem invite codes atomically**: run a conditional `UPDATE` setting `redeemed_by_user_id` and `redeemed_at` only where `redeemed_by_user_id IS NULL` (and not expired), and verify the affected row count is `1`. Roll back redemption and account creation if subsequent signup steps fail.
- **Keep `/api/auth/sign-up/*` blocked** so all account creation goes through the invite-gated `/api/signup` boundary.
- **Never send full script text to the client** unless the viewer holds a valid active purchase. Previews must be computed server-side.
- **Never commit secrets** (`.env*` except `.env.example`) or generated local invite outputs (`*.local.*`, `scripts/generated-invites.*`).

## 6. Domain rules
All domain rules must be read from `src/lib/config/domain.ts` (`DOMAIN_CONFIG`) and never hardcoded in multiple places:
- **Platform fee:** `5%` (`platformFeeRate: 0.05`) of the option price, percentage only, no cap. Buyer pays Stripe processing fees as a separate line item.
- **Preview eligibility:** Only scripts strictly over `10` pages (`previewMinPagesExclusive: 10`) are eligible for a public preview; scripts of `10` pages or fewer have no preview.
- **Option term:** `12` months (`optionTermMonths: 12`) exclusive rights. Expired options are never automatically relisted (`autoRelistOnExpiry: false`); the writer must manually relist.

## 7. Do-not list
- Do NOT deploy the application.
- Do NOT create external accounts (Stripe, Neon, Vercel, domain registrars).
- Do NOT rename the project working name without explicit user approval.
- Do NOT add dependencies beyond the agreed stack (`Next.js`, `Tailwind CSS`, `shadcn/ui`, `@neondatabase/serverless`, `drizzle-orm`, `drizzle-kit`, `better-auth`, `zod`) without asking first.

## 8. Open decisions
Agents MUST ask the user before deciding any of the following:
- **Preview percentage:** Exact percentage of pages exposed in previews for scripts over 10 pages (`DOMAIN_CONFIG.previewPercentage` is currently `null`).
- **Final brand name:** Replacing `"script-optioning-platform"` / `"Script Optioning Platform"`.
- **Stripe fee handling & Connect flow:** Exact buyer processing-fee line-item calculation, Connect account type, and payout timing.
- **Script storage:** Where and how full script files/text are stored once uploads are built (intentionally excluded from the `scripts` table for now).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
