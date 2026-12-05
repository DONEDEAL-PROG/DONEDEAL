import {allowed,originOK,reply} from './_auth.js';
import {verifyEmailCode} from '../pin-recovery/_email-reset.js';

export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Invalid origin'},403);
 if(!env.DB)return reply({error:'Database unavailable'},503);
 try{
  const body=await request.json();
  const current=typeof body.current_email==='string'?body.current_email.trim().toLowerCase():'';
  const next=typeof body.new_email==='string'?body.new_email.trim().toLowerCase():'';
  const valid=email=>email.length<=160&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  if(!valid(current)||!valid(next)||current===next||
     !['request','apply'].includes(body.action)||body.identity_checked!==true)
   return reply({error:'Verify the member and enter two different, valid email addresses.'},400);
  const db=env.DB;
  const member=await db.prepare(`SELECT c.id FROM dd_customer_identities c
   JOIN dd_vip_members m ON m.identity_subject=c.id WHERE c.email=? COLLATE NOCASE`).bind(current).first();
  if(!member)return reply({error:'VIP member not found.'},404);
  if(await db.prepare('SELECT 1 FROM dd_customer_identities WHERE email=? COLLATE NOCASE').bind(next).first())
   return reply({error:'The new email already belongs to an account.'},409);

  const adminCookie=(request.headers.get('Cookie')||'').split(';').map(value=>value.trim())
   .find(value=>value.startsWith('dd_admin='));
  const result=await verifyEmailCode(request,env,{
   purpose:'vip-email-change',bindingKey:JSON.stringify([member.id,current,next,adminCookie]),
   throttleKey:member.id,email:next,send:body.action==='request',challenge:body.challenge,code:body.code,
   subject:'Verify your new DONEDEAL VIP email',
   message:code=>'Your code for changing your DONEDEAL VIP email is '+code+
    '. It expires in 10 minutes. Provide it only to DONEDEAL Customer Support for the email change you requested.'
  });
  if(!result.ok||body.action==='request')return result;
  const [updated]=await db.batch([
   db.prepare(`UPDATE dd_customer_identities SET email=?,verified_at=CURRENT_TIMESTAMP
    WHERE id=? AND email=? COLLATE NOCASE
      AND NOT EXISTS(SELECT 1 FROM dd_customer_identities WHERE email=? COLLATE NOCASE)
    RETURNING id`).bind(next,member.id,current,next),
   db.prepare('DELETE FROM dd_customer_sessions WHERE customer_id=? AND changes()>0').bind(member.id),
   db.prepare(`DELETE FROM dd_customer_otp WHERE email=? AND EXISTS
    (SELECT 1 FROM dd_customer_identities WHERE id=? AND email=?)`).bind(current,member.id,next)
  ]);
  if(!updated.results?.length)return reply({error:'The account changed. Request a new code.'},409);
  return reply({ok:true});
 }catch{return reply({error:'Unable to change VIP email. Try again.'},503)}
}
