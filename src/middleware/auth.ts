import type { Context, MiddlewareHandler } from "hono";
import type { AppBindings, Env, Principal } from "../types";
import { constantTimeEqual } from "../utils";
import { getSessionUser } from "../db/sessions";

/** Pulls the presented credential out of the standard auth headers. */
function presentedCredential(c: Context<AppBindings>): string {
  const apiKey = c.req.header("x-api-key");
  if (apiKey && apiKey.trim()) return apiKey.trim();

  const authHeader = c.req.header("authorization") || "";
  const bearer = /^bearer\s+(.+)$/i.exec(authHeader.trim());
  if (bearer) return bearer[1].trim();
  return authHeader.trim();
}

function unauthorized(message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": 'Bearer realm="picoshare", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Authenticates `/api/*`.
 *
 * Accepted credentials:
 *  - the shared secret (`Authorization: <secret>`, `Authorization: Bearer <secret>`
 *    or `X-API-Key: <secret>`) — the root credential,
 *  - a session token minted by `POST /api/login` (`Authorization: Bearer <token>`).
 *
 * Both comparisons are constant time. A worker with no configured secret fails
 * closed with 500 rather than 401 so the misconfiguration is obvious.
 */
export function authMiddleware(secret: string | undefined): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const configured = (secret || "").trim();
    const presented = presentedCredential(c);

    if (!presented) return unauthorized("Unauthorized");

    if (!configured) {
      console.error("[auth] PS_SHARED_SECRET is not configured; refusing all API access");
      return new Response(JSON.stringify({ error: "Server authentication is not configured" }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }

    if (constantTimeEqual(presented, configured)) {
      c.set("principal", { kind: "shared-secret" } satisfies Principal);
      await next();
      return;
    }

    if (presented.length === 64 && /^[0-9a-f]{64}$/i.test(presented)) {
      const user = await getSessionUser(c.env as Env, presented);
      if (user) {
        c.set("principal", {
          kind: "session",
          userId: user.id,
          username: user.username,
          role: user.role,
        } satisfies Principal);
        await next();
        return;
      }
    }

    return unauthorized("Unauthorized");
  };
}

export function getPrincipal(c: Context<AppBindings>): Principal {
  return c.get("principal") ?? { kind: "shared-secret" };
}

/**
 * Gates destructive/administrative endpoints. The shared secret is the root
 * credential; session tokens only pass when their user has the admin role.
 */
export function requireAdmin(): MiddlewareHandler<AppBindings> {
  return async (c, next) => {
    const principal = getPrincipal(c);
    if (principal.kind === "session" && principal.role !== "admin") {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    }
    await next();
  };
}
