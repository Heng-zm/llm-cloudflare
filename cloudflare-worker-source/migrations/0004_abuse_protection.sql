ALTER TABLE api_keys ADD COLUMN rate_limit_rpm INTEGER;
ALTER TABLE api_keys ADD COLUMN monthly_token_budget INTEGER;
ALTER TABLE api_keys ADD COLUMN tokens_used_month INTEGER NOT NULL DEFAULT 0;
ALTER TABLE api_keys ADD COLUMN usage_period TEXT;

CREATE TABLE IF NOT EXISTS api_key_rate_windows (
  api_key_id TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  requests INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (api_key_id, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_windows_start ON api_key_rate_windows(window_start);
