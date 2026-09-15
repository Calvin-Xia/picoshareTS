import { describe, expect, it, vi } from "vitest";
import { runMaintenance } from "../src/index";
import {
  cleanupExpiredEntries,
  getEntryStats,
  pruneOrphanDownloadEvents,
  purgeStaleExpiredEntries,
} from "../src/db/entries";
import { pruneAuditLogs } from "../src/db/audit";
import { cleanupExpiredSessions } from "../src/db/sessions";
import { createMockEnv, createMockBucket } from "./support/mock-env";

describe("cleanupExpiredEntries", () => {
  it("only collects entries flagged for deletion", async () => {
    const env = createMockEnv((sql, args) => {
      if (sql.includes("SELECT id") && sql.includes("FROM entries")) {
        expect(sql).toContain("delete_after_expiration = 1");
        expect(args[1]).toBe(100);
        return { all: [{ id: "a" }, { id: "b" }] };
      }
      return undefined;
    });

    const count = await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 100);
    expect(count).toBe(2);
    expect((env as unknown as { BUCKET: { store: Map<string, unknown> } }).BUCKET.store.size).toBe(0);
    // Two statements per id (events + entry) queued in a single batch.
    expect(env.statementsMatching("DELETE FROM download_events")).toHaveLength(2);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(2);
  });

  it("does nothing when there is nothing to collect", async () => {
    const env = createMockEnv((sql) => (sql.includes("FROM entries") ? { all: [] } : undefined));
    expect(await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 10)).toBe(0);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(0);
  });

  it("continues with the database cleanup when storage deletion fails", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const env = createMockEnv((sql) =>
      sql.includes("FROM entries") ? { all: [{ id: "a" }, { id: "b" }, { id: "c" }] } : undefined,
    );
    const bucket = createMockBucket();
    bucket.delete = async (key: string) => {
      if (key === "b") throw new Error("r2 delete failed");
      bucket.store.delete(key);
    };
    (env as unknown as { BUCKET: unknown }).BUCKET = bucket;

    expect(await cleanupExpiredEntries(env, "2026-02-11T00:00:00.000Z", 100)).toBe(3);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(3);
    expect(warn).toHaveBeenCalledWith("Failed to delete 1 R2 objects");
    warn.mockRestore();
  });
});

describe("purgeStaleExpiredEntries", () => {
  it("removes entries older than the retention cutoff", async () => {
    const env = createMockEnv((sql, args) => {
      if (sql.includes("SELECT id") && sql.includes("FROM entries")) {
        expect(sql).not.toContain("delete_after_expiration");
        expect(args[0]).toBe("2026-01-01T00:00:00.000Z");
        return { all: [{ id: "stale" }] };
      }
      return undefined;
    });

    expect(await purgeStaleExpiredEntries(env, "2026-01-01T00:00:00.000Z", 200)).toBe(1);
    expect(env.statementsMatching("DELETE FROM entries")).toHaveLength(1);
  });
});

describe("pruneOrphanDownloadEvents", () => {
  it("reports how many rows were removed", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("DELETE FROM download_events") && sql.includes("LEFT JOIN") ? { changes: 7 } : undefined,
    );
    expect(await pruneOrphanDownloadEvents(env, 100)).toBe(7);
  });
});

describe("pruneAuditLogs", () => {
  it("drops rows past the retention window and trims the overflow", async () => {
    const env = createMockEnv((sql, args) => {
      if (sql.includes("DELETE FROM audit_logs WHERE created_at < ?")) {
        expect(typeof args[0]).toBe("string");
        return { changes: 3 };
      }
      if (sql.includes("LIMIT -1 OFFSET ?")) {
        expect(args[0]).toBe(1000);
        return { changes: 5 };
      }
      return undefined;
    });
    expect(await pruneAuditLogs(env, 90, 1000)).toBe(8);
  });
});

describe("session cleanup", () => {
  it("deletes expired sessions", async () => {
    const env = createMockEnv((sql) =>
      sql.includes("DELETE FROM sessions WHERE expires_at") ? { changes: 4 } : undefined,
    );
    expect(await cleanupExpiredSessions(env)).toBe(4);
  });
});

describe("getEntryStats", () => {
  it("aggregates storage, entries and downloads", async () => {
    const env = createMockEnv((sql) => {
      if (sql.includes("COALESCE(SUM(size)")) return { first: { total: 100, count: 4, expired: 2 } };
      if (sql.includes("COUNT(*) AS count FROM download_events")) return { first: { count: 8 } };
      return undefined;
    });
    expect(await getEntryStats(env)).toEqual({
      totalBytes: 100,
      entryCount: 4,
      expiredCount: 2,
      downloadCount: 8,
    });
  });
});

describe("runMaintenance", () => {
  it("runs every housekeeping task with the configured retention", async () => {
    const env = createMockEnv((sql, args) => {
      if (sql.includes("SELECT key, value FROM settings")) {
        return { all: [{ key: "retention_days", value: "7" }] };
      }
      if (sql.includes("SELECT id") && sql.includes("FROM entries")) return { all: [{ id: "x" }] };
      if (sql.includes("DELETE FROM audit_logs WHERE created_at < ?")) {
        expect(args[0]).toBeTruthy();
        return { changes: 1 };
      }
      return undefined;
    });

    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await runMaintenance(env);

    expect(env.statementsMatching("UPDATE guest_links")).toHaveLength(0);
    expect(env.statementsMatching("DELETE FROM sessions WHERE expires_at")).toHaveLength(1);
    expect(env.statementsMatching("DELETE FROM audit_logs")).toHaveLength(2);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it("never throws when the database is unavailable", async () => {
    const env = createMockEnv(() => {
      throw new Error("d1 unavailable");
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(runMaintenance(env)).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("uses the retention window from settings for the stale cutoff", async () => {
    const seen: string[] = [];
    const env = createMockEnv((sql, args) => {
      if (sql.includes("SELECT key, value FROM settings")) {
        return { all: [{ key: "retention_days", value: "1" }] };
      }
      if (sql.includes("FROM entries")) {
        seen.push(String(args[0]));
        return { all: [] };
      }
      return undefined;
    });

    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await runMaintenance(env);

    // cleanup passes "now", purge passes now - 1 day: the second value must be older.
    expect(seen.length).toBeGreaterThanOrEqual(2);
    const [nowIso, cutoffIso] = seen;
    expect(new Date(cutoffIso).getTime()).toBeLessThan(new Date(nowIso).getTime());
    log.mockRestore();
  });
});
