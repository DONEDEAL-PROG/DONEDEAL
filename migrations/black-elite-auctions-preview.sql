-- Preview only. Do not apply to production until integration and concurrency tests pass.
CREATE TABLE dd_auctions (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 image_url TEXT, starting_centavos INTEGER NOT NULL CHECK(starting_centavos>0),
 increment_centavos INTEGER NOT NULL CHECK(increment_centavos>0),
 reserve_centavos INTEGER CHECK(reserve_centavos>=starting_centavos),
 starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL CHECK(ends_at>starts_at),
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','live','closed','cancelled')),
 highest_centavos INTEGER, highest_member_id TEXT, winning_bid_id TEXT,
 payment_due_at INTEGER, CHECK(highest_centavos IS NULL OR highest_centavos>=starting_centavos)
);
CREATE TABLE dd_auction_bids (
 id TEXT PRIMARY KEY, auction_id TEXT NOT NULL REFERENCES dd_auctions(id),
 member_id TEXT NOT NULL, amount_centavos INTEGER NOT NULL CHECK(amount_centavos>0),
 created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX dd_auction_bids_history ON dd_auction_bids(auction_id,created_at,id);
CREATE TABLE dd_auction_watchlist (
 auction_id TEXT NOT NULL REFERENCES dd_auctions(id), member_id TEXT NOT NULL,
 PRIMARY KEY(auction_id,member_id)
);
CREATE TRIGGER dd_auction_bid_guard BEFORE INSERT ON dd_auction_bids BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM dd_vip_members WHERE id=NEW.member_id AND status='active' AND tier_id='elite') THEN RAISE(ABORT,'elite_required') END;
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM dd_auctions WHERE id=NEW.auction_id AND status='live' AND starts_at<=unixepoch() AND ends_at>unixepoch() AND NEW.amount_centavos>=CASE WHEN highest_centavos IS NULL THEN starting_centavos ELSE highest_centavos+increment_centavos END) THEN RAISE(ABORT,'bid_unavailable') END;
END;
CREATE TRIGGER dd_auction_bid_apply AFTER INSERT ON dd_auction_bids BEGIN
 UPDATE dd_auctions SET highest_centavos=NEW.amount_centavos, highest_member_id=NEW.member_id, winning_bid_id=NEW.id,
 ends_at=CASE WHEN ends_at-unixepoch()<=60 THEN unixepoch()+60 ELSE ends_at END WHERE id=NEW.auction_id;
END;
