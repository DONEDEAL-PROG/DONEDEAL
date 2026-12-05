import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.JDPAY_TEST_DEPS || '.', 'package.json'));
const { build } = require('esbuild');
const { Miniflare } = require('miniflare');
const key = 'local-fixture-key';
const merchant = 'fixture';
const orderId = 'DD-734a7642-2af1-4de1-846b-d63eb93403b0';
const sign = payload => createHash('md5').update(
  Object.keys(payload).sort().map(field => field + '=' + payload[field]).join('&') + '&key=' + key
).digest('hex');
const known = { status: 5, order_id: orderId, amount: 199.95, merchant, callback_url: 'https://store.example/api/jdpay' };
const callback = { ...known, sign: sign(known) };
const { outputFiles } = await build({
  stdin: { contents: `
    import { jdPayClient, verifyJDPayCallback } from './functions/api/_jdpay.js';
    export default { async fetch(request) {
      const config = {
        apiOrigin:'https://gateway.example', merchant:'fixture', key:'local-fixture-key',
        checkoutOrigins:['https://checkout.example'], callbackUrl:'https://store.example/api/jdpay'
      };
      const body = await request.json();
      const client = jdPayClient(config);
      try {
        const routes = {
          '/verify': () => verifyJDPayCallback(body, config),
          '/deposit': () => client.createDeposit(body),
          '/query': () => client.queryOrder(body.orderId)
        };
        return Response.json(await routes[new URL(request.url).pathname]());
      } catch (error) {
        return Response.json({ error: error.message }, { status: 400 });
      }
    }};
  `, resolveDir: process.cwd() }, bundle: true, format: 'esm', write: false
});

let queryStatus = '5';
let destination = 'https://checkout.example/fixture';
let posts = 0;
let transferStatus = 200;
const mf = new Miniflare({
  modules: true, script: outputFiles[0].text, compatibilityDate: '2026-01-01',
  outboundService: async request => {
    posts++;
    const { sign: signature, ...payload } = await request.json();
    assert.equal(signature, sign(payload));
    assert.equal(payload.order_id, orderId);
    if (new URL(request.url).pathname === '/api/transfer') {
      assert.equal(payload.bank_code, 'qrph');
      assert.equal(payload.amount, '199.95');
      assert.equal(payload.payment_type, '7');
      return Response.json({ status: '1', amount: 199.95, order_id: orderId, redirect_url: destination },
        { status: transferStatus });
    }
    return Response.json({ status: queryStatus, amount: 199.95, order_id: orderId });
  }
});
const post = async (route, body) => mf.dispatchFetch('http://local.test' + route, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
});
const deposit = { orderId, amount: 19995, paymentType: '7', callbackUrl: known.callback_url,
  returnUrl: 'https://store.example/track-order' };

try {
  assert.deepEqual(await (await post('/verify', callback)).json(), { status: 'paid', amount: 19995, orderId });
  for (const changes of [{ amount: 1 }, { status: 3 }, { merchant: 'another' }, { callback_url: 'https://other.example' }]) {
    assert.equal(await (await post('/verify', { ...callback, ...changes })).json(), null);
  }
  assert.deepEqual(await (await post('/deposit', deposit)).json(), { redirectUrl: destination, qrUrl: null });
  for (const [provider, expected] of [['1','pending'],['3','failed'],['5','paid'],['0','unknown']]) {
    queryStatus = provider;
    assert.deepEqual(await (await post('/query', { orderId })).json(),
      { status: expected, amount: expected === 'unknown' ? null : 19995 });
  }
  destination = 'https://unlisted.example/fixture';
  assert.equal((await post('/deposit', deposit)).status, 400);
  transferStatus = 504;
  const before = posts;
  assert.equal((await post('/deposit', deposit)).status, 400);
  assert.equal(posts, before + 1);
  assert.equal((await post('/deposit', { ...deposit, paymentType: '13' })).status, 400);
  assert.equal(posts, before + 1);
  console.log('JDPay signed requests, callback validation, amount and status handling, redirect safety, and no-retry behavior passed.');
} finally {
  await mf.dispose();
}
