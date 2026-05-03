# ProFactured — Workspace

## Overview

Full-stack quotation management system for Saudi Arabia construction contractors. Replaces Excel-based workflows with a professional web app. Built as a pnpm workspace monorepo using TypeScript.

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
    src/routes/       — items.ts, packages.ts, quotes.ts, stats.ts, settings.ts, userProfile.ts
    src/middlewares/  — clerkProxyMiddleware.ts, requireAuth.ts
    src/lib/          — quoteCalculator.ts, coerce.ts
  profactured/        — React + Vite frontend
    src/pages/        — landing, dashboard, quotes/list|new|detail|print, packages, items, systems, settings, onboarding
    src/components/   — layout/app-layout.tsx + shadcn/ui components
    src/lib/          — format.ts (SAR currency), i18n.tsx (EN/AR context)
    public/           — logo.svg (branded orange P)
lib/
  db/                 — Drizzle schema (items, packages, quotes, settings, userProfiles)
  api-spec/           — openapi.yaml (source of truth)
  api-client-react/   — Orval-generated React Query hooks
  api-zod/            — Orval-generated Zod schemas
```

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
- `/dashboard`, `/quotes/*`, `/packages/*`, `/items`, `/systems`, `/settings` → Protected (auth + onboarding complete)

### PDF / Quote Print
- Client version: phase labels Surface Preparation / Waterproofing System / Finishing Works
- Internal version: full cost breakdown (material, labour, difficulty, profit)
- Company settings (logo, terms, payment schedule, Why Choose Us) fetched dynamically
- Quote validity period shown in T&C block

### Pricing Formula
- `cost × difficulty → × (1 + profit%) → × (1 − discount%) → + VAT 15%`
- `subtotal` = price after discount, before VAT
- Phase duration: MAX(duration) per phase, sum of phases

### Codegen
- Command: `pnpm --filter @workspace/api-spec run codegen`
- CRITICAL: After every codegen run, `lib/api-zod/src/index.ts` gets overwritten — must be fixed to `export * from "./generated/api";` only
- After codegen, run: `pnpm run typecheck:libs` to rebuild lib declarations

### DB Migrations
- Command: `pnpm --filter @workspace/db run push`
- Tables: items, packages, quotes, quote_items, company_settings, user_profiles

## Important Files

| File | Purpose |
|------|---------|
| `lib/api-spec/openapi.yaml` | API contract (source of truth) |
| `lib/api-zod/src/index.ts` | Must always be `export * from "./generated/api";` only |
| `lib/db/src/schema/*.ts` | Drizzle table schemas |
| `artifacts/api-server/src/app.ts` | Express app with Clerk middleware |
| `artifacts/api-server/src/routes/settings.ts` | Company settings route |
| `artifacts/api-server/src/routes/userProfile.ts` | User profile route (auth required) |
| `artifacts/profactured/src/App.tsx` | Clerk + routing setup |
| `artifacts/profactured/src/lib/format.ts` | SAR currency formatting |
| `artifacts/profactured/src/lib/i18n.tsx` | EN/AR language context |
| `artifacts/profactured/src/pages/onboarding/index.tsx` | 3-step onboarding wizard |
| `artifacts/profactured/src/pages/landing.tsx` | Public landing page |
| `artifacts/profactured/src/pages/quotes/print.tsx` | Client/internal PDF |
| `artifacts/profactured/src/pages/settings/index.tsx` | Company settings admin |
| `artifacts/profactured/src/components/layout/app-layout.tsx` | Sidebar with lang toggle + sign out |
| `artifacts/api-server/src/lib/quoteCalculator.ts` | Pricing formula |
