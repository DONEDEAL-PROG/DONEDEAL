import {canCancel} from './_customer-order.js';
import {json,err} from './_shared.js';
const normPhone = v => String(v||'').replace(/[^0-9]/g,'').replace(/^63(?=9[0-9]{9}$)/,'0');
export async function onRequestPost({request,env}){
 if(!env.DB)return err('Order tracking is temporarily unavailable',503);
 if(!String(request.headers.get('content-type')||'').toLowerCase().includes('application/json'))return err('Invalid request',415);
 let b;try{b=await request.json()}catch{return err('Invalid request')}
 const id=String(b.order_id||'').trim(),phone=normPhone(b.phone);
 if(!/^DD-[0-9a-f-]{36}$/i.test(id)||phone.length<10||phone.length>13)return err('Enter a valid order reference and phone number',400);
 try{
  const row=await env.DB.prepare(`SELECT o.id,o.status,o.created_at,o.customer_json,o.paid_at,m.payment_status,
    m.fulfillment,p.pickup_status
    FROM store_orders o
    LEFT JOIN store_order_meta m ON m.order_id=o.id
    LEFT JOIN store_pickup_tracking p ON p.order_id=o.id
    WHERE o.id=?`).bind(id).first();
  if(!row)return err('Order not found or phone number does not match',404);
  let customer={};try{customer=JSON.parse(row.customer_json||'{}')}catch{}
  if(!customer.phone||normPhone(customer.phone)!==phone)return err('Order not found or phone number does not match',404);
  let pickupCode=null;
  if(row.fulfillment==='pickup'&&row.pickup_status==='ready'&&!['cancelled','delivered'].includes(row.status)&&env.VIP_TEST_MODE==='true'&&new URL(request.url).hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev'&&request.headers.get('Origin')===new URL(request.url).origin){
   const cookies=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('__Host-dd_customer='));
   const token=cookies.length===1?cookies[0].slice('__Host-dd_customer='.length):'';
   if(/^[a-f0-9]{64}$/.test(token)){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
    const owned=await env.DB.prepare(`SELECT p.pickup_code FROM store_pickup_tracking p JOIN store_orders o ON o.id=p.order_id JOIN dd_vip_order_links l ON l.order_id=p.order_id JOIN dd_vip_members m ON m.id=l.member_id JOIN dd_customer_sessions s ON s.customer_id=m.identity_subject WHERE p.order_id=? AND p.pickup_status='ready' AND o.status NOT IN ('cancelled','delivered') AND s.token_hash=? AND s.expires_at>?`).bind(id,hash,Math.floor(Date.now()/1000)).first();
    pickupCode=owned?.pickup_code||null;
   }
  }
  return json({ok:true,order:{id:row.id,status:row.status,created_at:row.created_at,
   fulfillment:row.fulfillment||null,pickup_status:row.pickup_status||null,pickup_code:pickupCode,payment_status:row.payment_status||null,can_cancel:canCancel(row)}});
 }catch(e){console.error('Tracking lookup failed',e);return err('Tracking is temporarily unavailable',503)}
}
