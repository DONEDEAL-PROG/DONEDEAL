-- VIP foundation only. Apply to isolated preview D1 first.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS dd_vip_tiers (
 id TEXT PRIMARY KEY, label TEXT NOT NULL, rank INTEGER NOT NULL UNIQUE,
 earn_bps INTEGER NOT NULL CHECK(earn_bps BETWEEN 0 AND 10000),
 qualifying_points INTEGER NOT NULL CHECK(qualifying_points>=0),
 invite_only INTEGER NOT NULL DEFAULT 0 CHECK(invite_only IN(0,1))
);
INSERT OR IGNORE INTO dd_vip_tiers VALUES ('silver','Silver',1,200,0,0),('gold','Gold',2,200,1000,0),('platinum','Platinum',3,300,4500,0),('elite','Black Elite',4,500,0,1);
CREATE TABLE IF NOT EXISTS dd_vip_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), monthly_fee_centavos INTEGER NOT NULL CHECK(monthly_fee_centavos>=0),
 point_value_centavos INTEGER NOT NULL CHECK(point_value_centavos>0), expiry_months INTEGER NOT NULL CHECK(expiry_months>0),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1))
);
INSERT OR IGNORE INTO dd_vip_settings VALUES(1,29900,100,24,0);
CREATE TABLE IF NOT EXISTS dd_vip_members (
 id TEXT PRIMARY KEY, identity_subject TEXT NOT NULL UNIQUE, tier_id TEXT NOT NULL DEFAULT 'silver' REFERENCES dd_vip_tiers(id),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','active','expired','suspended')),
 paid_until TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS dd_points_ledger (
 id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES dd_vip_members(id),
 kind TEXT NOT NULL CHECK(kind IN('earn','redeem','expire','reverse','adjust','restore')),
 points INTEGER NOT NULL CHECK(points<>0), qualifying_delta INTEGER NOT NULL DEFAULT 0,
 source_key TEXT NOT NULL UNIQUE, order_id TEXT, expires_at TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK((kind='earn' AND points>0 AND expires_at IS NOT NULL AND qualifying_delta=points) OR
 (kind IN('redeem','expire') AND points<0 AND qualifying_delta=0) OR
 (kind='reverse' AND points<0 AND qualifying_delta<=0) OR
 (kind='restore' AND points>0 AND qualifying_delta=0) OR kind='adjust')
);
CREATE INDEX IF NOT EXISTS dd_points_member_idx ON dd_points_ledger(member_id,created_at);
CREATE TABLE IF NOT EXISTS dd_points_allocations (
 debit_id TEXT NOT NULL REFERENCES dd_points_ledger(id), credit_id TEXT NOT NULL REFERENCES dd_points_ledger(id),
 points INTEGER NOT NULL CHECK(points>0), PRIMARY KEY(debit_id,credit_id), CHECK(debit_id<>credit_id)
);
CREATE TABLE IF NOT EXISTS dd_rewards_catalog (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', image_key TEXT,
 points_cost INTEGER NOT NULL CHECK(points_cost>0), stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0),
 min_tier_rank INTEGER NOT NULL DEFAULT 1 CHECK(min_tier_rank BETWEEN 1 AND 4),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)), terms TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO dd_rewards_catalog(id,title,description,points_cost) VALUES('japan-example','Trip to Japan','Illustrative reward; configure terms and availability before publishing.',120000);
CREATE TABLE IF NOT EXISTS dd_reward_redemptions (
 id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES dd_vip_members(id), reward_id TEXT NOT NULL REFERENCES dd_rewards_catalog(id),
 points_cost INTEGER NOT NULL CHECK(points_cost>0), debit_id TEXT NOT NULL UNIQUE REFERENCES dd_points_ledger(id),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','approved','fulfilled','rejected','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS dd_vouchers (
 id TEXT PRIMARY KEY, code TEXT NOT NULL COLLATE NOCASE UNIQUE, member_id TEXT REFERENCES dd_vip_members(id),
 kind TEXT NOT NULL CHECK(kind IN('fixed','percent','points')), value INTEGER NOT NULL CHECK(value>0),
 min_spend_centavos INTEGER NOT NULL DEFAULT 0 CHECK(min_spend_centavos>=0),
 usage_limit INTEGER NOT NULL DEFAULT 1 CHECK(usage_limit>0), expires_at TEXT,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1)), debit_id TEXT UNIQUE REFERENCES dd_points_ledger(id),
 CHECK(kind<>'percent' OR value<=10000), CHECK(kind<>'points' OR (member_id IS NOT NULL AND debit_id IS NOT NULL AND usage_limit=1))
);
CREATE TABLE IF NOT EXISTS dd_voucher_usage (
 voucher_id TEXT NOT NULL REFERENCES dd_vouchers(id), order_id TEXT NOT NULL, member_id TEXT REFERENCES dd_vip_members(id),
 discount_centavos INTEGER NOT NULL CHECK(discount_centavos>0),
 status TEXT NOT NULL DEFAULT 'reserved' CHECK(status IN('reserved','used','released')),
 PRIMARY KEY(voucher_id,order_id)
);
CREATE TABLE IF NOT EXISTS dd_vip_invitations (
 id TEXT PRIMARY KEY, member_id TEXT NOT NULL REFERENCES dd_vip_members(id), invited_by TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('pending','accepted','revoked','expired')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, expires_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS dd_vip_pending_invite ON dd_vip_invitations(member_id) WHERE status='pending';
CREATE TABLE IF NOT EXISTS dd_vip_events (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN('mystery_gift','live_selling','offer')),
 description TEXT NOT NULL DEFAULT '', starts_at TEXT, ends_at TEXT, event_url TEXT,
 min_tier_rank INTEGER NOT NULL DEFAULT 1 CHECK(min_tier_rank BETWEEN 1 AND 4),
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN(0,1))
);
-- APIs must enforce authenticated ownership, atomic allocation and redemption,
-- expiry, refund reversals, tier transitions and admin authorization.
-- No triggers or integration with live orders are installed by this migration.
