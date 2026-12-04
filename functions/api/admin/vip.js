import {vipEnabled,vipProduction,vipVouchersEnabled} from '../_vip-feature-gate.js';
import {allowed,reply,originOK} from './_auth.js';
export async function onRequestGet({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 try{const queries=['SELECT * FROM dd_vip_settings','SELECT * FROM dd_vip_tiers ORDER BY rank','SELECT * FROM dd_rewards_catalog ORDER BY title','SELECT m.id,c.email,m.tier_id,m.status,(SELECT COALESCE(SUM(p.qualifying_delta),0) FROM dd_points_ledger p WHERE p.member_id=m.id) AS qualifying_points FROM dd_vip_members m LEFT JOIN dd_customer_identities c ON c.id=m.identity_subject ORDER BY m.created_at DESC LIMIT 100','SELECT id,email,verified_at FROM dd_customer_identities ORDER BY created_at DESC LIMIT 100'];
 const rows=await env.DB.batch(queries.map(q=>env.DB.prepare(q)));
 return reply(Object.fromEntries(['settings','tiers','rewards','members','accounts'].map((k,i)=>[k,rows[i].results])));
 }catch{return reply({error:'VIP database unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Forbidden'},403);
 try{const b=await request.json(),db=env.DB;
 const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(b.action==='voucher_settings'||b.action==='voucher_status'||b.action==='voucher_activation'){
 if(!vipEnabled(request,env))return reply({error:'VIP unavailable'},403);
 const ready=vipVouchersEnabled(request,env)&&!!await db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='dd_vip_voucher_atomic'").first();
 if(b.action==='voucher_activation'){
 if(!integer(b.enabled,0,1))return reply({error:'Invalid activation'},400);
 if(b.enabled===1&&(!ready||b.confirmation!==(vipProduction(request,env)?'ENABLE PRODUCTION VOUCHERS':'ENABLE PREVIEW VOUCHERS')))return reply({error:'Feature gate, atomic trigger and explicit confirmation required'},403);
 const result=await db.prepare('UPDATE dd_vip_voucher_rules SET enabled=? WHERE id=1').bind(b.enabled).run();
 if(!result.meta.changes)return reply({error:'Voucher rules unavailable'},503);
 return reply({ok:true});
 }
 if(b.action==='voucher_status'){
 const rules=await db.prepare('SELECT r.*,s.point_value_centavos FROM dd_vip_voucher_rules r JOIN dd_vip_settings s ON s.id=1 WHERE r.id=1').first();
 const vouchers=(await db.prepare("SELECT v.id,v.value,v.expires_at,CASE WHEN EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status='used') THEN 'used' WHEN EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status='reserved') THEN 'reserved' WHEN julianday(v.expires_at)<=julianday('now') THEN 'expired' WHEN v.enabled=0 THEN 'disabled' ELSE 'available' END AS status FROM dd_vouchers v WHERE v.kind='points' ORDER BY v.expires_at DESC LIMIT 100").all()).results;
 return reply({rules,vouchers,activation_ready:ready});
 }
 if(!integer(b.minimum_points,1,100000000)||!integer(b.validity_days,1,365))return reply({error:'Invalid voucher settings'},400);
 const result=await db.prepare('UPDATE dd_vip_voucher_rules SET minimum_points=?,validity_days=?,enabled=0 WHERE id=1').bind(b.minimum_points,b.validity_days).run();
 if(!result.meta.changes)return reply({error:'Voucher rules unavailable'},503);
 }else if(b.action==='tier'){
 if(!['silver','gold','platinum','elite'].includes(b.id)||!integer(b.earn_bps,0,10000)||!integer(b.qualifying_points,0,100000000)||(['silver','elite'].includes(b.id)&&b.qualifying_points!==0))return reply({error:'Invalid tier'},400);
 const tiers=(await db.prepare('SELECT id,qualifying_points FROM dd_vip_tiers').all()).results;const gold=b.id==='gold'?b.qualifying_points:tiers.find(t=>t.id==='gold').qualifying_points, platinum=b.id==='platinum'?b.qualifying_points:tiers.find(t=>t.id==='platinum').qualifying_points;
 if(gold<=0||platinum<=gold)return reply({error:'Thresholds must increase'},400);
 await db.prepare('UPDATE dd_vip_tiers SET earn_bps=?,qualifying_points=? WHERE id=?').bind(b.earn_bps,b.qualifying_points,b.id).run();
 }else if(b.action==='reward'){
 if(typeof b.title!=='string'||!b.title.trim()||b.title.length>150||!integer(b.points_cost,1,100000000)||!integer(b.stock,0,1000000)||!integer(b.min_tier_rank,1,4)||typeof b.description!=='string'||b.description.length>4000||typeof b.terms!=='string'||b.terms.length>4000)return reply({error:'Invalid reward'},400);
 const id=b.id||crypto.randomUUID();if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(id))return reply({error:'Invalid ID'},400);
 await db.prepare('INSERT INTO dd_rewards_catalog(id,title,description,points_cost,stock,min_tier_rank,terms,enabled) VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,points_cost=excluded.points_cost,stock=excluded.stock,min_tier_rank=excluded.min_tier_rank,terms=excluded.terms').bind(id,b.title.trim(),b.description,b.points_cost,b.stock,b.min_tier_rank,b.terms).run();
 }else if(b.action==='publish_reward'){
 if(env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return reply({error:'Preview only'},403);
 if(typeof b.id!=='string'||!integer(b.enabled,0,1))return reply({error:'Invalid reward status'},400);
 const result=await db.prepare('UPDATE dd_rewards_catalog SET enabled=? WHERE id=?').bind(b.enabled,b.id).run();
 if(!result.meta.changes)return reply({error:'Reward not found'},404);
 }else return reply({error:'Unknown action'},400);
 return reply({ok:true});
 }catch{return reply({error:'Unable to save VIP configuration'},503)}
}
