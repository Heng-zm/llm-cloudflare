#!/usr/bin/env node
/**
 * Copy gateway data between Cloudflare D1 and Supabase in either direction.
 *
 *   node scripts/db-sync.mjs d1-to-supabase [options]
 *   node scripts/db-sync.mjs supabase-to-d1 [options]
 *
 * Core state (settings, api_keys) is always copied. Pass --with-logs to copy
 * request_logs; target insert triggers rebuild gateway_stats/daily_stats/client_stats.
 * Pass --with-stats (without --with-logs) to copy the aggregate tables as a snapshot.
 *
 * Supabase credentials come from SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 * (or SUPABASE_KEY), or from cloudflare-worker-source/.dev.vars.
 * D1 defaults to the remote database; pass --local for local Wrangler state.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const WORKER_DIR = join(SCRIPT_DIR, "..");
const DB_NAME = "llm-gateway-db";
const PAGE_SIZE = 1000;
const SUPABASE_BATCH = 500;
const D1_BATCH = 200;
const SUPABASE_TIMEOUT_MS = 60000;

const CORE_TABLES = [
  {
    name: "settings",
    columns: ["key", "value", "updated_at"],
    conflict: ["key"],
    order: "key.asc"
  },
  {
    name: "api_keys",
    columns: [
      "id", "name", "key_hash", "key_prefix", "created_at", "last_used_at",
      "revoked_at", "rate_limit_rpm", "monthly_token_budget", "tokens_used_month",
      "usage_period", "key_secret"
    ],
    conflict: ["id"],
    order: "id.asc"
  }
];

const LOG_TABLE = {
  name: "request_logs",
  columns: [
    "id", "api_key_id", "model", "method", "path", "status", "duration_ms",
    "prompt_tokens", "completion_tokens", "total_tokens", "ip", "created_at",
    "error_message", "error_code", "error_type", "client_name", "user_agent"
  ],
  conflict: ["id"],
  order: "created_at.asc,id.asc"
};

const STAT_TABLES = [
  {
    name: "gateway_stats",
    columns: ["id", "requests", "errors", "tokens", "prompt_tokens", "completion_tokens", "total_duration_ms"],
    conflict: ["id"],
    order: "id.asc"
  },
  {
    name: "daily_stats",
    columns: ["day", "requests", "tokens"],
    conflict: ["day"],
    order: "day.asc"
  },
  {
    name: "client_stats",
    columns: ["api_key_id", "client_name", "requests", "last_seen"],
    conflict: ["api_key_id", "client_name"],
    order: "api_key_id.asc,client_name.asc"
  }
];

const TABLE_BY_NAME = Object.fromEntries(
  [...CORE_TABLES, LOG_TABLE, ...STAT_TABLES].map((table) => [table.name, table])
);

function printHelp() {
  console.log(`Usage:
  node scripts/db-sync.mjs d1-to-supabase [options]
  node scripts/db-sync.mjs supabase-to-d1 [options]

Copies settings and api_keys, plus optional logs/stats, between Cloudflare D1
and the Supabase tables created by supabase/schema.sql.

Options:
  --local                 Use local Wrangler D1 instead of the remote database.
  --persist-to <dir>      Persist local Wrangler state in <dir> (with --local).
  --with-logs             Copy request_logs. Target triggers update stats tables.
  --logs-since <ISO>      Only copy request_logs with created_at >= ISO time.
  --logs-limit <N>        Copy at most N request_logs.
  --with-stats            Copy gateway_stats/daily_stats/client_stats snapshots.
                          Cannot be combined with --with-logs.
  --dry-run               Read source and print row counts without writing.
  --supabase-url <url>    Override SUPABASE_URL.
  --supabase-key <key>    Override SUPABASE_SERVICE_ROLE_KEY / SUPABASE_KEY.
  -h, --help              Show this help.

Environment:
  SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_KEY).
  Missing variables are read from cloudflare-worker-source/.dev.vars.`);
}

function parseArgs(argv) {
  const opts = {
    local: false,
    persistTo: null,
    withLogs: false,
    withStats: false,
    logsSince: null,
    logsLimit: null,
    dryRun: false,
    supabaseUrl: null,
    supabaseKey: null
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    let flag = arg;
    let inlineValue = null;
    const eq = arg.indexOf("=");
    if (arg.startsWith("--") && eq > 2) {
      flag = arg.slice(0, eq);
      inlineValue = arg.slice(eq + 1);
    }
    const takeValue = () => {
      if (inlineValue !== null) return inlineValue;
      const next = argv[++i];
      if (next === void 0 || next.startsWith("--")) throw new Error(`Missing value for ${flag}`);
      return next;
    };
    if (flag === "--local") opts.local = true;
    else if (flag === "--with-logs") opts.withLogs = true;
    else if (flag === "--with-stats") opts.withStats = true;
    else if (flag === "--dry-run") opts.dryRun = true;
    else if (flag === "--persist-to") opts.persistTo = takeValue();
    else if (flag === "--logs-since") opts.logsSince = takeValue();
    else if (flag === "--logs-limit") {
      const n = Number(takeValue());
      if (!Number.isFinite(n) || n <= 0) throw new Error("--logs-limit must be a positive number");
      opts.logsLimit = Math.trunc(n);
    } else if (flag === "--supabase-url") opts.supabaseUrl = takeValue();
    else if (flag === "--supabase-key") opts.supabaseKey = takeValue();
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (opts.withLogs && opts.withStats) {
    throw new Error("Use --with-logs (triggers rebuild stats) or --with-stats (copy snapshot), not both.");
  }
  if (opts.logsSince && Number.isNaN(Date.parse(opts.logsSince))) {
    throw new Error("--logs-since must be an ISO-8601 timestamp");
  }
  return opts;
}

function loadDevVars() {
  const file = join(WORKER_DIR, ".dev.vars");
  if (!existsSync(file)) return {};
  const out = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

function resolveSupabaseConfig(opts) {
  const devVars = loadDevVars();
  const url = String(
    opts.supabaseUrl || process.env.SUPABASE_URL || devVars.SUPABASE_URL || ""
  ).trim().replace(/\/+$/, "");
  const serviceKey = String(
    opts.supabaseKey || process.env.SUPABASE_SERVICE_ROLE_KEY || devVars.SUPABASE_SERVICE_ROLE_KEY || ""
  ).trim();
  const fallbackKey = String(process.env.SUPABASE_KEY || devVars.SUPABASE_KEY || "").trim();
  const key = serviceKey || fallbackKey;
  if (!url || !key) {
    throw new Error(
      "Supabase credentials are required. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY " +
      "(or SUPABASE_KEY), add them to cloudflare-worker-source/.dev.vars, or pass --supabase-url/--supabase-key."
    );
  }
  return { url, key };
}

async function supabaseFetch(cfg, path, init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(cfg.url + path, {
      ...init,
      signal: controller.signal,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        ...(init.headers || {})
      }
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error(`Supabase request timed out after ${SUPABASE_TIMEOUT_MS}ms`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text().catch(() => "");
  if (!res.ok) {
    const endpoint = path.split("?")[0];
    throw new Error(
      `Supabase ${init.method || "GET"} ${endpoint} failed (${res.status}): ${text.slice(0, 400)}`
    );
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function supabaseSelectAll(cfg, table, { since, limit } = {}) {
  const rows = [];
  let offset = 0;
  while (true) {
    if (limit && rows.length >= limit) break;
    const want = limit ? Math.min(PAGE_SIZE, limit - rows.length) : PAGE_SIZE;
    const params = new URLSearchParams();
    params.set("select", table.columns.join(","));
    params.set("order", table.order);
    params.set("limit", String(want));
    params.set("offset", String(offset));
    if (since) params.set("created_at", `gte.${since}`);
    const page = await supabaseFetch(
      cfg,
      `/rest/v1/${encodeURIComponent(table.name)}?${params.toString()}`,
      { method: "GET" }
    );
    if (!Array.isArray(page) || page.length === 0) break;
    rows.push(...page);
    if (page.length < want) break;
    offset += page.length;
  }
  return rows;
}

async function supabaseUpsert(cfg, table, rows, { ignoreDuplicates = false } = {}) {
  if (!rows.length) return;
  const conflict = table.conflict.map(encodeURIComponent).join(",");
  const prefer = (ignoreDuplicates ? "resolution=ignore-duplicates" : "resolution=merge-duplicates") + ",return=minimal";
  for (let i = 0; i < rows.length; i += SUPABASE_BATCH) {
    const chunk = rows.slice(i, i + SUPABASE_BATCH);
    await supabaseFetch(
      cfg,
      `/rest/v1/${encodeURIComponent(table.name)}?on_conflict=${conflict}`,
      {
        method: "POST",
        headers: { Prefer: prefer },
        body: JSON.stringify(chunk)
      }
    );
  }
}

function wranglerJsPath() {
  const bin = join(WORKER_DIR, "node_modules", "wrangler", "bin", "wrangler.js");
  if (!existsSync(bin)) {
    throw new Error("Wrangler is not installed. Run `npm install` in cloudflare-worker-source first.");
  }
  return bin;
}

function runWrangler(args) {
  const res = spawnSync(process.execPath, [wranglerJsPath(), ...args], {
    cwd: WORKER_DIR,
    encoding: "utf8",
    maxBuffer: 512 * 1024 * 1024,
    env: {
      ...process.env,
      WRANGLER_HIDE_BANNER: "true",
      NO_COLOR: "1"
    }
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || "").trim().slice(0, 800);
    throw new Error(`wrangler ${args.slice(0, 3).join(" ")} failed (exit ${res.status}): ${detail}`);
  }
  return res.stdout || "";
}

function d1Flags(opts) {
  const flags = [opts.local ? "--local" : "--remote"];
  if (opts.local && opts.persistTo) flags.push("--persist-to", opts.persistTo);
  return flags;
}

function parseJsonOutput(text) {
  const trimmed = String(text || "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Wrangler can print a short notice before the JSON payload.
  }
  for (const ch of ["[", "{"]) {
    const idx = trimmed.indexOf(ch);
    if (idx < 0) continue;
    try {
      return JSON.parse(trimmed.slice(idx));
    } catch {
      // Try the next delimiter.
    }
  }
  throw new Error(`Could not parse wrangler JSON output: ${trimmed.slice(0, 300)}`);
}

function d1Query(opts, sql) {
  const out = runWrangler([
    "d1", "execute", DB_NAME, ...d1Flags(opts),
    "--json", "--command", sql
  ]);
  const parsed = parseJsonOutput(out);
  const items = Array.isArray(parsed) ? parsed : [parsed];
  return items.flatMap((item) => (item && Array.isArray(item.results) ? item.results : []));
}

function d1SelectAll(opts, table, { since, limit } = {}) {
  const rows = [];
  const order = table.order.split(",").map((part) => part.trim().replace(".", " ")).join(", ");
  let offset = 0;
  while (true) {
    if (limit && rows.length >= limit) break;
    const want = limit ? Math.min(PAGE_SIZE, limit - rows.length) : PAGE_SIZE;
    const where = since ? ` WHERE created_at >= ${sqlLiteral(since)}` : "";
    const sql = `SELECT ${table.columns.join(",")} FROM ${table.name}${where} ORDER BY ${order} LIMIT ${want} OFFSET ${offset}`;
    const page = d1Query(opts, sql);
    if (!page.length) break;
    rows.push(...page);
    if (page.length < want) break;
    offset += page.length;
  }
  return rows;
}

function sqlLiteral(value) {
  if (value === null || value === void 0) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  return `'${String(value).replace(/'/g, "''")}'`;
}

function normalizeRows(tableName, rows) {
  const table = TABLE_BY_NAME[tableName];
  const sourceRows = Array.isArray(rows) ? rows : [];
  const filtered = tableName === "settings"
    ? sourceRows.filter((row) => !String(row?.key || "").startsWith("__gateway_"))
    : sourceRows;
  return filtered.map((source) => {
    const row = {};
    for (const column of table.columns) row[column] = source?.[column] ?? null;
    // D1 allows NULL for these legacy limit columns; Supabase declares NOT NULL DEFAULT 0.
    if (tableName === "api_keys") {
      if (row.rate_limit_rpm === null) row.rate_limit_rpm = 0;
      if (row.monthly_token_budget === null) row.monthly_token_budget = 0;
      if (row.tokens_used_month === null) row.tokens_used_month = 0;
    } else if (tableName === "request_logs") {
      if (row.prompt_tokens === null) row.prompt_tokens = 0;
      if (row.completion_tokens === null) row.completion_tokens = 0;
      if (row.total_tokens === null) row.total_tokens = 0;
    }
    return row;
  });
}

function d1RunSql(opts, sqlText) {
  const dir = mkdtempSync(join(tmpdir(), "llm-gateway-sync-"));
  const file = join(dir, "sync.sql");
  try {
    writeFileSync(file, sqlText, "utf8");
    runWrangler(["d1", "execute", DB_NAME, ...d1Flags(opts), "--file", file]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function d1UpsertRows(opts, table, rows, { ignoreDuplicates = false } = {}) {
  if (!rows.length) return;
  const cols = table.columns.join(",");
  const conflict = table.conflict.join(",");
  const updateCols = table.columns.filter((column) => !table.conflict.includes(column));
  const statements = rows.map((row) => {
    const values = table.columns.map((column) => sqlLiteral(row[column])).join(",");
    if (ignoreDuplicates) {
      return `INSERT OR IGNORE INTO ${table.name} (${cols}) VALUES (${values});`;
    }
    const updates = updateCols.map((column) => `${column}=excluded.${column}`).join(", ");
    return `INSERT INTO ${table.name} (${cols}) VALUES (${values}) ON CONFLICT(${conflict}) DO UPDATE SET ${updates};`;
  });
  for (let i = 0; i < statements.length; i += D1_BATCH) {
    d1RunSql(opts, statements.slice(i, i + D1_BATCH).join("\n"));
  }
}

function logCounts(label, data) {
  for (const tableName of Object.keys(data)) {
    const count = data[tableName].length;
    console.log(`  ${label} ${tableName}: ${count} row${count === 1 ? "" : "s"}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  if (!command || command === "-h" || command === "--help") {
    printHelp();
    if (!command) process.exitCode = 1;
    return;
  }
  if (command !== "d1-to-supabase" && command !== "supabase-to-d1") {
    throw new Error(`Unknown direction: ${command}. Expected d1-to-supabase or supabase-to-d1.`);
  }
  const opts = parseArgs(args.slice(1));
  const cfg = resolveSupabaseConfig(opts);

  console.log(`Direction: ${command}`);
  console.log(`Supabase:  ${cfg.url}`);
  console.log(`D1:        ${opts.local ? "local" : "remote"}${opts.persistTo ? ` (${opts.persistTo})` : ""}`);
  console.log(`Mode:      ${opts.dryRun ? "dry run (no writes)" : "write"}`);

  const data = {};
  if (command === "d1-to-supabase") {
    for (const table of CORE_TABLES) {
      data[table.name] = normalizeRows(table.name, d1SelectAll(opts, table));
    }
    if (opts.withLogs) {
      data.request_logs = normalizeRows(
        "request_logs",
        d1SelectAll(opts, LOG_TABLE, { since: opts.logsSince, limit: opts.logsLimit })
      );
    }
    if (opts.withStats) {
      for (const table of STAT_TABLES) {
        data[table.name] = normalizeRows(table.name, d1SelectAll(opts, table));
      }
    }
    logCounts("source", data);
    if (!opts.withLogs && !opts.withStats) {
      console.log("  (request_logs and stats skipped; use --with-logs or --with-stats to copy them)");
    }
    if (opts.dryRun) return;

    for (const table of CORE_TABLES) {
      await supabaseUpsert(cfg, table, data[table.name]);
      console.log(`Wrote ${data[table.name].length} row(s) to Supabase ${table.name}`);
    }
    if (opts.withStats) {
      for (const table of STAT_TABLES) {
        await supabaseUpsert(cfg, table, data[table.name]);
        console.log(`Wrote ${data[table.name].length} row(s) to Supabase ${table.name}`);
      }
    }
    if (opts.withLogs) {
      await supabaseUpsert(cfg, LOG_TABLE, data.request_logs, { ignoreDuplicates: true });
      console.log(`Wrote ${data.request_logs.length} row(s) to Supabase request_logs (duplicates ignored; triggers update stats)`);
    }
  } else {
    for (const table of CORE_TABLES) {
      data[table.name] = normalizeRows(
        table.name,
        await supabaseSelectAll(cfg, table)
      );
    }
    if (opts.withLogs) {
      data.request_logs = normalizeRows(
        "request_logs",
        await supabaseSelectAll(cfg, LOG_TABLE, { since: opts.logsSince, limit: opts.logsLimit })
      );
    }
    if (opts.withStats) {
      for (const table of STAT_TABLES) {
        data[table.name] = normalizeRows(
          table.name,
          await supabaseSelectAll(cfg, table)
        );
      }
    }
    logCounts("source", data);
    if (!opts.withLogs && !opts.withStats) {
      console.log("  (request_logs and stats skipped; use --with-logs or --with-stats to copy them)");
    }
    if (opts.dryRun) return;

    for (const table of CORE_TABLES) {
      d1UpsertRows(opts, table, data[table.name]);
      console.log(`Wrote ${data[table.name].length} row(s) to D1 ${table.name}`);
    }
    if (opts.withStats) {
      for (const table of STAT_TABLES) {
        d1UpsertRows(opts, table, data[table.name]);
        console.log(`Wrote ${data[table.name].length} row(s) to D1 ${table.name}`);
      }
    }
    if (opts.withLogs) {
      d1UpsertRows(opts, LOG_TABLE, data.request_logs, { ignoreDuplicates: true });
      console.log(`Wrote ${data.request_logs.length} row(s) to D1 request_logs (duplicates ignored; triggers update stats)`);
    }
  }
  console.log("Sync complete.");
}

main().catch((err) => {
  console.error(`\nError: ${err?.message || err}`);
  process.exitCode = 1;
});
