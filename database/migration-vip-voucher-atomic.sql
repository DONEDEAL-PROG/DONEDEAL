-- Apply after wallet projection. Preview issuance remains disabled.
CREATE TABLE IF NOT EXISTS dd_vip_voucher_rules (
 id INTEGER PRIMARY KEY CHECK(id=1),
 minimum_points INTEGER NOT NULL CHECK(minimum_points BETWEEN 1 AND 100000000),
 validity_days INTEGER NOT NULL CHECK(validity_days BETWEEN 1 AND 365),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1))
);
INSERT OR IGNORE INTO dd_vip_voucher_rules VALUES(1,1,30,0);
CREATE TRIGGER IF NOT EXISTS dd_vip_voucher_atomic
BEFORE INSERT ON dd_vouchers WHEN NEW.kind='points'
BEGIN
 SELECT CASE WHEN NOT EXISTS(
 SELECT 1 FROM dd_vip_members m JOIN dd_vip_wallet_projection w ON w.member_id=m.id
 JOIN dd_vip_voucher_rules r ON r.id=1 JOIN dd_vip_settings s ON s.id=1
 WHERE m.id=NEW.member_id AND m.status='active'
 AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))
 AND r.enabled=1 AND NEW.enabled=1 AND NEW.usage_limit=1
 AND NEW.value%s.point_value_centavos=0
 AND NEW.value/s.point_value_centavos BETWEEN r.minimum_points AND 100000000
 AND w.projected_spendable_points>=NEW.value/s.point_value_centavos
 AND NEW.min_spend_centavos=NEW.value
 AND NEW.expires_at=datetime('now','+'||r.validity_days||' days')
 ) THEN RAISE(ABORT,'Voucher unavailable or insufficient points') END;
 INSERT INTO dd_points_ledger(id,member_id,kind,points,source_key)
 SELECT NEW.debit_id,NEW.member_id,'redeem',-NEW.value/point_value_centavos,'voucher:'||NEW.id FROM dd_vip_settings WHERE id=1;
 INSERT INTO dd_points_allocations(debit_id,credit_id,points)
 SELECT NEW.debit_id,credit_id,MIN(remaining_points,cost-prior)
 FROM (
 SELECT l.credit_id,l.remaining_points,NEW.value/s.point_value_centavos AS cost,
 COALESCE(SUM(l.remaining_points) OVER (ORDER BY julianday(l.created_at),l.credit_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS prior
 FROM dd_vip_point_lots l JOIN dd_vip_settings s ON s.id=1
 WHERE l.member_id=NEW.member_id AND l.reversed=0 AND l.remaining_points>0 AND julianday(l.expires_at)>julianday('now')
 ) WHERE prior<cost;
 SELECT CASE WHEN COALESCE((SELECT SUM(points) FROM dd_points_allocations WHERE debit_id=NEW.debit_id),0)<>(SELECT NEW.value/point_value_centavos FROM dd_vip_settings WHERE id=1)
 THEN RAISE(ABORT,'Allocation mismatch') END;
END;
