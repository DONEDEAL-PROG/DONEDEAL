-- Preview only. No public API activation. Apply after wallet projection.
CREATE TRIGGER IF NOT EXISTS dd_vip_reward_atomic
BEFORE INSERT ON dd_reward_redemptions
BEGIN
 SELECT CASE WHEN NEW.status<>'pending' OR NOT EXISTS(
 SELECT 1 FROM dd_vip_members m JOIN dd_vip_tiers t ON t.id=m.tier_id
 JOIN dd_rewards_catalog r ON r.id=NEW.reward_id
 JOIN dd_vip_wallet_projection w ON w.member_id=m.id
 WHERE m.id=NEW.member_id AND m.status='active'
 AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))
 AND r.enabled=1 AND r.stock>0 AND t.rank>=r.min_tier_rank
 AND r.points_cost=NEW.points_cost AND w.projected_spendable_points>=NEW.points_cost
 ) THEN RAISE(ABORT,'Reward unavailable or insufficient points') END;
 INSERT INTO dd_points_ledger(id,member_id,kind,points,source_key)
 VALUES(NEW.debit_id,NEW.member_id,'redeem',-NEW.points_cost,'reward:'||NEW.id);
 INSERT INTO dd_points_allocations(debit_id,credit_id,points)
 SELECT NEW.debit_id,credit_id,MIN(remaining_points,NEW.points_cost-prior)
 FROM (
 SELECT credit_id,remaining_points,COALESCE(SUM(remaining_points) OVER (
 ORDER BY julianday(created_at),credit_id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS prior
 FROM dd_vip_point_lots WHERE member_id=NEW.member_id AND reversed=0
 AND remaining_points>0 AND julianday(expires_at)>julianday('now')
 ) WHERE prior<NEW.points_cost;
 SELECT CASE WHEN COALESCE((SELECT SUM(points) FROM dd_points_allocations WHERE debit_id=NEW.debit_id),0)<>NEW.points_cost
 THEN RAISE(ABORT,'Allocation mismatch') END;
 UPDATE dd_rewards_catalog SET stock=stock-1 WHERE id=NEW.reward_id AND stock>0;
 SELECT CASE WHEN changes()<>1 THEN RAISE(ABORT,'Stock unavailable') END;
END;
-- A single INSERT into dd_reward_redemptions creates the debit, allocates
-- oldest eligible earning lots and reserves stock atomically.
-- API must authenticate ownership, use stable request IDs and reject replay
-- with mismatched payload. Cancellation/restoration remains disabled.
