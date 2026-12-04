-- Apply to preview D1 first. No automatic awards or order triggers.
CREATE TABLE IF NOT EXISTS dd_vip_order_links (
 order_id TEXT PRIMARY KEY REFERENCES store_orders(id),
 member_id TEXT NOT NULL REFERENCES dd_vip_members(id),
 eligible_centavos INTEGER NOT NULL CHECK(eligible_centavos>=0),
 earn_bps INTEGER NOT NULL CHECK(earn_bps BETWEEN 0 AND 10000),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS dd_vip_order_member_idx ON dd_vip_order_links(member_id);
-- Snapshot verified membership and eligible merchandise amount at checkout.
-- Never infer ownership from customer_json or an unverified email.
