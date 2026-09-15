import type { MiddlewareHandler } from "hono";
import type { AppBindings } from "../types";
import { LIMITS } from "../config";
import { clientIp } from "../utils";

/** Counter used to trigger occasional housekeeping without a timer. */
let requestsSinceCleanup = 0;

/**
 * Fixed-window rate limiter backed by D1.
 *
 * One row per (scope, client) — the row stores the window start, so an expired
 * window is reset in place instead of accumulating a new row per window, and stale
 * rows are pruned periodically. Requests fail closed (429) only on a real overrun;
 * a database error lets the request through rather than locking everybody out.
 */
export function rateLimit(options: {
  windowMs: number;
  limit: number;
  /** Separates counters between route families (api, guest, login, ...). */
  scope?: string;
}): MiddlewareHandler<AppBindings> {
  const scope = options.scope ?? "api";

  return async (c, next) => {
    const ip = clientIp((name) => c.req.header(name));
    const key = `rate:${scope}:${ip}`;
    const windowStart = Math.floor(Date.now() / options.windowMs);
    const windowSeconds = Math.ceil(options.windowMs / 1000);

    let count = 1;
    try {
      const row = await c.env.DB.prepare(
        `INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN rate_limits.window_start = excluded.window_start
                        THEN rate_limits.count + 1 ELSE 1 END,
           window_start = excluded.window_start
         RETURNING count`,
      )
        .bind(key, windowStart)
        .first<{ count: number }>();
      count = Number(row?.count ?? 1);

      requestsSinceCleanup += 1;
      if (requestsSinceCleanup >= 200) {
        requestsSinceCleanup = 0;
        try {
          c.executionCtx.waitUntil(pruneStaleWindows(c.env.DB, windowStart));
        } catch {
          // No execution context (unit tests / non-worker runtime): prune inline.
          await pruneStaleWindows(c.env.DB, windowStart);
        }
      }
    } catch (error) {
      console.warn("[rate-limit] counter unavailable, allowing request", error);
      await next();
      return;
    }

    const remaining = Math.max(0, options.limit - count);
    c.header("X-RateLimit-Limit", String(options.limit));
    c.header("X-RateLimit-Remaining", String(remaining));

    if (count > options.limit) {
      const retryAfter = String(windowSeconds);
      c.header("Retry-After", retryAfter);
      console.warn(`[rate-limit] ${scope} limit exceeded for ${ip}`);
      return new Response(JSON.stringify({ error: "Too Many Requests", retryAfter }), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": retryAfter,
          "Cache-Control": "no-store",
        },
      });
    }

    await next();
  };
}

async function pruneStaleWindows(db: D1Database, currentWindow: number): Promise<void> {
  const cutoff = currentWindow - LIMITS.rateLimitRetentionWindows;
  try {
    await db.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(cutoff).run();
  } catch (error) {
    console.warn("[rate-limit] prune failed", error);
  }
}
