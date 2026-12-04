-- Preview only. Existing signed-in VIP order links establish ownership.
CREATE TABLE IF NOT EXISTS dd_pickup_notifications (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 order_id TEXT NOT NULL REFERENCES store_orders(id),
 customer_id TEXT NOT NULL REFERENCES dd_customer_identities(id),
 stage TEXT NOT NULL CHECK(stage IN ('confirmed','preparing','ready','claimed','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 read_at TEXT,
 UNIQUE(order_id,stage)
);
CREATE INDEX IF NOT EXISTS dd_pickup_notifications_customer ON dd_pickup_notifications(customer_id,id DESC);
CREATE TRIGGER IF NOT EXISTS dd_pickup_notification_stage
AFTER UPDATE OF pickup_status ON store_pickup_tracking
WHEN NEW.pickup_status<>OLD.pickup_status AND NEW.pickup_status IN ('confirmed','preparing','ready','claimed','cancelled')
BEGIN
 INSERT OR IGNORE INTO dd_pickup_notifications(order_id,customer_id,stage)
 SELECT NEW.order_id,m.identity_subject,NEW.pickup_status
 FROM dd_vip_order_links l JOIN dd_vip_members m ON m.id=l.member_id
 JOIN dd_customer_identities c ON c.id=m.identity_subject
 WHERE l.order_id=NEW.order_id;
END;
