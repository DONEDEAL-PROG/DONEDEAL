CREATE TABLE IF NOT EXISTS dd_customer_credentials (
  customer_id TEXT PRIMARY KEY NOT NULL REFERENCES dd_customer_identities(id) ON DELETE CASCADE,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  CHECK (length(username) BETWEEN 4 AND 30)
);
