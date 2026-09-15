import type { Env } from "../../src/types";
import { SCHEMA_VERSION } from "../../src/db/schema";

export type SqlResult = {
  /** Value returned by `.first()`. */
  first?: unknown;
  /** Rows returned by `.all()`. */
  all?: unknown[];
  /** `meta.changes` returned by `.run()`. */
  changes?: number;
};

/** Returns a canned result for a statement, or undefined to fall back to defaults. */
export type SqlHandler = (sql: string, args: unknown[]) => SqlResult | undefined;

export type SqlCall = { sql: string; args: unknown[] };

export type MockEnv = Env & {
  __sql: SqlCall[];
  /** Statements whose text contains `needle`. */
  statementsMatching(needle: string): SqlCall[];
};

export type MockBucketObject = {
  body?: string | Uint8Array;
  contentType?: string;
  uploaded?: Date;
};

function defaultResult(sql: string): SqlResult {
  if (/SELECT version FROM schema_version/i.test(sql)) return { first: { version: SCHEMA_VERSION } };
  if (/^\s*SELECT/i.test(sql)) return { first: null, all: [] };
  return { changes: 1 };
}

function toBytes(body: string | Uint8Array): Uint8Array {
  return typeof body === "string" ? new TextEncoder().encode(body) : body;
}

/**
 * Minimal D1 stand-in: records every statement and delegates the interesting ones to
 * the per-test handler, so tests can assert on both SQL shape and response behaviour.
 */
export function createMockEnv(handler: SqlHandler = () => undefined): MockEnv {
  const sqlCalls: SqlCall[] = [];

  const resolve = (sql: string, args: unknown[]): SqlResult => {
    sqlCalls.push({ sql, args });
    return handler(sql, args) ?? defaultResult(sql);
  };

  const makeStatement = (sql: string, boundArgs: unknown[] = []) => ({
    /** Exposed so `batch()` can log what was queued. */
    __sql: sql,
    __args: boundArgs,
    bind: (...args: unknown[]) => makeStatement(sql, args),
    first: async () => resolve(sql, boundArgs).first ?? null,
    all: async () => ({ results: resolve(sql, boundArgs).all ?? [] }),
    run: async () => ({
      success: true,
      meta: { changes: resolve(sql, boundArgs).changes ?? 1 },
    }),
  });

  const DB = {
    prepare: (sql: string) => makeStatement(sql),
    batch: async (statements: Array<{ __sql?: string; __args?: unknown[] }>) =>
      statements.map((statement) => {
        if (statement && typeof statement.__sql === "string") {
          resolve(statement.__sql, statement.__args ?? []);
        }
        return { success: true };
      }),
    exec: async () => ({ count: 0, duration: 0 }),
    dump: async () => new ArrayBuffer(0),
  } as unknown as D1Database;

  const env = {
    DB,
    BUCKET: createMockBucket(),
    PS_SHARED_SECRET: "test-secret",
    __sql: sqlCalls,
    statementsMatching(needle: string) {
      return sqlCalls.filter((call) => call.sql.includes(needle));
    },
  } as unknown as MockEnv;

  return env;
}

/** In-memory R2 stand-in with byte-range support, mirroring the Workers API shape. */
export function createMockBucket(initial: Record<string, MockBucketObject> = {}) {
  const store = new Map<string, Required<MockBucketObject>>();

  const set = (key: string, object: MockBucketObject) => {
    store.set(key, {
      body: object.body ?? "",
      contentType: object.contentType ?? "application/octet-stream",
      uploaded: object.uploaded ?? new Date("2026-01-01T00:00:00.000Z"),
    });
  };
  Object.keys(initial).forEach((key) => set(key, initial[key]));

  const bucket = {
    store,
    put: async (key: string, value: unknown, options?: { httpMetadata?: { contentType?: string } }) => {
      let bytes: Uint8Array;
      if (typeof value === "string") bytes = toBytes(value);
      else if (value instanceof Uint8Array) bytes = value;
      else if (value && typeof (value as Blob).arrayBuffer === "function") {
        bytes = new Uint8Array(await (value as Blob).arrayBuffer());
      } else if (value && typeof (value as ReadableStream).getReader === "function") {
        const reader = (value as ReadableStream<Uint8Array>).getReader();
        const chunks: Uint8Array[] = [];
        for (;;) {
          const { done, value: chunk } = await reader.read();
          if (done) break;
          chunks.push(chunk);
        }
        const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
        bytes = new Uint8Array(total);
        let offset = 0;
        chunks.forEach((chunk) => {
          bytes.set(chunk, offset);
          offset += chunk.byteLength;
        });
      } else {
        bytes = new Uint8Array(0);
      }
      set(key, { body: bytes, contentType: options?.httpMetadata?.contentType ?? "application/octet-stream" });
      return { key, size: bytes.byteLength };
    },
    get: async (key: string, options?: { range?: { offset: number; length?: number } }) => {
      const object = store.get(key);
      if (!object) return null;
      const bytes = toBytes(object.body);
      const etag = `"etag-${key}"`;
      const base = {
        key,
        size: bytes.byteLength,
        etag,
        httpEtag: etag,
        uploaded: object.uploaded,
        httpMetadata: { contentType: object.contentType },
        writeHttpMetadata(headers: Headers) {
          headers.set("Content-Type", object.contentType);
        },
      };

      if (options?.range) {
        const offset = options.range.offset;
        const length = options.range.length ?? bytes.byteLength - offset;
        const slice = bytes.slice(offset, offset + length);
        return {
          ...base,
          body: new Response(slice).body,
          range: { offset, length },
          size: slice.byteLength,
        };
      }

      return { ...base, body: new Response(bytes).body };
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    head: async (key: string) => {
      const object = store.get(key);
      if (!object) return null;
      return { key, size: toBytes(object.body).byteLength };
    },
  };

  return bucket;
}

export type MockBucket = ReturnType<typeof createMockBucket>;

/** Helper: build an app request against a freshly mocked environment. */
export function authHeaders(secret = "test-secret"): Record<string, string> {
  return { Authorization: secret };
}

export function jsonHeaders(secret = "test-secret"): Record<string, string> {
  return { Authorization: secret, "Content-Type": "application/json" };
}
