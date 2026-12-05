CREATE TABLE dd_auction_photos (
 auction_id TEXT PRIMARY KEY NOT NULL REFERENCES dd_auctions(id) ON DELETE CASCADE,
 content BLOB NOT NULL CHECK(length(content) BETWEEN 4 AND 262144)
);
