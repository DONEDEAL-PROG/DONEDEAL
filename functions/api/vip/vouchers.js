const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
async function member(request,db){
 const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
 const token=cookies.length===1?cookies[0].slice('__Host-dd_customer='.length):'';
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 return db.prepare("SELECT m.id,t.rank FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id JOIN dd_vip_tiers t ON t.id=m.tier_id WHERE s.token_hash=? AND s.expires_at>? AND m.status='active' AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))").bind(hash,Math.floor(Date.now()/1000)).first();
}
const preview=(request,env)=>env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev';
const ready=async(db,env)=>env.VIP_VOUCHER_TEST_MODE==='true'&&!!await db.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='dd_vip_voucher_atomic'").first();
const wallet=async(db,id)=>(await db.prepare("SELECT v.id,v.code,v.value,v.expires_at,CASE WHEN EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status='used') THEN 'used' WHEN EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status='reserved') THEN 'reserved' WHEN julianday(v.expires_at)<=julianday('now') THEN 'expired' WHEN v.enabled=0 THEN 'disabled' ELSE 'available' END AS status FROM dd_vouchers v WHERE v.member_id=? AND v.kind='points' ORDER BY v.expires_at DESC LIMIT 100").bind(id).all()).results;
export async function onRequestGet({request,env}){
 if(!preview(request,env))return reply({error:'Preview only'},403);
 try{const db=env.DB,m=await member(request,db);if(!m)return reply({error:'Active membership required'},401);
 const rules=await db.prepare('SELECT r.*,s.point_value_centavos FROM dd_vip_voucher_rules r JOIN dd_vip_settings s ON s.id=1 WHERE r.id=1').first();
 const balance=await db.prepare('SELECT projected_spendable_points FROM dd_vip_wallet_projection WHERE member_id=?').bind(m.id).first();
 return reply({vouchers:await wallet(db,m.id),rules,points:balance?.projected_spendable_points??null,issuance_enabled:!!rules?.enabled&&await ready(db,env)});
 }catch{return reply({error:'Voucher wallet unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(!preview(request,env)||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 try{const db=env.DB,m=await member(request,db);if(!m)return reply({error:'Active membership required'},401);
 if(!await ready(db,env))return reply({error:'Voucher issuance disabled'},403);
 const b=await request.json();if(!Number.isSafeInteger(b.points)||b.points<1||b.points>100000000||typeof b.request_id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.request_id))return reply({error:'Invalid conversion'},400);
 const id=m.id+':'+b.request_id;
 const existing=()=>db.prepare('SELECT v.code,v.value,v.expires_at,l.points FROM dd_vouchers v JOIN dd_points_ledger l ON l.id=v.debit_id WHERE v.id=? AND v.member_id=? AND v.kind=\'points\'').bind(id,m.id).first();
 let row=await existing();
 if(!row){try{await db.prepare("INSERT INTO dd_vouchers(id,code,member_id,kind,value,min_spend_centavos,usage_limit,expires_at,enabled,debit_id) SELECT ?,?,?,'points',?*s.point_value_centavos,?*s.point_value_centavos,1,datetime('now','+'||r.validity_days||' days'),1,? FROM dd_vip_voucher_rules r JOIN dd_vip_settings s ON s.id=1 WHERE r.id=1 AND r.enabled=1").bind(id,'DD-'+crypto.randomUUID().replace(/-/g,'').toUpperCase(),m.id,b.points,b.points,'voucher-debit:'+id).run()}catch{}row=await existing()}
 if(!row||-row.points!==b.points)return reply({error:'Conversion unavailable or request conflict'},409);
 return reply({voucher:{code:row.code,value:row.value,expires_at:row.expires_at}});
 }catch{return reply({error:'Conversion unavailable'},503)}
}
