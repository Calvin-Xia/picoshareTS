import { describe, it, expect, vi, beforeEach } from "vitest";
import app from "../src/index";

function createMockEnv() {
  return {
    DB: {
      prepare: vi.fn().mockReturnThis(),
      bind: vi.fn().mockReturnThis(),
      first: vi.fn().mockResolvedValue(null),
      all: vi.fn().mockResolvedValue({ results: [] }),
      run: vi.fn().mockResolvedValue({ success: true }),
      batch: vi.fn().mockResolvedValue([]),
      exec: vi.fn().mockResolvedValue({}),
    } as unknown as D1Database,
    BUCKET: {
      get: vi.fn().mockResolvedValue(null),
      put: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue(null),
    } as unknown as R2Bucket,
    PS_SHARED_SECRET: "test-secret",
  };
}

describe("Hono app", () => {
  it("returns 200 for admin SPA fallback", async () => {
    const env = createMockEnv();
    const res = await app.request("/nonexistent", {}, env);
    expect(res.status).toBe(200);
  });

  it("returns 401 for protected routes without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/entries", {}, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for protected routes with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/entries", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });
});

describe("Public routes", () => {
  it("returns 404 for non-existent file download", async () => {
    const env = createMockEnv();
    const res = await app.request("/-nonexistent", undefined, env);
    expect(res.status).toBe(404);
  });

  it("returns 404 for non-existent file preview", async () => {
    const env = createMockEnv();
    const res = await app.request("/_preview/nonexistent", undefined, env);
    expect(res.status).toBe(404);
  });

  it("returns 410 for expired file download", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({
      id: "exp123",
      filename: "old.pdf",
      content_type: "application/pdf",
      expiration_time: "2000-01-01T00:00:00.000Z",
    });
    const res = await app.request("/-exp123", undefined, env);
    expect(res.status).toBe(410);
  });

  it("returns 200 for valid file download", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({
      id: "file123",
      filename: "test.pdf",
      content_type: "application/pdf",
      expiration_time: null,
    });
    (env.BUCKET.get as any).mockResolvedValue({
      body: new ReadableStream(),
      writeHttpMetadata: (h: Headers) => h.set("Content-Type", "application/pdf"),
    });
    const res = await app.request("/-file123", undefined, env);
    expect(res.status).toBe(200);
  });
});

describe("Admin API routes", () => {
  it("returns 401 for entries API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/entries", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for entries API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/entries", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 401 for guest-links API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/guest-links", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for guest-links API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/guest-links", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 401 for settings API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/settings", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for settings API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/settings", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 401 for system-info API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/system-info", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for system-info API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/system-info", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });
});

describe("OpenAPI documentation", () => {
  it("returns 200 for OpenAPI doc endpoint with auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/doc", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 200 for Swagger UI endpoint with auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/ui", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 401 for OpenAPI doc endpoint without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/doc", undefined, env);
    expect(res.status).toBe(401);
  });
});

describe("Guest link creation validation", () => {
  it("should reject negative max_file_bytes", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/guest-links", {
      method: "POST",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ max_file_bytes: -1 }),
    }, env);
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("should reject invalid url_expires format", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/guest-links", {
      method: "POST",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ url_expires: "not-a-date" }),
    }, env);
    expect(res.status).toBe(400);
  });

  it("should accept valid inputs", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/guest-links", {
      method: "POST",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({
        label: "Test Link",
        max_file_bytes: 1048576,
        max_file_lifetime_days: 7,
        max_file_uploads: 10,
        url_expires: "2026-06-01T00:00:00.000Z",
      }),
    }, env);
    expect(res.status).toBe(200);
  });
});

describe("Guest upload routes", () => {
  it("returns 404 for non-existent guest link", async () => {
    const env = createMockEnv();
    const res = await app.request("/guest/nonexistent", undefined, env);
    expect(res.status).toBe(404);
  });

  it("returns 200 for valid guest link", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({
      id: "guest123",
      label: "Test Guest Link",
      created_time: "2026-01-01T00:00:00.000Z",
      max_file_bytes: null,
      max_file_lifetime_days: null,
      max_file_uploads: null,
      url_expires: null,
      upload_count: 0,
    });
    const res = await app.request("/guest/guest123", undefined, env);
    expect(res.status).toBe(200);
  });
});

describe("File preview", () => {
  it("returns 200 for image preview", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({
      id: "img123",
      filename: "photo.jpg",
      content_type: "image/jpeg",
      expiration_time: null,
    });
    (env.BUCKET.get as any).mockResolvedValue({
      body: new ReadableStream(),
      writeHttpMetadata: (h: Headers) => h.set("Content-Type", "image/jpeg"),
    });
    const res = await app.request("/_preview/img123", undefined, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toBe("inline");
  });

  it("returns 410 for expired preview", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({
      id: "exp123",
      filename: "old.pdf",
      content_type: "application/pdf",
      expiration_time: "2000-01-01T00:00:00.000Z",
    });
    const res = await app.request("/_preview/exp123", undefined, env);
    expect(res.status).toBe(410);
  });
});

describe("Rate limiting", () => {
  it("allows requests under the limit", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({ count: 5 });
    const res = await app.request("/api/entries", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("returns 429 when limit exceeded", async () => {
    const env = createMockEnv();
    (env.DB.first as any).mockResolvedValue({ count: 101 });
    const res = await app.request("/api/entries", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(429);
  });
});

describe("User management", () => {
  it("returns 401 for users API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/users", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for users API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/users", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });

  it("should reject invalid role", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/users", {
      method: "POST",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ username: "test", password: "test123", role: "superadmin" }),
    }, env);
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toContain("role");
  });

  it("should accept valid role", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/users", {
      method: "POST",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ username: "test", password: "test123", role: "admin" }),
    }, env);
    expect(res.status).toBe(200);
  });
});

describe("Audit logging", () => {
  it("returns 401 for audit-log API without auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/audit-log", undefined, env);
    expect(res.status).toBe(401);
  });

  it("returns 200 for audit-log API with valid auth", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/audit-log", {
      headers: { Authorization: "test-secret" },
    }, env);
    expect(res.status).toBe(200);
  });
});

describe("Entry update validation", () => {
  it("should update entry with single SQL statement", async () => {
    const env = createMockEnv();
    const sqlStatements: string[] = [];
    const originalPrepare = env.DB.prepare.bind(env.DB);
    env.DB.prepare = vi.fn((sql: string) => {
      sqlStatements.push(sql);
      return originalPrepare(sql);
    });

    const res = await app.request("/api/entry/test-id", {
      method: "PUT",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ filename: "new.pdf", note: "updated" }),
    }, env);

    expect(res.status).toBe(200);
    const updateStatements = sqlStatements.filter((s) => s.includes("UPDATE entries"));
    expect(updateStatements.length).toBeLessThanOrEqual(1);
  });

  it("should reject invalid filename", async () => {
    const env = createMockEnv();
    const res = await app.request("/api/entry/test-id", {
      method: "PUT",
      headers: { Authorization: "test-secret", "Content-Type": "application/json" },
      body: JSON.stringify({ filename: "" }),
    }, env);
    expect(res.status).toBe(400);
  });
});