CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  outcome TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_events(created_at DESC);

CREATE TABLE IF NOT EXISTS app_registry (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  provider TEXT,
  repository TEXT,
  criticality TEXT NOT NULL DEFAULT 'medium',
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS health_observations (
  id TEXT PRIMARY KEY,
  app_slug TEXT NOT NULL,
  status TEXT NOT NULL,
  http_status INTEGER,
  latency_ms INTEGER,
  observed_at TEXT NOT NULL,
  source TEXT NOT NULL,
  FOREIGN KEY(app_slug) REFERENCES app_registry(slug)
);
CREATE INDEX IF NOT EXISTS idx_health_app_time ON health_observations(app_slug, observed_at DESC);
