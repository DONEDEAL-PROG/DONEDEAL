-- Preview only. Apply after migration-vip-voucher-atomic.sql.
-- No checkout behavior is enabled by this migration alone.
CREATE TRIGGER IF NOT EXISTS dd_vip_checkout_reservation_guard
BEFORE INSERT ON dd_voucher_usage
WHEN EXISTS (SELECT 1 FROM dd_vouchers WHERE id=NEW.voucher_id AND kind='points')
BEGIN
 SELECT CASE WHEN EXISTS (SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=NEW.voucher_id AND u.status IN ('reserved','used')) OR EXISTS (SELECT 1 FROM dd_voucher_usage u JOIN dd_vouchers v ON v.id=u.voucher_id WHERE u.order_id=NEW.order_id AND v.kind='points' AND u.status IN ('reserved','used')) THEN RAISE(ABORT,'Voucher already reserved or used') END;
 SELECT CASE WHEN NEW.status <> 'reserved' OR NOT EXISTS (
  SELECT 1 FROM dd_vouchers v
  JOIN dd_vip_members m ON m.id=v.member_id
  JOIN store_orders o ON o.id=NEW.order_id
  WHERE v.id=NEW.voucher_id AND v.kind='points'
  AND v.enabled=1 AND v.usage_limit=1
  AND v.member_id=NEW.member_id AND m.status='active'
  AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))
  AND julianday(v.expires_at)>julianday('now')
  AND NEW.discount_centavos=v.value
  AND o.status='pending'
  AND o.total_centavos>=0
  AND o.total_centavos+NEW.discount_centavos>=v.min_spend_centavos
 ) THEN RAISE(ABORT,'Invalid voucher reservation') END;
END;
-- Application must authenticate the session and insert the order and
-- reservation in one D1 batch.

-- Paid or fulfilled orders consume the voucher permanently; refunds do not
-- automatically restore it. Only cancelled, never-paid orders release it.
CREATE TRIGGER IF NOT EXISTS dd_vip_checkout_order_lifecycle
AFTER UPDATE OF status,paid_at ON store_orders
BEGIN
 UPDATE dd_voucher_usage SET status='used'
 WHERE order_id=NEW.id AND status='reserved'
 AND voucher_id IN (SELECT id FROM dd_vouchers WHERE kind='points')
 AND (NEW.paid_at IS NOT NULL OR NEW.status='delivered');
 UPDATE dd_voucher_usage SET status='released'
 WHERE order_id=NEW.id AND status='reserved'
 AND voucher_id IN (SELECT id FROM dd_vouchers WHERE kind='points')
 AND NEW.status='cancelled' AND NEW.paid_at IS NULL
 AND EXISTS (SELECT 1 FROM store_order_meta WHERE order_id=NEW.id AND payment_status='unpaid');
END;
CREATE TRIGGER IF NOT EXISTS dd_vip_checkout_payment_lifecycle
AFTER UPDATE OF payment_status ON store_order_meta
BEGIN
 UPDATE dd_voucher_usage SET status='used'
 WHERE order_id=NEW.order_id AND status='reserved'
 AND voucher_id IN (SELECT id FROM dd_vouchers WHERE kind='points')
 AND NEW.payment_status IN ('paid','refunded');
 UPDATE dd_voucher_usage SET status='released'
 WHERE order_id=NEW.order_id AND status='reserved'
 AND voucher_id IN (SELECT id FROM dd_vouchers WHERE kind='points')
 AND NEW.payment_status='unpaid'
 AND EXISTS (SELECT 1 FROM store_orders WHERE id=NEW.order_id AND status='cancelled' AND paid_at IS NULL);
END;
