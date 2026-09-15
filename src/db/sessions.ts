import type { Env, SessionRow, UserRow } from "../types";
import { generateToken, sha256Hex } from "../utils";

/**
 * Opaque bearer sessions. Only the SHA-256 of a token is stored, so a database leak
 * does not hand out usable credentials, and tokens can be revoked server-side
 * (unlike a JWT the shared secret alone would mint).
 */
export async function createSession(
  env: Env,
  userId: string,
  ttlMs: number,
): Promise<{ token: string; expiresAt: string }> {
  const token = generateToken(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  )
    .bind(tokenHash, userId, expiresAt)
    .run();

  return { token, expiresAt };
}

export async function getSessionUser(env: Env, token: string): Promise<UserRow | null> {
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.role, u.created_at, u.last_login, u.disabled
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(tokenHash, new Date().toISOString())
    .first<UserRow & { expires_at?: string }>();

  if (!row) return null;
  if (Number(row.disabled ?? 0) === 1) return null;
  return row;
}

export async function deleteSession(env: Env, token: string): Promise<void> {
  const tokenHash = await sha256Hex(token);
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
}

export async function deleteSessionsForUser(env: Env, userId: string): Promise<void> {
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId).run();
}

export async function listSessions(env: Env): Promise<SessionRow[]> {
  const res = await env.DB.prepare(
    "SELECT token_hash, user_id, created_at, expires_at FROM sessions WHERE expires_at > ? ORDER BY created_at DESC",
  )
    .bind(new Date().toISOString())
    .all<SessionRow>();
  return res.results ?? [];
}

export async function cleanupExpiredSessions(env: Env): Promise<number> {
  const res = await env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?")
    .bind(new Date().toISOString())
    .run();
  return Number(res.meta?.changes ?? 0);
}
