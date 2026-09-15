-- PicoShare D1 schema.
--
-- This file is the canonical, from-scratch schema used by `wrangler d1 execute`
-- (scripts/docker-entrypoint.sh) and for reference. The worker also self-migrates on
-- first request (src/db/schema.ts); both paths must stay in sync, and
-- tests/schema.test.ts checks that they do.

CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT,
  size INTEGER NOT NULL,
  upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  expiration_time TEXT,
  note TEXT,
  guest_link_id TEXT,
  -- 1 = purge the object when it expires, 0 = keep it (link answers 410).
  delete_after_expiration INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS guest_links (
  id TEXT PRIMARY KEY,
  label TEXT,
  max_file_bytes INTEGER,
  max_file_lifetime_days INTEGER,
  max_file_uploads INTEGER,
  url_expires TEXT,
  created_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  upload_count INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS download_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id TEXT NOT NULL,
  downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ip TEXT,
  user_agent TEXT
);

-- Fixed-window rate limiting. One row per (scope, client); window_start marks the
-- current window so an expired window resets in place instead of inserting a row.
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER DEFAULT 0,
  window_start INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login DATETIME,
  disabled INTEGER DEFAULT 0
);

-- Bearer sessions for `POST /api/login`; only the SHA-256 of the token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  details TEXT,
  ip TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER NOT NULL
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_entries_expiration ON entries(expiration_time);
CREATE INDEX IF NOT EXISTS idx_entries_upload_time ON entries(upload_time);
CREATE INDEX IF NOT EXISTS idx_entries_guest_link_id ON entries(guest_link_id);
CREATE INDEX IF NOT EXISTS idx_entries_filename ON entries(filename);
CREATE INDEX IF NOT EXISTS idx_download_events_entry_id ON download_events(entry_id);
CREATE INDEX IF NOT EXISTS idx_download_events_downloaded_at ON download_events(downloaded_at);
CREATE INDEX IF NOT EXISTS idx_guest_links_url_expires ON guest_links(url_expires);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

-- Defaults
INSERT OR IGNORE INTO settings(key, value) VALUES ('store_forever', '1');
INSERT OR IGNORE INTO settings(key, value) VALUES ('default_expiration_days', '30');
INSERT OR IGNORE INTO settings(key, value) VALUES ('retention_days', '30');

DELETE FROM schema_version;
INSERT INTO schema_version (version) VALUES (7);
