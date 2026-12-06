import {onRequestGet as getCustomerSession, token as sessionToken} from '../vip/session.js';
import {emailReset} from './_email-reset.js';
import {json,originOK,ready,uuid,hash,profile,seal,openProfile,ownsProfile,validRecords,now,auditSQL,rate} from './_util.js';
export async function onRequestPost({request,env}){
 if(!originOK(request))return json({error:'Origin not allowed'},403);
 if(!ready(env))return json({error:'PIN recovery is not configured yet. Please contact customer support.'},503);
 if(!String(request.headers.get('content-type')||'').includes('application/json'))return json({error:'Invalid request'},415);
 if(Number(request.headers.get('content-length')||0)>260000)return json({error:'Request too large'},413);
 try{
  const raw=await request.text();if(raw.length>260000)return json({error:'Request too large'},413);const b=JSON.parse(raw);
  if(['checkout_save','checkout_load'].includes(b.action)){
   if(!uuid(b.profile_id)||!await rate(request,env,'checkout-defaults',60,3600))return json({error:'Saved checkout details unavailable.'},429);
   const secret=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');
   if(!/^[a-f0-9]{64}$/.test(secret))return json({error:'Invalid browser credential.'},401);
   const sessionResponse=await getCustomerSession({request,env});
   if(!sessionResponse.ok)return json({error:'Unable to verify your session.'},503);
   const session=await sessionResponse.json();
   if(session.vip_linked!==true||!session.customer?.id)return json({error:'Verify your VIP email to use saved checkout details.'},401);
   const owner='checkout:member:'+session.customer.id;
   const db=env.DB,digest=await hash(secret);
   const existing=await db.prepare('SELECT * FROM dd_pin_profiles WHERE id=?').bind(b.profile_id).first();
   if(existing&&(existing.device_hash!==digest||(await openProfile(existing.encrypted_data,env,b.profile_id)).owner!==owner))
    return json({error:'These details are unavailable for this account.'},403);
   if(b.action==='checkout_load'){
    const saved=existing?await openProfile(existing.encrypted_data,env,b.profile_id):null;
    return json({details:saved?.records.doneDealCheckoutDetailsV1||null});
   }
   const records={doneDealCheckoutDetailsV1:b.details};
   if(!validRecords(records)||typeof b.details!=='string'||b.details.length>4000)return json({error:'Invalid checkout details.'},400);
   const encrypted=await seal(records,env,b.profile_id,owner);
   const saved=await db.prepare(`INSERT INTO dd_pin_profiles(id,device_hash,encrypted_data,created_at,updated_at)
    VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET encrypted_data=excluded.encrypted_data,updated_at=excluded.updated_at
    WHERE device_hash=excluded.device_hash AND dd_pin_profiles.encrypted_data=?`).bind(b.profile_id,digest,encrypted,now(),now(),existing?.encrypted_data??null).run();
   return saved.meta?.changes?json({ok:true}):json({error:'Unable to save checkout details.'},403);
  }
  if(b.action==='backup'){
   if(!await rate(request,env,'backup',240,3600))return json({error:'Too many backup attempts. Please try later.'},429);
   if(!uuid(b.profile_id)||!validRecords(b.records))return json({error:'Invalid recovery backup'},400);
   const secret=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(!/^[a-f0-9]{64}$/.test(secret))return json({error:'Invalid browser credential'},401);
   const existing=await env.DB.prepare('SELECT id,device_hash,encrypted_data FROM dd_pin_profiles WHERE id=?').bind(b.profile_id).first(),digest=await hash(secret);
   if(existing&&existing.device_hash!==digest)return json({error:'Browser credential mismatch'},403);
   // Freeze backups while recovery is pending/approved, so a forgotten-PIN backup cannot be overwritten.
   if(existing){const pending=await env.DB.prepare("SELECT id FROM dd_pin_recovery_requests WHERE profile_id=? AND (status='pending' OR (status='approved' AND expires_at>?)) LIMIT 1").bind(b.profile_id,now()).first();if(pending)return json({ok:true,frozen:true})}
   if(!existing&&!await rate(request,env,'registration',10,86400))return json({error:'Too many recovery registrations. Please contact support.'},429);
   const sessionResponse=await getCustomerSession({request,env});
   if(!sessionResponse.ok)return json({error:'Unable to verify your account.'},503);
   const session=await sessionResponse.json();
   const customer=session.authenticated===true?session.customer:null;
   const saved=existing?await openProfile(existing.encrypted_data,env,b.profile_id):null;
   if(saved?.owner&&!ownsProfile(saved,customer))return json({error:'This backup belongs to another account.'},403);
   const owner=saved?.owner||(b.member_scope===true&&customer&&(!saved||ownsProfile(saved,customer))?customer.id:!customer&&b.guest_scope===true&&!existing?'guest-vault':null);
   const encrypted=await seal(b.records,env,b.profile_id,owner);
   const result=await env.DB.prepare('INSERT INTO dd_pin_profiles(id,device_hash,encrypted_data,created_at,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET encrypted_data=excluded.encrypted_data,updated_at=excluded.updated_at WHERE device_hash=excluded.device_hash').bind(b.profile_id,digest,encrypted,now(),now()).run();if(!result.meta?.changes)return json({error:'Backup could not be authorized'},403);
   return json({ok:true});
  }
  const p=await profile(request,env,b.profile_id);if(!p)return json({error:'No recovery backup is registered for this browser. Contact support.'},404);
  const memberAction=['claim_legacy','checkout_details','email_request','email_verify'].includes(b.action);
  const saved=await openProfile(p.encrypted_data,env,p.id);
  if(saved.owner?.startsWith('checkout:'))return json({error:'This profile is for checkout only.'},403);
  if(memberAction||saved.owner){
   const emailAction=b.action==='email_request'||b.action==='email_verify';
   const sessionResponse=await getCustomerSession({request,env});
   if(!sessionResponse.ok)return json({error:'Unable to verify your account.'},503);
   const session=await sessionResponse.json();
   const customer=session.authenticated===true?session.customer:null;
   if(b.action==='checkout_details'&&(session.vip_linked!==true||!customer?.id))return json({error:'Verify your VIP email to use saved checkout details.'},401);
   if(!customer&&emailAction&&(!saved.owner||saved.owner==='guest-vault')){
    if(!await rate(request,env,b.action,60,3600))return json({error:'Try again later.'},429);
    return emailReset(request,env,b,null,null,p.id,saved.records);
   }
   if(!customer&&saved.owner!=='guest-vault')return json({error:'Sign in to use your saved details.'},401);
   if(!(saved.owner==='guest-vault'&&!customer)&&!ownsProfile(saved,customer))return json({error:'These saved details could not be verified for your account.'},403);
   if(memberAction){
    if(!await rate(request,env,b.action,60,3600))return json({error:'Try again later.'},429);
    if(b.action==='claim_legacy')return json({ok:true});
    if(b.action==='checkout_details')return json({details:saved.records.doneDealCheckoutDetailsV1||null});
    return emailReset(request,env,b,customer,sessionToken(request),p.id,saved.records);
   }
  }
  if(b.action==='request'){
   if(!await rate(request,env,'request',20,86400))return json({error:'Too many requests. Please contact support.'},429);
   const pending=await env.DB.prepare("SELECT id,status,created_at,expires_at FROM dd_pin_recovery_requests WHERE profile_id=? AND (status='pending' OR (status='approved' AND expires_at>?)) ORDER BY created_at DESC LIMIT 1").bind(p.id,now()).first();if(pending)return json({request:pending});
   const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM dd_pin_recovery_requests WHERE profile_id=? AND created_at>?').bind(p.id,now()-86400).first();if(Number(count?.n)>=3)return json({error:'Too many recovery requests. Please contact support.'},429);
   const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO dd_pin_recovery_requests(id,profile_id,status,created_at) VALUES(?,?,?,?)').bind(id,p.id,'pending',now()).run();return json({request:{id,status:'pending',created_at:now()}},201);
  }
  if(b.action==='status'){const row=await env.DB.prepare('SELECT id,status,created_at,expires_at FROM dd_pin_recovery_requests WHERE profile_id=? ORDER BY created_at DESC,rowid DESC LIMIT 1').bind(p.id).first();return json({request:row||null})}
  if(b.action==='redeem'){
   if(!await rate(request,env,'redeem',60,3600))return json({error:'Too many recovery attempts. Please try later.'},429);
   if(!uuid(b.request_id))return json({error:'Invalid recovery request.'},400);
   const row=await env.DB.prepare('SELECT * FROM dd_pin_recovery_requests WHERE id=? AND profile_id=?').bind(b.request_id,p.id).first();if(!row||row.status!=='approved'||row.expires_at<=now()||row.attempts>=5)return json({error:'This recovery approval is unavailable or expired. Ask support to review your request again.'},409);
   const records=saved.records;
   // RETURNING prevents simultaneous requests from redeeming the same approval twice.
   const used=await env.DB.prepare("UPDATE dd_pin_recovery_requests SET status='used',used_at=?,code_hash=NULL WHERE id=? AND profile_id=? AND status='approved' AND expires_at>? AND attempts<5 RETURNING id").bind(now(),row.id,p.id,now()).first();if(!used)return json({error:'This code has already been used or expired.'},409);
   return json({ok:true,records});
  }
  return json({error:'Unknown action'},400);
 }catch(e){console.error('PIN recovery operation failed');return json({error:'PIN recovery is temporarily unavailable. Please contact support.'},503)}
}
