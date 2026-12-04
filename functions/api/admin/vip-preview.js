import {allowed,reply,originOK} from './_auth.js';
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Forbidden'},403);
 if(env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return reply({error:'Preview simulation disabled'},403);
 try{
 const b=await request.json();
 if(typeof b.email!=='string'||b.email.length>160||!['silver','gold','platinum'].includes(b.tier))return reply({error:'Invalid test account or tier'},400);
 const db=env.DB,c=await db.prepare('SELECT id FROM dd_customer_identities WHERE email=? COLLATE NOCASE AND verified_at IS NOT NULL').bind(b.email.trim()).first();
 if(!c)return reply({error:'Verified customer required'},404);
 const r=await db.prepare("INSERT INTO dd_vip_members(id,identity_subject,tier_id,status,paid_until) VALUES(?,?,?,'active',strftime('%Y-%m-%dT%H:%M:%SZ','now','+30 days')) ON CONFLICT(identity_subject) DO UPDATE SET tier_id=excluded.tier_id,status='active',paid_until=excluded.paid_until WHERE dd_vip_members.tier_id<>'elite' AND dd_vip_members.status<>'suspended'").bind(crypto.randomUUID(),c.id,b.tier).run();
 return r.meta.changes?reply({ok:true,simulation:true}):reply({error:'Elite or suspended membership cannot be overwritten'},409);
 }catch{return reply({error:'Preview activation unavailable'},503)}
}
