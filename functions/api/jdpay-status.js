import {onRequestGet as getSession} from './vip/session.js';
import {err,json} from './_shared.js';
import {amountMatches,gatewayRequest,qrphEnabled,settle} from './_jdpay.js';

async function paidReceipt(request,env,id) {
 const response = await getSession({request,env});
 if (!response.ok) return null;
 const session = await response.json();
 if (!session.authenticated || !session.customer?.id) return null;
 const row = await env.DB.prepare(`SELECT o.customer_json,o.items_json,o.total_centavos,o.paid_at
  FROM store_orders o JOIN dd_customer_order_links l ON l.order_id=o.id
  JOIN store_order_meta m ON m.order_id=o.id
  WHERE o.id=? AND l.customer_id=? AND m.payment_status='paid' AND o.paid_at IS NOT NULL`)
  .bind(id,session.customer.id).first();
 if (!row) return null;
 const customer = JSON.parse(row.customer_json);
 const items = JSON.parse(row.items_json).map(({sku,name,variant,color,storage,quantity,amount,subtotal})=>({
  sku,name,variant,color,storage,quantity,amount,subtotal
 }));
 return {customer:{name:customer.name,email:customer.email,phone:customer.phone},
  items,total_centavos:row.total_centavos,paid_at:row.paid_at};
}

export async function onRequestGet({request,env}) {
 const url = new URL(request.url);
 const id = url.searchParams.get('order');
 const diagnose = url.hostname === 'codex-jdpay-qrph-pickup.donedeal-51i.pages.dev' && url.searchParams.get('diagnose') === '1';
 let diagnostic;
 if (!id) return json({available:await qrphEnabled(env)});
 if (!env.DB || !/^DD-[a-f0-9-]{36}$/.test(id)) return err('Invalid order',400);
 let order = await env.DB.prepare('SELECT * FROM store_jdpay_payments WHERE order_id=?').bind(id).first();
 if (!order) return err('Payment not found',404);
 const now = Math.floor(Date.now()/1000);
 if (order.state === 'pending' && order.next_query_at <= now && env.JDPAY_MERCHANT_KEY && order.merchant === env.JDPAY_MERCHANT_ID) {
  const claim = await env.DB.prepare("UPDATE store_jdpay_payments SET next_query_at=? WHERE order_id=? AND state='pending' AND next_query_at<=?").bind(now+30,id,now).run();
  if (claim.meta.changes) {
   try {
    const result = await gatewayRequest(env,'query',{order_id:id});
    if (result?.order_id === id && (result.status === '3' || amountMatches(result.amount,order.amount_centavos))) await settle(env.DB,order,result.status);
    diagnostic = { query_status: ['0','1','3','5'].includes(result?.status) ? result.status : 'unexpected' };
   } catch (error) {
    diagnostic = error.gatewayDiagnostic ?? { code: error.name === 'TimeoutError' ? 'TIMEOUT' : 'REQUEST_ERROR' };
   }
   order = await env.DB.prepare('SELECT * FROM store_jdpay_payments WHERE order_id=?').bind(id).first();
  }
 }
 const receipt = order.state==='paid' ? await paidReceipt(request,env,id).catch(()=>null) : null;
 return json({status:order.state,...(receipt?{receipt}:{}),payment_url:order.state==='pending'?order.payment_url:null,qr_image_url:order.state==='pending'?order.qr_image_url??null:null,...(diagnose&&diagnostic?{diagnostic}:{})});
}
