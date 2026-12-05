const MAX_BYTES = 256 * 1024;

export function decodeAuctionPhoto(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(MAX_BYTES / 3) * 4
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  let data;
  try {
    data = atob(value);
  } catch {
    return null;
  }
  if (data.length < 4 || data.length > MAX_BYTES || !data.startsWith('\xff\xd8\xff') || !data.endsWith('\xff\xd9')) return null;
  return Uint8Array.from(data, character => character.charCodeAt(0));
}

export function auctionPhotoUrl(id) {
  return '/api/vip/auctions?photo=' + encodeURIComponent(id);
}

export async function auctionPhotoResponse(db, id, memberOnly) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (!/^[a-f0-9-]{36}$/i.test(id)) return new Response(null, { status: 404, headers });
  const row = await db.prepare(`SELECT p.content FROM dd_auction_photos p JOIN dd_auctions a ON a.id=p.auction_id
    WHERE a.id=? AND (?=0 OR a.status='closed' OR (a.status='live' AND a.stock_reserved=1))`)
    .bind(id, Number(memberOnly)).first();
  if (!row) return new Response(null, { status: 404, headers });
  return new Response(Uint8Array.from(row.content), { headers: { ...headers, 'Content-Type': 'image/jpeg' } });
}
