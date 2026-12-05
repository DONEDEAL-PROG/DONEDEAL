import { allowed, reply, originOK } from './_auth.js';
import { auctionsEnabled, settleAuctions } from '../_auctions.js';
import { auctionPhotoResponse, auctionPhotoUrl, decodeAuctionPhoto } from '../_auction-photo.js';

const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

async function createDraft(db, body, photo) {
  const { title, description, starting_centavos, increment_centavos, reserve_centavos, starts_at, ends_at } = body;
  if (typeof title !== 'string' || !title.trim() || title.length > 150
    || typeof description !== 'string' || !description.trim() || description.length > 4000
    || !integer(starting_centavos, 1, 1000000000) || !integer(increment_centavos, 1, 1000000000)
    || !integer(starts_at, Math.floor(Date.now() / 1000), 4102444800)
    || !integer(ends_at, starts_at + 60, 4102444800)
    || (reserve_centavos != null && !integer(reserve_centavos, starting_centavos, 1000000000))) {
    return reply({ error: 'Check the item details, bid amounts, and future schedule.' }, 400);
  }

  const reference = typeof body.item_reference === 'string' ? body.item_reference.trim() : '';
  const sku = typeof body.sku === 'string' ? body.sku : null;
  if (body.item_reference != null || !sku) {
    if (sku || !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(reference)) {
      return reply({ error: 'Enter an item reference using letters, numbers, or . _ / -' }, 400);
    }
  } else if (sku.length > 200 || !await db.prepare('SELECT sku FROM store_variants WHERE sku=? AND enabled=1').bind(sku).first()) {
    return reply({ error: 'That catalog item is unavailable.' }, 400);
  }

  const id = crypto.randomUUID();
  const draft = db.prepare(`INSERT INTO dd_auctions
    (id,title,description,starting_centavos,increment_centavos,reserve_centavos,starts_at,ends_at,sku,item_reference,image_url)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(
    id, title.trim(), description.trim(), starting_centavos, increment_centavos,
    reserve_centavos ?? null, starts_at, ends_at, sku, reference || null, photo ? auctionPhotoUrl(id) : null
  );
  const writes = [];
  if (reference) {
    writes.push(db.prepare('INSERT INTO dd_auction_items(reference) VALUES(?) ON CONFLICT(reference) DO NOTHING').bind(reference));
  }
  writes.push(draft);
  if (photo) writes.push(db.prepare('INSERT INTO dd_auction_photos(auction_id,content) VALUES(?,?)').bind(id, photo));
  await db.batch(writes);
  return reply({ ok: true, id });
}

export async function onRequest({ request, env }) {
  if (!await allowed(request, env)) return reply({ error: 'Sign in to the admin dashboard to manage auctions.' }, 401);
  if (!auctionsEnabled(request, env)) return reply({ error: 'Auction management is unavailable.' }, 404);
  const db = env.DB;

  try {
    if (request.method === 'GET') {
      const photoId = new URL(request.url).searchParams.get('photo');
      if (photoId !== null) return await auctionPhotoResponse(db, photoId, false);
      await settleAuctions(db);
      const auctions = await db.prepare(`SELECT a.*,c.email AS winner_email,i.state AS item_state
        FROM dd_auctions a
        LEFT JOIN dd_auction_items i ON i.reference=a.item_reference
        LEFT JOIN dd_vip_members m ON a.payment_status='pending' AND m.id=a.highest_member_id
        LEFT JOIN dd_customer_identities c ON c.id=m.identity_subject
        ORDER BY a.starts_at DESC LIMIT 100`).all();
      return reply({ auctions: auctions.results });
    }
    if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
    if (!originOK(request)) return reply({ error: 'Forbidden' }, 403);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply({ error: 'Invalid request' }, 400);
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ error: 'Invalid request' }, 400);
    const photo = body.photo == null ? null : decodeAuctionPhoto(body.photo);
    if (body.photo != null && !photo) return reply({ error: 'Choose a valid photo under 256 KB after resizing.' }, 400);
    if (body.action === 'create') return await createDraft(db, body, photo);
    if (typeof body.id !== 'string' || !body.id || body.id.length > 128) return reply({ error: 'Invalid auction' }, 400);

    let result;
    switch (body.action) {
      case 'set_photo': {
        if (!photo) return reply({ error: 'Select a photo.' }, 400);
        const [, update] = await db.batch([
          db.prepare(`INSERT INTO dd_auction_photos(auction_id,content)
            SELECT id,? FROM dd_auctions WHERE id=? AND status='draft'
            ON CONFLICT(auction_id) DO UPDATE SET content=excluded.content`).bind(photo, body.id),
          db.prepare(`UPDATE dd_auctions SET image_url=?
            WHERE id=? AND status='draft' RETURNING id`).bind(auctionPhotoUrl(body.id), body.id)
        ]);
        result = update.results[0];
        break;
      }
      case 'publish':
        result = await db.prepare(`UPDATE dd_auctions SET status='live',stock_reserved=1
          WHERE id=? AND status='draft' AND starts_at>=unixepoch() RETURNING id`).bind(body.id).first();
        break;
      case 'cancel_draft':
        result = await db.prepare(`UPDATE dd_auctions SET status='cancelled'
          WHERE id=? AND status='draft' RETURNING id`).bind(body.id).first();
        break;
      case 'mark_paid':
        result = await db.prepare(`UPDATE dd_auctions SET payment_status='paid',stock_reserved=0
          WHERE id=? AND payment_status='pending' AND payment_due_at>unixepoch() AND stock_reserved=1 RETURNING id`).bind(body.id).first();
        break;
      default:
        return reply({ error: 'Unknown action' }, 400);
    }
    return result ? reply({ ok: true }) : reply({ error: 'This action is no longer available. Refresh the auction list.' }, 409);
  } catch (error) {
    if (/auction_item_unavailable/.test(String(error))) return reply({ error: 'This item reference is already reserved or sold.' }, 409);
    if (/stock_unavailable/.test(String(error))) return reply({ error: 'This catalog item is out of stock.' }, 409);
    return reply({ error: 'Auction administration is temporarily unavailable.' }, 503);
  }
}
