# PicoShare TS

A lightweight file sharing service built on Cloudflare Workers + D1 + R2.

中文文档: [点我查看](docs/README.zh-CN.md)

## Features

**Sharing**
- Short links (`/-<id>`) and pretty links (`/-<id>/<filename>`) for every upload
- Drag-and-drop, multi-file, and paste-text uploads
- File list with search, status filter (active / expired), pagination, bulk delete, metadata edit
- Image/PDF hover preview, full download history per file with unique-IP view
- Guest links: unauthenticated upload page with per-link size, lifetime and upload-count caps

**Administration**
- Passphrase (shared secret) sign-in, plus username/password accounts with opaque bearer sessions
- Roles (admin/user), account disable, password reset, last-admin protection
- Audit log of every administrative action, with filters and pagination
- Settings for default expiration and expired-file retention
- System information: storage used, entry/guest-link/session counts, downloads, schema version
- CN/EN language switch, WCAG-minded markup (skip link, focus states, aria labels, reduced motion)

**Operations**
- Hourly cron: purges expired entries, dead sessions, old audit rows, orphaned download events
- Range requests and conditional GET (304) for large files
- Rate limiting on the API, guest uploads and login attempts
- OpenAPI 3.1 document with Swagger UI (behind auth)
- Constant-time credential comparison, CSP with per-request nonce, safe-inline file policy

## Tech Stack

- Cloudflare Workers + Hono v4
- D1 (metadata, sessions, audit, download events)
- R2 (file objects)
- TypeScript (strict) + Vitest (166 tests)
- Zod (input validation)

## Security model

| Concern | Approach |
|---|---|
| Admin API auth | `Authorization: <secret>`, `Authorization: Bearer <secret>` or `X-API-Key: <secret>`, constant-time compare; session tokens from `POST /api/login` are accepted the same way |
| Session tokens | 32 random bytes, only their SHA-256 is stored; revocable server-side and on password change/disable |
| Stored file XSS | Only passive media (images except SVG, audio, video, PDF, plain text) may be served `inline`; anything else is forced to `attachment`, and every file response carries `X-Content-Type-Options: nosniff` plus `Content-Security-Policy: default-src 'none'; sandbox` |
| Content-Type injection | Client MIME types are validated against a strict media-type grammar, so CR/LF cannot reach a response header |
| Generated pages | `script-src` is restricted to a per-request nonce; `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`; no third-party CDN or font requests |
| CORS | Closed by default; extra browser origins must be listed in `CORS_ORIGINS` |
| Abuse | Fixed-window rate limits per IP for `/api/*` (100/min), `/guest/*` (30/min) and `/api/login` (10/min) |
| Uploads | Body size is rejected from `Content-Length` before parsing; per-file and per-request limits are enforced before anything is stored |
| Guest limits | Upload slots are claimed with a single conditional `UPDATE`, so concurrent guests cannot exceed `max_file_uploads` |

## Architecture

```
src/
├── index.ts                    # App entry: middleware, route mounting, file serving, cron
├── config.ts                   # Tunables (limits, defaults, env parsing)
├── types.ts                    # Env, row types, principal
├── utils.ts                    # IDs, tokens, hashing, content-type safety, ranges
├── schemas.ts                  # Zod schemas + error formatting
├── db/
│   ├── schema.ts               # Versioned migrations + self-healing bootstrap
│   ├── entries.ts              # Entry CRUD, listing, cleanup, download events
│   ├── guest-links.ts          # Guest link CRUD + atomic upload-slot claim
│   ├── sessions.ts             # Bearer session storage
│   ├── users.ts                # Users + PBKDF2 hashing/verification
│   ├── audit.ts                # Audit trail writes, queries, pruning
│   └── settings.ts             # Settings read/write
├── routes/
│   ├── auth.ts                 # POST /api/login, /logout, GET /me
│   ├── entries.ts              # /api/entry, /api/entries
│   ├── guest-links.ts          # /api/guest-links
│   ├── guest-upload.ts         # /guest/:id upload flow
│   ├── settings.ts             # /api/settings
│   ├── system.ts               # /api/system-info
│   ├── users.ts                # /api/users
│   └── audit.ts                # /api/audit-log
├── middleware/
│   ├── auth.ts                 # Shared secret + session auth, role gate
│   ├── rate-limit.ts           # D1 fixed-window limiter with self-pruning
│   └── security-headers.ts     # CSP nonce + hardening headers
├── templates/
│   ├── admin.ts                # Admin SPA (HTML/CSS/JS, dictionary from src/i18n)
│   └── guest.ts                # Guest upload page
└── i18n/
    ├── admin.ts                # Admin dictionary (single source of truth)
    └── guest.ts                # Guest page dictionary

tests/
├── routes.test.ts              # HTTP surface: auth, CRUD, validation, rate limits, headers
├── files.test.ts               # Download/preview headers, ranges, expiration, guest uploads
├── maintenance.test.ts         # Cleanup, retention, cron housekeeping
├── templates.test.ts           # Template escaping, nonces, i18n parity
├── schema.test.ts              # schema.sql <-> ensureSchema parity
├── helpers.test.ts             # Utility function behaviour
└── support/mock-env.ts         # SQL-aware D1 + in-memory R2 test doubles
```

## Quick Start

Requires Node.js 22 or newer (the `wrangler` CLI refuses to run on older releases).

```bash
npm install
cp .dev.vars.example .dev.vars          # then edit PS_SHARED_SECRET
cp wrangler.toml.example wrangler.toml  # then set your D1 database_id / R2 bucket
npm run db:init                         # optional: the worker self-migrates on first request
npm run dev                             # http://localhost:8787
```

Sign in with the value of `PS_SHARED_SECRET`.

## Docker (local runtime)

Runs the worker with local D1/R2 inside the container; state persists under `/data`.

```bash
docker build -t picoshare-ts:local .
docker run --rm -it \
  -p 8787:8787 \
  -v $(pwd)/.docker-data:/data \
  -e PS_SHARED_SECRET=change-me \
  picoshare-ts:local
```

Or `docker compose up -d` (see `docker-compose.yml`).

## API

Authenticate with the shared secret, or with a session token:

```bash
# Shared secret (root credential)
curl -H "Authorization: $PS_SHARED_SECRET" https://your-host/api/entries

# Create the first user with the shared secret, then sign in as that user
curl -X POST https://your-host/api/users \
  -H "Authorization: $PS_SHARED_SECRET" -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"a-long-password","role":"admin"}'

TOKEN=$(curl -s -X POST https://your-host/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"a-long-password"}' | jq -r .token)

curl -H "Authorization: Bearer $TOKEN" https://your-host/api/entries
```

Selected endpoints:

| Method | Path | Notes |
|---|---|---|
| `POST` | `/api/entry` | multipart: `file` and/or `pastedText`, plus `note`, `expirationDays` |
| `GET` | `/api/entries` | `?search=&status=all\|active\|expired&limit=&offset=` → `{items,total,limit,offset}` |
| `PUT` | `/api/entry/:id` | `filename`, `note`, `expirationDays` (`0` clears), `deleteAfterExpiration` |
| `DELETE` | `/api/entry/:id` | delete one entry |
| `DELETE` | `/api/entries` | JSON `{"ids":[...]}` batch delete |
| `GET` | `/api/entry/:id/downloads` | `?uniqueIps=1` |
| `GET`/`POST`/`PUT`/`DELETE` | `/api/guest-links[/:id]` | list (with `entry_count`), create, update, delete |
| `POST` | `/api/login`, `/api/logout` | session exchange and revocation |
| `GET` | `/api/me` | current principal |
| `GET`/`POST`/`PATCH`/`DELETE` | `/api/users[/:id]` | admin only |
| `GET` | `/api/audit-log`, `/api/audit-log/actions` | admin only; filter by `action` or `userId` |
| `GET`/`PUT` | `/api/settings` | `storeForever`, `defaultDays`, `retentionDays` |
| `GET` | `/api/system-info` | usage + version metadata |
| `GET` | `/api/doc`, `/api/ui` | OpenAPI JSON and Swagger UI (auth required) |

Public routes: `GET /-<id>` (download), `GET /-<id>/<filename>`, `GET /_preview/<id>` (images/PDF only), `GET|POST /guest/<link-id>`.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PS_SHARED_SECRET` | — | Required root credential (set with `wrangler secret put`) |
| `CORS_ORIGINS` | empty | Comma-separated extra browser origins allowed on `/api/*` |
| `MAX_UPLOAD_BYTES` | `104857600` (100 MiB) | Hard ceiling for a single stored object |
| `SESSION_TTL_DAYS` | `7` | Lifetime of `/api/login` tokens |
| `RETENTION_DAYS` | `30` | How long an expired entry is kept before the cron purges it |

Settings in the database (editable under **Settings**): `storeForever`, `defaultDays`, `retentionDays`.

## Expiration and retention

- `expiration_time` — after this moment the share link answers `410 Gone`.
- `delete_after_expiration` — when set, the object and its rows are removed at expiry. Uploads that carry an expiration set this by default; the edit view can clear it to keep the metadata and history.
- The hourly cron purges flagged entries, then anything expired for longer than `retentionDays`, and trims sessions, audit rows (90 days / 20000 rows) and orphaned download events.
- Downloads return `ETag`s and support `Range`, so large files resume and repeat views answer `304`.

## Commands

```bash
npm run dev         # wrangler dev (http://localhost:8787)
npm run deploy      # wrangler deploy
npm run typecheck   # tsc --noEmit (src + tests)
npm test            # vitest run
npm run check       # typecheck + tests
npm run db:init     # apply schema.sql to the local D1 database
```

End-to-end check against a running local worker (101 assertions covering routing, auth,
file headers, ranges, the guest flow, sessions, audit and rate limits):

```bash
npx wrangler dev --local --port 8799 --test-scheduled &
BASE=http://127.0.0.1:8799 bash scripts/e2e-check.sh
```

## Deployment notes

- `wrangler.toml` holds real D1/R2 ids and is git-ignored; only `wrangler.toml.example` is committed.
- The worker needs a D1 database and an R2 bucket; the first request creates the schema when the database is empty.
- Cron trigger `0 * * * *` runs the housekeeping pass (see `runMaintenance` in `src/index.ts`).

## Screenshots

### Login

![Login](https://img.justnow.uk/2026/02/e857390cab29d164ae7edaf5e9c9ccf3.png)

### Upload (ZH)

![Upload ZH](https://img.justnow.uk/2026/02/b3eeb4373217e13fc103c0c2f8f9d4e2.png)

### Files (ZH)

![Files ZH](https://img.justnow.uk/2026/02/82fb2b4a3384deff5f22fe0c41f99ae4.png)

### Upload (EN)

![Upload EN](https://img.justnow.uk/2026/02/f2a999679000e3a6ef1fdb55f4c539e5.png)

### File Information (EN)

![File Information EN](https://img.justnow.uk/2026/02/baa9bfe8fefeef92611b730a4d1ab37d.png)

## Notes

- Run commands from the project root (the worker app root).
- Static assets are served from `public/` (see the `assets` key in `wrangler.toml`).
- Production route: `file.calvin-xia.cn/*` on zone `calvin-xia.cn`.
- `MAX_UPLOAD_BYTES` is bounded by the Workers request body limit of your plan; larger files would need presigned R2 uploads, which this project does not implement.
