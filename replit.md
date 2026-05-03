# ProFactured — Workspace

## Overview

Full-stack quotation & business management platform for Saudi Arabia construction contractors. Replaces Excel-based workflows with a professional web app. Built as a pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (`artifacts/profactured`, port from `$PORT`, base path `/`)
- **Backend**: Express 5 (`artifacts/api-server`, port 8080, base path `/api`)
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **Auth**: Clerk (Replit-managed, `@clerk/react` + `@clerk/express`)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API contract**: OpenAPI 3.0 spec at `lib/api-spec/openapi.yaml`
- **API codegen**: Orval → React Query hooks (`lib/api-client-react`) + Zod schemas (`lib/api-zod`)
- **Build**: esbuild (CJS bundle for API server)
- **Currency**: Saudi Riyal (SAR / ﷼) — fixed, no switching
- **Language**: EN / AR toggle with RTL support

## Project Structure

```
artifacts/
  api-server/         — Express 5 backend
    src/routes/       — items.ts, packages.ts, quotes.ts, stats.ts, settings.ts, userProfile.ts, projects.ts, public.ts
    src/middlewares/  — clerkProxyMiddleware.ts, requireAuth.ts
    src/lib/          — quoteCalculator.ts, coerce.ts
  profactured/        — React + Vite frontend
    src/pages/        — landing, dashboard, quotes/list|new|detail|print, packages, items, systems, settings, onboarding
                        invoices/list|detail, projects/list|detail
    src/components/   — layout/app-layout.tsx + shadcn/ui components
    src/lib/          — format.ts (SAR currency), i18n.tsx (EN/AR context)
    public/           — logo.svg (branded orange P)
lib/
  db/                 — Drizzle schema (items, packages, quotes, settings, userProfiles)
  api-spec/           — openapi.yaml (source of truth)
  api-client-react/   — Orval-generated React Query hooks
  api-zod/            — Orval-generated Zod schemas
```

## Modules

### Quotes
- Full CRUD with item management, tier pricing, discount/difficulty/profit/VAT formula
- Public shareable link (`/public/:linkId`) — client can view, sign, and accept
- On acceptance: stores `selectedTierPrice`, `finalAcceptedAmount`, auto-creates Project
- **WhatsApp Follow-Up Panel** on quote detail (accepted quotes): send 24h / 3-day / final follow-up templates; "Request First Payment" button; lead behavior tags (Hot/Cold/Engaged/New based on viewCount + followUpSentAt)
- PDF print: client version (clean) + internal version (full cost breakdown)

### Invoices (module)
- Route: `/invoices` and `/invoices/:id`
- Lists all accepted quotes with `invoiceNumber` as invoices
- Tracks `paymentStatus` (none / pending / partial / paid) + `paymentAmountRequested`
- Payment management panel on detail page

### Projects (module)
- Route: `/projects` and `/projects/:id`
- Auto-created on quote acceptance (inherits client name, area, total from accepted quote)
- Table: `projects` + `project_milestones` (raw SQL, no Drizzle schema)
- Full CRUD milestones with % completion progress tracking
- Status: planning / active / on_hold / completed

### Dashboard
- 6 metric cards: Total Quotes, Accepted, Pending, Revenue, **Active Projects**, **Pending Invoices**
- Revenue calculated from accepted quotes

## Key Architecture Notes

### Authentication (Clerk)
- Replit-managed Clerk tenant (`setupClerkWhitelabelAuth` already run)
- Env vars: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`
- API server: `clerkProxyMiddleware` + `clerkMiddleware` in `app.ts` (before routes)
- Frontend: `ClerkProvider` wraps entire app in `App.tsx`
- `requireAuth` middleware in `src/middlewares/requireAuth.ts` → sets `req.clerkUserId`
- User profiles: `user_profiles` table, GET/PATCH `/api/user/profile`

### Onboarding Flow
- 3-step wizard after first sign-up: user type → purpose → confirmation
- Stored in `user_profiles.onboarding_completed` boolean
- `ProtectedPage` wrapper in App.tsx redirects to `/onboarding` if incomplete
- After completion → redirected to `/dashboard`

### Currency
- All prices in SAR (Saudi Riyal), displayed as `﷼X,XXX.XX`
- `formatCurrency()` in `src/lib/format.ts` — uses `en-SA` locale + `\u{FDFC}` prefix
- No currency switching — fixed to SAR throughout

### Language (EN/AR)
- `I18nProvider` in `src/lib/i18n.tsx` — React context with translation keys
- Language persisted in `localStorage` key `pf_lang`
- RTL: `document.documentElement.dir` set to `rtl` when Arabic active
- Arabic font: Noto Sans Arabic loaded via Google Fonts in `index.html`
- Toggle button in sidebar (🌐 العربية / English)

### Routing
- `/` → Landing page (public) or redirect to `/dashboard` if signed in
- `/sign-in`, `/sign-up` → Clerk auth pages (branded split layout)
- `/onboarding` → Multi-step wizard (requires auth, redirects if already complete)
- `/dashboard`, `/quotes/*`, `/packages/*`, `/items`, `/systems`, `/settings` → Protected
- `/invoices`, `/invoices/:id` → Invoice list and detail (protected)
- `/projects`, `/projects/:id` → Project list and detail (protected)

### PDF / Quote Print
- Client version: phase labels Surface Preparation / Waterproofing System / Finishing Works
- Internal version: full cost breakdown (material, labour, difficulty, profit)
- Company settings (logo, terms, payment schedule, Why Choose Us) fetched dynamically
- Quote validity period shown in T&C block

### Pricing Formula
- `cost × difficulty → × (1 + profit%) → × (1 − discount%) → + VAT 15%`
- `subtotal` = price after discount, before VAT
- Phase duration: MAX(duration) per phase, sum of phases

### DB Schema
#### Quotes table — new columns (added via raw ALTER TABLE + Drizzle schema)
| Column | Purpose |
|--------|---------|
| `selected_tier_price` | Price of tier selected by client on acceptance |
| `final_accepted_amount` | Final SAR amount stored on acceptance |
| `follow_up_sent_at` | Timestamp of last WhatsApp follow-up sent |
| `last_message_type` | Which template was sent: 24h / 3day / final / payment |
| `view_count` | Number of times public link was viewed |
| `payment_status` | none / pending / partial / paid |
| `payment_amount_requested` | SAR amount requested via WhatsApp |
| `payment_requested_at` | Timestamp when payment was requested |

#### New tables (raw SQL — no Drizzle schema yet)
- `projects` — id, quote_id, client_name, zone, area_sqm, total_amount, status, start_date, end_date, notes, created_at, updated_at
- `project_milestones` — id, project_id, title, description, progress_pct, status, due_date, completed_at, created_at, updated_at

### Codegen
- Command: `pnpm --filter @workspace/api-spec run codegen`
- CRITICAL: After every codegen run, `lib/api-zod/src/index.ts` gets overwritten — must be fixed to `export * from "./generated/api";` only
- After codegen, run: `pnpm run typecheck:libs` to rebuild lib declarations
- NOTE: New columns (payment, follow-up, tier pricing) are NOT in the OpenAPI spec yet. The list/detail endpoints bypass `ListQuotesResponse.parse()` / `GetQuoteResponse.parse()` to return all columns. Update the OpenAPI spec if codegen is re-run.

### DB Migrations
- Command: `pnpm --filter @workspace/db run push`
- For new columns not in Drizzle schema: use raw `ALTER TABLE` SQL

## Important Files

| File | Purpose |
|------|---------|
| `lib/api-spec/openapi.yaml` | API contract (source of truth) |
| `lib/api-zod/src/index.ts` | Must always be `export * from "./generated/api";` only |
| `lib/db/src/schema/quotes.ts` | Drizzle quotes schema (includes all new columns) |
| `artifacts/api-server/src/app.ts` | Express app with Clerk middleware |
| `artifacts/api-server/src/routes/quotes.ts` | Quote CRUD + payment + follow-up endpoints |
| `artifacts/api-server/src/routes/projects.ts` | Projects + milestones CRUD (raw SQL) |
| `artifacts/api-server/src/routes/public.ts` | Public quote view/accept; stores tier price on acceptance |
| `artifacts/api-server/src/lib/coerce.ts` | Quote serializer (includes all new fields) |
| `artifacts/profactured/src/App.tsx` | Clerk + routing setup |
| `artifacts/profactured/src/lib/format.ts` | SAR currency formatting |
| `artifacts/profactured/src/lib/i18n.tsx` | EN/AR language context |
| `artifacts/profactured/src/pages/dashboard.tsx` | 6-card dashboard (Active Projects + Pending Invoices) |
| `artifacts/profactured/src/pages/quotes/detail.tsx` | WhatsApp Follow-Up Panel |
| `artifacts/profactured/src/pages/invoices/list.tsx` | Invoices list |
| `artifacts/profactured/src/pages/invoices/detail.tsx` | Invoice detail + payment management |
| `artifacts/profactured/src/pages/projects/list.tsx` | Projects list |
| `artifacts/profactured/src/pages/projects/detail.tsx` | Project detail + milestones |
| `artifacts/profactured/src/pages/quotes/print.tsx` | Client/internal PDF |
| `artifacts/profactured/src/pages/settings/index.tsx` | Company settings admin |
| `artifacts/profactured/src/components/layout/app-layout.tsx` | Sidebar with lang toggle + sign out |
| `artifacts/api-server/src/lib/quoteCalculator.ts` | Pricing formula |
