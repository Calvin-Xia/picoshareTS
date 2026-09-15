import type { Env } from "./types";

/** Bumped manually on notable releases; surfaced through /api/system-info. */
export const APP_VERSION = "1.1.0";

export const DEFAULTS = {
  /** Hard ceiling for a single uploaded object (also the multipart body ceiling). */
  maxUploadBytes: 100 * 1024 * 1024,
  /** Ceiling for one request when a guest link has no explicit limit. */
  maxGuestUploadBytes: 50 * 1024 * 1024,
  /** Max number of files accepted in a single guest-link request. */
  maxGuestFilesPerRequest: 20,
  /** Max note length stored per entry. */
  maxNoteLength: 1000,
  /** Max filename length stored per entry. */
  maxFilenameLength: 255,
  /** Default expiration offered to the admin UI (days). */
  defaultExpirationDays: 30,
  /** Upper bound for any user supplied expiration. */
  maxExpirationDays: 3650,
  /** Session lifetime for /api/login tokens (days). */
  sessionTtlDays: 7,
  /** Days an expired entry is retained before the cron purges it regardless of flags. */
  expiredRetentionDays: 30,
  /** Pagination defaults. */
  pageSize: 50,
  maxPageSize: 500,
} as const;

export const LIMITS = {
  /** Bytes kept for the Referrer/UA columns in download_events. */
  maxUserAgentLength: 512,
  /** Bytes kept for audit `details`. */
  maxAuditDetailsLength: 2000,
  /** Rate limit applied to /api/* (per IP, per window). */
  apiRequestsPerMinute: 100,
  /** Rate limit applied to guest upload routes. */
  guestRequestsPerMinute: 30,
  /** Rate limit applied to login attempts. */
  loginRequestsPerMinute: 10,
  /** Windows older than this many windows are pruned from rate_limits. */
  rateLimitRetentionWindows: 10,
} as const;

function positiveInt(raw: string | undefined | null, fallback: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, max);
}

export function maxUploadBytes(env: Env): number {
  return positiveInt(env.MAX_UPLOAD_BYTES, DEFAULTS.maxUploadBytes, 1024 * 1024 * 1024);
}

export function sessionTtlMs(env: Env): number {
  return positiveInt(env.SESSION_TTL_DAYS, DEFAULTS.sessionTtlDays, 365) * 24 * 60 * 60 * 1000;
}

export function expiredRetentionMs(env: Env): number {
  return positiveInt(env.RETENTION_DAYS, DEFAULTS.expiredRetentionDays, 3650) * 24 * 60 * 60 * 1000;
}

/**
 * Browser origins allowed to call the API cross-origin. Empty by default: the SPA is
 * served from the same origin, so no cross-origin access is needed and leaving CORS
 * closed keeps a leaked secret from being replayed by an arbitrary website.
 */
export function allowedOrigins(env: Env): string[] {
  if (!env.CORS_ORIGINS) return [];
  return env.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
