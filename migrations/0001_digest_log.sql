-- Weekly digest bookkeeping (Pro verified digest). The cron logs every run so
-- /api/digest/status can report the last send honestly.
CREATE TABLE IF NOT EXISTS digest_log (
  id TEXT PRIMARY KEY,
  sent_at TEXT NOT NULL,
  recipients INTEGER NOT NULL,
  entries INTEGER NOT NULL,
  status TEXT NOT NULL,
  detail TEXT
);
