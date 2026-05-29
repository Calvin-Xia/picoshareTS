import { describe, expect, it, vi } from "vitest";
import {
  escapeHtml,
  expirationToISO,
  isExpired,
  parseDateFromUnknown,
  parseExpirationDays,
} from "../src/utils";
import { cleanupExpiredEntries } from "../src/db/entries";

describe("parseExpirationDays", () => {
  it("returns null for empty or invalid input", () => {
    expect(parseExpirationDays(null)).toBeNull();
    expect(parseExpirationDays("0")).toBeNull();
    expect(parseExpirationDays("-8")).toBeNull();
    expect(parseExpirationDays("abc")).toBeNull();
  });

  it("returns positive numbers and caps very large values", () => {
    expect(parseExpirationDays("1")).toBe(1);
    expect(parseExpirationDays("3651")).toBe(3650);
  });
});

describe("expirationToISO and isExpired", () => {
  it("returns null when no expiration days is set", () => {
    expect(expirationToISO(null)).toBeNull();
    expect(expirationToISO(0)).toBeNull();
  });

  it("generates a future timestamp and handles expiration checks", () => {
    const iso = expirationToISO(1);
    expect(iso).toBeTruthy();
    expect(isExpired(iso)).toBe(false);
    expect(isExpired("2000-01-01T00:00:00.000Z")).toBe(true);
    expect(isExpired("not-a-date")).toBe(false);
    expect(isExpired(null)).toBe(false);
  });
});

describe("parseDateFromUnknown", () => {
  it("parses valid string dates", () => {
    expect(parseDateFromUnknown("2026-02-11T00:00:00Z")).toBe("2026-02-11T00:00:00.000Z");
  });

  it("returns null for invalid values", () => {
    expect(parseDateFromUnknown("")).toBeNull();
    expect(parseDateFromUnknown(123)).toBeNull();
    expect(parseDateFromUnknown("invalid")).toBeNull();
  });
});

describe("escapeHtml", () => {
  it("escapes dangerous html characters", () => {
    expect(escapeHtml("<script>alert('x')</script>"))
      .toBe("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
  });
});

describe("verifyPassword", () => {
  it("should verify legacy SHA-256 hashes and auto-upgrade to PBKDF2", async () => {
    const { verifyPassword } = await import("../src/db/users");

    // Create a mock legacy SHA-256 hash (hex-encoded)
    const encoder = new TextEncoder();
    const data = encoder.encode("correct-password");
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const legacyHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    let updatedHash: string | null = null;
    const mockEnv = {
      DB: {
        prepare: (sql: string) => ({
          bind: (...args: unknown[]) => ({
            first: async () => {
              if (sql.includes("SELECT password_hash")) {
                return { password_hash: legacyHash };
              }
              return null;
            },
            run: async () => {
              if (sql.includes("UPDATE users SET password_hash")) {
                updatedHash = args[0] as string;
              }
              return {};
            },
          }),
        }),
      },
    } as unknown as Parameters<typeof verifyPassword>[0];

    // Should verify correct password
    const result = await verifyPassword(mockEnv, "testuser", "correct-password");
    expect(result).toBe(true);

    // Should have auto-upgraded to PBKDF2 format
    expect(updatedHash).toBeTruthy();
    expect(updatedHash!.startsWith("pbkdf2:sha256:")).toBe(true);
  });

  it("should reject incorrect password for legacy hashes", async () => {
    const { verifyPassword } = await import("../src/db/users");

    const encoder = new TextEncoder();
    const data = encoder.encode("correct-password");
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const legacyHash = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    const mockEnv = {
      DB: {
        prepare: () => ({
          bind: () => ({
            first: async () => ({ password_hash: legacyHash }),
            run: async () => ({}),
          }),
        }),
      },
    } as unknown as Parameters<typeof verifyPassword>[0];

    const result = await verifyPassword(mockEnv, "testuser", "wrong-password");
    expect(result).toBe(false);
  });
});

describe("cleanupExpiredEntries", () => {
  it("uses batch operations for cleanup", async () => {
    const batchCalls: unknown[][] = [];
    const deletedFromBucket: string[] = [];

    const env = {
      BUCKET: {
        delete: async (id: string) => {
          deletedFromBucket.push(id);
        },
      },
      DB: {
        prepare: (sql: string) => ({
          bind: (...args: unknown[]) => ({
            all: async () => {
              if (sql.includes("SELECT id") && sql.includes("FROM entries")) {
                return { results: [{ id: "a" }, { id: "b" }, { id: "c" }] };
              }
              return { results: [] };
            },
            run: async () => ({}),
          }),
        }),
        batch: async (stmts: unknown[]) => {
          batchCalls.push(stmts);
        },
      },
    } as unknown as Parameters<typeof cleanupExpiredEntries>[0];

    const count = await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 100);

    expect(count).toBe(3);
    expect(deletedFromBucket).toEqual(["a", "b", "c"]);
    expect(batchCalls.length).toBe(1);
    expect(batchCalls[0].length).toBe(6);
  });

  it("skips batch when no expired entries", async () => {
    const batchCalls: unknown[][] = [];
    const env = {
      BUCKET: {
        delete: async () => {},
      },
      DB: {
        prepare: () => ({
          bind: () => ({
            all: async () => ({ results: [] }),
            run: async () => ({}),
          }),
        }),
        batch: async (stmts: unknown[]) => {
          batchCalls.push(stmts);
        },
      },
    } as unknown as Parameters<typeof cleanupExpiredEntries>[0];

    const count = await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 10);
    expect(count).toBe(0);
    expect(batchCalls.length).toBe(0);
  });

  it("continues with DB cleanup even if some R2 deletes fail", async () => {
    const batchCalls: unknown[][] = [];
    const deletedFromBucket: string[] = [];
    const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const env = {
      BUCKET: {
        delete: async (id: string) => {
          if (id === "b") throw new Error("R2 delete failed");
          deletedFromBucket.push(id);
        },
      },
      DB: {
        prepare: (sql: string) => ({
          bind: (...args: unknown[]) => ({
            all: async () => {
              if (sql.includes("SELECT id") && sql.includes("FROM entries")) {
                return { results: [{ id: "a" }, { id: "b" }, { id: "c" }] };
              }
              return { results: [] };
            },
            run: async () => ({}),
          }),
        }),
        batch: async (stmts: unknown[]) => {
          batchCalls.push(stmts);
        },
      },
    } as unknown as Parameters<typeof cleanupExpiredEntries>[0];

    const count = await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 100);

    expect(count).toBe(3);
    expect(deletedFromBucket).toEqual(["a", "c"]);
    expect(batchCalls.length).toBe(1);
    expect(batchCalls[0].length).toBe(6);
    expect(consoleWarnSpy).toHaveBeenCalledWith("Failed to delete 1 R2 objects");

    consoleWarnSpy.mockRestore();
  });
});
