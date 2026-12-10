-- 0004: the site's own event record. The pages report each key event the
-- moment it happens to POST /api/_site/events: page_view (the visit's first
-- page view carries props.entrance), task_start, task_complete/task_error and
-- export. One row per event; props is the event's JSON properties, sid the
-- visitor's own visit id.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  sid TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events (name, created_at);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_sid ON shipsite_events (sid);
