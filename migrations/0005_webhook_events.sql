-- One row per verified webhook event the payment platform delivers, so a
-- retried delivery (same event type + id) applies once: the insert below is
-- the de-duplication gate, not a log read by the site.
CREATE TABLE IF NOT EXISTS shipsite_webhook_events (
  event_key TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'waffo',
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);
