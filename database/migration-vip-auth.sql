-- Preview only. No existing customer or admin records modified.
CREATE TABLE IF NOT EXISTS dd_customer_identities (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 verified_at TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS dd_customer_otp (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL COLLATE NOCASE,
 code_mac TEXT NOT NULL,
 expires_at INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 5),
 consumed_at INTEGER,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS dd_customer_otp_email ON dd_customer_otp(email,created_at);
CREATE TABLE IF NOT EXISTS dd_customer_sessions (
 token_hash TEXT PRIMARY KEY,
 customer_id TEXT NOT NULL REFERENCES dd_customer_identities(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS dd_customer_sessions_customer ON dd_customer_sessions(customer_id);
CREATE TABLE IF NOT EXISTS dd_customer_auth_limits (
 bucket TEXT NOT NULL,
 window_start INTEGER NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts>=0),
 PRIMARY KEY(bucket,window_start)
);
-- OTP delivery and verification endpoints must enforce rate limits,
-- atomic single use, secret-key MACs and secure cookie sessions.
-- This schema alone does not enable login or grant membership.
