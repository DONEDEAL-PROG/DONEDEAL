CREATE TABLE IF NOT EXISTS dd_customer_order_links (
 order_id TEXT PRIMARY KEY REFERENCES store_orders(id),
 customer_id TEXT NOT NULL REFERENCES dd_customer_identities(id)
);
CREATE INDEX IF NOT EXISTS dd_customer_order_links_customer ON dd_customer_order_links(customer_id);
INSERT OR IGNORE INTO dd_customer_order_links(order_id,customer_id)
SELECT l.order_id,c.id FROM dd_vip_order_links l JOIN dd_vip_members m ON m.id=l.member_id JOIN dd_customer_identities c ON c.id=m.identity_subject;
DROP TRIGGER IF EXISTS dd_pickup_notification_stage;
CREATE TRIGGER dd_pickup_notification_stage
AFTER UPDATE OF pickup_status ON store_pickup_tracking
WHEN NEW.pickup_status<>OLD.pickup_status AND NEW.pickup_status IN ('confirmed','preparing','ready','claimed','cancelled')
BEGIN
 INSERT OR IGNORE INTO dd_pickup_notifications(order_id,customer_id,stage)
 SELECT NEW.order_id,customer_id,NEW.pickup_status FROM dd_customer_order_links WHERE order_id=NEW.order_id;
END;