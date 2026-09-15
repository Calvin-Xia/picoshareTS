import { describe, expect, it, vi } from "vitest";
import {
  clientIp,
  constantTimeEqual,
  contentDisposition,
  escapeHtml,
  expirationToISO,
  generateID,
  generateToken,
  isExpired,
  isFileLike,
  isSafeInlineType,
  isValidNonce,
  parseDateFromUnknown,
  parseExpirationDays,
  parseIntInRange,
  parseRangeHeader,
  sanitizeContentType,
  sanitizeFilename,
  sha256Hex,
  truncate,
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
          bind: (..._args: unknown[]) => ({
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
          bind: (..._args: unknown[]) => ({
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

describe("generateID", () => {
  it("produces a 10 character id from an unambiguous alphabet", () => {
    const id = generateID();
    expect(id).toHaveLength(10);
    expect(id).toMatch(/^[a-zA-Z0-9]+$/);
    expect(id).not.toMatch(/[01lIO]/);
  });

  it("does not repeat itself", () => {
    const ids = new Set(Array.from({ length: 200 }, () => generateID()));
    expect(ids.size).toBe(200);
  });
});

describe("generateToken and sha256Hex", () => {
  it("mints hex tokens of the requested size", () => {
    expect(generateToken(32)).toMatch(/^[0-9a-f]{64}$/);
    expect(generateToken(8)).toMatch(/^[0-9a-f]{16}$/);
  });

  it("hashes deterministically", async () => {
    const digest = await sha256Hex("abc");
    expect(digest).toHaveLength(64);
    expect(await sha256Hex("abc")).toBe(digest);
    expect(await sha256Hex("abd")).not.toBe(digest);
  });
});

describe("constantTimeEqual", () => {
  it("compares equal and unequal strings", () => {
    expect(constantTimeEqual("secret", "secret")).toBe(true);
    expect(constantTimeEqual("secret", "secret2")).toBe(false);
    expect(constantTimeEqual("secret", "SECRET")).toBe(false);
  });

  it("rejects non-strings instead of throwing", () => {
    expect(constantTimeEqual("x", undefined as unknown as string)).toBe(false);
  });
});

describe("sanitizeContentType", () => {
  it("keeps well formed media types", () => {
    expect(sanitizeContentType("image/png")).toBe("image/png");
    expect(sanitizeContentType("text/plain; charset=utf-8")).toBe("text/plain; charset=utf-8");
  });

  it("rejects header injection and junk", () => {
    expect(sanitizeContentType("text/html\r\nX-Injected: 1")).toBe("application/octet-stream");
    expect(sanitizeContentType("not-a-type")).toBe("application/octet-stream");
    expect(sanitizeContentType("")).toBe("application/octet-stream");
    expect(sanitizeContentType(null)).toBe("application/octet-stream");
  });
});

describe("sanitizeFilename", () => {
  it("strips paths and control characters", () => {
    expect(sanitizeFilename("../../etc/passwd", "fallback")).toBe("passwd");
    expect(sanitizeFilename("C:\\Users\\me\\report.pdf", "fallback")).toBe("report.pdf");
    expect(sanitizeFilename("bad\u0000name.txt", "fallback")).toBe("badname.txt");
  });

  it("falls back for empty or traversal-only names", () => {
    expect(sanitizeFilename("", "fallback")).toBe("fallback");
    expect(sanitizeFilename("..", "fallback")).toBe("fallback");
    expect(sanitizeFilename("/", "fallback")).toBe("fallback");
  });

  it("keeps dotfiles and truncates long names", () => {
    expect(sanitizeFilename(".env", "fallback")).toBe(".env");
    expect(sanitizeFilename("a".repeat(400), "fallback")).toHaveLength(255);
  });
});

describe("isSafeInlineType", () => {
  it("allows passive media", () => {
    for (const type of ["image/png", "image/jpeg", "video/mp4", "audio/mpeg", "application/pdf", "text/plain"]) {
      expect(isSafeInlineType(type)).toBe(true);
    }
  });

  it("blocks everything that can execute script", () => {
    for (const type of ["text/html", "image/svg+xml", "application/xhtml+xml", "application/javascript", "text/xml"]) {
      expect(isSafeInlineType(type)).toBe(false);
    }
  });

  it("blocks unknown and missing types", () => {
    expect(isSafeInlineType("application/octet-stream")).toBe(false);
    expect(isSafeInlineType(null)).toBe(false);
  });
});

describe("contentDisposition", () => {
  it("includes an ASCII fallback and an encoded UTF-8 name", () => {
    const header = contentDisposition("inline", "报告 v2.pdf");
    expect(header.startsWith("inline;")).toBe(true);
    expect(header).toContain('filename="__ v2.pdf"');
    expect(header).toContain("filename*=UTF-8''");
    expect(header).toContain("%E6%8A%A5%E5%91%8A");
  });

  it("neutralizes quotes and newlines in the name", () => {
    const header = contentDisposition("attachment", 'a"b\nc.txt');
    expect(header).not.toContain('"a"b');
    expect(header).toContain("attachment;");
  });
});

describe("parseRangeHeader", () => {
  it("returns null without a range header", () => {
    expect(parseRangeHeader(undefined, 100)).toBeNull();
  });

  it("parses absolute and suffix ranges", () => {
    expect(parseRangeHeader("bytes=0-9", 100)).toEqual({ offset: 0, length: 10 });
    expect(parseRangeHeader("bytes=10-", 100)).toEqual({ offset: 10, length: 90 });
    expect(parseRangeHeader("bytes=-10", 100)).toEqual({ offset: 90, length: 10 });
    expect(parseRangeHeader("bytes=90-200", 100)).toEqual({ offset: 90, length: 10 });
  });

  it("flags unsatisfiable or malformed ranges", () => {
    expect(parseRangeHeader("bytes=100-200", 100)).toBe("invalid");
    expect(parseRangeHeader("bytes=5-1", 100)).toBe("invalid");
    expect(parseRangeHeader("bytes=-", 100)).toBe("invalid");
    expect(parseRangeHeader("items=0-1", 100)).toBe("invalid");
  });
});

describe("parseIntInRange", () => {
  it("clamps and falls back", () => {
    expect(parseIntInRange("50", 10, 1, 100)).toBe(50);
    expect(parseIntInRange("500", 10, 1, 100)).toBe(100);
    expect(parseIntInRange("-5", 10, 1, 100)).toBe(1);
    expect(parseIntInRange("abc", 10, 1, 100)).toBe(10);
    expect(parseIntInRange(null, 10, 1, 100)).toBe(10);
  });
});

describe("clientIp", () => {
  it("prefers cf-connecting-ip, then the first forwarded hop", () => {
    const headers = (map: Record<string, string>) => (name: string) => map[name];
    expect(clientIp(headers({ "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" }))).toBe("1.2.3.4");
    expect(clientIp(headers({ "x-forwarded-for": "5.6.7.8, 9.9.9.9" }))).toBe("5.6.7.8");
    expect(clientIp(headers({}))).toBe("unknown");
  });
});

describe("truncate", () => {
  it("only shortens longer strings", () => {
    expect(truncate("abcdef", 3)).toBe("abc");
    expect(truncate("abc", 10)).toBe("abc");
  });
});

describe("isFileLike", () => {
  it("accepts file-shaped values", () => {
    expect(isFileLike(new File(["x"], "x.txt"))).toBe(true);
  });

  it("rejects strings, null and partial objects", () => {
    expect(isFileLike("x")).toBe(false);
    expect(isFileLike(null)).toBe(false);
    expect(isFileLike({ name: "x" })).toBe(false);
  });
});

describe("isValidNonce", () => {
  it("accepts only base64-looking nonces", () => {
    expect(isValidNonce("AAAAAAAAAAAAAAAAAAAAAA==")).toBe(true);
    expect(isValidNonce("E6q61Uh2ikAAR6UT/sFtTA==")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isValidNonce("")).toBe(false);
    expect(isValidNonce("short")).toBe(false);
    expect(isValidNonce("<script>alert(1)</script>")).toBe(false);
    expect(isValidNonce(undefined)).toBe(false);
    expect(isValidNonce(12345)).toBe(false);
  });
});
