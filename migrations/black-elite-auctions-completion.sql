-- Apply after black-elite-auctions-preview.sql. Keep the original migration for existing previews.
ALTER TABLE dd_auctions ADD COLUMN sku TEXT;
ALTER TABLE dd_auctions ADD COLUMN stock_reserved INTEGER NOT NULL DEFAULT 0 CHECK(stock_reserved IN (0,1));
ALTER TABLE dd_auctions ADD COLUMN payment_status TEXT CHECK(payment_status IN ('pending','paid','expired'));
UPDATE dd_auctions SET payment_status='pending' WHERE status='closed' AND payment_due_at IS NOT NULL;

CREATE TABLE dd_auction_offers (
 id TEXT NOT NULL PRIMARY KEY,
 auction_id TEXT NOT NULL REFERENCES dd_auctions(id),
 member_id TEXT NOT NULL,
 amount_centavos INTEGER NOT NULL CHECK(amount_centavos BETWEEN 1 AND 1000000000),
 maximum_centavos INTEGER NOT NULL CHECK(maximum_centavos BETWEEN amount_centavos AND 1000000000)
);

CREATE TABLE dd_auction_limits (
 auction_id TEXT NOT NULL REFERENCES dd_auctions(id),
 member_id TEXT NOT NULL,
 maximum_centavos INTEGER NOT NULL,
 priority INTEGER NOT NULL,
 bidder_alias TEXT NOT NULL DEFAULT (lower(hex(randomblob(8)))),
 PRIMARY KEY (auction_id,member_id)
);
CREATE INDEX dd_auction_limits_rank ON dd_auction_limits(auction_id,maximum_centavos DESC,priority);
CREATE INDEX dd_auction_bids_member ON dd_auction_bids(member_id,created_at DESC);
CREATE INDEX dd_auction_watchlist_member ON dd_auction_watchlist(member_id);
CREATE INDEX dd_auctions_settlement ON dd_auctions(status,ends_at);
CREATE TABLE dd_auction_notifications (
 id TEXT NOT NULL PRIMARY KEY,
 auction_id TEXT NOT NULL REFERENCES dd_auctions(id),
 member_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('outbid','won')),
 created_at INTEGER NOT NULL DEFAULT (unixepoch()),
 read_at INTEGER
);
CREATE INDEX dd_auction_notifications_member ON dd_auction_notifications(member_id,created_at DESC);

-- Preserve existing public bids as commitments, without assigning secret budgets to old bids.
INSERT INTO dd_auction_limits(auction_id,member_id,maximum_centavos,priority)
 SELECT auction_id,member_id,MAX(amount_centavos),-MAX(rowid)
 FROM dd_auction_bids GROUP BY auction_id,member_id;

DROP TRIGGER dd_auction_bid_guard;
DROP TRIGGER dd_auction_bid_apply;

CREATE TRIGGER dd_auction_publish BEFORE UPDATE OF status ON dd_auctions
 WHEN OLD.status='draft' AND NEW.status='live'
BEGIN
 SELECT CASE WHEN NEW.stock_reserved<>1 OR NEW.sku IS NULL OR NOT EXISTS (
  SELECT 1 FROM store_variants WHERE sku=NEW.sku AND enabled=1 AND stock>0
 ) THEN RAISE(ABORT,'stock_unavailable') END;
 UPDATE store_variants SET stock=stock-1 WHERE sku=NEW.sku;
END;

CREATE INDEX dd_auctions_reserved_sku ON dd_auctions(sku) WHERE stock_reserved=1;
CREATE TRIGGER dd_auction_keep_reserved_variant BEFORE DELETE ON store_variants
 WHEN EXISTS(SELECT 1 FROM dd_auctions WHERE sku=OLD.sku AND stock_reserved=1)
BEGIN
 SELECT RAISE(ABORT,'auction_stock_reserved');
END;

CREATE TRIGGER dd_auction_release AFTER UPDATE OF stock_reserved ON dd_auctions
 WHEN OLD.stock_reserved=1 AND NEW.stock_reserved=0 AND NEW.payment_status IS NOT 'paid'
BEGIN
 UPDATE store_variants SET stock=stock+1 WHERE sku=OLD.sku;
END;

CREATE TRIGGER dd_auction_offer_guard BEFORE INSERT ON dd_auction_offers BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM dd_vip_members WHERE id=NEW.member_id AND status='active' AND tier_id='elite'
 ) THEN RAISE(ABORT,'elite_required') END;
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM dd_auctions a WHERE a.id=NEW.auction_id AND a.status='live'
    AND a.stock_reserved=1 AND a.starts_at<=unixepoch() AND a.ends_at>unixepoch()
    AND NEW.amount_centavos>=CASE WHEN a.highest_centavos IS NULL THEN a.starting_centavos
       WHEN a.highest_member_id=NEW.member_id THEN a.highest_centavos
       ELSE a.highest_centavos+a.increment_centavos END
 ) OR EXISTS (
  SELECT 1 FROM dd_auction_limits WHERE auction_id=NEW.auction_id
    AND member_id=NEW.member_id AND maximum_centavos>=NEW.maximum_centavos
 ) THEN RAISE(ABORT,'bid_unavailable') END;
END;

CREATE TRIGGER dd_auction_offer_apply AFTER INSERT ON dd_auction_offers BEGIN
 INSERT INTO dd_auction_limits(auction_id,member_id,maximum_centavos,priority)
 VALUES(NEW.auction_id,NEW.member_id,NEW.maximum_centavos,NEW.rowid)
 ON CONFLICT(auction_id,member_id) DO UPDATE SET
 maximum_centavos=excluded.maximum_centavos, priority=excluded.priority;

 -- A submitted bid is public. The response from a competing proxy is public at its
 -- clearing price only. Budgets and member IDs stay in server-side tables.
 INSERT INTO dd_auction_bids(id,auction_id,member_id,amount_centavos)
 VALUES(NEW.id,NEW.auction_id,NEW.member_id,NEW.amount_centavos);
 INSERT INTO dd_auction_bids(id,auction_id,member_id,amount_centavos)
 SELECT NEW.id||':proxy',a.id,leader.member_id,
   min(leader.maximum_centavos,max(
     NEW.amount_centavos,coalesce(a.highest_centavos,0),
     coalesce(runner.maximum_centavos+a.increment_centavos,0),
     CASE WHEN leader.maximum_centavos>=a.reserve_centavos THEN a.reserve_centavos ELSE 0 END
   ))
 FROM dd_auctions a JOIN dd_auction_limits leader ON leader.auction_id=a.id
 LEFT JOIN dd_auction_limits runner ON runner.rowid=(
   SELECT rowid FROM dd_auction_limits WHERE auction_id=a.id AND member_id<>leader.member_id
   ORDER BY maximum_centavos DESC,priority LIMIT 1
 )
 WHERE a.id=NEW.auction_id AND leader.rowid=(
   SELECT rowid FROM dd_auction_limits WHERE auction_id=a.id
   ORDER BY maximum_centavos DESC,priority LIMIT 1
 )
 AND (leader.member_id<>NEW.member_id
   OR runner.maximum_centavos+a.increment_centavos>NEW.amount_centavos
   OR (a.reserve_centavos>NEW.amount_centavos AND leader.maximum_centavos>=a.reserve_centavos));

 INSERT INTO dd_auction_notifications(id,auction_id,member_id,kind)
 SELECT NEW.id||':outbid',id,highest_member_id,'outbid' FROM dd_auctions
 WHERE id=NEW.auction_id AND highest_member_id<>COALESCE(
  (SELECT member_id FROM dd_auction_bids WHERE id=NEW.id||':proxy'),NEW.member_id
 );
 UPDATE dd_auctions SET
  highest_centavos=COALESCE((SELECT amount_centavos FROM dd_auction_bids WHERE id=NEW.id||':proxy'),NEW.amount_centavos),
  highest_member_id=COALESCE((SELECT member_id FROM dd_auction_bids WHERE id=NEW.id||':proxy'),NEW.member_id),
  winning_bid_id=CASE WHEN EXISTS(SELECT 1 FROM dd_auction_bids WHERE id=NEW.id||':proxy')
    THEN NEW.id||':proxy' ELSE NEW.id END,
  ends_at=CASE WHEN NEW.member_id IS NOT highest_member_id OR NEW.amount_centavos>highest_centavos
    THEN max(ends_at,unixepoch()+60) ELSE ends_at END
 WHERE id=NEW.auction_id;
END;

CREATE TRIGGER dd_auction_notify_winner AFTER UPDATE OF status ON dd_auctions
 WHEN OLD.status='live' AND NEW.status='closed' AND NEW.payment_status='pending'
BEGIN
 INSERT INTO dd_auction_notifications(id,auction_id,member_id,kind)
 VALUES(NEW.id||':won',NEW.id,NEW.highest_member_id,'won');
END;
