# ProFactured — Workspace

## Overview

Full-stack quotation management system for a construction contractor company. Replaces Excel-based workflows with a professional web app. Built as a pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (`artifacts/profactured`, port from `$PORT`, base path `/`)
- **Backend**: Express 5 (`artifacts/api-server`, port 8080, base path `/api`)
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API contract**: OpenAPI 3.0 spec at `lib/api-spec/openapi.yaml`
- **API codegen**: Orval → React Query hooks (`lib/api-client-react`) + Zod schemas (`lib/api-zod`)
- **Build**: esbuild (CJS bundle for API server)

## Project Structure

```
artifacts/
  api-server/         — Express 5 backend
    src/routes/       — items.ts, packages.ts, quotes.ts, stats.ts
    src/lib/          — quoteCalculator.ts, coerce.ts (type coercion helpers)
  profactured/        — React + Vite frontend
    src/pages/        — dashboard, quotes/list|new|detail, packages/list|detail, items/list
    src/components/   — layout/app-layout.tsx + shadcn/ui components
    src/lib/          — format.ts (formatCurrency, formatDate)
lib/
  api-spec/           — OpenAPI spec (openapi.yaml)
  api-zod/            — Generated Zod schemas (export from ./generated/api only)
  api-client-react/   — Generated React Query hooks
  db/                 — Drizzle schema + migrations
```

## Database Schema

Tables: `items`, `packages`, `package_items`, `quotes`, `quote_items`

Seeded with:
- 17 catalogue items across 5 categories (Waterproofing, Roofing, Tiling, Plumbing, General)
- 3 packages: PK-BATH-FULL, PK-ROOF-PVC, PK-KITCH-WP
- 3 sample quotes: QUO-0001 (accepted), QUO-0002 (sent), QUO-0003 (draft)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Important Notes

- PostgreSQL returns numeric columns as strings and dates as Date objects. The `coerce.ts` helpers (`serializeItem`, `serializeQuote`, `serializePackage`, `serializeQuoteDetail`) must be applied before Zod validation in all route handlers.
- After every codegen run, `lib/api-zod/src/index.ts` gets overwritten — must be manually fixed to `export * from "./generated/api";` only (no `./generated/types` export).
- VAT is 15%, calculated server-side. Difficulty factor and discount are applied before VAT.
- Quote items are auto-expanded from the package when a quote is created with a packageId.

## Theme

Orange primary (#ff7a00), dark navy sidebar (hsl 222 47% 11%), tight radius (0.3rem), Inter font.

## Routes (Frontend)

- `/` — Dashboard (command center with stats + recent quotes)
- `/quotes` — Quotes list
- `/quotes/new` — New quote builder with real-time cost calculation
- `/quotes/:id` — Quote detail (add/remove items, status change, duplicate, delete)
- `/packages` — Packages admin (CRUD)
- `/packages/:id` — Package detail (manage package items)
- `/items` — Catalogue items admin (CRUD, grouped by category)
