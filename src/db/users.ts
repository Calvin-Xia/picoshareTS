import type { Env, UserRow } from "../types";
import { toHex } from "../utils";

export type { UserRow };

export const ROLES = ["admin", "user"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

const PBKDF2_ITERATIONS = 100_000;
const USER_COLUMNS = "id, username, role, created_at, last_login, disabled";

export async function listUsers(env: Env): Promise<UserRow[]> {
  const res = await env.DB.prepare(
    `SELECT ${USER_COLUMNS} FROM users ORDER BY created_at DESC, username ASC`,
  ).all<UserRow>();
  return res.results ?? [];
}

export async function getUserById(env: Env, id: string): Promise<UserRow | null> {
  return env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`)
    .bind(id)
    .first<UserRow>();
}

export async function getUserByUsername(env: Env, username: string): Promise<UserRow | null> {
  return env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE username = ?`)
    .bind(username)
    .first<UserRow>();
}

export async function countUsersByRole(env: Env, role: Role): Promise<number> {
  const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM users WHERE role = ? AND IFNULL(disabled, 0) = 0")
    .bind(role)
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

export async function createUser(
  env: Env,
  user: { id: string; username: string; passwordHash: string; role: Role },
): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)",
  )
    .bind(user.id, user.username, user.passwordHash, user.role)
    .run();
}

export async function updateUser(
  env: Env,
  id: string,
  fields: { role?: Role; disabled?: boolean; passwordHash?: string },
): Promise<boolean> {
  const updates: string[] = [];
  const values: unknown[] = [];
  if (fields.role !== undefined) {
    updates.push("role = ?");
    values.push(fields.role);
  }
  if (fields.disabled !== undefined) {
    updates.push("disabled = ?");
    values.push(fields.disabled ? 1 : 0);
  }
  if (fields.passwordHash !== undefined) {
    updates.push("password_hash = ?");
    values.push(fields.passwordHash);
  }
  if (updates.length === 0) return false;

  const res = await env.DB.prepare(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`)
    .bind(...values, id)
    .run();
  return Number(res.meta?.changes ?? 0) > 0;
}

export async function deleteUser(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
}

export async function markUserLogin(env: Env, id: string): Promise<void> {
  await env.DB.prepare("UPDATE users SET last_login = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return toHex(derivedBits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2:sha256:${PBKDF2_ITERATIONS}:${toHex(salt)}:${hash}`;
}

function parseHash(stored: string): { iterations: number; salt: Uint8Array; hash: string } | null {
  const parts = stored.split(":");
  if (parts.length !== 5 || parts[0] !== "pbkdf2") return null;
  const iterations = Number.parseInt(parts[2], 10);
  if (!Number.isFinite(iterations) || iterations <= 0 || iterations > 10_000_000) return null;
  const saltPairs = parts[3].match(/.{2}/g);
  if (!saltPairs) return null;
  return {
    iterations,
    salt: new Uint8Array(saltPairs.map((byte) => Number.parseInt(byte, 16))),
    hash: parts[4],
  };
}

function constantTimeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies a password against the stored hash and transparently upgrades legacy
 * unsalted SHA-256 hashes to PBKDF2 on first successful login.
 */
export async function verifyPassword(env: Env, username: string, password: string): Promise<boolean> {
  const user = await env.DB.prepare(
    "SELECT password_hash FROM users WHERE username = ?",
  )
    .bind(username)
    .first<{ password_hash: string }>();
  const stored = user?.password_hash;
  if (typeof stored !== "string" || stored.length === 0) return false;

  if (!stored.startsWith("pbkdf2:")) {
    const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    const legacyHash = toHex(hashBuffer);
    if (!constantTimeStringEqual(legacyHash, stored)) return false;

    const newHash = await hashPassword(password);
    await env.DB.prepare("UPDATE users SET password_hash = ? WHERE username = ?")
      .bind(newHash, username)
      .run();
    return true;
  }

  const parsed = parseHash(stored);
  if (!parsed) return false;

  const actualHash = await pbkdf2(password, parsed.salt, parsed.iterations);
  return constantTimeStringEqual(actualHash, parsed.hash);
}

/** Verifies credentials and rejects disabled accounts. */
export async function authenticate(env: Env, username: string, password: string): Promise<UserRow | null> {
  const user = await getUserByUsername(env, username);
  if (!user) {
    // Still spend the hashing time so a missing user is not distinguishable by timing.
    await verifyPassword(env, "\u0000missing", password);
    return null;
  }
  if (Number(user.disabled ?? 0) === 1) return null;

  const ok = await verifyPassword(env, username, password);
  return ok ? user : null;
}
