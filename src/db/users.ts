import type { Env } from "../types";

export type UserRow = {
  id: string;
  username: string;
  role: string;
  created_at: string;
};

export async function listUsers(env: Env): Promise<UserRow[]> {
  const res = await env.DB.prepare(
    "SELECT id, username, role, created_at FROM users ORDER BY created_at DESC"
  ).all<UserRow>();
  return res.results;
}

export async function getUserByUsername(env: Env, username: string): Promise<UserRow | null> {
  return env.DB.prepare(
    "SELECT id, username, role, created_at FROM users WHERE username = ?"
  ).bind(username).first<UserRow>();
}

export async function createUser(env: Env, id: string, username: string, passwordHash: string, role: string = "user"): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)"
  ).bind(id, username, passwordHash, role).run();
}

export async function deleteUser(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id).run();
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return toHex(derivedBits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 100_000;
  const hash = await pbkdf2(password, salt, iterations);
  const saltHex = toHex(salt.buffer);
  return `pbkdf2:sha256:${iterations}:${saltHex}:${hash}`;
}

export async function verifyPassword(env: Env, username: string, password: string): Promise<boolean> {
  const user = await env.DB.prepare(
    "SELECT password_hash FROM users WHERE username = ?"
  ).bind(username).first<{ password_hash: string }>();
  if (!user) return false;

  const stored = user.password_hash;

  if (!stored.startsWith("pbkdf2:")) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const legacyHash = toHex(hashBuffer);

    // Constant-time comparison to prevent timing attacks
    if (legacyHash.length !== stored.length) return false;
    let diff = 0;
    for (let i = 0; i < legacyHash.length; i++) {
      diff |= legacyHash.charCodeAt(i) ^ stored.charCodeAt(i);
    }
    if (diff !== 0) return false;

    const newHash = await hashPassword(password);
    await env.DB.prepare("UPDATE users SET password_hash = ? WHERE username = ?")
      .bind(newHash, username).run();
    return true;
  }

  const parts = stored.split(":");
  if (parts.length !== 5 || parts[0] !== "pbkdf2") return false;
  const iterations = parseInt(parts[2], 10);
  const saltHex = parts[3];
  const expectedHash = parts[4];

  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map((byte) => parseInt(byte, 16)));
  const actualHash = await pbkdf2(password, salt, iterations);

  if (actualHash.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHash.length; i++) {
    diff |= actualHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}
