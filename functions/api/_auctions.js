import { vipProduction } from './_vip-feature-gate.js';

export function auctionPreview(request, env) {
  const host = new URL(request.url).hostname;
  return env.AUCTIONS_ENABLED === 'true' && env.AUCTION_PREVIEW === 'true'
    && env.AUCTION_PREVIEW_HOST === host && (host.endsWith('.pages.dev') || host === 'localhost');
}

export function auctionsEnabled(request, env) {
  return auctionPreview(request, env)
    || (env.AUCTIONS_ENABLED === 'true' && vipProduction(request, env));
}

export async function settleAuctions(db) {
  await db.batch([
    db.prepare(`UPDATE dd_auctions
      SET status='closed', payment_status='pending', payment_due_at=unixepoch()+86400
      WHERE status='live' AND ends_at<=unixepoch() AND stock_reserved=1
        AND winning_bid_id IS NOT NULL AND highest_centavos>=coalesce(reserve_centavos,starting_centavos)`),
    db.prepare(`UPDATE dd_auctions SET status='closed', winning_bid_id=NULL, stock_reserved=0
      WHERE status='live' AND ends_at<=unixepoch()`),
    db.prepare(`UPDATE dd_auctions SET payment_status='expired', stock_reserved=0
      WHERE payment_status='pending' AND payment_due_at<=unixepoch()`)
  ]);
}
