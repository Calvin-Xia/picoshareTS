import type { Env } from "../types";

const SCHEMA_VERSION = 6;

async function ensureSchema(env: Env): Promise<void> {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      content_type TEXT,
      size INTEGER NOT NULL,
      upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      expiration_time TEXT,
      note TEXT,
      guest_link_id TEXT
    )`,
  ).run();

  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS guest_links (
      id TEXT PRIMARY KEY,
      label TEXT,
      max_file_bytes INTEGER,
      max_file_lifetime_days INTEGER,
      max_file_uploads INTEGER,
      url_expires TEXT,
      created_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      upload_count INTEGER DEFAULT 0
    )`,
  ).run();

  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )`,
  ).run();

  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS download_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id TEXT NOT NULL,
      downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      ip TEXT,
      user_agent TEXT
    )`,
  ).run();

  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER NOT NULL
    )`,
  ).run();

  const row = await env.DB.prepare("SELECT version FROM schema_version").first<{ version: number }>();
  const currentVersion = row?.version ?? 0;

  if (currentVersion < 1) {
    const alterStatements = [
      "ALTER TABLE guest_links ADD COLUMN label TEXT",
      "ALTER TABLE guest_links ADD COLUMN created_time DATETIME DEFAULT CURRENT_TIMESTAMP",
      "ALTER TABLE guest_links ADD COLUMN upload_count INTEGER DEFAULT 0",
    ];
    for (const stmt of alterStatements) {
      try {
        await env.DB.exec(stmt);
      } catch {
        // Column already exists
      }
    }
  }

  if (currentVersion < 2) {
    const indexStatements = [
      "CREATE INDEX IF NOT EXISTS idx_entries_expiration ON entries(expiration_time)",
      "CREATE INDEX IF NOT EXISTS idx_entries_upload_time ON entries(upload_time)",
      "CREATE INDEX IF NOT EXISTS idx_download_events_entry_id ON download_events(entry_id)",
      "CREATE INDEX IF NOT EXISTS idx_download_events_downloaded_at ON download_events(downloaded_at)",
      "CREATE INDEX IF NOT EXISTS idx_guest_links_url_expires ON guest_links(url_expires)",
    ];
    for (const stmt of indexStatements) {
      await env.DB.exec(stmt);
    }
  }

  if (currentVersion < 3) {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER DEFAULT 0
      )`,
    ).run();
  }

  if (currentVersion < 4) {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
    ).run();
    await env.DB.prepare(
      "CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)"
    ).run();
  }

  if (currentVersion < 5) {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        action TEXT NOT NULL,
        resource_type TEXT,
        resource_id TEXT,
        details TEXT,
        ip TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
    ).run();
    await env.DB.prepare(
      "CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id)"
    ).run();
    await env.DB.prepare(
      "CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at)"
    ).run();
  }

  if (currentVersion < 6) {
    await env.DB.prepare(
      "ALTER TABLE entries ADD COLUMN delete_after_expiration INTEGER DEFAULT 0"
    ).run().catch(() => {});
  }

  if (currentVersion < SCHEMA_VERSION) {
    await env.DB.prepare("DELETE FROM schema_version").run();
    await env.DB.prepare("INSERT INTO schema_version (version) VALUES (?)")
      .bind(SCHEMA_VERSION).run();
  }

  await env.DB.prepare(
    "INSERT OR IGNORE INTO settings(key, value) VALUES ('store_forever', '1')",
  ).run();
  await env.DB.prepare(
    "INSERT OR IGNORE INTO settings(key, value) VALUES ('default_expiration_days', '30')",
  ).run();
}

let schemaReady: Promise<void> | null = null;

export async function ensureSchemaOnce(env: Env): Promise<void> {
  if (!schemaReady) {
    schemaReady = ensureSchema(env).catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}