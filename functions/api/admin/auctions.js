import {allowed,reply,originOK} from './_auth.js';
import {vipEnabled} from '../_vip-feature-gate.js';
export async function onRequest({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(env.AUCTIONS_ENABLED!=='true'||!vipEnabled(request,env))return reply({error:'Unavailable'},404);
 const db=env.DB;
 try{
 if(request.method==='GET')return reply({auctions:(await db.prepare('SELECT * FROM dd_auctions ORDER BY starts_at DESC LIMIT 100').all()).results});
 if(request.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!originOK(request))return reply({error:'Forbidden'},403);
 const b=await request.json(),integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(b.action==='create'){
 if(typeof b.title!=='string'||!b.title.trim()||b.title.length>150||typeof b.description!=='string'||b.description.length>4000||!integer(b.starting_centavos,1,1000000000)||!integer(b.increment_centavos,1,1000000000)||!integer(b.starts_at,Math.floor(Date.now()/1000),4102444800)||!integer(b.ends_at,b.starts_at+60,4102444800)||(b.reserve_centavos!=null&&!integer(b.reserve_centavos,b.starting_centavos,1000000000)))return reply({error:'Invalid auction'},400);
 const id=crypto.randomUUID();
 await db.prepare('INSERT INTO dd_auctions(id,title,description,starting_centavos,increment_centavos,reserve_centavos,starts_at,ends_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,b.title.trim(),b.description,b.starting_centavos,b.increment_centavos,b.reserve_centavos??null,b.starts_at,b.ends_at).run();
 return reply({ok:true,id});
 }
 if(typeof b.id!=='string'||b.id.length>128)return reply({error:'Invalid auction'},400);
 let result;
 if(b.action==='publish'){
 if(b.confirmation!=='PUBLISH RESERVED AUCTION ITEM')return reply({error:'Confirm physical stock reservation first'},400);
 result=await db.prepare("UPDATE dd_auctions SET status='live' WHERE id=? AND status='draft' AND starts_at>=unixepoch()").bind(b.id).run();
 }else if(b.action==='cancel_draft'){
 result=await db.prepare("UPDATE dd_auctions SET status='cancelled' WHERE id=? AND status='draft'").bind(b.id).run();
 }else if(b.action==='settle'){
 result=await db.prepare("UPDATE dd_auctions SET status='closed',payment_due_at=CASE WHEN highest_centavos IS NOT NULL AND highest_centavos>=COALESCE(reserve_centavos,starting_centavos) THEN unixepoch()+86400 ELSE NULL END,winning_bid_id=CASE WHEN highest_centavos>=COALESCE(reserve_centavos,starting_centavos) THEN winning_bid_id ELSE NULL END WHERE id=? AND status='live' AND ends_at<=unixepoch()").bind(b.id).run();
 }else return reply({error:'Unknown action'},400);
 return result.meta.changes===1?reply({ok:true}):reply({error:'Auction state changed or action unavailable'},409);
 }catch{return reply({error:'Auction administration unavailable'},503)}
}
