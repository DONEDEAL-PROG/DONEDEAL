import {allowed,reply,originOK} from './_auth.js';
export async function onRequestPost({request,env}){
 if(!await allowed(request,env))return reply({error:'Unauthorized'},401);
 if(!originOK(request)||env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return reply({error:'Preview only'},403);
 if(!env.IMAGES)return reply({error:'Image storage unavailable'},503);
 try{
 const form=await request.formData(),file=form.get('image'),id=form.get('id');
 if(typeof id!=='string'||id.length>80||!(file instanceof File)||file.size<1||file.size>5*1024*1024)return reply({error:'Select an image up to 5 MB'},400);
 const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];if(!ext)return reply({error:'Use JPG, PNG or WebP'},400);
 if(!await env.DB.prepare('SELECT id FROM dd_rewards_catalog WHERE id=?').bind(id).first())return reply({error:'Save reward first'},404);
 const key='vip-preview/'+crypto.randomUUID()+'.'+ext;
 await env.IMAGES.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
 try{const r=await env.DB.prepare('UPDATE dd_rewards_catalog SET image_key=? WHERE id=?').bind(key,id).run();if(!r.meta.changes)throw Error('Missing reward')}catch(e){await env.IMAGES.delete(key);throw e}
 return reply({ok:true,key});
 }catch{return reply({error:'Upload failed'},503)}
}
