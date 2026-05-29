import type { MiddlewareHandler } from "hono";

export function rateLimit(options: {
  windowMs: number;
  limit: number;
}): MiddlewareHandler {
  return async (c, next) => {
    const ip = c.req.header("cf-connecting-ip") || "unknown";
    const key = `rate:${ip}:${Math.floor(Date.now() / options.windowMs)}`;

    const result = await c.env.DB.prepare(
      "INSERT INTO rate_limits (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count"
    ).bind(key).first() as { count: number } | null;

    if (result && result.count > options.limit) {
      return c.text("Too Many Requests", 429, {
        "Retry-After": String(Math.ceil(options.windowMs / 1000)),
      });
    }

    await next();
  };
}
