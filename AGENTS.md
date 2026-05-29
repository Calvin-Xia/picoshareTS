# PROJECT KNOWLEDGE BASE

**Updated:** 2026-05-29
**Branch:** main

## OVERVIEW

PicoShare TS — lightweight file sharing service on Cloudflare Workers + D1 + R2. Modular Hono-based architecture with embedded SPA frontend and guest upload page.

## STRUCTURE

```
picoshareTS/
├── src/
│   ├── index.ts           # App entry: Hono setup, middleware, route mounting
│   ├── types.ts           # Type definitions (Env, EntryRow, GuestLinkRow)
│   ├── utils.ts           # Utility functions (generateID, escapeHtml, etc.)
│   ├── schemas.ts         # Zod validation schemas for OpenAPI
│   ├── db/
│   │   ├── entries.ts     # Entry CRUD operations
│   │   ├── guest-links.ts # Guest link operations
│   │   ├── schema.ts      # Schema migrations (versioned)
│   │   ├── settings.ts    # Settings operations
│   │   └── users.ts       # User management + password hashing
│   ├── routes/
│   │   ├── entries.ts     # /api/entry, /api/entries endpoints
│   │   ├── guest-links.ts # /api/guest-links endpoints
│   │   ├── guest-upload.ts # /guest/:id upload flow
│   │   ├── settings.ts    # /api/settings endpoints
│   │   ├── system.ts      # /api/system-info endpoint
│   │   ├── users.ts       # /api/users endpoints
│   │   └── audit.ts       # /api/audit-log endpoint
│   ├── middleware/
│   │   ├── auth.ts        # Constant-time auth middleware
│   │   └── rate-limit.ts  # DB-based rate limiting
│   ├── templates/
│   │   ├── admin.ts       # Admin SPA HTML template
│   │   └── guest.ts       # Guest upload page template
│   └── i18n/
│       ├── admin.ts       # Admin UI translations (EN/ZH)
│       └── guest.ts       # Guest page translations
├── schema.sql             # D1 schema (entries, guest_links, settings, download_events)
├── wrangler.toml          # Worker config, D1/R2 bindings, production route
├── vitest.config.ts       # Test config
├── tests/
│   ├── helpers.test.ts    # Utility function tests
│   └── routes.test.ts     # Route integration tests
├── public/
│   └── favicon.svg
├── scripts/
│   └── docker-entrypoint.sh
└── docs/
    ├── CONFIG_TEMPLATE.md
    └── README.zh-CN.md
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| API routes | `src/routes/*.ts` | Hono route handlers |
| Auth logic | `src/middleware/auth.ts` | Constant-time comparison |
| DB operations | `src/db/*.ts` | Modular DB functions |
| Admin SPA | `src/templates/admin.ts` | Embedded HTML/CSS/JS |
| Guest page | `src/templates/guest.ts` | Light-themed upload page |
| I18N | `src/i18n/*.ts` | EN/ZH translations |
| Schema migration | `src/db/schema.ts` | Versioned migrations |
| Types | `src/types.ts` | Shared type definitions |
| Validation | `src/schemas.ts` | Zod schemas |

## ARCHITECTURE

**Hono framework**: Routes use `Hono<{ Bindings: Env }>` with typed context.

**Modular structure**: Each concern in separate file:
- `db/` — Database operations
- `routes/` — HTTP handlers
- `middleware/` — Auth, rate limiting
- `templates/` — HTML generation
- `i18n/` — Translations

**Schema migrations**: Versioned in `src/db/schema.ts` with `SCHEMA_VERSION` constant.

**OpenAPI**: Auto-generated docs at `/api/doc` (requires auth).

## CONVENTIONS

- TypeScript `strict: true`, ESNext target, `@cloudflare/workers-types`
- 2-space indent, consistent semicolons
- Naming: `camelCase` vars/fns, `UPPER_SNAKE_CASE` constants, `PascalCase` types
- Zod for input validation
- Hono middleware for cross-cutting concerns

## COMMANDS

```bash
npx wrangler dev                    # Local dev server (port 8787)
npx wrangler deploy                 # Deploy to Cloudflare
npx wrangler d1 execute picoshare_db --local --file=schema.sql  # Init local D1
npx tsc --noEmit                    # Type-check
npm test                            # Run Vitest (47 tests)
npm run test:watch                  # Watch mode
```

## SECURITY

- Constant-time password comparison (prevents timing attacks)
- Rate limiting on API and guest routes
- Input validation via Zod schemas
- Auth middleware on all `/api/*` routes
- OpenAPI docs behind auth

## NOTES

- 47 tests passing (12 helper + 35 route tests)
- Hono v4 with Zod OpenAPI integration
- Swagger UI at `/api/ui` (requires auth)
- Production route: `file.calvin-xia.cn/*` on zone `calvin-xia.cn`
