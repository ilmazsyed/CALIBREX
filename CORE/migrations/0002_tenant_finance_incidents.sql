CREATE TABLE IF NOT EXISTS organisations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, external_ref TEXT, status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL, name TEXT NOT NULL, email TEXT, status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL,
  FOREIGN KEY(organisation_id) REFERENCES organisations(id)
);
CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL, app_slug TEXT NOT NULL, customer_id TEXT, email TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cost_entries (
  id TEXT PRIMARY KEY, provider TEXT NOT NULL, category TEXT NOT NULL, app_slug TEXT, organisation_id TEXT, amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'INR', period_start TEXT NOT NULL, period_end TEXT NOT NULL, source TEXT NOT NULL, is_estimate INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS incidents (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, severity TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', app_slug TEXT, summary TEXT, created_at TEXT NOT NULL, resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_customer_org ON customers(organisation_id);
CREATE INDEX IF NOT EXISTS idx_members_org ON memberships(organisation_id);
CREATE INDEX IF NOT EXISTS idx_cost_period ON cost_entries(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_incident_status ON incidents(status, severity);
