import {allowed,originOK,reply} from './_auth.js';
export async function onRequestGet({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 try{const [c,i,v]=await env.DB.batch([env.DB.prepare('SELECT * FROM dd_campaigns ORDER BY updated_at DESC'),env.DB.prepare('SELECT * FROM dd_campaign_items'),env.DB.prepare('SELECT sku,name,variant,price_centavos,stock,enabled FROM store_variants ORDER BY name,variant')]);return reply({campaigns:c.results,items:i.results,variants:v.results})}catch{return reply({error:'Campaign database unavailable'},503)}
}
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Invalid origin'},403);
 try{
 const b=await request.json(),id=b.id||crypto.randomUUID();
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return reply({error:'Invalid campaign ID'},400);
 if(b.action==='status'){
 if(!['draft','active','paused','archived'].includes(b.status))return reply({error:'Invalid status'},400);
 const r=await env.DB.prepare('UPDATE dd_campaigns SET status=?,updated_at=unixepoch() WHERE id=?').bind(b.status,id).run();return r.meta.changes?reply({ok:true}):reply({error:'Not found'},404);
 }
 if(b.action!=='save'||!['flash','featured','banner'].includes(b.kind)||typeof b.title!=='string'||!b.title.trim()||b.title.length>120||!Number.isSafeInteger(b.starts_at)||!Number.isSafeInteger(b.ends_at)||b.ends_at<=b.starts_at)return reply({error:'Invalid campaign details'},400);
 const description=b.description||'',image=b.image_url||'',dest=b.destination||'/shop.html';
 if(typeof description!=='string'||description.length>500||typeof image!=='string'||image.length>500||typeof dest!=='string'||!/^\/(?!\/)[A-Za-z0-9_./?=&%#-]*$/.test(dest)||dest.includes('..'))return reply({error:'Invalid banner details'},400);
 if(image&&!/^\/(?!\/)[A-Za-z0-9_./%~-]+$/.test(image))return reply({error:'Use a local image path'},400);
 const items=b.items||[];if(!Array.isArray(items)||items.length>100||(b.kind!=='banner'&&!items.length)||(b.kind==='banner'&&items.length))return reply({error:'Invalid campaign items'},400);
 const seen=new Set(),stmts=[];
 for(const i of items){if(typeof i.sku!=='string'||seen.has(i.sku))return reply({error:'Invalid or duplicate SKU'},400);seen.add(i.sku);
 const v=await env.DB.prepare('SELECT price_centavos FROM store_variants WHERE sku=?').bind(i.sku).first();
 if(!v||(b.kind==='flash'&&(!Number.isSafeInteger(i.sale_centavos)||i.sale_centavos<100||i.sale_centavos>=v.price_centavos)))return reply({error:'Invalid promotional price or SKU'},400);
 stmts.push(env.DB.prepare('INSERT INTO dd_campaign_items(campaign_id,sku,sale_centavos) VALUES(?,?,?)').bind(id,i.sku,b.kind==='flash'?i.sale_centavos:null));
 }
 await env.DB.batch([env.DB.prepare("INSERT INTO dd_campaigns(id,kind,title,description,image_url,destination,starts_at,ends_at,status) VALUES(?,?,?,?,?,?,?,?,'draft') ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,title=excluded.title,description=excluded.description,image_url=excluded.image_url,destination=excluded.destination,starts_at=excluded.starts_at,ends_at=excluded.ends_at,status='draft',updated_at=unixepoch()").bind(id,b.kind,b.title.trim(),description,image,dest,b.starts_at,b.ends_at),env.DB.prepare('DELETE FROM dd_campaign_items WHERE campaign_id=?').bind(id),...stmts]);return reply({ok:true,id});
 }catch{return reply({error:'Unable to save campaign'},500)}
}
