import type { Env } from "../types";
import { DEFAULTS } from "../config";

export const SCHEMA_VERSION = 7;

export type Migration = {
  version: number;
  /** Statements that are safe to re-run (CREATE ... IF NOT EXISTS). */
  statements?: string[];
  /** `ALTER TABLE ... ADD COLUMN` statements, tolerated when the column exists. */
  addColumns?: string[];
};

/**
 * Tables are always created with the current shape; the versioned migrations below
 * only exist to bring older databases up to date. Statements that add a column are
 * allowed to fail with "duplicate column name", everything else must succeed so a
 * genuinely broken migration surfaces instead of being swallowed.
 */
export const SCHEMA_TABLES: string[] = [
  `CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    content_type TEXT,
    size INTEGER NOT NULL,
    upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    expiration_time TEXT,
    note TEXT,
    guest_link_id TEXT,
    delete_after_expiration INTEGER DEFAULT 0
  )`,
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
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS download_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id TEXT NOT NULL,
    downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip TEXT,
    user_agent TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER DEFAULT 0,
    window_start INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    disabled INTEGER DEFAULT 0
  )`,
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
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL
  )`,
];

export const SCHEMA_MIGRATIONS: Migration[] = [
  {
    version: 1,
    addColumns: [
      "ALTER TABLE guest_links ADD COLUMN label TEXT",
      "ALTER TABLE guest_links ADD COLUMN created_time DATETIME DEFAULT CURRENT_TIMESTAMP",
      "ALTER TABLE guest_links ADD COLUMN upload_count INTEGER DEFAULT 0",
    ],
  },
  {
    version: 2,
    statements: [
      "CREATE INDEX IF NOT EXISTS idx_entries_expiration ON entries(expiration_time)",
      "CREATE INDEX IF NOT EXISTS idx_entries_upload_time ON entries(upload_time)",
      "CREATE INDEX IF NOT EXISTS idx_download_events_entry_id ON download_events(entry_id)",
      "CREATE INDEX IF NOT EXISTS idx_download_events_downloaded_at ON download_events(downloaded_at)",
      "CREATE INDEX IF NOT EXISTS idx_guest_links_url_expires ON guest_links(url_expires)",
    ],
  },
  { version: 3, statements: [] },
  {
    version: 4,
    statements: ["CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)"],
  },
  {
    version: 5,
    statements: [
      "CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id)",
      "CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at)",
    ],
  },
  {
    version: 6,
    addColumns: ["ALTER TABLE entries ADD COLUMN delete_after_expiration INTEGER DEFAULT 0"],
  },
  {
    version: 7,
    statements: [
      "CREATE INDEX IF NOT EXISTS idx_entries_guest_link_id ON entries(guest_link_id)",
      "CREATE INDEX IF NOT EXISTS idx_entries_filename ON entries(filename)",
      "CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)",
      "CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)",
    ],
    addColumns: [
      "ALTER TABLE rate_limits ADD COLUMN window_start INTEGER NOT NULL DEFAULT 0",
      "ALTER TABLE users ADD COLUMN last_login DATETIME",
      "ALTER TABLE users ADD COLUMN disabled INTEGER DEFAULT 0",
    ],
  },
];

function isDuplicateColumnError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /duplicate column name/i.test(message);
}

async function runStatement(env: Env, statement: string): Promise<void> {
  await env.DB.prepare(statement).run();
}

async function ensureSchema(env: Env): Promise<void> {
  for (const statement of SCHEMA_TABLES) {
    await runStatement(env, statement);
  }

  const row = await env.DB.prepare("SELECT version FROM schema_version")
    .first<{ version: number }>();
  const currentVersion = Number(row?.version ?? 0);

  for (const migration of SCHEMA_MIGRATIONS) {
    if (currentVersion >= migration.version) continue;

    for (const statement of migration.statements ?? []) {
      await runStatement(env, statement);
    }
    for (const statement of migration.addColumns ?? []) {
      try {
        await runStatement(env, statement);
      } catch (error) {
        if (!isDuplicateColumnError(error)) throw error;
        console.warn(`[schema] column already present, skipping: ${statement}`);
      }
    }
  }

  if (currentVersion !== SCHEMA_VERSION) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM schema_version"),
      env.DB.prepare("INSERT INTO schema_version (version) VALUES (?)").bind(SCHEMA_VERSION),
    ]);
    if (currentVersion > SCHEMA_VERSION) {
      console.warn(`[schema] database is newer (${currentVersion}) than this worker (${SCHEMA_VERSION})`);
    }
  }

  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES ('store_forever', '1')"),
    env.DB.prepare("INSERT OR IGNORE INTO settings(key, value) VALUES ('default_expiration_days', ?)")
      .bind(String(DEFAULTS.defaultExpirationDays)),
  ]);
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

/** Test helper: forget the cached "schema is ready" promise. */
export function resetSchemaCache(): void {
  schemaReady = null;
}

export async function getSchemaVersion(env: Env): Promise<number> {
  const row = await env.DB.prepare("SELECT version FROM schema_version")
    .first<{ version: number }>();
  return Number(row?.version ?? 0);
}
