-- Preview Web Push subscriptions. No private notification payload is transmitted.
CREATE TABLE IF NOT EXISTS dd_pickup_push_subscriptions (
 endpoint TEXT PRIMARY KEY,
 customer_id TEXT NOT NULL REFERENCES dd_customer_identities(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS dd_pickup_push_customer ON dd_pickup_push_subscriptions(customer_id);
