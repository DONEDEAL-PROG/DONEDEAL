import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.env.AUCTION_TEST_DEPS || '.', 'package.json'));
const { build } = require('esbuild');
const { Miniflare } = require('miniflare');
const { outputFiles } = await build({
  stdin: { contents: `
    import { onRequest as bidder } from './functions/api/vip/auctions.js';
    import { onRequestGet as membership } from './functions/api/vip/membership.js';
    import { onRequest as admin } from './functions/api/admin/auctions.js';
    import { onRequestPost as checkout } from './functions/api/create-checkout.js';
    import cron from './workers/auction-settlement.js';
    export default {
      async fetch(request, env) {
        const path = new URL(request.url).pathname;
        if (path === '/test-cron') {
          await cron.scheduled({}, env);
          return Response.json({ ok: true });
        }
        if (path === '/checkout') return checkout({ request, env });
        if (path === '/membership') return membership({ request, env });
        return (path === '/admin' ? admin : bidder)({ request, env });
      },
      scheduled: cron.scheduled
    };
  `, resolveDir: process.cwd() },
  bundle: true, format: 'esm', write: false
});

const origin = 'http://localhost';
const secret = 'local-test-admin-secret';
const mf = new Miniflare({
  modules: true,
  script: outputFiles[0].text,
  compatibilityDate: '2026-01-01',
  d1Databases: ['DB'],
  bindings: {
    ADMIN_SESSION_SECRET: secret,
    AUCTIONS_ENABLED: 'true',
    AUCTION_PREVIEW: 'true',
    AUCTION_PREVIEW_HOST: 'localhost'
  }
});
const db = await mf.getD1Database('DB');
const query = (statement, ...values) => db.prepare(statement).bind(...values);
const now = () => Math.floor(Date.now() / 1000);
const sessionToken = index => index.toString(16).padStart(64, '0');
const cookie = index => '__Host-dd_customer=' + sessionToken(index);
const expiry = now() + 3600;
const adminPayload = 'admin.' + expiry;
const adminCookie = 'dd_admin=' + adminPayload + '.' + createHmac('sha256', secret).update(adminPayload).digest('hex');
const call = (path, token, body, options = {}) => mf.dispatchFetch((options.host || origin) + path, {
  method: body === undefined ? 'GET' : 'POST',
  headers: { Cookie: token || '', Origin: options.origin || origin, 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body)
});
const admin = body => call('/admin', adminCookie, body);
const bidder = (index, body) => call('/bidder', cookie(index), body);
const bid = (member, auction_id, amount_centavos, maximum_centavos) =>
  bidder(member, { action: 'bid', auction_id, amount_centavos, maximum_centavos, confirmed: true });
async function status(response, expected) {
  if (response.status !== expected) assert.equal(response.status, expected, await response.text());
  return response.json();
}
async function apply(file) {
  // SQLite's complete_statement retains the semicolons inside each trigger body.
  const statements = JSON.parse(execFileSync('python3', ['-c', `
import json, sqlite3, sys
statements = []
statement = ""
for line in open(sys.argv[1]):
    statement += line
    if sqlite3.complete_statement(statement):
        statements.append(statement)
        statement = ""
print(json.dumps(statements))
`, file], { encoding: 'utf8' }));
  await db.batch(statements.filter(sql => !sql.includes('PRAGMA foreign_keys=ON;')).map(sql => db.prepare(sql)));
}
async function create(sku, reserve_centavos = null) {
  const response = await status(await admin({
    action: 'create', sku, title: 'Auction ' + sku, description: 'Fixture',
    starting_centavos: 10000, increment_centavos: 1000, reserve_centavos,
    starts_at: now() + 60, ends_at: now() + 600
  }), 200);
  return response.id;
}
const publish = id => admin({ action: 'publish', id });
const setWindow = (id, end) => query('UPDATE dd_auctions SET starts_at=unixepoch()-120,ends_at=? WHERE id=?', end, id).run();
const get = id => query('SELECT * FROM dd_auctions WHERE id=?', id).first();
const stock = sku => query('SELECT stock FROM store_variants WHERE sku=?', sku).first('stock');

try {
  await apply('database/schema.sql');
  await apply('database/migration-v2.sql');
  // These two store tables are provisioned outside the checked-in schema.
  await db.batch([
    query('CREATE TABLE store_gadget_visibility(product_id TEXT PRIMARY KEY,enabled INTEGER NOT NULL)'),
    query('CREATE TABLE store_order_reservations(order_id TEXT PRIMARY KEY REFERENCES store_orders(id))')
  ]);
  await apply('database/migration-vip-auth.sql');
  await apply('database/migration-vip-rewards.sql');
  await apply('migrations/black-elite-auctions-preview.sql');

  for (let index = 1; index <= 8; index++) {
    const id = 'fixture-customer-' + index;
    await db.batch([
      query('INSERT INTO dd_customer_identities(id,email,verified_at) VALUES(?,?,CURRENT_TIMESTAMP)', id, id + '@example.test'),
      query('INSERT INTO dd_customer_sessions VALUES(?,?,?,unixepoch())',
        createHash('sha256').update(sessionToken(index)).digest('hex'), id, index === 6 ? now() - 1 : expiry),
      query('INSERT INTO dd_vip_members(id,identity_subject,tier_id,status) VALUES(?,?,?,?)',
        'fixture-member-' + index, id, index === 4 ? 'silver' : 'elite', index === 5 ? 'suspended' : 'active')
    ]);
  }
  await query(`INSERT INTO dd_auctions(id,title,starting_centavos,increment_centavos,starts_at,ends_at,status)
    VALUES('legacy','Legacy',10000,1000,unixepoch()-100,unixepoch()+100,'live')`).run();
  await query("INSERT INTO dd_auction_bids(id,auction_id,member_id,amount_centavos) VALUES('legacy-bid','legacy','fixture-member-1',10000)").run();

  await apply('migrations/black-elite-auctions-completion.sql');
  await apply('migrations/black-elite-auctions-proxy-notifications.sql');
  await apply('migrations/black-elite-auctions-manual-items.sql');
  await apply('migrations/black-elite-auctions-photos.sql');
  assert.equal(await query("SELECT maximum_centavos FROM dd_auction_limits WHERE auction_id='legacy'").first('maximum_centavos'), 10000);
  for (const sku of ['single', 'reserve', 'expires', 'Test-1::fixture']) {
    await query("INSERT INTO store_variants(sku,name,variant,stock,enabled,price_centavos) VALUES(?,'Test phone','Test',1,1,10000)", sku).run();
  }
  for (const token of ['', 'fake', cookie(4), cookie(5), cookie(6), cookie(1) + '; ' + cookie(2)]) {
    await status(await call('/bidder?access=1', token), 403);
  }
  await status(await call('/bidder?access=1', cookie(1), undefined, { host: 'http://example.test' }), 404);
  const authorized = await call('/bidder?access=1', cookie(1));
  assert.equal(authorized.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await status(authorized, 200), { eligible: true });
  await status(await call('/membership'), 401);
  await status(await call('/membership', cookie(6)), 401);
  await status(await call('/membership', cookie(1), undefined, { host: 'http://example.test' }), 503);
  const memberAccount = await status(await call('/membership', cookie(1)), 200);
  assert.equal(memberAccount.auction_preview, true);
  assert.equal(memberAccount.membership.tier, 'elite');
  assert.equal(memberAccount.membership.active, true);
  await status(await call('/admin', cookie(1)), 401);
  await status(await call('/admin', adminCookie + '00'), 401);
  await status(await call('/admin', adminCookie, { action: 'publish' }, { origin: 'https://example.test' }), 403);
  await status(await bidder(1, null), 400);
  await status(await bid(1, 'legacy', 11000), 409);
  console.log('Passed membership, session, host, admin authentication and legacy migration checks');

  const candidates = await Promise.all([create('single', 17000), create('single', 17000)]);
  const publications = await Promise.all(candidates.map(publish));
  assert.deepEqual(publications.map(response => response.status).sort(), [200, 409]);
  const id = candidates[publications.findIndex(response => response.ok)];
  assert.equal(await stock('single'), 0);
  await status(await bid(1, id, 10000, 16000), 409);
  await setWindow(id, now() + 10);
  await status(await call('/bidder', cookie(1), { auction_id: id, amount_centavos: 10000, confirmed: true },
    { origin: 'https://example.test' }), 403);
  await status(await bidder(1, { auction_id: id, amount_centavos: 10000, confirmed: false }), 400);
  await status(await bidder(1, { action: 'watch', auction_id: id }), 200);
  await status(await bid(1, id, 10000, 16000), 201);
  assert.ok((await get(id)).ends_at >= now() + 59);
  const samePrice = await Promise.all([bid(2, id, 11000), bid(3, id, 11000), bid(7, id, 11000), bid(8, id, 11000)]);
  assert.deepEqual(samePrice.map(response => response.status).sort(), [201, 409, 409, 409]);
  assert.equal((await get(id)).highest_centavos, 12000);
  assert.equal((await get(id)).highest_member_id, 'fixture-member-1');
  await status(await bid(3, id, 11999, 30000), 409);
  await status(await bid(3, id, 12000), 409);
  await status(await bid(3, id, 12999), 409);
  await status(await bid(1, id, 11999, 30000), 409);
  assert.equal((await get(id)).highest_centavos, 12000);
  const proxyChallenger = await status(await bid(2, id, 13000, 16000), 201);
  assert.equal(proxyChallenger.leading, false);
  const notifications = (await status(await bidder(2), 200)).notifications;
  const proxyAlert = proxyChallenger.bid_id + ':proxy-outbid';
  assert.equal(notifications.filter(item => item.id === proxyAlert && item.kind === 'outbid').length, 1);
  assert.ok(!(await status(await bidder(1), 200)).notifications.some(item => item.id === proxyAlert));
  assert.equal((await get(id)).highest_member_id, 'fixture-member-1');
  await status(await bid(2, id, 17000, 24001), 201);
  assert.equal((await get(id)).highest_centavos, 17000);
  const dashboard = await status(await bidder(1), 200);
  assert.ok(dashboard.watchlist.includes(id));
  assert.match(dashboard.auctions.find(row => row.id === id).bidder_alias, /^[0-9a-f]{16}$/);
  const serialized = JSON.stringify(dashboard);
  assert.doesNotMatch(serialized, /24001|fixture-member-|maximum_centavos|reserve_centavos/);
  const outbid = dashboard.notifications.find(item => item.kind === 'outbid');
  assert.ok(outbid);
  await status(await bidder(2, { action: 'read_notification', id: outbid.id }), 200);
  assert.equal(await query('SELECT read_at FROM dd_auction_notifications WHERE id=?', outbid.id).first('read_at'), null);
  await status(await bidder(1, { action: 'read_notification', id: outbid.id }), 200);
  assert.ok(await query('SELECT read_at FROM dd_auction_notifications WHERE id=?', outbid.id).first('read_at'));
  console.log('Passed last-unit publication race, simultaneous bids, proxy tie, anti-sniping and disclosure checks');

  await setWindow(id, now() - 1);
  await status(await bid(3, id, 18000), 409);
  await Promise.all(Array.from({ length: 8 }, async () => status(await mf.dispatchFetch(origin + '/test-cron'), 200)));
  const winner = await get(id);
  assert.equal(winner.payment_status, 'pending');
  assert.ok(winner.payment_due_at >= now() + 86399 && winner.payment_due_at <= now() + 86400);
  const won = await status(await bidder(2), 200);
  assert.equal(won.won.find(row => row.id === id).payment_status, 'pending');
  assert.equal(won.notifications.filter(item => item.kind === 'won').length, 1);
  assert.ok(won.history.some(row => row.id === id));
  await status(await admin({ action: 'mark_paid', id }), 200);
  await status(await admin({ action: 'mark_paid', id }), 409);
  assert.equal(await stock('single'), 0);

  const belowReserve = await create('reserve', 20000);
  await status(await publish(belowReserve), 200);
  await setWindow(belowReserve, now() + 30);
  await status(await bid(1, belowReserve, 10000, 15000), 201);
  await setWindow(belowReserve, now() - 1);
  await status(await bidder(1), 200);
  assert.equal((await get(belowReserve)).winning_bid_id, null);
  assert.equal(await stock('reserve'), 1);

  const unpaid = await create('expires');
  await status(await publish(unpaid), 200);
  await setWindow(unpaid, now() + 30);
  await status(await bid(1, unpaid, 10000), 201);
  await setWindow(unpaid, now() - 1);
  await status(await bidder(1), 200);
  await query('UPDATE dd_auctions SET payment_due_at=unixepoch()-1 WHERE id=?', unpaid).run();
  const unpaidRace = await Promise.all([admin({ action: 'mark_paid', id: unpaid }), ...Array.from({ length: 5 }, () => bidder(1))]);
  await status(unpaidRace[0], 409);
  assert.equal((await get(unpaid)).payment_status, 'expired');
  assert.equal(await stock('expires'), 1);

  const checkoutSku = 'Test-1::fixture';
  const checkoutRace = await create(checkoutSku);
  const competingSale = call('/checkout', '', {
    items: [{ sku: checkoutSku, quantity: 1 }],
    customer: { name: 'Fixture', phone: '0000000000', email: 'fixture@example.test' },
    fulfillment: 'pickup', payment_method: 'cod'
  });
  const inventoryResults = await Promise.all([competingSale, publish(checkoutRace)]);
  assert.equal(inventoryResults.filter(response => response.ok).length, 1);
  assert.equal(await stock(checkoutSku), 0);
  const reference = 'Preview-Device-0001';
  const manual = {
    action: 'create', title: 'Auction-only device', item_reference: reference,
    description: 'A unit held outside the storefront.',
    starting_centavos: 10000, increment_centavos: 1000,
    starts_at: now() + 60, ends_at: now() + 600
  };
  await status(await admin({ ...manual, item_reference: undefined }), 400);
  await status(await admin({ ...manual, sku: 'single' }), 400);
  const drafts = await Promise.all([admin(manual), admin({ ...manual, item_reference: reference.toLowerCase() })]);
  const [draft, duplicate] = await Promise.all(drafts.map(async response => (await status(response, 200)).id));
  const contention = await Promise.all([publish(draft), publish(duplicate)]);
  assert.deepEqual(contention.map(response => response.status).sort(), [200, 409]);
  const [first, retry] = contention[0].ok ? [draft, duplicate] : [duplicate, draft];
  const itemState = () => query('SELECT state FROM dd_auction_items WHERE reference=?', reference).first('state');
  assert.equal(await itemState(), 'reserved');
  assert.equal((await get(first)).sku, null);
  assert.equal(await query('SELECT COUNT(*) AS count FROM store_variants WHERE sku=?', reference).first('count'), 0);
  assert.doesNotMatch(JSON.stringify(await status(await bidder(1), 200)), /Preview-Device-0001/i);
  await setWindow(first, now() - 1);
  await status(await mf.dispatchFetch(origin + '/test-cron'), 200);
  assert.equal(await itemState(), 'available');

  await status(await publish(retry), 200);
  await setWindow(retry, now() + 45);
  await status(await bid(1, retry, 10000), 201);
  await setWindow(retry, now() - 1);
  await status(await mf.dispatchFetch(origin + '/test-cron'), 200);
  assert.equal(await itemState(), 'reserved');
  await status(await admin({ action: 'mark_paid', id: retry }), 200);
  assert.equal(await itemState(), 'sold');
  const soldDraft = (await status(await admin(manual), 200)).id;
  await status(await publish(soldDraft), 409);
  console.log('Passed manual item privacy, catalog isolation, duplicate publication race, release, and sold-unit protection');
  const photo = Buffer.from([255, 216, 255, 224, 1, 255, 217]);
  const photoDraft = { ...manual, item_reference: 'photo-unit', photo: photo.toString('base64') };
  await status(await admin({ ...photoDraft, photo: 'bm90LWEtcGhvdG8=' }), 400);
  const photoId = (await status(await admin(photoDraft), 200)).id;
  const memberPhoto = '/bidder?photo=' + photoId;
  assert.equal((await call(memberPhoto, cookie(1))).status, 404);
  assert.equal((await call(memberPhoto)).status, 403);
  const adminPhoto = await call('/admin?photo=' + photoId, adminCookie);
  assert.equal(adminPhoto.headers.get('Content-Type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await adminPhoto.arrayBuffer()), photo);
  const replacement = Buffer.from([255, 216, 255, 224, 2, 255, 217]);
  await status(await admin({ action: 'set_photo', id: photoId, photo: replacement.toString('base64') }), 200);
  await status(await publish(photoId), 200);
  assert.equal((await call(memberPhoto, cookie(4))).status, 403);
  const publishedPhoto = await call(memberPhoto, cookie(1));
  assert.equal(publishedPhoto.status, 200);
  assert.deepEqual(Buffer.from(await publishedPhoto.arrayBuffer()), replacement);
  assert.equal(publishedPhoto.headers.get('Cache-Control'), 'private, no-store');
  await status(await admin({ action: 'set_photo', id: photoId, photo: photo.toString('base64') }), 409);
  console.log('Passed photo validation, draft replacement, and member-only photo access');


  console.log('Passed concurrent settlement, reserve failure, 24-hour payment, expiry and checkout stock-write race checks');
} finally {
  await mf.dispose();
}
