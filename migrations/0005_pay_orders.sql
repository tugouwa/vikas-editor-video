-- Waffo Pancake payments: the checkout session the site saves before it
-- redirects the buyer to the hosted checkout, and the webhook events it has
-- already processed (retry deduplication). Grants are written to the
-- subscriptions table keyed by the provider order id.

CREATE TABLE IF NOT EXISTS pay_orders (
  session_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  store_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  tier TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  currency TEXT NOT NULL,
  buyer_email TEXT,
  buyer_session_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_pay_orders_buyer ON pay_orders(buyer_session_id);

CREATE TABLE IF NOT EXISTS pay_webhook_events (
  provider TEXT NOT NULL,
  store_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  processed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (store_id, mode, event_type, event_id)
);
