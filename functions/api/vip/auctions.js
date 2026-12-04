import {vipProduction,vipPreview} from '../_vip-feature-gate.js';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function member(request,env){
 const cookies=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('__Host-dd_customer='));
 if(cookies.length!==1)return null;
 const token=cookies[0].slice('__Host-dd_customer='.length);
 if(!/^[a-f0-9]{64}$/.test(token))return null;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');
 return env.DB.prepare("SELECT m.id FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id WHERE s.token_hash=? AND s.expires_at>unixepoch() AND m.status='active' AND m.tier_id='elite'").bind(hash).first();
}
export async function onRequest({request,env}){
 if(env.AUCTIONS_ENABLED!=='true'||!(vipProduction(request,env)||vipPreview(request,env)))return reply({error:'Unavailable'},404);
 try{
 const m=await member(request,env);if(!m)return reply({error:'Unavailable'},403);
 if(request.method==='GET'){
 const rows=await env.DB.prepare("SELECT id,title,description,image_url,starting_centavos,increment_centavos,highest_centavos,starts_at,ends_at,status,CASE WHEN highest_member_id=? THEN 1 ELSE 0 END AS leading FROM dd_auctions WHERE status='live' AND ends_at>unixepoch() ORDER BY starts_at LIMIT 100").bind(m.id).all();
 return reply({auctions:rows.results,server_time:Math.floor(Date.now()/1000)});
 }
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Invalid request'},400);
 const body=await request.json();
 if(typeof body.auction_id!=='string'||body.auction_id.length>128||!Number.isSafeInteger(body.amount_centavos)||body.amount_centavos<=0||body.amount_centavos>1000000000||body.confirmed!==true)return reply({error:'Invalid bid'},400);
 const id=crypto.randomUUID();
 try{
 const result=await env.DB.prepare("INSERT INTO dd_auction_bids(id,auction_id,member_id,amount_centavos) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM dd_vip_members WHERE id=? AND status='active' AND tier_id='elite')").bind(id,body.auction_id,m.id,body.amount_centavos,m.id).run();
 if(result.meta.changes!==1)return reply({error:'Unavailable'},403);
 }catch(e){if(/bid_unavailable|elite_required/.test(String(e)))return reply({error:'Bid no longer available. Refresh and try again.'},409);throw e}
 return reply({accepted:true,bid_id:id},201);
 }catch{return reply({error:'Auction service unavailable'},503)}
}
