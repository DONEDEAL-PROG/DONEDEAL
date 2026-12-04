const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
export function validEndpoint(value){
 if(typeof value!=='string'||value.length>2048)return false;
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(
 u.hostname==='fcm.googleapis.com'||u.hostname==='updates.push.services.mozilla.com'||u.hostname==='web.push.apple.com'||u.hostname.endsWith('.push.apple.com')||u.hostname==='notify.windows.com'||u.hostname.endsWith('.notify.windows.com'))}catch{return false}
}
export async function onRequest({request,env}){
 if(env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return reply({error:'Unavailable'},404);
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 try{
 const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
 const token=cookies.length===1?cookies[0].slice('__Host-dd_customer='.length):'';
 if(!/^[a-f0-9]{64}$/.test(token))return reply({error:'Sign in required'},401);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 const user=await env.DB.prepare('SELECT customer_id FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?').bind(hash,Math.floor(Date.now()/1000)).first();
 if(!user)return reply({error:'Sign in required'},401);
 if(request.method==='GET')return reply({enabled:!!(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT),public_key:env.VAPID_PUBLIC_KEY||null});
 const b=await request.json();if(!validEndpoint(b.endpoint)||!['subscribe','unsubscribe','status'].includes(b.action))return reply({error:'Invalid subscription'},400);
 if(b.action==='status'){const row=await env.DB.prepare('SELECT 1 AS active FROM dd_pickup_push_subscriptions WHERE endpoint=? AND customer_id=? AND session_hash=?').bind(b.endpoint,user.customer_id,hash).first();return reply({active:!!row})}
 if(b.action==='unsubscribe'){await env.DB.prepare('DELETE FROM dd_pickup_push_subscriptions WHERE endpoint=? AND customer_id=?').bind(b.endpoint,user.customer_id).run();return reply({ok:true})}
 if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY||!env.VAPID_SUBJECT)return reply({error:'Push not configured'},503);
 await env.DB.prepare('INSERT INTO dd_pickup_push_subscriptions(endpoint,customer_id,session_hash) SELECT ?,customer_id,token_hash FROM dd_customer_sessions WHERE token_hash=? AND expires_at>CAST(strftime(\'%s\',\'now\') AS INTEGER) ON CONFLICT(endpoint) DO UPDATE SET customer_id=excluded.customer_id,session_hash=excluded.session_hash').bind(b.endpoint,hash).run();
 return reply({ok:true});
 }catch{return reply({error:'Push subscription unavailable'},503)}
}
