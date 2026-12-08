const origin = 'https://pay4-jdpay4.jd.management';
const encoder = new TextEncoder();

export async function signature(fields, key) {
 const message = Object.keys(fields).filter(name => name !== 'sign').sort()
  .map(name => `${name}=${fields[name]}`).join('&');
 const digest = await crypto.subtle.digest('MD5', encoder.encode(`${message}&key=${key}`));
 return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function callbackFields(request, key) {
 if (!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data')) return null;
 const fields = Object.create(null);
 for (const [name, value] of await request.formData()) {
  if (typeof value !== 'string' || Object.hasOwn(fields, name)) return null;
  fields[name] = value;
 }
 if (!/^[0-9a-f]{32}$/.test(fields.sign ?? '')) return null;
 const expected = await signature(fields, key);
 return crypto.subtle.timingSafeEqual(encoder.encode(expected), encoder.encode(fields.sign)) ? fields : null;
}

export function amountMatches(value, cents) {
 const parts = /^(\d{1,12})(?:\.(\d{1,6}))?$/.exec(String(value));
 if (!parts || !Number.isSafeInteger(cents)) return false;
 const micros = BigInt(parts[1]) * 1000000n + BigInt((parts[2] ?? '').padEnd(6, '0'));
 return micros === BigInt(cents) * 10000n;
}

export async function gatewayRequest(env, endpoint, fields) {
 const body = { merchant: env.JDPAY_MERCHANT_ID, ...fields };
 try { body.sign = await signature(body, env.JDPAY_MERCHANT_KEY); }
 catch (error) { error.gatewayDiagnostic = {code:'SIGNING_ERROR',error_type:error.name}; throw error; }
 let response;
 try { response = await fetch(`${origin}/api/${endpoint}`, {
  method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body),
  redirect: 'manual', signal: AbortSignal.timeout(10000)
 }); } catch (error) { error.gatewayDiagnostic = {code:'FETCH_ERROR',error_type:error.name}; throw error; }
 const result = await response.json().catch(() => null);
 if (!response.ok || !result) {
  const code = typeof result?.code === 'string' && /^[A-Z][A-Z_0-9]{0,49}$/.test(result.code) ? result.code : null;
  const error = new Error('JDPay request failed');
  error.gatewayDiagnostic = { http_status: response.status, code };
  throw error;
 }
 return result;
}

function httpsUrl(...values) {
 for (const value of values) {
  if (typeof value !== 'string' || !value) continue;
  try {
   const url = new URL(value);
   if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
 }
 return null;
}

export function paymentUrls(result) {
 return {
  hosted: httpsUrl(result.redirect_url, result.qrcode_url, result.gcash_qr_url),
  qr: httpsUrl(result.qrcode_url, result.gcash_qr_url)
 };
}

export async function settle(db, order, status) {
 if (status !== '3' && status !== '5') return;
 const paid = status === '5';
 const id = order.order_id;
 await db.batch([
  db.prepare(`UPDATE store_jdpay_payments SET state=? WHERE order_id=? AND state='pending'
   AND EXISTS (SELECT 1 FROM store_orders o JOIN store_order_meta m ON m.order_id=o.id
    WHERE o.id=? AND o.status='pending' AND m.payment_status='pending_verification')`)
   .bind(paid ? 'paid' : 'failed', id, id),
  db.prepare(`UPDATE store_order_meta SET payment_status=?,updated_at=CURRENT_TIMESTAMP
   WHERE order_id=? AND payment_status='pending_verification'
   AND EXISTS (SELECT 1 FROM store_jdpay_payments WHERE order_id=? AND state=?)`)
   .bind(paid ? 'paid' : 'unpaid', id, id, paid ? 'paid' : 'failed'),
  db.prepare(paid
   ? `UPDATE store_orders SET paid_at=CURRENT_TIMESTAMP WHERE id=? AND paid_at IS NULL AND status='pending'
      AND EXISTS (SELECT 1 FROM store_jdpay_payments WHERE order_id=? AND state='paid')`
   : `UPDATE store_orders SET status='cancelled' WHERE id=? AND status='pending' AND paid_at IS NULL
      AND EXISTS (SELECT 1 FROM store_jdpay_payments WHERE order_id=? AND state='failed')`).bind(id,id)
 ]);
}

export async function qrphEnabled(env) {
 if (env.JDPAY_QRPH_ENABLED !== '1' || !env.JDPAY_MERCHANT_ID || !env.JDPAY_MERCHANT_KEY || !env.DB) return false;
 const tables = await env.DB.prepare("SELECT name,sql FROM sqlite_master WHERE name='store_jdpay_payments' OR (type='trigger' AND tbl_name='store_orders')").all();
 return tables.results.some(row => row.name === 'store_jdpay_payments') &&
  tables.results.some(row => /cancelled/i.test(row.sql) && /store_variants/i.test(row.sql) && /stock/i.test(row.sql));
}
