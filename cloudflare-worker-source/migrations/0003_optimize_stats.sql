CREATE TABLE IF NOT EXISTS gateway_stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  requests INTEGER NOT NULL DEFAULT 0,
  errors INTEGER NOT NULL DEFAULT 0,
  tokens INTEGER NOT NULL DEFAULT 0,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_duration_ms INTEGER NOT NULL DEFAULT 0
);

INSERT OR REPLACE INTO gateway_stats (
  id, requests, errors, tokens, prompt_tokens, completion_tokens, total_duration_ms
)
SELECT
  1,
  COUNT(*),
  COALESCE(SUM(CASE WHEN status >= 400 THEN 1 ELSE 0 END), 0),
  COALESCE(SUM(total_tokens), 0),
  COALESCE(SUM(prompt_tokens), 0),
  COALESCE(SUM(completion_tokens), 0),
  COALESCE(SUM(duration_ms), 0)
FROM request_logs;

CREATE TRIGGER IF NOT EXISTS trg_request_logs_stats_insert
AFTER INSERT ON request_logs
BEGIN
  UPDATE gateway_stats SET
    requests = requests + 1,
    errors = errors + CASE WHEN NEW.status >= 400 THEN 1 ELSE 0 END,
    tokens = tokens + COALESCE(NEW.total_tokens, 0),
    prompt_tokens = prompt_tokens + COALESCE(NEW.prompt_tokens, 0),
    completion_tokens = completion_tokens + COALESCE(NEW.completion_tokens, 0),
    total_duration_ms = total_duration_ms + COALESCE(NEW.duration_ms, 0)
  WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_request_logs_stats_delete
AFTER DELETE ON request_logs
BEGIN
  UPDATE gateway_stats SET
    requests = MAX(0, requests - 1),
    errors = MAX(0, errors - CASE WHEN OLD.status >= 400 THEN 1 ELSE 0 END),
    tokens = MAX(0, tokens - COALESCE(OLD.total_tokens, 0)),
    prompt_tokens = MAX(0, prompt_tokens - COALESCE(OLD.prompt_tokens, 0)),
    completion_tokens = MAX(0, completion_tokens - COALESCE(OLD.completion_tokens, 0)),
    total_duration_ms = MAX(0, total_duration_ms - COALESCE(OLD.duration_ms, 0))
  WHERE id = 1;
END;
