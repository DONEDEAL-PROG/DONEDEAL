-- Preview first. Read-only views; no redemption activation.
-- Refunds consume the original earning lot, not unrelated credits.
CREATE VIEW IF NOT EXISTS dd_vip_point_lots AS
SELECT p.id AS credit_id,p.member_id,p.created_at,p.expires_at,
 p.points AS original_points,
 MAX(0,p.points-COALESCE((SELECT SUM(a.points) FROM dd_points_allocations a WHERE a.credit_id=p.id),0)) AS remaining_points,
 CASE WHEN p.kind='earn' AND EXISTS(SELECT 1 FROM dd_points_ledger r WHERE r.member_id=p.member_id AND r.kind='reverse' AND r.source_key='reverse:'||p.order_id) THEN 1 ELSE 0 END AS reversed
FROM dd_points_ledger p WHERE p.kind='earn';
CREATE VIEW IF NOT EXISTS dd_vip_earning_balances AS
SELECT member_id,
 SUM(CASE WHEN reversed=0 AND julianday(expires_at)>julianday('now') THEN remaining_points ELSE 0 END) AS unexpired_earning_points,
 SUM(CASE WHEN reversed=0 AND julianday(expires_at)<=julianday('now') THEN remaining_points ELSE 0 END) AS expired_earning_points,
 MIN(CASE WHEN reversed=0 AND remaining_points>0 AND julianday(expires_at)>julianday('now') THEN expires_at END) AS next_expiry
FROM dd_vip_point_lots GROUP BY member_id;
-- These views describe earning lots only, not a spendable wallet.
-- Refund debt, adjustments, restores and atomic FIFO debit allocation
-- must be reconciled before enabling redemption.
