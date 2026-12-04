import {allowed,reply,originOK} from './_auth.js';
export async function onRequestGet({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 try{return reply({invitations:(await env.DB.prepare('SELECT i.id,i.status,i.created_at,i.expires_at,c.email FROM dd_vip_invitations i JOIN dd_vip_members m ON m.id=i.member_id JOIN dd_customer_identities c ON c.id=m.identity_subject ORDER BY i.created_at DESC LIMIT 100').all()).results})}catch{return reply({error:'Invitations unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Forbidden'},403);
 try{const b=await request.json(),db=env.DB;
 if(b.action==='invite'){
 const c=await db.prepare('SELECT id FROM dd_customer_identities WHERE email=? COLLATE NOCASE').bind(String(b.email||'').trim()).first();
 if(!c)return reply({error:'Verified customer account required'},404);
 await db.batch([
 db.prepare("INSERT INTO dd_vip_members(id,identity_subject,tier_id,status) VALUES(?,?,'silver','pending') ON CONFLICT(identity_subject) DO NOTHING").bind(crypto.randomUUID(),c.id),
 db.prepare("UPDATE dd_vip_invitations SET status='expired' WHERE status='pending' AND expires_at<=CURRENT_TIMESTAMP AND member_id=(SELECT id FROM dd_vip_members WHERE identity_subject=?)").bind(c.id),
 db.prepare("INSERT INTO dd_vip_invitations(id,member_id,invited_by,expires_at) SELECT ?,id,'admin',datetime('now','+30 days') FROM dd_vip_members WHERE identity_subject=? AND tier_id<>'elite' AND status<>'suspended' AND NOT EXISTS(SELECT 1 FROM dd_vip_invitations WHERE member_id=dd_vip_members.id AND status='pending')").bind(crypto.randomUUID(),c.id)
 ]);
 return reply({ok:true});
 }
 if(b.action==='revoke'){
 const r=await db.prepare("UPDATE dd_vip_invitations SET status='revoked' WHERE id=? AND status='pending'").bind(String(b.id||'')).run();
 return r.meta.changes?reply({ok:true}):reply({error:'Pending invitation not found'},404);
 }
 return reply({error:'Unknown action'},400);
 }catch{return reply({error:'Unable to manage invitation'},503)}
}
