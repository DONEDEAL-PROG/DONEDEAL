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
 const personal=await env.DB.batch([
 env.DB.prepare("SELECT b.id,b.auction_id,b.amount_centavos,b.created_at,a.title,a.status,a.ends_at,CASE WHEN a.highest_member_id=b.member_id THEN 1 ELSE 0 END AS leading FROM dd_auction_bids b JOIN dd_auctions a ON a.id=b.auction_id WHERE b.member_id=? ORDER BY b.created_at DESC LIMIT 100").bind(m.id),
 env.DB.prepare("SELECT auction_id FROM dd_auction_watchlist WHERE member_id=?").bind(m.id),
 env.DB.prepare("SELECT id,title,highest_centavos,payment_due_at FROM dd_auctions WHERE status='closed' AND highest_member_id=? AND winning_bid_id IS NOT NULL AND payment_due_at IS NOT NULL ORDER BY payment_due_at DESC LIMIT 100").bind(m.id)]);
 return reply({auctions:rows.results,bids:personal[0].results,watchlist:personal[1].results.map(x=>x.auction_id),won:personal[2].results,server_time:Math.floor(Date.now()/1000)});
 }
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({error:'Forbidden'},403);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Invalid request'},400);
 const body=await request.json();
 if(body.action==='watch'||body.action==='unwatch'){
 if(typeof body.auction_id!=='string'||body.auction_id.length>128)return reply({error:'Invalid auction'},400);
 if(body.action==='watch')await env.DB.prepare("INSERT OR IGNORE INTO dd_auction_watchlist(auction_id,member_id) SELECT a.id,? FROM dd_auctions a JOIN dd_vip_members m ON m.id=? WHERE a.id=? AND a.status='live' AND a.ends_at>unixepoch() AND m.status='active' AND m.tier_id='elite'").bind(m.id,m.id,body.auction_id).run();
 else await env.DB.prepare('DELETE FROM dd_auction_watchlist WHERE auction_id=? AND member_id=?').bind(body.auction_id,m.id).run();
 return reply({ok:true});
 }
 if(typeof body.auction_id!=='string'||body.auction_id.length>128||!Number.isSafeInteger(body.amount_centavos)||body.amount_centavos<=0||body.amount_centavos>1000000000||body.confirmed!==true)return reply({error:'Invalid bid'},400);
 const id=crypto.randomUUID();
 try{
 const result=await env.DB.prepare("INSERT INTO dd_auction_bids(id,auction_id,member_id,amount_centavos) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM dd_vip_members WHERE id=? AND status='active' AND tier_id='elite')").bind(id,body.auction_id,m.id,body.amount_centavos,m.id).run();
 if(result.meta.changes!==1)return reply({error:'Unavailable'},403);
 }catch(e){if(/bid_unavailable|elite_required/.test(String(e)))return reply({error:'Bid no longer available. Refresh and try again.'},409);throw e}
 return reply({accepted:true,bid_id:id},201);
 }catch{return reply({error:'Auction service unavailable'},503)}
}
