const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function identity(request,env){
 const tokens=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
 const token=tokens.length===1?tokens[0].slice('__Host-dd_customer='.length):'';
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 return env.DB.prepare('SELECT customer_id FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?').bind(hash,Math.floor(Date.now()/1000)).first();
}
export async function onRequest({request,env}){
 if(env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return reply({error:'Unavailable'},404);
 if(!['GET','POST'].includes(request.method))return reply({error:'Method not allowed'},405);
 if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 try{
 const user=await identity(request,env);if(!user)return reply({error:'Sign in required'},401);
 const db=env.DB;
 if(request.method==='POST'){
 const b=await request.json();
 if(!Number.isSafeInteger(b.read_through)||b.read_through<1)return reply({error:'Invalid notification'},400);
 if(typeof b.order_id==='string'&&b.order_id.length<=100)await db.prepare('UPDATE dd_pickup_notifications SET read_at=CURRENT_TIMESTAMP WHERE customer_id=? AND order_id=? AND id<=? AND read_at IS NULL').bind(user.customer_id,b.order_id,b.read_through).run();else return reply({error:'Order required'},400);
 return reply({ok:true});
 }
 const inbox=await db.prepare(`SELECT n.id,n.order_id,n.stage,n.created_at,n.read_at,
 CASE WHEN n.stage='ready' AND p.pickup_status='ready' AND o.status NOT IN ('cancelled','delivered') THEN p.pickup_code ELSE NULL END AS pickup_code
 FROM dd_pickup_notifications n JOIN store_orders o ON o.id=n.order_id JOIN store_pickup_tracking p ON p.order_id=n.order_id
 WHERE n.customer_id=? ORDER BY n.id DESC LIMIT 50`).bind(user.customer_id).all();
 const count=await db.prepare('SELECT COUNT(*) AS unread FROM dd_pickup_notifications WHERE customer_id=? AND read_at IS NULL').bind(user.customer_id).first();
 return reply({notifications:inbox.results||[],unread:count.unread});
 }catch{return reply({error:'Notifications temporarily unavailable'},503)}
}
