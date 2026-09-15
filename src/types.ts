export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  PS_SHARED_SECRET: string;
  /** Comma separated list of extra origins allowed to call the API (default: none). */
  CORS_ORIGINS?: string;
  /** Overrides DEFAULTS.maxUploadBytes. */
  MAX_UPLOAD_BYTES?: string;
  /** Overrides DEFAULTS.sessionTtlDays. */
  SESSION_TTL_DAYS?: string;
  /** Days an expired entry is kept before the cron purges it (default 30). */
  RETENTION_DAYS?: string;
}

export type EntryRow = {
  id: string;
  filename: string;
  content_type: string | null;
  size: number;
  upload_time: string;
  expiration_time: string | null;
  note: string | null;
  guest_link_id: string | null;
  delete_after_expiration?: number | null;
};

export type GuestLinkRow = {
  id: string;
  label: string | null;
  created_time: string | null;
  max_file_bytes: number | null;
  max_file_lifetime_days: number | null;
  max_file_uploads: number | null;
  url_expires: string | null;
  upload_count: number | null;
};

export type UserRow = {
  id: string;
  username: string;
  role: string;
  created_at: string;
  last_login?: string | null;
  disabled?: number | null;
};

export type SessionRow = {
  token_hash: string;
  user_id: string;
  created_at: string;
  expires_at: string;
};

/** Identity attached to a request by the auth middleware. */
export type Principal = {
  kind: "shared-secret" | "session";
  userId?: string;
  username?: string;
  role?: string;
};

export type AppBindings = {
  Bindings: Env;
  Variables: { principal?: Principal; cspNonce?: string };
};

export type GuestLang = "en" | "zh";
