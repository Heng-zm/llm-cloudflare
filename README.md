# llm-cloudflare

Cloudflare Worker LLM gateway with an OpenAI-compatible `/v1/chat/completions` API, an Anthropic-compatible `/v1/messages` API, per-key rate limits and token budgets, usage tracking, a web Chat Agent, and an admin dashboard.

## Live site

- Site & docs: https://llm-cloudflare-gateway.hengk7401.workers.dev/
- Docs: https://llm-cloudflare-gateway.hengk7401.workers.dev/docs

## Project layout

- `cloudflare-worker-source/` — Worker source and static pages:
  - `index.js` — Worker bundle (routing, auth, D1 persistence, API translation, page serving)
  - `landing.html`, `docs.html`, `chat.html`, `checkkey.html`, `dashboard.html` — public/admin pages
  - `wrangler.toml` — Worker, D1, Durable Object, and cron configuration
  - `migrations/` — D1 SQL migrations
  - `scripts/db-sync.mjs` — two-way D1 ↔ Supabase data migration helper
- `opencode.json` (root) — local client config with a live key; ignored by git.

## Local development

Requirements: Node.js 20+, a Cloudflare account, and Wrangler.

```bash
cd cloudflare-worker-source
npm install
npm run dev
```

Apply D1 migrations locally or remotely:

```bash
npm run db:migrate:local
npm run db:migrate:remote
```

## Database backends: D1 primary with Supabase failover

By default, Cloudflare D1 is the primary gateway database. When `SUPABASE_URL` and a
Supabase key (`SUPABASE_SERVICE_ROLE_KEY`, or `SUPABASE_KEY` as a fallback) are
configured, Supabase acts as a hot standby with the same tables: `api_keys`,
`settings`, `request_logs`, `gateway_stats`, `daily_stats`, `client_stats`, and
`api_key_rate_windows`.

In the default `auto` mode the Worker:

1. Reads and writes D1 normally and mirrors key/settings changes, last-used timestamps,
   and new request logs into Supabase (serialized to keep the standby current).
2. Detects D1 availability errors and D1's daily row read/write limit, switches the
   isolate to Supabase, and retries the failed request on Supabase when no D1 write succeeded.
3. Keeps serving from Supabase while D1 is unavailable.
4. After a retry delay, checks D1 again, drains any pending standby mirror writes,
   migrates all Supabase data back into D1 (settings, API keys, request logs, active
   rate windows, with stats rebuilt from logs), then switches back to D1 automatically.
   Quota-limit failover retries after the UTC midnight reset; other errors retry after
   `DB_FAILOVER_RETRY_MS`.

**Every backend switch migrates data automatically.** Before serving from Supabase on
failover the Worker drains pending mirrors and attempts a full D1 → Supabase migration
of settings, API keys, request logs, and active rate windows (if D1 is unreachable it
proceeds with the standby data and records the error). On recovery or any manual
`DB_BACKEND` change, the Worker detects the previous active backend from durable
markers stored in the databases (`__gateway_active_backend` in `settings`) and runs a
one-time full migration before using the new backend: D1 → Supabase when switching to
Supabase, Supabase → D1 when switching to D1/`auto`. Failed migrations are retried
after `SWITCH_MIGRATION_RETRY_MS` (60s) and reported in `/health` as
`switch_migration_error`. The standby mirror also catches up historical logs on its
first run. The sync CLI below remains available for manual/offline copies.

Failover state is per Worker isolate, so each isolate detects D1 outages independently
and automatically returns to D1 once its retry check succeeds.

### Backend selection

`DB_BACKEND` controls which database is active:

- `auto` (default) — D1 primary; automatically fails over to Supabase when it is
  configured and D1 is unavailable or quota limited, then recovers back to D1.
- `d1` — force D1 and disable automatic Supabase failover (even while Supabase
  secrets remain configured). Switching from Supabase to `d1` migrates Supabase data
  into D1 automatically.
- `supabase` — force Supabase as the active database; falls back to D1 with a warning
  in `/health` if secrets are missing. Switching to Supabase migrates D1 data into
  Supabase automatically.

Set it in the `[vars]` section of `wrangler.toml` (or as a Worker secret), for example:

```toml
[vars]
DB_BACKEND = "supabase"
```

Check the active backend at `GET /health` (`database.backend`, `primary_backend`,
`override`, `supabase_configured`, `failover_enabled`, `failover_active`,
`standby_mirror_enabled`, plus `failover_reason`, `failover_since`,
`failover_retry_at`, `last_recovery_at`, `last_switch_migration_at`,
`last_standby_sync_at`, and sync/migration errors when present), in the admin overview
API (`database`), or via the **Database** chip in the dashboard header. Supabase
requests time out after `SUPABASE_TIMEOUT_MS` (default `10000`, range 1000–30000).
Optional failover tuning: `DB_FAILOVER_RETRY_MS` (default `60000`),
`DB_STANDBY_SYNC_MS` (default `900000`), and `DB_RECOVERY_LOG_LIMIT` (default `0` =
migrate all logs; set a positive value to cap the number of logs migrated on a
switch/recovery).

### Supabase setup

1. Run `cloudflare-worker-source/supabase/schema.sql` in the Supabase SQL Editor
   (or apply it with `psql` through the Supabase pooler).
2. Add the Worker secrets:

```bash
cd cloudflare-worker-source
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

3. For local development, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
   to `.dev.vars` in `cloudflare-worker-source/`.

### Moving data between backends (D1 ↔ Supabase)

The Worker now migrates data automatically whenever the active backend switches (see
above), so a manual sync is optional. Still apply `migrations/` to the D1 target
(`npm run db:migrate:remote`) and/or `supabase/schema.sql` to the Supabase target before
switching, so the tables exist. The sync script below can be used for pre-seeding,
backups, or offline copies. Supabase credentials are read from `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_KEY`), or from `.dev.vars`.

```bash
cd cloudflare-worker-source

# D1 (remote by default) -> Supabase
npm run db:sync:d1-to-supabase -- --dry-run --with-logs
npm run db:sync:d1-to-supabase -- --with-logs

# Supabase -> D1 (remote by default)
npm run db:sync:supabase-to-d1 -- --dry-run --with-logs
npm run db:sync:supabase-to-d1 -- --with-logs
```

- `settings` and `api_keys` are always copied (upsert by primary key), so existing client keys keep working.
- `--with-logs` copies `request_logs` idempotently (duplicates ignored). Target insert triggers rebuild `gateway_stats`, `daily_stats`, and `client_stats`; do not also copy aggregate snapshots.
- `--with-stats` copies the aggregate tables as a snapshot instead (cannot be combined with `--with-logs`).
- `--logs-since <ISO>` and `--logs-limit <N>` limit historical log copying.
- `--local` and `--persist-to <dir>` target local Wrangler D1 state instead of the remote database.
- Ephemeral `api_key_rate_windows` rows are intentionally not copied.

After copying, you can keep `DB_BACKEND=auto` for D1-primary operation with automatic
failover, or explicitly force `DB_BACKEND=supabase` or `d1` for a manual cutover. Verify
`/health`, key auth, and `/admin/api/overview` after any change. Keep a backup of the old
database until the switch is confirmed.

## Deploy

```bash
cd cloudflare-worker-source
npx wrangler deploy
```

Set secrets with Wrangler rather than committing them, for example:

```bash
npx wrangler secret put PROVIDER_API_KEY
npx wrangler secret put TOKENROUTER_API_KEY
```

## Endpoints

- `POST /v1/chat/completions` — OpenAI-compatible chat completions (JSON or SSE)
- `POST /v1/messages` — Anthropic Messages-compatible endpoint (JSON or SSE)
- `POST /v1/messages/count_tokens` — input token estimate
- `GET /v1/models`, `GET /v1/models/user` — allowed model IDs
- `GET /v1/usage` — usage for the calling client key
- `POST /v1/tools/fetch` — page reader tool for Chat Agent
- `GET /health`, `GET /status` — health and status
- `/`, `/docs`, `/chat`, `/checkkey`, `/admin` — web UI

## Notes

- The gateway exposes OpenAI Chat Completions and Anthropic Messages only. It does not implement the Gemini native API (`/v1beta`), `/v1/responses`, or other provider-native routes.
- Client API keys (`sk-ozollm-...`) are issued from the admin dashboard. New keys use a short Base58 format (`sk-ozollm-` plus 24 characters, 34 characters total); existing `sk-ozo-` and `sk-gw-` keys remain valid. Do not commit real keys; use environment variables or local ignored files.
