import {limit,mac} from './otp.js';
import {token as sessionToken} from './session.js';
import {vipEnabled} from '../_vip-feature-gate.js';
import {auctionPreview} from '../_auctions.js';

const encoder=new TextEncoder();
const hex=bytes=>Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
const random=size=>hex(crypto.getRandomValues(new Uint8Array(size)));
const hash=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))));
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
const cookie=value=>'__Host-dd_customer='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800';
const usernameOK=value=>/^[a-z0-9_]{4,30}$/.test(value);
const passwordOK=value=>typeof value==='string'&&[...value].length>=8&&[...value].length<=128&&/[^\p{L}\p{N}\s]/u.test(value);
function equal(left,right){
 if(left.length!==right.length)return false;
 let difference=0;
 for(let i=0;i<left.length;i++)difference|=left.charCodeAt(i)^right.charCodeAt(i);
 return difference===0;
}
async function derive(password,salt,secret){
 const peppered=await mac(secret,'dd-password-v1:'+password);
 const key=await crypto.subtle.importKey('raw',encoder.encode(peppered),'PBKDF2',false,['deriveBits']);
 const digest=await crypto.subtle.deriveBits({
  name:'PBKDF2',hash:'SHA-256',iterations:100000,salt:encoder.encode(salt)
 },key,256);
 return hex(new Uint8Array(digest));
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 const secret=env.VIP_OTP_SECRET;
 if((!vipEnabled(request,env)&&!auctionPreview(request,env))||env.VIP_AUTH_ENABLED!=='true'||!secret||secret.length<32)
  return reply({error:'VIP login unavailable'},503);
 try{
  const db=env.DB,now=Math.floor(Date.now()/1000),window=Math.floor(now/900)*900;
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  if(!await limit(db,await mac(secret,'credentials-ip:'+ip),window,30))return reply({error:'Too many attempts. Try again later.'},429);
  const body=await request.json();
  const username=typeof body.username==='string'?body.username.trim().toLowerCase():'';
  const password=body.password;
  if(!usernameOK(username))return reply({error:'Use 4–30 letters, numbers, or underscores for your username.'},400);
  if(body.action==='login'){
   if(typeof password!=='string'||!password||password.length>256)return reply({error:'Invalid username or password.'},401);
   if(!await limit(db,await mac(secret,'credentials-login:'+username),window,10))return reply({error:'Too many attempts. Try again later.'},429);
   const row=await db.prepare(`SELECT c.customer_id,c.password_salt,c.password_hash FROM dd_customer_credentials c
    JOIN dd_vip_members m ON m.identity_subject=c.customer_id AND m.status='active' WHERE c.username=?`).bind(username).first();
   const actual=await derive(password,row?.password_salt||'00000000000000000000000000000000',secret);
   if(!row||!equal(actual,row.password_hash))return reply({error:'Invalid username or password.'},401);
   const next=random(32);
   const created=await db.prepare(`INSERT INTO dd_customer_sessions(token_hash,customer_id,expires_at,created_at)
    SELECT ?,customer_id,?,? FROM dd_customer_credentials WHERE customer_id=? AND password_hash=?`)
    .bind(await hash(next),now+604800,now,row.customer_id,row.password_hash).run();
   if(!created.meta?.changes)return reply({error:'Invalid username or password.'},401);
   return reply({authenticated:true},200,{'Set-Cookie':cookie(next)});
  }
  if(body.action!=='save')return reply({error:'Invalid request.'},400);
  const current=sessionToken(request);
  const proof=typeof body.proof==='string'?/^(\d{1,12})\.([a-f0-9]{64})$/.exec(body.proof):null;
  if(!current||!proof||Number(proof[1])<=now||!equal(proof[2],await mac(secret,'dd-credential-proof:'+current+':'+proof[1])))
   return reply({error:'Verify your email again before setting your password.'},401);
  if(!passwordOK(password))return reply({error:'Use 8–128 characters and at least one special character.'},400);
  const currentHash=await hash(current);
  const session=await db.prepare(`SELECT s.customer_id FROM dd_customer_sessions s JOIN dd_vip_members m
   ON m.identity_subject=s.customer_id AND m.status='active' WHERE s.token_hash=? AND s.expires_at>?`).bind(currentHash,now).first();
  if(!session)return reply({error:'Verify your email again before setting your password.'},401);
  const salt=random(16),digest=await derive(password,salt,secret),next=random(32);
  try{
   const results=await db.batch([
    db.prepare(`INSERT INTO dd_customer_credentials(customer_id,username,password_salt,password_hash)
     SELECT customer_id,?,?,? FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?
     ON CONFLICT(customer_id) DO UPDATE SET username=excluded.username,password_salt=excluded.password_salt,password_hash=excluded.password_hash`)
     .bind(username,salt,digest,currentHash,now),
    db.prepare('DELETE FROM dd_customer_sessions WHERE customer_id=? AND token_hash<>? AND EXISTS(SELECT 1 FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?)').bind(session.customer_id,currentHash,currentHash,now),
    db.prepare('UPDATE dd_customer_sessions SET token_hash=?,created_at=?,expires_at=? WHERE token_hash=? AND expires_at>?').bind(await hash(next),now,now+604800,currentHash,now)
   ]);
   if(!results[0].meta?.changes)return reply({error:'Verify your email again before setting your password.'},401);
  }catch(error){
   if(String(error?.message||error).includes('dd_customer_credentials.username'))return reply({error:'That username is already taken. Please choose another.'},409);
   throw error;
  }
  return reply({ok:true},200,{'Set-Cookie':cookie(next)});
 }catch{return reply({error:'Account credentials are temporarily unavailable.'},503)}
}
