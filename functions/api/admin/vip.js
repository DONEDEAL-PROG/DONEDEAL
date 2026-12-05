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
  }else if(b.action==='member_tier'){
 if(typeof b.id!=='string'||b.id.length>100||!['silver','gold','platinum','elite','auto'].includes(b.tier)||b.confirmation!==true)return reply({error:'Invalid member tier or confirmation'},400);
 const member=await db.prepare("SELECT id,tier_id,status FROM dd_vip_members WHERE id=?").bind(b.id).first();
 if(!member||member.status!=='active')return reply({error:'Active member required'},404);
 await db.prepare("CREATE TABLE IF NOT EXISTS dd_vip_manual_tiers (member_id TEXT PRIMARY KEY,tier_id TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS dd_vip_tier_audit (id TEXT PRIMARY KEY,member_id TEXT NOT NULL,previous_tier TEXT NOT NULL,new_tier TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP)").run();
 await db.prepare("CREATE TRIGGER IF NOT EXISTS dd_vip_manual_tier_guard AFTER UPDATE OF tier_id ON dd_vip_members WHEN EXISTS (SELECT 1 FROM dd_vip_manual_tiers WHERE member_id=NEW.id AND tier_id<>NEW.tier_id) BEGIN UPDATE dd_vip_members SET tier_id=(SELECT tier_id FROM dd_vip_manual_tiers WHERE member_id=NEW.id) WHERE id=NEW.id; END").run();
 if(b.tier==='elite'){
 if(member.tier_id==='elite')return reply({error:'Member is already Black Elite'},409);
 await db.batch([db.prepare("UPDATE dd_vip_invitations SET status='expired' WHERE member_id=? AND status='pending' AND expires_at<=CURRENT_TIMESTAMP").bind(b.id),db.prepare("INSERT INTO dd_vip_invitations(id,member_id,invited_by,expires_at) SELECT ?,id,'admin',datetime('now','+30 days') FROM dd_vip_members WHERE id=? AND status='active' AND tier_id<>'elite' AND NOT EXISTS(SELECT 1 FROM dd_vip_invitations WHERE member_id=dd_vip_members.id AND status='pending')").bind(crypto.randomUUID(),b.id)]);
 return reply({ok:true,invitation:true});
 }
 const automatic=await db.prepare("SELECT id FROM dd_vip_tiers WHERE id IN ('silver','gold','platinum') AND qualifying_points <= (SELECT COALESCE(SUM(qualifying_delta),0) FROM dd_points_ledger WHERE member_id=?) ORDER BY rank DESC LIMIT 1").bind(b.id).first();
 const target=b.tier==='auto'?(automatic?.id||'silver'):b.tier;
 await db.batch([b.tier==='auto'?db.prepare('DELETE FROM dd_vip_manual_tiers WHERE member_id=?').bind(b.id):db.prepare('INSERT INTO dd_vip_manual_tiers(member_id,tier_id) VALUES(?,?) ON CONFLICT(member_id) DO UPDATE SET tier_id=excluded.tier_id').bind(b.id,target),db.prepare('UPDATE dd_vip_members SET tier_id=? WHERE id=?').bind(target,b.id),db.prepare('INSERT INTO dd_vip_tier_audit(id,member_id,previous_tier,new_tier) VALUES(?,?,?,?)').bind(crypto.randomUUID(),b.id,member.tier_id,b.tier)]);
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
