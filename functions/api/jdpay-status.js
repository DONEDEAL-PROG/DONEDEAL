import {err,json} from './_shared.js';
import {amountMatches,gatewayRequest,qrphEnabled,settle} from './_jdpay.js';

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
 return json({status:order.state,payment_url:order.state==='pending'?order.payment_url:null,qr_image_url:order.state==='pending'?order.qr_image_url??null:null,...(diagnose&&diagnostic?{diagnostic}:{})});
}
