# PROJECT KNOWLEDGE BASE

**Updated:** 2026-09-15
**Branch:** main

## OVERVIEW

PicoShare TS — lightweight file sharing service on Cloudflare Workers + D1 + R2. Modular Hono-based architecture with an embedded admin SPA, a guest upload page, and an hourly cron housekeeping pass.

## STRUCTURE

```
picoshareTS/
├── src/
│   ├── index.ts           # App entry: middleware, mounting, file serving, scheduled()
│   ├── config.ts          # Limits/defaults + env parsing (maxUploadBytes, allowedOrigins, ...)
│   ├── types.ts           # Env, EntryRow, GuestLinkRow, UserRow, SessionRow, Principal
│   ├── utils.ts           # IDs/tokens/hashing, content-type + filename safety, ranges
│   ├── schemas.ts         # Zod schemas + zodErrorMessage()
│   ├── db/
│   │   ├── schema.ts      # SCHEMA_TABLES/SCHEMA_MIGRATIONS, ensureSchemaOnce, SCHEMA_VERSION=7
│   │   ├── entries.ts     # CRUD, listEntries, cleanup/purge, download events
│   │   ├── guest-links.ts # CRUD + reserveUploadSlots/releaseUploadSlots
│   │   ├── sessions.ts    # Bearer sessions (SHA-256 of token only)
│   │   ├── users.ts       # Users, PBKDF2 hash/verify, authenticate()
│   │   ├── audit.ts       # writeAudit, listAuditLogs, pruneAuditLogs
│   │   └── settings.ts    # storeForever/defaultDays/retentionDays
│   ├── routes/
│   │   ├── auth.ts        # loginRoutes (POST /login) + sessionRoutes (/logout, /me)
│   │   ├── entries.ts     # /api/entry(s) incl. batch delete
│   │   ├── guest-links.ts # /api/guest-links
│   │   ├── guest-upload.ts# /guest/:id page + upload
│   │   ├── settings.ts    # /api/settings
│   │   ├── system.ts      # /api/system-info
│   │   ├── users.ts       # /api/users (admin only)
│   │   └── audit.ts       # /api/audit-log
│   ├── middleware/
│   │   ├── auth.ts        # authMiddleware(secret), requireAdmin(), getPrincipal()
│   │   ├── rate-limit.ts  # rateLimit({windowMs, limit, scope})
│   │   └── security-headers.ts # securityHeaders() -> nonce in c.get("cspNonce")
│   └── templates/
│       ├── theme.ts       # design tokens + shared primitives (single source of CSS truth)
│       ├── admin.ts       # htmlPage(nonce) — admin SPA
│       └── guest.ts       # guestUploadPage(link, {lang, nonce, message, result})
│   └── i18n/
│       ├── admin.ts       # ADMIN_I18N (single source of truth, serialised into the SPA)
│       └── guest.ts       # GUEST_I18N + guestText()
├── schema.sql             # Canonical D1 schema (kept in sync — see tests/schema.test.ts)
├── wrangler.toml          # Worker config, D1/R2 bindings, routes, cron trigger
├── tests/
│   ├── routes.test.ts     # auth, CRUD, validation, rate limits, security headers
│   ├── files.test.ts      # download/preview headers, ranges, expiration, guest uploads
│   ├── maintenance.test.ts# cleanup, retention, runMaintenance
│   ├── templates.test.ts  # escaping, nonce binding, i18n parity/coverage
│   ├── schema.test.ts     # schema.sql <-> SCHEMA_TABLES/MIGRATIONS parity
│   ├── helpers.test.ts    # util behaviour
│   └── support/mock-env.ts# createMockEnv (SQL-aware D1) + createMockBucket (in-memory R2)
├── public/favicon.svg
├── scripts/docker-entrypoint.sh
└── docs/{CONFIG_TEMPLATE.md,README.zh-CN.md}
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| API routes | `src/routes/*.ts` | `Hono<AppBindings>`; `AppBindings` adds `principal` + `cspNonce` variables |
| Auth / roles | `src/middleware/auth.ts` | shared secret, `Bearer`/`X-API-Key`, session tokens, `requireAdmin()` |
| File serving | `src/index.ts` → `serveFile()` | inline allowlist, nosniff, sandbox CSP, Range, 304, 410 |
| Rate limiting | `src/middleware/rate-limit.ts` | one row per (scope, IP); window resets in place |
| Schema/migrations | `src/db/schema.ts` + `schema.sql` | both must agree; parity test enforces it |
| Cron housekeeping | `src/index.ts` → `runMaintenance()` | wired through `scheduled` on the default export |
| Admin SPA | `src/templates/admin.ts` | view factory functions; dictionary injected from `src/i18n/admin.ts` |
| Guest page | `src/templates/guest.ts` | escape everything; the script tag needs the nonce |
| Design tokens / CSS | `src/templates/theme.ts` | `baseCss()` is inlined by **both** pages; page-specific layout lives in each template |
| Limits/defaults | `src/config.ts` | DEFAULTS + LIMITS |
| Test doubles | `tests/support/mock-env.ts` | assert on SQL via `env.statementsMatching()` |

## ARCHITECTURE

- **Hono v4** with `OpenAPIHono<AppBindings>`; `app.doc()`/`swaggerUI()` serve docs behind auth.
- **Middleware order matters**: `/api/login` is mounted *before* the auth middleware (it is the credential exchange); unknown `/api/*` paths answer JSON 404 instead of the SPA.
- **Fallback routing**: a single `app.on(["GET","HEAD"], "*")` dispatches share links (`/-<id>`, `/-<id>/<filename>`) and otherwise renders the SPA. Do not add greedy `/:id` patterns — they shadow `/api/*` and `/guest/*`.
- **Self-migrating schema**: `ensureSchemaOnce` runs `SCHEMA_TABLES` plus pending `SCHEMA_MIGRATIONS`; `ALTER TABLE` failures are tolerated only for duplicate columns.
- **Auditing**: mutations call `writeAudit()`; audit failures are logged, never fatal.
- **Retention**: `expiration_time` hides a file (410), `delete_after_expiration` purges it, `retentionDays` bounds everything else.

## CONVENTIONS

- TypeScript `strict` + `noUnusedLocals`/`noUnusedParameters`; `tsconfig.json` includes `src` **and** `tests`.
- 2-space indent, double quotes, semicolons. `camelCase` vars/fns, `UPPER_SNAKE_CASE` constants, `PascalCase` types.
- Zod for all request bodies/params; return `zodErrorMessage(parsed.error)` on failure.
- Every schema change needs a matching edit to **both** `src/db/schema.ts` (`SCHEMA_TABLES`/new migration, bump `SCHEMA_VERSION`) and `schema.sql`.
- New UI strings go into `src/i18n/admin.ts` or `src/i18n/guest.ts` for **both** languages; the parity tests fail otherwise.
- HTML must escape every user-derived value with `escapeHtml()`, and inline scripts must carry the request nonce.
- **Never put a backtick inside the embedded `<style>`/`<script>` of a template.** Those blocks are TypeScript template literals, so one backtick (usually in a JS-style comment) truncates the literal and `tsc` reports a confusing syntax error far from the cause. Run `npm run typecheck` after every template edit.
- Restyling: add tokens/primitives to `src/templates/theme.ts` rather than page CSS, so the admin SPA and guest page cannot drift apart.

## DESIGN SYSTEM

- **No design system dependency is possible**: the CSP allows only same-origin assets (`style-src 'self' 'unsafe-inline'`, `font-src 'self' data:`), so both pages use native CSS with custom properties from `theme.ts`. Never link a webfont or CDN.
- **Theme**: light + dark. Dark is the default when `prefers-color-scheme: dark`; `data-theme="light|dark"` on `<html>` pins an explicit choice, written to `localStorage.ps_theme` by the SPA's theme toggle and read pre-paint by `THEME_BOOTSTRAP_JS` (also honoured by the guest page). Dark tokens are emitted twice — once under the media query, once under the attribute — so keep both in sync.
- **One accent** (`--accent`, teal) across both pages; status colours are separate tokens. Use `--on-accent` for text on an accent fill.
- **Shape lock**: `--radius-control` (buttons/inputs), `--radius-surface` (cards/tables/modals), `--radius-pill` (badges/nav). Do not hard-code radii.
- **Layering**: use the `--z-*` scale; do not invent z-index values.
- The SPA's active nav item is marked with `aria-current="page"`, which also drives its styling — keep that attribute rather than adding an `is-active` class.
- List tables use `formatDateCompact` (no seconds/offset) with the precise value in the cell `title`; `formatDate`/`formatDateTime` remain for the audit and download views.
- Never serve a user upload `inline` unless `isSafeInlineType()` says so.

## COMMANDS

```bash
npm run dev         # wrangler dev (http://localhost:8787)
npm run deploy      # wrangler deploy
npm run typecheck   # tsc --noEmit (src + tests)
npm test            # vitest run (166 tests)
npm run check       # typecheck + tests
npm run db:init     # apply schema.sql to local D1
npx wrangler dev --test-scheduled   # exercise the cron handler locally
BASE=http://127.0.0.1:8799 bash scripts/e2e-check.sh   # 103-assertion smoke test
```

## SECURITY

- Constant-time comparison for the shared secret and password hashes (PBKDF2-SHA256, 100k iterations, auto-upgrades legacy SHA-256 hashes).
- Session tokens are 32 random bytes; only their SHA-256 is stored; revoked on password reset/disable.
- Uploads: size checked from `Content-Length` before parsing, then per-file/per-request limits enforced before storage; filenames stripped of paths/control characters; MIME types validated against a media-type grammar.
- Active content (HTML/SVG/XML/JS) is always served as `attachment`, with `nosniff` and `default-src 'none'; sandbox` on every file response.
- Generated pages: CSP with per-request nonce, `frame-ancestors 'none'`, no third-party assets. CORS is closed unless `CORS_ORIGINS` lists an origin. The redesign holds this line deliberately: icons are inline SVG built from primitives, fonts are the system stack, and there is no CSS/JS dependency.
- Admin-only endpoints (`/api/users`, `/api/settings`) reject non-admin session tokens; the last active admin cannot be demoted, disabled, or deleted.

## NOTES

- 166 tests across 6 files (`npm test`); CI runs `npm run check` plus a `wrangler deploy --dry-run` bundle check (the job copies `wrangler.toml.example` to `wrangler.toml` first because the real file is git-ignored).
- The toolchain needs Node >= 22 (`wrangler` 4.x refuses older runtimes); CI and the Docker base image are pinned to 22.
- Admin uploads are limited to 100 MiB by default (`MAX_UPLOAD_BYTES`); larger files would need presigned R2 uploads.
- `GET /api/entries` returns `{items,total,limit,offset}` (not a bare array) and supports `search`/`status`.
- The UI ships light **and** dark themes (system-preferring, with a manual toggle persisted in `localStorage.ps_theme`); contrast was verified programmatically against WCAG AA in both themes across every view.
- The admin SPA stores the shared secret in `localStorage`; the CSP and inline-safety rules above exist to keep that secret from being exfiltratable via an uploaded file.
- Local runtime state lives in `.wrangler/` and `.docker-data/` (both git-ignored).
