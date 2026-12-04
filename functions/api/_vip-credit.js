import {vipEnabled} from './_vip-feature-gate.js';
// Append to the same D1 batch as the order status updates.
export function vipCredit(request,env,id){
 const enabled=vipEnabled(request,env);
 const host=new URL(request.url).hostname;
 if(!enabled&&!(env.VIP_TEST_MODE!=='true'&&env.VIP_PRODUCTION_HOST&&host===env.VIP_PRODUCTION_HOST&&!host.endsWith('.pages.dev')))return [];
 const db=env.DB;
 const reversal=db.prepare(`INSERT INTO dd_points_ledger(id,member_id,kind,points,qualifying_delta,source_key,order_id)
 SELECT 'reverse:'||p.order_id,p.member_id,'reverse',-p.points,-p.qualifying_delta,'reverse:'||p.order_id,p.order_id FROM dd_points_ledger p JOIN store_order_meta x ON x.order_id=p.order_id WHERE p.order_id=? AND p.kind='earn' AND x.payment_status='refunded' ON CONFLICT(source_key) DO NOTHING`).bind(id);
 if(!enabled)return [reversal];
 return [reversal,
 db.prepare(`INSERT INTO dd_points_ledger(id,member_id,kind,points,qualifying_delta,source_key,order_id,expires_at)
 SELECT 'earn:'||l.order_id,l.member_id,'earn',CAST(l.eligible_centavos*l.earn_bps/1000000 AS INTEGER),CAST(l.eligible_centavos*l.earn_bps/1000000 AS INTEGER),'earn:'||l.order_id,l.order_id,datetime('now','+24 months')
 FROM dd_vip_order_links l JOIN store_orders o ON o.id=l.order_id JOIN store_order_meta x ON x.order_id=o.id JOIN dd_vip_members m ON m.id=l.member_id
 WHERE l.order_id=? AND o.status='delivered' AND x.payment_status='paid' AND NOT EXISTS(SELECT 1 FROM dd_points_ledger r WHERE r.source_key='reverse:'||l.order_id) AND m.status<>'suspended' AND l.eligible_centavos*l.earn_bps>=1000000
 ON CONFLICT(source_key) DO NOTHING`).bind(id),
 db.prepare(`UPDATE dd_vip_members SET tier_id=(SELECT t.id FROM dd_vip_tiers t WHERE t.invite_only=0 AND t.qualifying_points<= (SELECT COALESCE(SUM(p.qualifying_delta),0) FROM dd_points_ledger p WHERE p.member_id=dd_vip_members.id) ORDER BY t.rank DESC LIMIT 1)
 WHERE id=(SELECT member_id FROM dd_vip_order_links WHERE order_id=?) AND status='active' AND tier_id<>'elite'
 AND EXISTS(SELECT 1 FROM dd_points_ledger WHERE source_key='earn:'||?)
 AND EXISTS(SELECT 1 FROM dd_vip_tiers t WHERE t.invite_only=0 AND t.rank>(SELECT rank FROM dd_vip_tiers WHERE id=dd_vip_members.tier_id) AND t.qualifying_points<=(SELECT COALESCE(SUM(p.qualifying_delta),0) FROM dd_points_ledger p WHERE p.member_id=dd_vip_members.id))`).bind(id,id)
 ];
}
