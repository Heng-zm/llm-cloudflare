ALTER TABLE api_keys ADD COLUMN key_secret TEXT;
ALTER TABLE request_logs ADD COLUMN client_name TEXT;
ALTER TABLE request_logs ADD COLUMN user_agent TEXT;

CREATE INDEX IF NOT EXISTS idx_request_logs_key_client ON request_logs(api_key_id, client_name);
