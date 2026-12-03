const reply=(d,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
async function member(request,db){
 const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
 const token=cookies.length===1?cookies[0].slice('__Host-dd_customer='.length):'';
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 return db.prepare("SELECT m.id,t.rank FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id JOIN dd_vip_tiers t ON t.id=m.tier_id WHERE s.token_hash=? AND s.expires_at>? AND m.status='active' AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))").bind(hash,Math.floor(Date.now()/1000)).first();
}
const preview=(request,env)=>env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev';
export async function onRequestGet({request,env}){
 if(!preview(request,env))return reply({error:'Preview only'},403);
 try{const db=env.DB,m=await member(request,db);if(!m)return reply({error:'Active verified membership required'},401);
 const rewards=await db.prepare('SELECT id,title,description,image_key,points_cost,stock,min_tier_rank,terms FROM dd_rewards_catalog WHERE enabled=1 ORDER BY points_cost,id').all();
 const wallet=await db.prepare('SELECT projected_spendable_points FROM dd_vip_wallet_projection WHERE member_id=?').bind(m.id).first();
 return reply({rewards:rewards.results,rank:m.rank,projected_points:wallet?.projected_spendable_points??null,redemption_enabled:env.VIP_REDEMPTION_TEST_MODE==='true'});
 }catch{return reply({error:'Rewards unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(!preview(request,env)||env.VIP_REDEMPTION_TEST_MODE!=='true'||request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Redemption disabled'},403);
 try{const db=env.DB,m=await member(request,db);if(!m)return reply({error:'Active verified membership required'},401);
 const b=await request.json();if(typeof b.reward_id!=='string'||b.reward_id.length>100||typeof b.request_id!=='string'||!/^[a-f0-9-]{36}$/i.test(b.request_id))return reply({error:'Invalid request'},400);
 const id=m.id+':'+b.request_id;
 const existing=()=>db.prepare('SELECT id,reward_id,points_cost,status FROM dd_reward_redemptions WHERE id=? AND member_id=?').bind(id,m.id).first();
 let row=await existing();
 if(!row){try{await db.prepare("INSERT INTO dd_reward_redemptions(id,member_id,reward_id,points_cost,debit_id) SELECT ?,?,id,points_cost,? FROM dd_rewards_catalog WHERE id=? AND enabled=1 AND stock>0").bind(id,m.id,'debit:'+id,b.reward_id).run()}catch{ /* Recheck for concurrent retry; otherwise fail closed. */ }row=await existing()}
 if(!row||row.reward_id!==b.reward_id)return reply({error:'Reward unavailable or request conflict'},409);
 return reply({redemption:row});
 }catch{return reply({error:'Redemption unavailable'},503)}
}
