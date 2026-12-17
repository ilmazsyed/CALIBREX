CREATE TABLE IF NOT EXISTS auth_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempted_at TEXT NOT NULL,
  success INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_time ON auth_attempts(attempted_at);
CREATE TABLE IF NOT EXISTS auth_state (
  id TEXT PRIMARY KEY,
  last_totp_step INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO auth_state(id,last_totp_step) VALUES('owner',0);
