import { auctionsEnabled, settleAuctions } from '../_auctions.js';
import { auctionPhotoResponse } from '../_auction-photo.js';

const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store' }
});

async function session(request, db) {
  const cookies = (request.headers.get('Cookie') || '').split(';')
    .map(value => value.trim()).filter(value => value.startsWith('__Host-dd_customer='));
  if (cookies.length !== 1) return null;
  const token = cookies[0].slice('__Host-dd_customer='.length);
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
  const member = await db.prepare(`SELECT m.id FROM dd_customer_sessions s
    JOIN dd_vip_members m ON m.identity_subject=s.customer_id
    WHERE s.token_hash=? AND s.expires_at>unixepoch() AND m.status='active' AND m.tier_id='elite'`)
    .bind(hash).first();
  return member && { id: member.id, hash };
}

const listings = `SELECT a.id,a.title,a.description,a.image_url,a.starting_centavos,a.increment_centavos,
  a.highest_centavos,a.starts_at,a.ends_at,a.status,l.bidder_alias,a.highest_member_id=? AS leading
  FROM dd_auctions a LEFT JOIN dd_auction_limits l ON l.auction_id=a.id AND l.member_id=a.highest_member_id`;

async function dashboard(db, member) {
  await settleAuctions(db);
  const [auctions, bids, watchlist, won, history, notifications] = await db.batch([
    db.prepare(listings + " WHERE a.status='live' AND a.stock_reserved=1 AND a.ends_at>unixepoch() ORDER BY a.starts_at LIMIT 100").bind(member),
    db.prepare(`SELECT b.id,b.auction_id,b.amount_centavos,b.created_at,a.title,a.status,
      a.ends_at,a.highest_member_id=b.member_id AS leading FROM dd_auction_bids b
      JOIN dd_auctions a ON a.id=b.auction_id WHERE b.member_id=? ORDER BY b.rowid DESC LIMIT 100`).bind(member),
    db.prepare('SELECT auction_id FROM dd_auction_watchlist WHERE member_id=?').bind(member),
    db.prepare(`SELECT id,title,highest_centavos,payment_due_at,payment_status FROM dd_auctions
      WHERE status='closed' AND highest_member_id=? AND winning_bid_id IS NOT NULL
      ORDER BY payment_due_at DESC LIMIT 100`).bind(member),
    db.prepare(listings + " WHERE a.status='closed' ORDER BY a.ends_at DESC LIMIT 100").bind(member),
    db.prepare(`SELECT n.id,n.kind,n.created_at,n.read_at,a.title FROM dd_auction_notifications n
      JOIN dd_auctions a ON a.id=n.auction_id WHERE n.member_id=?
      ORDER BY n.read_at IS NULL DESC,n.created_at DESC,n.id LIMIT 100`).bind(member)
  ]);
  return reply({
    auctions: auctions.results, bids: bids.results, watchlist: watchlist.results.map(row => row.auction_id),
    won: won.results, history: history.results, notifications: notifications.results,
    server_time: Date.now() / 1000
  });
}

const identifier = value => typeof value === 'string' && value.length > 0 && value.length <= 128;
const amount = value => Number.isSafeInteger(value) && value > 0 && value <= 1000000000;

export async function onRequest({ request, env }) {
  if (!auctionsEnabled(request, env)) return reply({ error: 'Unavailable' }, 404);
  const { DB: db } = env;
  try {
    const member = await session(request, db);
    if (!member) return reply({ error: 'Unavailable' }, 403);
    if (request.method === 'GET') {
      const params = new URL(request.url).searchParams;
      if (params.has('photo')) return await auctionPhotoResponse(db, params.get('photo'), true);
      if (params.get('access') === '1') return reply({ eligible: true });
      return await dashboard(db, member.id);
    }
    if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
    if (request.headers.get('Origin') !== new URL(request.url).origin) return reply({ error: 'Forbidden' }, 403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply({ error: 'Invalid request' }, 400);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request' }, 400);
    if (body.action === 'read_notification' && identifier(body.id)) {
      await db.prepare('UPDATE dd_auction_notifications SET read_at=unixepoch() WHERE id=? AND member_id=? AND read_at IS NULL')
        .bind(body.id, member.id).run();
      return reply({ ok: true });
    }
    if (!identifier(body.auction_id)) return reply({ error: 'Invalid auction' }, 400);
    if (body.action === 'watch' || body.action === 'unwatch') {
      if (body.action === 'watch') {
        const result = await db.prepare(`INSERT INTO dd_auction_watchlist(auction_id,member_id)
          SELECT id,? FROM dd_auctions WHERE id=? AND status='live' AND stock_reserved=1 AND ends_at>unixepoch()
          ON CONFLICT(auction_id,member_id) DO UPDATE SET member_id=excluded.member_id`)
          .bind(member.id, body.auction_id).run();
        if (!result.meta.changes) return reply({ error: 'Auction unavailable' }, 409);
      } else {
        await db.prepare('DELETE FROM dd_auction_watchlist WHERE auction_id=? AND member_id=?')
          .bind(body.auction_id, member.id).run();
      }
      return reply({ ok: true });
    }
    const maximum = body.maximum_centavos ?? body.amount_centavos;
    if ((body.action != null && body.action !== 'bid') || !amount(body.amount_centavos)
      || !amount(maximum) || maximum < body.amount_centavos || body.confirmed !== true) {
      return reply({ error: 'Invalid bid' }, 400);
    }
    const id = crypto.randomUUID();
    const [insert, state] = await db.batch([
      db.prepare(`INSERT INTO dd_auction_offers(id,auction_id,member_id,amount_centavos,maximum_centavos)
        SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM dd_customer_sessions WHERE token_hash=? AND expires_at>unixepoch())`)
        .bind(id, body.auction_id, member.id, body.amount_centavos, maximum, member.hash),
      db.prepare('SELECT highest_member_id=? AS leading FROM dd_auctions WHERE id=?').bind(member.id, body.auction_id)
    ]);
    if (!insert.meta.changes) return reply({ error: 'Unavailable' }, 403);
    return reply({ accepted: true, bid_id: id, leading: Boolean(state.results[0]?.leading) }, 201);
  } catch (error) {
    if (/elite_required/.test(String(error))) return reply({ error: 'Unavailable' }, 403);
    if (/bid_unavailable/.test(String(error))) return reply({ error: 'Bid unavailable. Check the current bid and your previous limit.' }, 409);
    return reply({ error: 'Auction service unavailable' }, 503);
  }
}
