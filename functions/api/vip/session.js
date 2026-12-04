const cookieName='__Host-dd_customer';
const enc=new TextEncoder();
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});
function token(req){const values=(req.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(cookieName+'='));if(values.length!==1)return null;const v=values[0].slice(cookieName.length+1);return /^[a-f0-9]{64}$/.test(v)?v:null}
async function hash(v){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(v))),b=>b.toString(16).padStart(2,'0')).join('')}
export async function onRequestGet({request,env}){
 try{const v=token(request);if(!v)return reply({authenticated:false});
 const row=await env.DB.prepare('SELECT c.id,c.email FROM dd_customer_sessions s JOIN dd_customer_identities c ON c.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>?').bind(await hash(v),Math.floor(Date.now()/1000)).first();
 return row?reply({authenticated:true,customer:{id:row.id,email:row.email}}):reply({authenticated:false});
 }catch{return reply({error:'Customer session unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 try{const v=token(request);if(v){
 const h=await hash(v);
 if(env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev'){
 const b=await request.json();
 const endpoint=b?.push_endpoint;
 if(typeof endpoint==='string'&&endpoint.length<=2048){
 await env.DB.batch([
 env.DB.prepare('DELETE FROM dd_pickup_push_subscriptions WHERE endpoint=? AND customer_id=(SELECT customer_id FROM dd_customer_sessions WHERE token_hash=?)').bind(endpoint,h),
 env.DB.prepare('DELETE FROM dd_customer_sessions WHERE token_hash=?').bind(h)]);
 }else await env.DB.prepare('DELETE FROM dd_customer_sessions WHERE token_hash=?').bind(h).run();
 }else await env.DB.prepare('DELETE FROM dd_customer_sessions WHERE token_hash=?').bind(h).run();
 }
 return reply({authenticated:false},200,{'Set-Cookie':cookieName+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0'});
 }catch{return reply({error:'Unable to sign out'},503)}
}
