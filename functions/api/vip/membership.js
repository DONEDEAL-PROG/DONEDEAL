const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequestGet({request,env}){try{
const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
if(cookies.length!==1)return reply({error:'Sign in required'},401);
const token=cookies[0].slice('__Host-dd_customer='.length);if(!/^[a-f0-9]{64}$/.test(token))return reply({error:'Sign in required'},401);
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
const db=env.DB,c=await db.prepare('SELECT customer_id FROM dd_customer_sessions WHERE token_hash=? AND expires_at>?').bind(hash,Math.floor(Date.now()/1000)).first();if(!c)return reply({error:'Sign in required'},401);
const free=env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev';
if(free)await db.prepare("INSERT INTO dd_vip_members(id,identity_subject,tier_id,status) VALUES(?,?,'silver','active') ON CONFLICT(identity_subject) DO NOTHING").bind(crypto.randomUUID(),c.customer_id).run();
const m=await db.prepare("SELECT m.id,m.status,m.paid_until,t.id AS tier,t.label,t.earn_bps FROM dd_vip_members m JOIN dd_vip_tiers t ON t.id=m.tier_id WHERE m.identity_subject=?").bind(c.customer_id).first();
if(!m)return reply({membership:null});
const totals=await db.prepare("SELECT COALESCE(SUM(CASE WHEN kind='earn' THEN points ELSE 0 END),0) AS earned,COALESCE(SUM(points),0) AS recorded_balance FROM dd_points_ledger WHERE member_id=?").bind(m.id).first();
// Use the same allocation-aware projection as voucher issuance. Keep membership readable if preview views are not installed.
let projection=null;
if(env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev'){
 try{projection=await db.prepare(`SELECT w.projected_spendable_points,w.expired_points,w.refund_debt,w.next_expiry,
 (SELECT COALESCE(SUM(l.remaining_points),0) FROM dd_vip_point_lots l WHERE l.member_id=w.member_id AND l.reversed=0 AND l.remaining_points>0 AND julianday(l.expires_at)=julianday(w.next_expiry)) AS next_expiry_points
 FROM dd_vip_wallet_projection w WHERE w.member_id=?`).bind(m.id).first()}catch{}
}
const qualifying=await db.prepare('SELECT COALESCE(SUM(qualifying_delta),0) AS total FROM dd_points_ledger WHERE member_id=?').bind(m.id).first();
const next=await db.prepare('SELECT label,qualifying_points FROM dd_vip_tiers WHERE invite_only=0 AND rank>(SELECT rank FROM dd_vip_tiers WHERE id=?) ORDER BY rank LIMIT 1').bind(m.tier).first();
const history=await db.prepare('SELECT kind,points,qualifying_delta,created_at,expires_at FROM dd_points_ledger WHERE member_id=? ORDER BY created_at DESC,id DESC LIMIT 50').bind(m.id).all();
return reply({history:history.results||[],membership:{tier:m.tier,label:m.label,status:m.status,active:m.status==='active'&&(free||m.tier==='elite'||(m.paid_until&&Date.parse(m.paid_until)>Date.now())),complimentary:free||m.tier==='elite',earn_bps:m.earn_bps,earned:totals.earned,recorded_balance:totals.recorded_balance,qualifying_points:qualifying.total,next_tier:next||null,spendable_points:projection?.projected_spendable_points??null,expired_unused_points:projection?.projected_spendable_points==null?null:projection.expired_points,refund_debt:projection?.refund_debt??null,next_expiry:projection?.projected_spendable_points==null?null:projection.next_expiry,next_expiry_points:projection?.projected_spendable_points==null?null:projection.next_expiry_points,points_enabled:false}});
}catch{return reply({error:'Membership unavailable'},503)}}
