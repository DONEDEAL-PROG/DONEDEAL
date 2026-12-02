import {activeCampaigns,missingCampaignTables,salePrice} from './_campaigns.js';
export async function onRequestGet({env}){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(!env.DB)return reply({campaigns:[]},503);
 try{
 const c=await env.DB.prepare('SELECT id,kind,title,description,image_url,destination,starts_at,ends_at FROM dd_campaigns WHERE '+activeCampaigns+' ORDER BY starts_at DESC,id LIMIT 50').all();
 const i=await env.DB.prepare(`SELECT ci.campaign_id,ci.sku,v.name,v.variant,CASE WHEN c.kind='flash' THEN v.price_centavos ELSE ${salePrice('v')} END AS price_centavos,${salePrice('v')} AS sale_centavos,v.stock FROM dd_campaign_items ci JOIN dd_campaigns c ON c.id=ci.campaign_id JOIN store_variants v ON v.sku=ci.sku WHERE c.status='active' AND c.starts_at<=unixepoch() AND c.ends_at>unixepoch() AND v.enabled=1 AND v.stock>0 AND NOT EXISTS (SELECT 1 FROM store_gadget_visibility g WHERE g.product_id=substr(v.sku,1,instr(v.sku,'::')-1) AND g.enabled=0) AND (c.kind!='flash' OR ci.sale_centavos<v.price_centavos)`).all();
 return reply({campaigns:c.results.map(x=>({...x,items:i.results.filter(y=>y.campaign_id===x.id)})).filter(x=>x.kind==='banner'||x.items.length)});
 }catch(e){return missingCampaignTables(e)?reply({campaigns:[]}):reply({campaigns:[]},503)}
}
