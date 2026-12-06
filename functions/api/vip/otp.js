import {vipEnabled} from '../_vip-feature-gate.js';
import {auctionPreview} from '../_auctions.js';
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export async function mac(secret,s){const k=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(s)))}
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
export async function limit(db,bucket,window,max){const r=await db.prepare('INSERT INTO dd_customer_auth_limits(bucket,window_start,attempts) VALUES(?,?,1) ON CONFLICT(bucket,window_start) DO UPDATE SET attempts=attempts+1 WHERE attempts<? RETURNING attempts').bind(bucket,window,max).first();return !!r}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 if(!vipEnabled(request,env)&&!auctionPreview(request,env))return reply({error:'VIP login coming soon'},503);
 if(env.VIP_AUTH_ENABLED!=='true'||!env.VIP_OTP_SECRET||env.VIP_OTP_SECRET.length<32||!env.RESEND_API_KEY||!env.VIP_EMAIL_FROM)return reply({error:'VIP login coming soon'},503);
 try{
 const body=await request.json(),email=String(body.email||'').trim().toLowerCase();
 if(email.length>160||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return reply({error:'Invalid email'},400);
 const now=Math.floor(Date.now()/1000),window=Math.floor(now/900)*900,db=env.DB;
 const ip=request.headers.get('CF-Connecting-IP')||'unknown';
 if(!await limit(db,await mac(env.VIP_OTP_SECRET,'ip:'+ip),window,30))return reply({error:'Try again later'},429);
 if(body.action==='request'){
 if(!await limit(db,await mac(env.VIP_OTP_SECRET,'send:'+email),window,3))return reply({error:'Try again later'},429);
 const id=random();let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0]}while(n>=4294000000);
 const code=String(n%1000000).padStart(6,'0'),digest=await mac(env.VIP_OTP_SECRET,id+':'+email+':'+code);
 await db.prepare('INSERT INTO dd_customer_otp(id,email,code_mac,expires_at,created_at) VALUES(?,?,?,?,?)').bind(id,email,digest,now+600,now).run();
 const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.VIP_EMAIL_FROM,to:[email],subject:'Your DONEDEAL verification code',text:'Your verification code is '+code+'. It expires in 10 minutes. Do not share this code.'})});
 if(!sent.ok){await db.prepare('DELETE FROM dd_customer_otp WHERE id=?').bind(id).run();return reply({error:'Unable to send verification code'},503)}
 return reply({challenge:id});
 }
 if(body.action!=='verify'||!/^[a-f0-9]{64}$/.test(body.challenge||'')||!/^\d{6}$/.test(body.code||''))return reply({error:'Invalid verification request'},400);
 if(!await limit(db,await mac(env.VIP_OTP_SECRET,'verify:'+email),window,15))return reply({error:'Try again later'},429);
 const digest=await mac(env.VIP_OTP_SECRET,body.challenge+':'+email+':'+body.code);
 const row=await db.prepare('UPDATE dd_customer_otp SET attempts=attempts+1, consumed_at=CASE WHEN code_mac=? THEN ? ELSE NULL END WHERE id=? AND email=? AND consumed_at IS NULL AND expires_at>? AND attempts<5 RETURNING consumed_at').bind(digest,now,body.challenge,email,now).first();
 if(!row||row.consumed_at!==now)return reply({error:'Invalid or expired code'},400);
 if(body.flow==='login'){
 const existing=await db.prepare('SELECT id FROM dd_customer_identities WHERE email=?').bind(email).first();
 if(!existing)return reply({error:'No account uses this email. Choose Sign in to create an account.'},400);
 }
 const conflict=body.flow==='signup'?'DO NOTHING':'DO UPDATE SET verified_at=CURRENT_TIMESTAMP';
 const customer=await db.prepare('INSERT INTO dd_customer_identities(id,email,verified_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(email) '+conflict+' RETURNING id').bind(crypto.randomUUID(),email).first();
 if(!customer)return reply({error:'You already have an account. Choose Log in to continue.'},409);
 const freePreview=vipEnabled(request,env)||auctionPreview(request,env);
 if(freePreview)await db.prepare("INSERT INTO dd_vip_members(id,identity_subject,tier_id,status) VALUES(?,?,'silver','active') ON CONFLICT(identity_subject) DO NOTHING").bind(crypto.randomUUID(),customer.id).run();
 const token=random();await db.prepare('INSERT INTO dd_customer_sessions(token_hash,customer_id,expires_at,created_at) VALUES(?,?,?,?)').bind(await hash(token),customer.id,now+604800,now).run();
 const expires=now+600;
 const credentialProof=body.flow==='login'||body.flow==='signup'
  ?expires+'.'+await mac(env.VIP_OTP_SECRET,'dd-credential-proof:'+token+':'+expires):undefined;
 const credentials=credentialProof?await db.prepare('SELECT username FROM dd_customer_credentials WHERE customer_id=?').bind(customer.id).first():null;
 return reply({authenticated:true,credential_proof:credentialProof,username:credentials?.username},200,{'Set-Cookie':'__Host-dd_customer='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800'});
 }catch{return reply({error:'Verification unavailable'},503)}
}
