import {err} from './_shared.js';
import {amountMatches, callbackFields, settle} from './_jdpay.js';

export async function onRequestPost({request, env}) {
 if (!env.DB || !env.JDPAY_MERCHANT_KEY) return err('Unavailable',503);
 try {
  const fields = await callbackFields(request,env.JDPAY_MERCHANT_KEY);
  if (!fields || fields.merchant !== env.JDPAY_MERCHANT_ID || !['3','5'].includes(fields.status)) return err('Invalid callback',400);
  const order = await env.DB.prepare('SELECT * FROM store_jdpay_payments WHERE order_id=?').bind(fields.order_id ?? '').first();
  if (!order || order.merchant !== fields.merchant || !amountMatches(fields.amount,order.amount_centavos)) return err('Payment does not match',409);
  await settle(env.DB,order,fields.status);
  return new Response(null,{status:204});
 } catch {
  return err('Unable to process payment',503);
 }
}
