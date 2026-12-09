CREATE TABLE IF NOT EXISTS store_jdpay_payments (
 order_id TEXT PRIMARY KEY REFERENCES store_orders(id),
 merchant TEXT NOT NULL,
 amount_centavos INTEGER NOT NULL CHECK(amount_centavos >= 10000),
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','paid','failed')),
 payment_url TEXT,
 next_query_at INTEGER NOT NULL DEFAULT 0
);
