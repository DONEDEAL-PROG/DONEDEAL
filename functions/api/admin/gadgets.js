import {gadgetProfile, ensureGadgetProfiles, readGadgetProfiles, saveGadgetProfile} from '../_gadget-profiles.js';
import {productImageBucket} from '../_product-image-bucket.js';
import {allowed,originOK,reply,validText} from './_auth.js';
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request))return reply({error:'Invalid origin'},403);
 if(!env.DB)return reply({error:'Database missing'},503);
 try{
  const b=await request.json();
  if(!validText(b.brand,40)||!validText(b.model,100)||typeof b.description!=='string'||b.description.length>1200||!Array.isArray(b.variants)||!b.variants.length||b.variants.length>30)return reply({error:'Invalid gadget fields'},400);
  const profile = gadgetProfile(b.profile);
  const imageKey=b.image_key;
  if(imageKey!=null){
   if(typeof imageKey!=='string'||!/^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(imageKey))return reply({error:'Invalid product photo'},400);
   const bucket=productImageBucket(request,env);
   if(!bucket)return reply({error:'Image storage is not configured'},503);
   if(!await bucket.head(imageKey))return reply({error:'Uploaded photo could not be found'},404);
  }
  const variants=b.variants.map(v=>{
   if(!validText(v.storage,60)||! /^[A-Za-z0-9 +./_-]+$/.test(v.storage)||typeof v.color!=='string'||v.color.length>60||!/^[A-Za-z0-9 +./_-]*$/.test(v.color)||!Number.isSafeInteger(v.price_centavos)||v.price_centavos<1||v.price_centavos>1000000000||!Number.isSafeInteger(v.stock)||v.stock<0||v.stock>100000||![0,1].includes(v.enabled))throw Error('Invalid variant values');
   return {...v,label:[v.storage.trim(),v.color.trim()].filter(Boolean).join(' / ')};
  });
  if(new Set(variants.map(v=>v.label.toLowerCase())).size!==variants.length)return reply({error:'Duplicate variants'},400);
  const id='custom-'+crypto.randomUUID();
  const name=b.brand.trim()+' '+b.model.trim();
  const master=await env.DB.prepare('SELECT variant,price_centavos FROM dd_master_prices WHERE device_name=? COLLATE NOCASE').bind(name).all();
  const official=new Map((master.results||[]).map(x=>[x.variant.trim().toLowerCase(),x.price_centavos]));
  for(const v of variants)if(official.has(v.label.toLowerCase()))v.price_centavos=official.get(v.label.toLowerCase());
  const stmts=[env.DB.prepare('INSERT INTO store_products(id,brand,model,description) VALUES(?,?,?,?)').bind(id,b.brand.trim(),b.model.trim(),b.description.trim())];
  for(const v of variants)stmts.push(env.DB.prepare('INSERT INTO store_variants(sku,name,variant,price_centavos,stock,enabled) VALUES(?,?,?,?,?,?)').bind(id+'::'+v.label,name,v.label,v.price_centavos,v.stock,v.enabled));
  if(imageKey)stmts.push(env.DB.prepare('INSERT INTO store_product_images(product_id,image_key) VALUES(?,?)').bind(id,imageKey));
  if (Object.keys(profile).length) {
   await ensureGadgetProfiles(env.DB);
   stmts.push(saveGadgetProfile(env.DB, id, profile));
  }
  await env.DB.batch(stmts);
  return reply({ok:true,id,name,variants:variants.length},201);
 }catch(e){return reply({error:e.message||'Could not add gadget'},400)}
}

function productId(request) {
 const id = new URL(request.url).searchParams.get('product');
 return /^[A-Za-z0-9_-]{1,100}$/.test(id || '') ? id : null;
}

export async function onRequestGet({request,env}) {
 if (!await allowed(request,env)) return reply({error:'Unauthorized'},401);
 const id = productId(request);
 if (!id) return reply({error:'Invalid gadget'},400);
 if (!env.DB) return reply({error:'Database missing'},503);
 try {
  const profiles = await readGadgetProfiles(env.DB, new Set([id]));
  let description = '';
  try {
   const device = await env.DB.prepare('SELECT description FROM store_products WHERE id=?').bind(id).first();
   description = device?.description || '';
  } catch (error) {
   if (!/no such table:\s*store_products\b/i.test(String(error?.message || error))) throw error;
  }
  return reply({profile:profiles[id] || {},description});
 } catch {
  return reply({error:'Unable to load storefront details'},500);
 }
}

export async function onRequestPut({request,env}) {
 if (!await allowed(request,env)) return reply({error:'Unauthorized'},401);
 if (!originOK(request)) return reply({error:'Invalid origin'},403);
 const id = productId(request);
 if (!id) return reply({error:'Invalid gadget'},400);
 if (!env.DB) return reply({error:'Database missing'},503);
 let profile;
 try {
  profile = gadgetProfile(await request.json());
 } catch (error) {
  return reply({error:error.message},400);
 }
 try {
  const exists = await env.DB.prepare(`SELECT 1 FROM store_variants
    WHERE substr(sku,1,instr(sku,'::')-1)=? LIMIT 1`).bind(id).first();
  if (!exists) return reply({error:'Gadget not found'},404);
  await ensureGadgetProfiles(env.DB);
  await saveGadgetProfile(env.DB,id,profile).run();
  return reply({profile});
 } catch {
  return reply({error:'Unable to save storefront details'},500);
 }
}
