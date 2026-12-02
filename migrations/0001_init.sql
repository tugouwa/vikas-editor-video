-- Vikas Editor Video: the site's own D1 schema.
-- verified_entries is the contract's table (backend-contract.md, migration
-- 0001_verified_entries): the 365-day archive /api/archive/entries serves.
-- sessions + auth_states carry the Google sign-in. subscriptions carry the
-- /api/pay/ entitlement state. shipsite_contact_messages is the contact
-- form's store.

CREATE TABLE IF NOT EXISTS verified_entries (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','removed')),
  usage_count INTEGER,
  duration_seconds INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_entries_type_date ON verified_entries(type, verified_date);
CREATE INDEX IF NOT EXISTS idx_entries_status ON verified_entries(status);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  google_sub TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_email ON sessions(email);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS auth_states (
  state TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'stripe',
  provider_subscription_id TEXT UNIQUE,
  tier TEXT NOT NULL CHECK (tier IN ('pro','pro-annual')),
  status TEXT NOT NULL CHECK (status IN ('active','past_due','canceled','incomplete','unpaid')),
  amount_usd REAL,
  current_period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_subscriptions_email ON subscriptions(email, status);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages(created_at);
