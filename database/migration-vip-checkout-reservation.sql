-- Preview only. Apply after migration-vip-voucher-atomic.sql.
-- No checkout behavior is enabled by this migration alone.
CREATE UNIQUE INDEX IF NOT EXISTS dd_points_voucher_single_active_usage
ON dd_voucher_usage(voucher_id)
WHERE status IN ('reserved','used');
CREATE UNIQUE INDEX IF NOT EXISTS dd_points_voucher_single_order_usage
ON dd_voucher_usage(order_id)
WHERE status IN ('reserved','used');
CREATE TRIGGER IF NOT EXISTS dd_vip_checkout_reservation_guard
BEFORE INSERT ON dd_voucher_usage
BEGIN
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
-- reservation in one D1 batch. Lifecycle transitions are a separate step.
