import {amountMatches,gatewayRequest,paymentUrls,qrphEnabled} from './_jdpay.js';
import {onRequestGet as getSession,token as customerToken} from './vip/session.js';
import {vipEnabled,vipVouchersEnabled} from './_vip-feature-gate.js';
import {json,err,priceCart,sameOrigin} from './_shared.js';
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return err('Origin not allowed',403);
 if(!env.DB)return err('Store database not configured',503);
 try{
  const auth=await getSession({request,env});
  if(!auth.ok)return err('Unable to verify VIP access. Try again.',503);
  const session=await auth.json();
  if(!session.vip_linked)return err('Link your email to a VIP account to check out.',401);
  const sessionHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(customerToken(request)))),x=>x.toString(16).padStart(2,'0')).join('');
  const b=await request.json(),c=b.customer||{};
  if(typeof c.name!=='string'||!c.name.trim()||c.name.length>120||typeof c.phone!=='string'||!c.phone.trim()||c.phone.length>30||typeof c.email!=='string'||c.email.length>160)return err('Complete your contact details');
  if(c.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email))return err('Invalid email');
  if(!['delivery','pickup'].includes(b.fulfillment))return err('Choose delivery or pickup');
  if(b.fulfillment==='delivery'&&(!c.address||!c.city||!c.province||!c.postal))return err('Complete the delivery address');
  const qrph=b.payment_method==='qrph';
  if(b.payment_method!=='cod'&&(!qrph||b.fulfillment!=='pickup'||!await qrphEnabled(env)))return err('Choose an available payment method.',400);
  const quote=await priceCart(env.DB,b.items);
  const id='DD-'+crypto.randomUUID();
  let discount=0, voucher=null, voucherHash=null;
  if(b.voucher_code){
   if(!vipVouchersEnabled(request,env)||request.headers.get('Origin')!==new URL(request.url).origin)return err('Voucher checkout unavailable',403);
   if(!await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='dd_vip_checkout_reservation_guard'").first())return err('Voucher checkout not configured',503);
   if(typeof b.voucher_code!=='string'||!/^DD-[A-F0-9]{32}$/i.test(b.voucher_code.trim()))return err('Invalid voucher');
   const tokens=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
   const token=tokens.length===1?tokens[0].slice('__Host-dd_customer='.length):'';
   if(!/^[a-f0-9]{64}$/.test(token))return err('Sign in to your VIP account',401);
   voucherHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
   voucher=await env.DB.prepare(`SELECT v.id,v.member_id,v.value FROM dd_vouchers v JOIN dd_vip_members m ON m.id=v.member_id JOIN dd_customer_sessions s ON s.customer_id=m.identity_subject WHERE s.token_hash=? AND s.expires_at>? AND m.status='active' AND v.code=? COLLATE NOCASE AND v.kind='points' AND v.enabled=1 AND v.usage_limit=1 AND julianday(v.expires_at)>julianday('now') AND v.min_spend_centavos<=? AND v.value<=? AND NOT EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status IN ('reserved','used'))`).bind(voucherHash,Math.floor(Date.now()/1000),b.voucher_code.trim(),quote.total,quote.total).first();
   if(!voucher||b.expected_discount!==voucher.value||b.expected_total!==quote.total-voucher.value)return err('Voucher or price changed; check voucher again',409);
   discount=voucher.value;
  }
  const net=quote.total-discount;
  if(qrph&&net<10000)return err('QR Ph requires an order total of at least ₱100.');

  const refCode=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('dd_ref='))?.slice(7)||'';
  let affiliate=null;
  if(/^[a-f0-9]{12}$/.test(refCode)){
   try{affiliate=await env.DB.prepare("SELECT id,commission_bps FROM dd_affiliates WHERE referral_code=? AND status='approved'").bind(refCode).first()}catch(e){console.warn('Partner migration not yet installed',e)}
  }
  const vip=[];
  if(vipEnabled(request,env)){
   const cookies=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
   const token=cookies.length===1?cookies[0].slice('__Host-dd_customer='.length):'';
   if(/^[a-f0-9]{64}$/.test(token)){
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
    if(request.headers.get('Origin')===new URL(request.url).origin){
     vip.push(env.DB.prepare(`INSERT INTO dd_customer_order_links(order_id,customer_id)
      SELECT ?,customer_id FROM dd_customer_sessions WHERE token_hash=? AND expires_at>CAST(strftime('%s','now') AS INTEGER)`).bind(id,hash));
    }
    vip.push(env.DB.prepare(`INSERT INTO dd_vip_order_links(order_id,member_id,eligible_centavos,earn_bps)
     SELECT ?,m.id,?,t.earn_bps FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id JOIN dd_vip_tiers t ON t.id=m.tier_id
     WHERE s.token_hash=? AND s.expires_at>? AND m.status='active'`).bind(id,net,hash,Math.floor(Date.now()/1000)));
   }
  }
  await env.DB.batch([
   // Fail the entire transaction if sign-out or a membership change races this checkout.
   env.DB.prepare(`SELECT CASE WHEN EXISTS (
    SELECT 1 FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id
    WHERE s.token_hash=? AND s.expires_at>CAST(strftime('%s','now') AS INTEGER) AND m.status='active'
   ) THEN 1 ELSE json('VIP session no longer valid') END`).bind(sessionHash),
   ...quote.items.map(item=>env.DB.prepare(`UPDATE store_variants SET stock=CASE WHEN enabled=1 AND NOT EXISTS (SELECT 1 FROM store_gadget_visibility AS g WHERE g.product_id=substr(store_variants.sku,1,instr(store_variants.sku,'::')-1) AND g.enabled=0) THEN stock-? ELSE -1 END WHERE sku=?`).bind(item.quantity,item.sku)),
   env.DB.prepare('INSERT INTO store_orders(id,status,total_centavos,customer_json,items_json,created_at) VALUES(?,?,?,?,?,?)').bind(id,'pending',net,JSON.stringify(c),JSON.stringify(quote.items),new Date().toISOString()),
   env.DB.prepare(`INSERT INTO store_order_meta(order_id,source,fulfillment,payment_method,payment_status,shipping_note) VALUES(?,'website',?,?,?,?)`).bind(id,b.fulfillment,qrph?'bank_transfer':b.payment_method,qrph?'pending_verification':'unpaid',b.fulfillment==='delivery'?'Shipping fee to be confirmed before dispatch':'Pickup time and location to be confirmed'),
   env.DB.prepare('INSERT INTO store_order_reservations(order_id) VALUES(?)').bind(id),
   ...(qrph?[env.DB.prepare('INSERT INTO store_jdpay_payments(order_id,merchant,amount_centavos,next_query_at) VALUES(?,?,?,?)').bind(id,env.JDPAY_MERCHANT_ID,net,Math.floor(Date.now()/1000)+30)]:[]),
   ...(voucher?[env.DB.prepare(`INSERT INTO dd_voucher_usage(voucher_id,order_id,member_id,discount_centavos,status) VALUES(?,?,CASE WHEN EXISTS(SELECT 1 FROM dd_customer_sessions s JOIN dd_vip_members m ON m.identity_subject=s.customer_id WHERE s.token_hash=? AND s.expires_at>CAST(strftime('%s','now') AS INTEGER) AND m.id=?) THEN ? ELSE NULL END,?,'reserved')`).bind(voucher.id,id,voucherHash,voucher.member_id,voucher.member_id,discount)]:[]),
   ...vip,
   ...(affiliate?[env.DB.prepare("INSERT INTO dd_affiliate_orders(order_id,affiliate_id,commission_bps,commission_centavos) VALUES(?,?,?,?)").bind(id,affiliate.id,affiliate.commission_bps,Math.floor(net*affiliate.commission_bps/10000))]:[])
  ]);
  if(qrph){
   const origin=new URL(request.url).origin;
   const statusPath='/payment-status.html?gateway=jdpay&order='+encodeURIComponent(id);
   try {
    const deposit=await gatewayRequest(env,'transfer',{payment_type:'1',amount:(net/100).toFixed(2),order_id:id,
     bank_code:'qrph',callback_url:origin+'/api/jdpay-callback',return_url:origin+statusPath});
    const url=deposit?.status==='1'&&deposit.order_id===id&&amountMatches(deposit.amount,net)?paymentUrls(deposit):null;
    if(url?.hosted)await env.DB.prepare("UPDATE store_jdpay_payments SET payment_url=?,qr_image_url=? WHERE order_id=? AND state='pending'").bind(url.hosted,url.qr,id).run();
    if(!url?.hosted)console.warn('JDPay transfer returned no usable payment link',{order_id:id});
   }catch(error){
    console.warn('JDPay transfer could not be completed',{order_id:id,...(error.gatewayDiagnostic??{code:error.name==='TimeoutError'?'TIMEOUT':'REQUEST_ERROR'})});
   }
   return json({ok:true,order_id:id,subtotal:quote.total,discount,total:net,status:'pending',payment_status_url:statusPath},201);
  }
  return json({ok:true,order_id:id,subtotal:quote.total,discount,total:net,status:'pending',message:'Order request received. No payment has been collected. We will contact you to confirm availability and any shipping fees.'},201);
 }catch(e){console.error('Order transaction rejected:',e);return err('Stock changed or order could not be saved. Please refresh and try again.',409)}
}
