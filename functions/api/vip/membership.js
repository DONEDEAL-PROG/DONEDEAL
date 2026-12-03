const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequestGet({request,env}){try{
const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
if(cookies.length!==1)return reply({error:'Sign in required'},401);
const token=cookies[0].slice('__Host-dd_customer='.length);if(!/^[a-f0-9]{64}$/.test(token))return reply({error:'Sign in required'},401);
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
const db=env.DB,c=await db.prepare('SELECT customer_id FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?').bind(hash,Math.floor(Date.now()/1000)).first();if(!c)return reply({error:'Sign in required'},401);
const m=await db.prepare("SELECT m.id,m.status,m.paid_until,t.id AS tier,t.label,t.earn_bps FROM dd_vip_members m JOIN dd_vip_tiers t ON t.id=m.tier_id WHERE m.identity_subject=?").bind(c.customer_id).first();
if(!m)return reply({membership:null});
const totals=await db.prepare("SELECT COALESCE(SUM(CASE WHEN kind='earn' THEN points ELSE 0 END),0) AS earned,COALESCE(SUM(points),0) AS recorded_balance FROM dd_points_ledger WHERE member_id=?").bind(m.id).first();
const history=await db.prepare('SELECT kind,points,qualifying_delta,created_at,expires_at FROM dd_points_ledger WHERE member_id=? ORDER BY created_at DESC,id DESC LIMIT 50').bind(m.id).all();
return reply({history:history.results||[],membership:{tier:m.tier,label:m.label,status:m.status,active:m.status==='active'&&(m.tier==='elite'||(m.paid_until&&Date.parse(m.paid_until)>Date.now())),complimentary:m.tier==='elite',earn_bps:m.earn_bps,earned:totals.earned,recorded_balance:totals.recorded_balance,points_enabled:false}});
}catch{return reply({error:'Membership unavailable'},503)}}
