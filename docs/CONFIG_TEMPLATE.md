# Configuration Template

Use this template to configure local and production environments safely.

## 1. Local development

Create `.dev.vars` from `.dev.vars.example` and set a real value:

```bash
cp .dev.vars.example .dev.vars
```

Required keys:

- `PS_SHARED_SECRET`: shared passphrase used by the web UI and API auth (root credential).

Optional keys (see `src/config.ts` for the exact bounds):

| Key | Default | Purpose |
|---|---|---|
| `CORS_ORIGINS` | empty | Comma-separated browser origins allowed to call `/api/*`. Empty means no cross-origin access at all. |
| `MAX_UPLOAD_BYTES` | `104857600` | Hard ceiling for a single stored object. |
| `SESSION_TTL_DAYS` | `7` | Lifetime of `POST /api/login` session tokens. |
| `RETENTION_DAYS` | `30` | Days an expired entry is kept before the cron purges it (overridden by the `retention_days` setting). |

## 2. Wrangler configuration

Create the local `wrangler.toml` from the template:

```bash
cp wrangler.toml.example wrangler.toml
```

Main runtime config keys:

- `name`: worker name.
- `main`: entry file (`src/index.ts`).
- `d1_databases`: D1 binding (`DB`).
- `r2_buckets`: R2 binding (`BUCKET`).
- `assets`: static folder (`public`).
- `triggers.crons`: hourly housekeeping (`0 * * * *`). Exercise it locally with
  `npx wrangler dev --test-scheduled`, then `curl "http://localhost:8787/__scheduled?cron=0+*+*+*+*"`.
- `routes`: production custom domain(s).

`wrangler.toml` is local-only and ignored by git. Do not commit real production values.

## 3. Production secrets

Set secrets via Wrangler:

```bash
npx wrangler secret put PS_SHARED_SECRET
```

Then create the first admin account (the shared secret is the root credential):

```bash
curl -X POST https://files.example.com/api/users \
  -H "Authorization: $PS_SHARED_SECRET" \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"a-long-password","role":"admin"}'
```

## 4. Security checklist

- Never commit `.dev.vars`, `.env*`, private keys, or cert files.
- Rotate `PS_SHARED_SECRET` if leaked; disable or delete stale user accounts.
- Use different secrets for local/staging/production.
- Keep `CORS_ORIGINS` empty unless a browser app on another origin really needs API access.
- Serve the worker over HTTPS: HSTS is emitted for HTTPS requests, and credentials are sent in headers rather than cookies.

## 5. Docker local runtime

Container startup script `scripts/docker-entrypoint.sh` will:

- create `wrangler.toml` from `wrangler.toml.example` when missing
- initialize local D1 schema from `schema.sql`
- run `wrangler dev --local --persist-to /data`

Use a volume mount for persistence, for example: `-v $(pwd)/.docker-data:/data`.
