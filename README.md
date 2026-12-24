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

## Supabase database (optional)

When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured, the Worker
stores all gateway state in Supabase Postgres: `api_keys`, `settings`,
`request_logs`, `gateway_stats`, `daily_stats`, `client_stats`, and
`api_key_rate_windows`. Cloudflare D1 is then used only as a fallback when the
Supabase secrets are missing, so the Worker no longer depends on D1's daily
row-read quota in production.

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

Existing D1 data is not copied automatically. It can be exported with
`wrangler d1 export llm-gateway-db --remote --output backup.sql` and imported
into the matching Supabase tables if you want to backfill keys, settings, and
historical logs.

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
