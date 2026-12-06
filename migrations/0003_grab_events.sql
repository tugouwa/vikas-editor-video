-- 0003: weekly take-away counter (PRD S1 — 用本站自持的真实数字: 每周取用计数).
-- One row per completed take-away action a visitor finishes with the home
-- entry finder: kind = copy (prompt/bio copied) | open (official deep link
-- opened) | scan (VN QR shown). The finder displays the last-7-days total,
-- the same window the free list covers.
CREATE TABLE IF NOT EXISTS grab_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  day TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_grab_events_created_at ON grab_events (created_at);
