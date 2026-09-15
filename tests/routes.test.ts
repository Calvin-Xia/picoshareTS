import { describe, expect, it, vi, beforeEach } from "vitest";
import app from "../src/index";
import { resetSchemaCache } from "../src/db/schema";
import { hashPassword } from "../src/db/users";
import { createMockEnv, authHeaders, jsonHeaders } from "./support/mock-env";

beforeEach(() => {
  resetSchemaCache();
});

describe("SPA routing", () => {
  it("serves the admin SPA at the root", async () => {
    const res = await app.request("/", undefined, createMockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
    expect(await res.text()).toContain("PicoShare");
  });

  it("serves the SPA for unknown non-API paths", async () => {
    const res = await app.request("/some/unknown/page", undefined, createMockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/html");
  });

  it("does not let unknown API paths fall through to the SPA", async () => {
    const res = await app.request("/api/does-not-exist", { headers: authHeaders() }, createMockEnv());
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(await res.json()).toEqual({ error: "Not Found" });
  });

  it("requires auth for unknown API paths", async () => {
    const res = await app.request("/api/does-not-exist", undefined, createMockEnv());
    expect(res.status).toBe(401);
  });
});

describe("authentication middleware", () => {
  it("rejects requests without a credential", async () => {
    const res = await app.request("/api/entries", undefined, createMockEnv());
    expect(res.status).toBe(401);
    expect(res.headers.get("WWW-Authenticate")).toContain("Bearer");
  });

  it("accepts the raw shared secret", async () => {
    const res = await app.request("/api/entries", { headers: { Authorization: "test-secret" } }, createMockEnv());
    expect(res.status).toBe(200);
  });

  it("accepts a Bearer shared secret", async () => {
    const res = await app.request(
      "/api/entries",
      { headers: { Authorization: "Bearer test-secret" } },
      createMockEnv(),
    );
    expect(res.status).toBe(200);
  });

  it("accepts the secret through X-API-Key", async () => {
    const res = await app.request("/api/entries", { headers: { "X-API-Key": "test-secret" } }, createMockEnv());
    expect(res.status).toBe(200);
  });

  it("rejects a wrong secret", async () => {
    const res = await app.request("/api/entries", { headers: { Authorization: "nope" } }, createMockEnv());
    expect(res.status).toBe(401);
  });

  it("fails closed when the secret is not configured", async () => {
    const env = createMockEnv();
    (env as { PS_SHARED_SECRET?: string }).PS_SHARED_SECRET = "";
    const res = await app.request("/api/entries", { headers: { Authorization: "anything" } }, env);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Server authentication is not configured" });
  });

  it("mints and accepts a session token from /api/login", async () => {
    const passwordHash = await hashPassword("correct-horse");
    const env = createMockEnv((sql, args) => {
      if (sql.includes("SELECT password_hash")) return { first: { password_hash: passwordHash } };
      if (sql.includes("FROM users WHERE username")) {
        return {
          first: {
            id: "u1",
            username: "alice",
            role: "admin",
            created_at: "2026-01-01T00:00:00.000Z",
            disabled: 0,
          },
        };
      }
      if (sql.includes("FROM sessions")) {
        expect(String(args[0])).toMatch(/^[0-9a-f]{64}$/);
        return { first: { id: "u1", username: "alice", role: "admin", created_at: "x", disabled: 0 } };
      }
      return undefined;
    });

    const login = await app.request(
      "/api/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "alice", password: "correct-horse" }),
      },
      env,
    );
    expect(login.status).toBe(200);
    const body = (await login.json()) as { token: string; user: { username: string }; expires_at: string };
    expect(body.token).toHaveLength(64);
    expect(body.user.username).toBe("alice");
    expect(body.expires_at).toBeTruthy();

    const authed = await app.request("/api/entries", { headers: { Authorization: `Bearer ${body.token}` } }, env);
    expect(authed.status).toBe(200);

    const me = await app.request("/api/me", { headers: { Authorization: `Bearer ${body.token}` } }, env);
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ kind: "session", username: "alice", is_admin: true });
  });

  it("records a failed login", async () => {
    const passwordHash = await hashPassword("not-the-password");
    const env = createMockEnv((sql) => {
      if (sql.includes("SELECT password_hash")) return { first: { password_hash: passwordHash } };
      if (sql.includes("FROM users WHERE username")) {
        return { first: { id: "u1", username: "alice", role: "admin", disabled: 0 } };
      }
      return undefined;
    });
    const res = await app.request(
      "/api/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "alice", password: "wrong-password" }),
      },
      env,
    );
    expect(res.status).toBe(401);
    expect(env.statementsMatching("INSERT INTO audit_logs")[0].args[1]).toBe("auth.login_failed");
  });

  it("rejects a disabled account", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM users WHERE username")) {
        return { first: { id: "u1", username: "alice", role: "user", disabled: 1 } };
      }
      return undefined;
    });
    const res = await app.request(
      "/api/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "alice", password: "whatever1" }),
      },
      env,
    );
    expect(res.status).toBe(401);
  });

  it("blocks non-admin sessions from administrative endpoints", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM sessions")) {
        return { first: { id: "u2", username: "bob", role: "user", created_at: "x", disabled: 0 } };
      }
      return undefined;
    });
    const token = "a".repeat(64);
    for (const path of ["/api/users", "/api/settings"]) {
      const res = await app.request(path, { headers: { Authorization: `Bearer ${token}` } }, env);
      expect(res.status).toBe(403);
    }
    const entries = await app.request("/api/entries", { headers: { Authorization: `Bearer ${token}` } }, env);
    expect(entries.status).toBe(200);
  });
});

describe("entries API", () => {
  it("lists entries with pagination metadata", async () => {
    const res = await app.request("/api/entries", { headers: authHeaders() }, createMockEnv());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[]; total: number; limit: number; offset: number };
    expect(body.items).toEqual([]);
    expect(body.total).toBe(0);
    expect(body.limit).toBe(100);
    expect(body.offset).toBe(0);
  });

  it("passes search, status and pagination to SQL", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/api/entries?search=report&status=expired&limit=10&offset=20",
      { headers: authHeaders() },
      env,
    );
    expect(res.status).toBe(200);
    const listQuery = env.statementsMatching("FROM entries")[0];
    expect(listQuery.sql).toContain("LIKE ?");
    expect(listQuery.sql).toContain("expiration_time <= ?");
    expect(listQuery.args[0]).toBe("%report%");
    expect(listQuery.args[1]).toBe("%report%");
    expect(typeof listQuery.args[2]).toBe("string");
    expect(listQuery.args.slice(3)).toEqual([10, 20]);
  });

  it("rejects an oversized upload before reading the body", async () => {
    const res = await app.request(
      "/api/entry",
      {
        method: "POST",
        headers: { ...authHeaders(), "Content-Length": String(200 * 1024 * 1024) },
        body: new FormData(),
      },
      createMockEnv(),
    );
    expect(res.status).toBe(413);
  });

  it("uploads pasted text, stores the object and audits it", async () => {
    const env = createMockEnv();
    const form = new FormData();
    form.append("pastedText", "hello world");
    form.append("note", "a note");
    form.append("expirationDays", "7");

    const res = await app.request("/api/entry", { method: "POST", headers: authHeaders(), body: form }, env);
    expect(res.status).toBe(201);

    const body = (await res.json()) as {
      id: string;
      filename: string;
      size: number;
      expiration_time: string;
    };
    expect(body.id).toHaveLength(10);
    expect(body.filename).toMatch(/^paste-.*\.txt$/);
    expect(body.size).toBe(11);
    expect(body.expiration_time).toBeTruthy();

    const insert = env.statementsMatching("INSERT INTO entries")[0];
    expect(insert.sql).toContain("delete_after_expiration");
    expect(insert.args[7]).toBe(1); // delete_after_expiration
    expect(env.statementsMatching("INSERT INTO audit_logs")[0].args[1]).toBe("entry.upload");
  });

  it("rejects an upload without file or text", async () => {
    const res = await app.request(
      "/api/entry",
      { method: "POST", headers: authHeaders(), body: new FormData() },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when updating a missing entry", async () => {
    const env = createMockEnv((sql) => (sql.startsWith("UPDATE entries") ? { changes: 0 } : undefined));
    const res = await app.request(
      "/api/entry/missing",
      { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({ filename: "new.pdf" }) },
      env,
    );
    expect(res.status).toBe(404);
  });

  it("updates an entry with a single UPDATE statement", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/api/entry/abc123",
      { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({ filename: "new.pdf", note: "updated" }) },
      env,
    );
    expect(res.status).toBe(200);
    expect(env.statementsMatching("UPDATE entries")).toHaveLength(1);
  });

  it("clears the expiration when expirationDays is 0", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/api/entry/abc123",
      {
        method: "PUT",
        headers: jsonHeaders(),
        body: JSON.stringify({ expirationDays: 0, deleteAfterExpiration: false }),
      },
      env,
    );
    expect(res.status).toBe(200);
    const update = env.statementsMatching("UPDATE entries")[0];
    expect(update.sql).toContain("expiration_time = ?");
    expect(update.args[0]).toBeNull();
    expect(update.args[1]).toBe(0);
  });

  it("rejects an empty update payload", async () => {
    const res = await app.request(
      "/api/entry/abc123",
      { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({}) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("rejects an empty filename", async () => {
    const res = await app.request(
      "/api/entry/abc123",
      { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({ filename: "" }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("deletes an existing entry", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("FROM entries WHERE id") ? { first: { id: "abc", filename: "f.pdf" } } : undefined,
    );
    const res = await app.request("/api/entry/abc", { method: "DELETE", headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(1);
  });

  it("returns 404 when deleting a missing entry", async () => {
    const res = await app.request(
      "/api/entry/missing",
      { method: "DELETE", headers: authHeaders() },
      createMockEnv(),
    );
    expect(res.status).toBe(404);
  });

  it("bulk deletes entries and de-duplicates ids", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/api/entries",
      { method: "DELETE", headers: jsonHeaders(), body: JSON.stringify({ ids: ["a", "b", "a"] }) },
      env,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deleted: 2 });
  });

  it("rejects an empty bulk delete", async () => {
    const res = await app.request(
      "/api/entries",
      { method: "DELETE", headers: jsonHeaders(), body: JSON.stringify({ ids: [] }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("returns download history for an entry", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM entries WHERE id")) {
        return { first: { id: "abc", filename: "f.pdf", size: 1, content_type: "application/pdf" } };
      }
      if (sql.includes("COUNT(*)")) return { first: { count: 3 } };
      if (sql.includes("FROM download_events")) {
        return { all: [{ downloaded_at: "2026-01-01T00:00:00.000Z", ip: "1.2.3.4", user_agent: "curl/8" }] };
      }
      return undefined;
    });
    const res = await app.request("/api/entry/abc/downloads", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { total: number; events: unknown[] };
    expect(body.total).toBe(3);
    expect(body.events).toHaveLength(1);
  });
});

describe("guest links API", () => {
  it("rejects a negative max_file_bytes", async () => {
    const res = await app.request(
      "/api/guest-links",
      { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ max_file_bytes: -1 }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("rejects a malformed url_expires", async () => {
    const res = await app.request(
      "/api/guest-links",
      { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ url_expires: "not-a-date" }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });

  it("rejects a url_expires in the past", async () => {
    const res = await app.request(
      "/api/guest-links",
      {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({ url_expires: "2020-01-01T00:00:00.000Z" }),
      },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("future");
  });

  it("creates a guest link", async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const env = createMockEnv();
    const res = await app.request(
      "/api/guest-links",
      {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({
          label: "Client",
          max_file_bytes: 1024,
          max_file_uploads: 5,
          url_expires: future,
        }),
      },
      env,
    );
    expect(res.status).toBe(201);
    const insert = env.statementsMatching("INSERT INTO guest_links")[0];
    expect(insert.args[1]).toBe("Client");
    expect(insert.args[5]).toBe(future);
  });

  it("returns 404 deleting an unknown guest link", async () => {
    const res = await app.request(
      "/api/guest-links/missing",
      { method: "DELETE", headers: authHeaders() },
      createMockEnv(),
    );
    expect(res.status).toBe(404);
  });

  it("lists guest links with usage counts", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("FROM guest_links g") ? { all: [{ id: "g1", label: null, entry_count: 2 }] } : undefined,
    );
    const res = await app.request("/api/guest-links", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
  });
});

describe("users API", () => {
  it("rejects a short password", async () => {
    const res = await app.request(
      "/api/users",
      { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ username: "alice", password: "short" }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("password");
  });

  it("rejects an invalid role", async () => {
    const res = await app.request(
      "/api/users",
      {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({ username: "alice", password: "longenough1", role: "superadmin" }),
      },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("role");
  });

  it("rejects an invalid username", async () => {
    const res = await app.request(
      "/api/users",
      { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ username: "a b!", password: "longenough1" }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toContain("username");
  });

  it("creates a user with a PBKDF2 hash", async () => {
    const env = createMockEnv();
    const res = await app.request(
      "/api/users",
      {
        method: "POST",
        headers: jsonHeaders(),
        body: JSON.stringify({ username: "alice", password: "longenough1", role: "admin" }),
      },
      env,
    );
    expect(res.status).toBe(201);
    const insert = env.statementsMatching("INSERT INTO users")[0];
    expect(insert.args[1]).toBe("alice");
    expect(String(insert.args[2])).toMatch(/^pbkdf2:sha256:100000:/);
  });

  it("returns 409 for a duplicate username", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("FROM users WHERE username") ? { first: { id: "u1", username: "alice" } } : undefined,
    );
    const res = await app.request(
      "/api/users",
      { method: "POST", headers: jsonHeaders(), body: JSON.stringify({ username: "alice", password: "longenough1" }) },
      env,
    );
    expect(res.status).toBe(409);
  });

  it("refuses to delete the last admin", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM users WHERE id")) {
        return { first: { id: "u1", username: "root", role: "admin", disabled: 0 } };
      }
      if (sql.includes("COUNT(*) AS count FROM users WHERE role")) return { first: { count: 1 } };
      return undefined;
    });
    const res = await app.request("/api/users/u1", { method: "DELETE", headers: authHeaders() }, env);
    expect(res.status).toBe(409);
  });

  it("refuses to demote the last admin", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM users WHERE id")) {
        return { first: { id: "u1", username: "root", role: "admin", disabled: 0 } };
      }
      if (sql.includes("COUNT(*) AS count FROM users WHERE role")) return { first: { count: 1 } };
      return undefined;
    });
    const res = await app.request(
      "/api/users/u1",
      { method: "PATCH", headers: jsonHeaders(), body: JSON.stringify({ role: "user" }) },
      env,
    );
    expect(res.status).toBe(409);
  });

  it("revokes sessions when a password is reset", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("FROM users WHERE id")) {
        return { first: { id: "u1", username: "bob", role: "user", disabled: 0 } };
      }
      if (sql.includes("COUNT(*) AS count FROM users WHERE role")) return { first: { count: 2 } };
      return undefined;
    });
    const res = await app.request(
      "/api/users/u1",
      { method: "PATCH", headers: jsonHeaders(), body: JSON.stringify({ password: "brand-new-pass" }) },
      env,
    );
    expect(res.status).toBe(200);
    expect(env.statementsMatching("DELETE FROM sessions WHERE user_id")).toHaveLength(1);
  });

  it("rejects an empty PATCH payload", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("FROM users WHERE id") ? { first: { id: "u1", username: "bob", role: "user" } } : undefined,
    );
    const res = await app.request("/api/users/u1", { method: "PATCH", headers: jsonHeaders(), body: "{}" }, env);
    expect(res.status).toBe(400);
  });
});

describe("audit log API", () => {
  it("returns a paginated, filtered list", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("COUNT(*) AS count FROM audit_logs")) return { first: { count: 5 } };
      if (sql.includes("FROM audit_logs")) return { all: [{ id: 1, action: "entry.upload" }] };
      return undefined;
    });
    const res = await app.request(
      "/api/audit-log?limit=10&offset=0&action=entry.upload",
      { headers: authHeaders() },
      env,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: unknown[]; total: number };
    expect(body.total).toBe(5);
    expect(body.items).toHaveLength(1);
    expect(env.statementsMatching("FROM audit_logs")[0].sql).toContain("action = ?");
  });

  it("lists distinct actions", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("GROUP BY action") ? { all: [{ action: "entry.upload", count: 2 }] } : undefined,
    );
    const res = await app.request("/api/audit-log/actions", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([{ action: "entry.upload", count: 2 }]);
  });
});

describe("settings API", () => {
  it("reads settings with defaults", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("SELECT key, value FROM settings")
        ? {
            all: [
              { key: "store_forever", value: "1" },
              { key: "default_expiration_days", value: "14" },
            ],
          }
        : undefined,
    );
    const res = await app.request("/api/settings", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ storeForever: true, defaultDays: 14, retentionDays: 30 });
  });

  it("rejects an out-of-range defaultDays", async () => {
    const res = await app.request(
      "/api/settings",
      { method: "PUT", headers: jsonHeaders(), body: JSON.stringify({ defaultDays: 0 }) },
      createMockEnv(),
    );
    expect(res.status).toBe(400);
  });
});

describe("system info API", () => {
  it("reports usage and version metadata", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("COALESCE(SUM(size)")) return { first: { total: 2048, count: 3, expired: 1 } };
      if (sql.includes("COUNT(*) AS count FROM download_events")) return { first: { count: 9 } };
      if (sql.includes("COUNT(*) AS count FROM guest_links")) return { first: { count: 2 } };
      return undefined;
    });
    const res = await app.request("/api/system-info", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, number | string>;
    expect(body.upload_data_bytes).toBe(2048);
    expect(body.db_entry_count).toBe(3);
    expect(body.download_count).toBe(9);
    expect(body.expired_entry_count).toBe(1);
    expect(Number(body.schema_version)).toBeGreaterThan(0);
    expect(typeof body.version).toBe("string");
  });
});

describe("security headers", () => {
  it("adds hardening headers and a nonce-bound CSP to HTML", async () => {
    const res = await app.request("/", undefined, createMockEnv());
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");

    const csp = res.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("script-src 'self' 'nonce-");

    const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonce).toBeTruthy();
    expect(await res.text()).toContain(`nonce="${nonce}"`);
  });

  it("keeps API responses out of caches", async () => {
    const res = await app.request("/api/entries", { headers: authHeaders() }, createMockEnv());
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("does not emit CORS headers for unknown origins", async () => {
    const res = await app.request(
      "/api/entries",
      { headers: { ...authHeaders(), Origin: "https://evil.example" } },
      createMockEnv(),
    );
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });

  it("allows configured origins", async () => {
    const env = createMockEnv();
    (env as { CORS_ORIGINS?: string }).CORS_ORIGINS = "https://app.example";
    const res = await app.request(
      "/api/entries",
      { headers: { ...authHeaders(), Origin: "https://app.example" } },
      env,
    );
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://app.example");
  });
});

describe("rate limiting", () => {
  it("reports remaining budget", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("INSERT INTO rate_limits") ? { first: { count: 5 } } : undefined,
    );
    const res = await app.request("/api/entries", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("95");
  });

  it("returns 429 with Retry-After when the limit is exceeded", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("INSERT INTO rate_limits") ? { first: { count: 101 } } : undefined,
    );
    const res = await app.request("/api/entries", { headers: authHeaders() }, env);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(await res.json()).toEqual({ error: "Too Many Requests", retryAfter: "60" });
  });

  it("fails open when the counter query errors", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("INSERT INTO rate_limits")) throw new Error("d1 down");
      return undefined;
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await app.request("/api/entries", { headers: authHeaders() }, env);
    expect(res.status).toBe(200);
    warn.mockRestore();
  });

  it("uses a separate counter for login attempts", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("INSERT INTO rate_limits") ? { first: { count: 1 } } : undefined,
    );
    await app.request(
      "/api/login",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
      env,
    );
    const keys = env.statementsMatching("INSERT INTO rate_limits").map((call) => String(call.args[0]));
    expect(keys.some((key) => key.startsWith("rate:login:"))).toBe(true);
  });
});
