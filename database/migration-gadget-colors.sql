-- Additive color metadata; existing SKU, stock and order rows are untouched.
CREATE TABLE IF NOT EXISTS store_variant_colors (
 sku TEXT PRIMARY KEY REFERENCES store_variants(sku) ON DELETE CASCADE,
 color_name TEXT NOT NULL CHECK(length(trim(color_name)) BETWEEN 1 AND 60),
 color_hex TEXT NOT NULL CHECK(length(color_hex)=7 AND substr(color_hex,1,1)='#' AND substr(color_hex,2) NOT GLOB '*[^0-9A-Fa-f]*'),
 storage_label TEXT NOT NULL CHECK(length(trim(storage_label)) BETWEEN 1 AND 120),
 image_key TEXT,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
