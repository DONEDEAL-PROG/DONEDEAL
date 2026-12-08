import {err,json} from './_shared.js';
import {amountMatches,gatewayRequest,qrphEnabled,settle} from './_jdpay.js';

export async function onRequestGet({request,env}) {
 const id = new URL(request.url).searchParams.get('order');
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
   } catch { /* The next check can retry this read-only query. */ }
   order = await env.DB.prepare('SELECT * FROM store_jdpay_payments WHERE order_id=?').bind(id).first();
  }
 }
 return json({status:order.state,payment_url:order.state==='pending'?order.payment_url:null});
}
