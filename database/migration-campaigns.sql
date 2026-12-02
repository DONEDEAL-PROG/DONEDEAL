CREATE TABLE IF NOT EXISTS dd_campaigns (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('flash','featured','banner')),
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 image_url TEXT NOT NULL DEFAULT '',
 destination TEXT NOT NULL DEFAULT '/shop.html',
 starts_at INTEGER NOT NULL,
 ends_at INTEGER NOT NULL CHECK(ends_at>starts_at),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','paused','archived')),
 updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE IF NOT EXISTS dd_campaign_items (
 campaign_id TEXT NOT NULL REFERENCES dd_campaigns(id) ON DELETE CASCADE,
 sku TEXT NOT NULL REFERENCES store_variants(sku) ON DELETE CASCADE,
 sale_centavos INTEGER CHECK(sale_centavos IS NULL OR sale_centavos>=100),
 PRIMARY KEY(campaign_id,sku)
);
CREATE INDEX IF NOT EXISTS dd_campaign_schedule ON dd_campaigns(status,starts_at,ends_at);
CREATE INDEX IF NOT EXISTS dd_campaign_sku ON dd_campaign_items(sku);
