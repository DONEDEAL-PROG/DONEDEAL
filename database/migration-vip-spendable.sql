-- Apply after migration-vip-point-balances.sql, preview only.
-- Supports earning lots, FIFO redemption allocations and full refund reversals.
-- Fail closed for unsupported adjustments, restores or explicit expiry debits.
CREATE VIEW IF NOT EXISTS dd_vip_wallet_projection AS
WITH debt AS (
 SELECT l.member_id,SUM(l.original_points-l.remaining_points) AS points
 FROM dd_vip_point_lots l WHERE l.reversed=1 GROUP BY l.member_id
), unsupported AS (
 SELECT member_id,COUNT(*) AS entries FROM dd_points_ledger
 WHERE kind IN ('adjust','restore','expire') GROUP BY member_id
), incomplete AS (
 SELECT p.member_id,COUNT(*) AS entries FROM dd_points_ledger p
 WHERE p.kind='redeem' AND -p.points<>COALESCE(
 (SELECT SUM(a.points) FROM dd_points_allocations a WHERE a.debit_id=p.id),0)
 GROUP BY p.member_id
)
SELECT m.id AS member_id,
 COALESCE(b.unexpired_earning_points,0) AS unexpired_points,
 COALESCE(b.expired_earning_points,0) AS expired_points,
 COALESCE(d.points,0) AS refund_debt,
 CASE WHEN COALESCE(u.entries,0)>0 OR COALESCE(i.entries,0)>0 THEN NULL
 ELSE MAX(0,COALESCE(b.unexpired_earning_points,0)-COALESCE(d.points,0)) END AS projected_spendable_points,
 b.next_expiry
FROM dd_vip_members m
LEFT JOIN dd_vip_earning_balances b ON b.member_id=m.id
LEFT JOIN debt d ON d.member_id=m.id
LEFT JOIN unsupported u ON u.member_id=m.id
LEFT JOIN incomplete i ON i.member_id=m.id;
-- Projection only. Do not authorize debits until atomic allocation and integrity
-- checks are implemented and tested. No production activation.
