import {allowed,reply,originOK} from './_auth.js';
import {auctionsEnabled,settleAuctions} from '../_auctions.js';
export async function onRequest({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!auctionsEnabled(request,env))return reply({error:'Unavailable'},404);
 const db=env.DB;
 try{
 if(request.method==='GET'){
 await settleAuctions(db);
 const [auctions,variants]=await db.batch([
  db.prepare(`SELECT a.*,c.email AS winner_email FROM dd_auctions a
   LEFT JOIN dd_vip_members m ON a.payment_status='pending' AND m.id=a.highest_member_id
   LEFT JOIN dd_customer_identities c ON c.id=m.identity_subject
   ORDER BY a.starts_at DESC LIMIT 100`),
  db.prepare('SELECT sku,name,variant,stock FROM store_variants WHERE enabled=1 AND stock>0 ORDER BY name,sku')
 ]);
 return reply({auctions:auctions.results,variants:variants.results});
 }
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!originOK(request))return reply({error:'Forbidden'},403);
 if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply({error:'Invalid request'},400);
 const b=await request.json().catch(()=>null),integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Invalid request'},400);
 if(b.action==='create'){
 if(typeof b.title!=='string'||!b.title.trim()||b.title.length>150||typeof b.description!=='string'||b.description.length>4000||!integer(b.starting_centavos,1,1000000000)||!integer(b.increment_centavos,1,1000000000)||!integer(b.starts_at,Math.floor(Date.now()/1000),4102444800)||!integer(b.ends_at,b.starts_at+60,4102444800)||(b.reserve_centavos!=null&&!integer(b.reserve_centavos,b.starting_centavos,1000000000)))return reply({error:'Invalid auction'},400);
 if(typeof b.sku!=='string'||b.sku.length>200||!await db.prepare('SELECT sku FROM store_variants WHERE sku=? AND enabled=1').bind(b.sku).first())return reply({error:'Select a catalog variant'},400);
 const id=crypto.randomUUID();
 await db.prepare('INSERT INTO dd_auctions(id,title,description,starting_centavos,increment_centavos,reserve_centavos,starts_at,ends_at,sku) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,b.title.trim(),b.description,b.starting_centavos,b.increment_centavos,b.reserve_centavos??null,b.starts_at,b.ends_at,b.sku).run();
 return reply({ok:true,id});
 }
 if(typeof b.id!=='string'||b.id.length>128)return reply({error:'Invalid auction'},400);
 let result;
 if(b.action==='publish'){
 result=await db.prepare("UPDATE dd_auctions SET status='live',stock_reserved=1 WHERE id=? AND status='draft' AND starts_at>=unixepoch() RETURNING id").bind(b.id).first();
 }else if(b.action==='cancel_draft'){
 result=await db.prepare("UPDATE dd_auctions SET status='cancelled' WHERE id=? AND status='draft' RETURNING id").bind(b.id).first();
 }else if(b.action==='mark_paid'){
 result=await db.prepare("UPDATE dd_auctions SET payment_status='paid',stock_reserved=0 WHERE id=? AND payment_status='pending' AND payment_due_at>unixepoch() AND stock_reserved=1 RETURNING id").bind(b.id).first();
 }else return reply({error:'Unknown action'},400);
 return result?reply({ok:true}):reply({error:'Auction state changed or action unavailable'},409);
 }catch(error){if(/stock_unavailable/.test(String(error)))return reply({error:'This variant is out of stock'},409);return reply({error:'Auction administration unavailable'},503)}
}
