const encoder = new TextEncoder();
const outcomes = new Map([['1', 'pending'], ['3', 'failed'], ['5', 'paid']]);

export async function signJDPay(payload, key) {
  const fields = Object.keys(payload).filter(name => name !== 'sign').sort();
  const pairs = fields.map(name => {
    const value = payload[name];
    if (!/^[a-zA-Z0-9_]+$/.test(name) || !['string', 'number'].includes(typeof value)
      || (typeof value === 'number' && !Number.isFinite(value))) {
      throw new TypeError('Invalid JDPay signature field');
    }
    return name + '=' + value;
  });
  const digest = await crypto.subtle.digest('MD5', encoder.encode(pairs.join('&') + '&key=' + key));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function toCentavos(amount) {
  if (typeof amount !== 'number' && typeof amount !== 'string') return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount));
  if (!match) return null;
  const total = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

export async function verifyJDPayCallback(payload, { merchant, key, callbackUrl }) {
  if (!payload || !/^[0-9a-f]{32}$/.test(payload.sign || '') || payload.merchant !== merchant
    || payload.callback_url !== callbackUrl || !['3', '5'].includes(String(payload.status))
    || !/^DD-[0-9a-f-]{36}$/i.test(payload.order_id || '')) return null;
  const amount = toCentavos(payload.amount);
  if (amount === null) return null;
  let expected;
  try {
    expected = await signJDPay(payload, key);
  } catch {
    return null;
  }
  if (!crypto.subtle.timingSafeEqual(encoder.encode(expected), encoder.encode(payload.sign))) return null;
  return { orderId: payload.order_id, amount, status: outcomes.get(String(payload.status)) };
}

export function jdPayClient({ apiOrigin, merchant, key, checkoutOrigins }) {
  const origin = new URL(apiOrigin);
  if (origin.protocol !== 'https:' || origin.origin !== apiOrigin || !merchant || !key || !checkoutOrigins?.length) {
    throw new TypeError('Invalid JDPay configuration');
  }

  function checkoutUrl(value) {
    if (!value) return null;
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !checkoutOrigins.includes(url.origin)) {
      throw new Error('Unexpected JDPay checkout destination');
    }
    return url.href;
  }

  async function post(path, payload) {
    const body = { merchant, ...payload };
    body.sign = await signJDPay(body, key);
    // A timeout or 504 can leave a payment in progress. The caller must reconcile
    // the original order reference through queryOrder before deciding what to do.
    const response = await fetch(origin.origin + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'manual',
      signal: AbortSignal.timeout(10000)
    });
    const result = await response.json();
    return { response, result };
  }

  return {
    async createDeposit({ orderId, amount, paymentType, callbackUrl, returnUrl }) {
      if (!Number.isSafeInteger(amount) || amount < 1 || !/^(?:[1-9]|1[012])$/.test(paymentType)) {
        throw new TypeError('Invalid JDPay deposit');
      }
      const pesos = Math.floor(amount / 100) + '.' + String(amount % 100).padStart(2, '0');
      const { response, result } = await post('/api/transfer', {
        order_id: orderId, amount: pesos, payment_type: paymentType, bank_code: 'qrph',
        callback_url: callbackUrl, return_url: returnUrl
      });
      if (!response.ok || String(result?.status) !== '1' || result.order_id !== orderId
        || toCentavos(result.amount) !== amount) throw new Error('JDPay deposit could not be confirmed');
      const redirectUrl = checkoutUrl(result.redirect_url);
      const qrUrl = checkoutUrl(result.qrcode_url);
      if (!redirectUrl && !qrUrl) throw new Error('JDPay did not return a checkout destination');
      return { redirectUrl, qrUrl };
    },

    async queryOrder(orderId) {
      const { response, result } = await post('/api/query', { order_id: orderId });
      const status = outcomes.get(String(result?.status));
      if (!response.ok || !status || result.order_id !== orderId) return { status: 'unknown', amount: null };
      return { status, amount: toCentavos(result.amount) };
    }
  };
}
