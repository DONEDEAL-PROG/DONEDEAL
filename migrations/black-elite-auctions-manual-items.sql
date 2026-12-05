-- Apply after the auction completion and proxy notification migrations.
CREATE TABLE dd_auction_items (
 reference TEXT PRIMARY KEY COLLATE NOCASE NOT NULL,
 state TEXT NOT NULL DEFAULT 'available' CHECK(state IN ('available','reserved','sold'))
);
ALTER TABLE dd_auctions ADD COLUMN item_reference TEXT COLLATE NOCASE REFERENCES dd_auction_items(reference);

DROP TRIGGER dd_auction_publish;
CREATE TRIGGER dd_auction_publish BEFORE UPDATE OF status ON dd_auctions
 WHEN OLD.status='draft' AND NEW.status='live'
BEGIN
 SELECT CASE WHEN NEW.stock_reserved<>1 OR
  (NEW.item_reference IS NULL AND (
   NEW.sku IS NULL OR NOT EXISTS (
    SELECT 1 FROM store_variants WHERE sku=NEW.sku AND enabled=1 AND stock>0
   )
  )) THEN RAISE(ABORT,'stock_unavailable') END;
 SELECT CASE WHEN NEW.item_reference IS NOT NULL AND (NEW.sku IS NOT NULL OR NOT EXISTS (
  SELECT 1 FROM dd_auction_items WHERE reference=NEW.item_reference AND state='available'
 )) THEN RAISE(ABORT,'auction_item_unavailable') END;
 UPDATE store_variants SET stock=stock-1 WHERE sku=NEW.sku;
 UPDATE dd_auction_items SET state='reserved' WHERE reference=NEW.item_reference;
END;

CREATE TRIGGER dd_auction_release_manual_item AFTER UPDATE OF stock_reserved ON dd_auctions
 WHEN OLD.stock_reserved=1 AND NEW.stock_reserved=0 AND OLD.item_reference IS NOT NULL
BEGIN
 UPDATE dd_auction_items SET state=CASE WHEN NEW.payment_status='paid' THEN 'sold' ELSE 'available' END
 WHERE reference=OLD.item_reference AND state='reserved';
END;
