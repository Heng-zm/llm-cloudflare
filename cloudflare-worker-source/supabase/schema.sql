-- Supabase schema for the LLM Gateway split database setup.
-- Run this in the Supabase SQL Editor before enabling SUPABASE_URL and
-- SUPABASE_SERVICE_ROLE_KEY on the Cloudflare Worker.

create table if not exists public.gateway_stats (
  id integer primary key check (id = 1),
  requests bigint not null default 0,
  errors bigint not null default 0,
  tokens bigint not null default 0,
  prompt_tokens bigint not null default 0,
  completion_tokens bigint not null default 0,
  total_duration_ms bigint not null default 0
);

insert into public.gateway_stats (id) values (1)
on conflict (id) do nothing;

create table if not exists public.daily_stats (
  day text primary key,
  requests bigint not null default 0,
  tokens bigint not null default 0
);

create table if not exists public.client_stats (
  api_key_id text not null,
  client_name text not null,
  requests bigint not null default 0,
  last_seen text not null,
  primary key (api_key_id, client_name)
);

create index if not exists idx_client_stats_last_seen
  on public.client_stats (last_seen desc);

-- Core gateway state moved off Cloudflare D1 so the Worker does not depend on
-- D1's daily row-read quota when Supabase is configured.
create table if not exists public.api_keys (
  id text primary key,
  name text not null,
  key_hash text not null unique,
  key_prefix text not null,
  created_at text not null,
  last_used_at text,
  revoked_at text,
  rate_limit_rpm integer not null default 0,
  monthly_token_budget bigint not null default 0,
  tokens_used_month bigint not null default 0,
  usage_period text,
  key_secret text
);

create index if not exists idx_api_keys_key_hash_active
  on public.api_keys (key_hash)
  where revoked_at is null;

create table if not exists public.settings (
  key text primary key,
  value text not null,
  updated_at text not null
);

create table if not exists public.api_key_rate_windows (
  api_key_id text not null,
  window_start bigint not null,
  requests bigint not null default 0,
  primary key (api_key_id, window_start)
);

create index if not exists idx_api_key_rate_windows_window_start
  on public.api_key_rate_windows (window_start);

create table if not exists public.request_logs (
  id text primary key,
  api_key_id text,
  model text,
  method text not null,
  path text not null,
  status integer not null,
  duration_ms integer not null,
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens integer not null default 0,
  ip text,
  created_at text not null,
  error_message text,
  error_code text,
  error_type text,
  client_name text,
  user_agent text
);

create index if not exists idx_request_logs_created_at
  on public.request_logs (created_at desc);
create index if not exists idx_request_logs_key_created_at
  on public.request_logs (api_key_id, created_at desc);
create index if not exists idx_request_logs_key_client
  on public.request_logs (api_key_id, client_name);

alter table public.gateway_stats enable row level security;
alter table public.daily_stats enable row level security;
alter table public.client_stats enable row level security;
alter table public.request_logs enable row level security;
alter table public.api_keys enable row level security;
alter table public.settings enable row level security;
alter table public.api_key_rate_windows enable row level security;

revoke all on table public.gateway_stats from anon, authenticated;
revoke all on table public.daily_stats from anon, authenticated;
revoke all on table public.client_stats from anon, authenticated;
revoke all on table public.request_logs from anon, authenticated;
revoke all on table public.api_keys from anon, authenticated;
revoke all on table public.settings from anon, authenticated;
revoke all on table public.api_key_rate_windows from anon, authenticated;

grant select, insert, update, delete on table public.gateway_stats to service_role;
grant select, insert, update, delete on table public.daily_stats to service_role;
grant select, insert, update, delete on table public.client_stats to service_role;
grant select, insert, update, delete on table public.request_logs to service_role;
grant select, insert, update, delete on table public.api_keys to service_role;
grant select, insert, update, delete on table public.settings to service_role;
grant select, insert, update, delete on table public.api_key_rate_windows to service_role;

create or replace function public.gateway_request_logs_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.gateway_stats
  set
    requests = requests + 1,
    errors = errors + case when new.status >= 400 then 1 else 0 end,
    tokens = tokens + coalesce(new.total_tokens, 0),
    prompt_tokens = prompt_tokens + coalesce(new.prompt_tokens, 0),
    completion_tokens = completion_tokens + coalesce(new.completion_tokens, 0),
    total_duration_ms = total_duration_ms + coalesce(new.duration_ms, 0)
  where id = 1;

  insert into public.daily_stats (day, requests, tokens)
  values (substring(new.created_at from 1 for 10), 1, coalesce(new.total_tokens, 0))
  on conflict (day) do update
  set
    requests = public.daily_stats.requests + 1,
    tokens = public.daily_stats.tokens + excluded.tokens;

  if new.client_name is not null and new.client_name <> '' then
    insert into public.client_stats (api_key_id, client_name, requests, last_seen)
    values (coalesce(new.api_key_id, ''), new.client_name, 1, new.created_at)
    on conflict (api_key_id, client_name) do update
    set
      requests = public.client_stats.requests + 1,
      last_seen = excluded.last_seen;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_gateway_request_logs_after_insert on public.request_logs;
create trigger trg_gateway_request_logs_after_insert
after insert on public.request_logs
for each row execute function public.gateway_request_logs_after_insert();

create or replace function public.gateway_admin_overview(p_activity_since text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'totals', coalesce(
      (select to_jsonb(t) from (
        select requests, errors, tokens, prompt_tokens, completion_tokens, total_duration_ms
        from public.gateway_stats
        where id = 1
      ) t),
      '{}'::jsonb
    ),
    'requests', coalesce(
      (select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (
        select
          id, api_key_id, model, method, path, status, duration_ms,
          prompt_tokens, completion_tokens, total_tokens, ip, created_at,
          error_message, error_code, error_type, client_name, user_agent
        from public.request_logs
        order by created_at desc
        limit 50
      ) r),
      '[]'::jsonb
    ),
    'clients', coalesce(
      (select jsonb_agg(to_jsonb(c) order by c.last_seen desc) from (
        select api_key_id, client_name, requests, last_seen
        from public.client_stats
        order by last_seen desc
        limit 200
      ) c),
      '[]'::jsonb
    ),
    'activity', coalesce(
      (select jsonb_agg(to_jsonb(a) order by a.day) from (
        select day, requests, tokens
        from public.daily_stats
        where day >= p_activity_since
        order by day
      ) a),
      '[]'::jsonb
    )
  );
$$;

create or replace function public.gateway_key_usage(p_key_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'totals', coalesce(
      (select to_jsonb(t) from (
        select
          count(*)::bigint as requests,
          coalesce(sum(case when status >= 400 then 1 else 0 end), 0)::bigint as errors,
          coalesce(sum(total_tokens), 0)::bigint as tokens,
          coalesce(sum(prompt_tokens), 0)::bigint as prompt_tokens,
          coalesce(sum(completion_tokens), 0)::bigint as completion_tokens,
          coalesce(avg(duration_ms), 0) as avg_duration_ms
        from public.request_logs
        where api_key_id = p_key_id
      ) t),
      '{}'::jsonb
    ),
    'requests', coalesce(
      (select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (
        select
          id, model, method, path, status, duration_ms,
          prompt_tokens, completion_tokens, total_tokens, created_at
        from public.request_logs
        where api_key_id = p_key_id
        order by created_at desc
        limit 50
      ) r),
      '[]'::jsonb
    )
  );
$$;

create or replace function public.gateway_apply_key_usage(
  p_key_id text,
  p_period text,
  p_tokens bigint
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.api_keys
  set
    tokens_used_month = case
      when usage_period = p_period then coalesce(tokens_used_month, 0) + coalesce(p_tokens, 0)
      else coalesce(p_tokens, 0)
    end,
    usage_period = p_period
  where id = p_key_id;
$$;

-- Keep p_created_at as text so the ISO-8601 timestamp from the Worker is stored
-- unchanged. request_logs.created_at is text and Recent requests sorts it
-- lexicographically; casting via timestamptz changes the format and breaks order.
drop function if exists public.gateway_log_request(
  text, text, text, text, text, integer, integer, bigint, bigint, bigint, text, timestamptz, text, text, text, text, text, text
);

create or replace function public.gateway_log_request(
  p_id text,
  p_api_key_id text,
  p_model text,
  p_method text,
  p_path text,
  p_status integer,
  p_duration_ms integer,
  p_prompt_tokens bigint,
  p_completion_tokens bigint,
  p_total_tokens bigint,
  p_ip text,
  p_created_at text,
  p_error_message text,
  p_error_code text,
  p_error_type text,
  p_client_name text,
  p_user_agent text,
  p_period text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.request_logs (
    id, api_key_id, model, method, path, status, duration_ms,
    prompt_tokens, completion_tokens, total_tokens, ip, created_at,
    error_message, error_code, error_type, client_name, user_agent
  ) values (
    p_id, p_api_key_id, p_model, p_method, p_path, p_status, p_duration_ms,
    p_prompt_tokens, p_completion_tokens, p_total_tokens, p_ip, p_created_at,
    p_error_message, p_error_code, p_error_type, p_client_name, p_user_agent
  );
  if coalesce(p_total_tokens, 0) > 0 then
    update public.api_keys
    set
      tokens_used_month = case
        when usage_period = p_period then coalesce(tokens_used_month, 0) + p_total_tokens
        else p_total_tokens
      end,
      usage_period = p_period
    where id = p_api_key_id;
  end if;
end;
$$;

create or replace function public.gateway_rate_window_hit(
  p_key_id text,
  p_window_start bigint
)
returns bigint
language sql
security definer
set search_path = public
as $$
  insert into public.api_key_rate_windows (api_key_id, window_start, requests)
  values (p_key_id, p_window_start, 1)
  on conflict (api_key_id, window_start) do update
  set requests = public.api_key_rate_windows.requests + 1
  returning requests;
$$;

revoke all on function public.gateway_request_logs_after_insert() from public, anon, authenticated;
revoke all on function public.gateway_admin_overview(text) from public, anon, authenticated;
revoke all on function public.gateway_key_usage(text) from public, anon, authenticated;
revoke all on function public.gateway_apply_key_usage(text, text, bigint) from public, anon, authenticated;
revoke all on function public.gateway_log_request(text, text, text, text, text, integer, integer, bigint, bigint, bigint, text, text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.gateway_rate_window_hit(text, bigint) from public, anon, authenticated;
grant execute on function public.gateway_admin_overview(text) to service_role;
grant execute on function public.gateway_key_usage(text) to service_role;
grant execute on function public.gateway_apply_key_usage(text, text, bigint) to service_role;
grant execute on function public.gateway_log_request(text, text, text, text, text, integer, integer, bigint, bigint, bigint, text, text, text, text, text, text, text, text) to service_role;
grant execute on function public.gateway_rate_window_hit(text, bigint) to service_role;

notify pgrst, 'reload schema';
