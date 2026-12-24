CREATE TABLE IF NOT EXISTS daily_stats (
  day TEXT PRIMARY KEY,
  requests INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS client_stats (
  api_key_id TEXT NOT NULL,
  client_name TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  last_seen TEXT NOT NULL,
  PRIMARY KEY (api_key_id, client_name)
);

CREATE INDEX IF NOT EXISTS idx_client_stats_last_seen ON client_stats(last_seen DESC);

INSERT OR REPLACE INTO daily_stats (day, requests, tokens)
SELECT substr(created_at, 1, 10), COUNT(*), COALESCE(SUM(total_tokens), 0)
FROM request_logs
WHERE created_at IS NOT NULL AND created_at <> ''
GROUP BY substr(created_at, 1, 10);

INSERT OR REPLACE INTO client_stats (api_key_id, client_name, requests, last_seen)
SELECT COALESCE(api_key_id, ''), client_name, COUNT(*), MAX(created_at)
FROM request_logs
WHERE client_name IS NOT NULL AND client_name <> ''
GROUP BY COALESCE(api_key_id, ''), client_name;

CREATE TRIGGER IF NOT EXISTS trg_request_logs_daily_stats_insert
AFTER INSERT ON request_logs
BEGIN
  INSERT OR IGNORE INTO daily_stats (day, requests, tokens)
  VALUES (substr(NEW.created_at, 1, 10), 0, 0);
  UPDATE daily_stats SET
    requests = requests + 1,
    tokens = tokens + COALESCE(NEW.total_tokens, 0)
  WHERE day = substr(NEW.created_at, 1, 10);
END;

CREATE TRIGGER IF NOT EXISTS trg_request_logs_client_stats_insert
AFTER INSERT ON request_logs
WHEN NEW.client_name IS NOT NULL AND NEW.client_name <> ''
BEGIN
  INSERT OR IGNORE INTO client_stats (api_key_id, client_name, requests, last_seen)
  VALUES (COALESCE(NEW.api_key_id, ''), NEW.client_name, 0, NEW.created_at);
  UPDATE client_stats SET
    requests = requests + 1,
    last_seen = NEW.created_at
  WHERE api_key_id = COALESCE(NEW.api_key_id, '') AND client_name = NEW.client_name;
END;
