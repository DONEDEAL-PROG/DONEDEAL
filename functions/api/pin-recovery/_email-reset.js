import {mac,limit} from '../vip/otp.js';
import {json,hex,now} from './_util.js';

export async function verifyEmailCode(request,env,{purpose,bindingKey,throttleKey,email,subject,message,send,challenge,code}){
 const secret=env.VIP_OTP_SECRET;
 if(!secret||secret.length<32||!env.RESEND_API_KEY||!env.VIP_EMAIL_FROM)
  return json({error:'Email verification is temporarily unavailable.'},503);
 const time=now(),bucket=Math.floor(time/900)*900,db=env.DB;
 const binding=await mac(secret,purpose+':'+bindingKey);
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 if(!await limit(db,await mac(secret,purpose+':ip:'+ip),bucket,30))
  return json({error:'Try again later.'},429);

 if(send){
  if(!await limit(db,await mac(secret,purpose+':send:'+throttleKey),bucket,3))
   return json({error:'Too many codes requested. Try again later.'},429);
  const id=hex(crypto.getRandomValues(new Uint8Array(32)));
  let value;
  do{value=crypto.getRandomValues(new Uint32Array(1))[0]}while(value>=4294000000);
  const generatedCode=String(value%1000000).padStart(6,'0');
  const digest=await mac(secret,purpose+':code:'+id+':'+binding+':'+generatedCode);
  await db.prepare('INSERT INTO dd_customer_otp(id,email,code_mac,expires_at,created_at) VALUES(?,?,?,?,?)')
   .bind(id,binding,digest,time+600,time).run();
  try{
   const sent=await fetch('https://api.resend.com/emails',{
    method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:env.VIP_EMAIL_FROM,to:[email],subject,text:message(generatedCode)})
   });
   if(!sent.ok)throw Error('Email delivery failed');
  }catch{
   await db.prepare('DELETE FROM dd_customer_otp WHERE id=?').bind(id).run();
   return json({error:'Unable to send the verification code. Try again.'},503);
  }
  return json({challenge:id});
 }

 if(typeof challenge!=='string'||!(/^[a-f0-9]{64}$/).test(challenge)||
    typeof code!=='string'||!(/^\d{6}$/).test(code))return json({error:'Enter your six-digit code.'},400);
 if(!await limit(db,await mac(secret,purpose+':verify:'+throttleKey),bucket,15))
  return json({error:'Try again later.'},429);
 const digest=await mac(secret,purpose+':code:'+challenge+':'+binding+':'+code);
 const row=await db.prepare(`UPDATE dd_customer_otp
  SET attempts=attempts+1, consumed_at=CASE WHEN code_mac=? THEN ? ELSE NULL END
  WHERE id=? AND email=? AND consumed_at IS NULL AND expires_at>? AND attempts<5
  RETURNING consumed_at`).bind(digest,time,challenge,binding,time).first();
 if(!row||row.consumed_at!==time)return json({error:'Invalid or expired code.'},400);
 return json({verified:true});
}

export async function emailReset(request,env,body,customer,sessionToken,profileId,records){
 const email=customer?.email||savedContactEmail(records);
 if(!email)return json({error:'No email was saved with your guest details. Contact Customer Support for help.',support:true},422);
 const result=await verifyEmailCode(request,env,{
  purpose:'pin-reset',bindingKey:JSON.stringify([customer?.id||'guest',profileId,sessionToken||'',email]),
  throttleKey:customer?.id||profileId,email,send:body.action==='email_request',
  challenge:body.challenge,code:body.code,subject:'Your DONEDEAL PIN reset code',
  message:code=>'Your PIN reset code is '+code+'. It expires in 10 minutes. Do not share this code.'
 });
 if(!result.ok||body.action==='email_request')return result;
 return json({records});
}

function savedContactEmail(records){
 try{
  const value=JSON.parse(records.doneDealCheckoutDetailsV1||'{}').contact?.email;
  const email=typeof value==='string'?value.trim().toLowerCase():'';
  return email.length<=160&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)?email:'';
 }catch{return ''}
}
