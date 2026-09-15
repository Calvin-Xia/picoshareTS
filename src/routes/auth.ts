import { Hono } from "hono";
import type { AppBindings } from "../types";
import { authenticate, markUserLogin } from "../db/users";
import { createSession, deleteSession } from "../db/sessions";
import { writeAudit } from "../db/audit";
import { getPrincipal } from "../middleware/auth";
import { DEFAULTS } from "../config";
import { LoginSchema, zodErrorMessage } from "../schemas";
import { clientIp } from "../utils";

/**
 * Credential exchange, mounted *before* the shared-secret middleware and on its own
 * rate limit counter so password guessing cannot consume the API budget (or the
 * other way round). The shared secret stays the root credential.
 */
export const loginRoutes = new Hono<AppBindings>();

loginRoutes.post("/login", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const ip = clientIp((name) => c.req.header(name));
  const user = await authenticate(c.env, parsed.data.username, parsed.data.password);

  if (!user) {
    await writeAudit(c.env, {
      action: "auth.login_failed",
      resourceType: "user",
      details: parsed.data.username,
      ip,
    });
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const ttlMs = parsed.data.ttlHours
    ? parsed.data.ttlHours * 60 * 60 * 1000
    : DEFAULTS.sessionTtlDays * 24 * 60 * 60 * 1000;
  const { token, expiresAt } = await createSession(c.env, user.id, ttlMs);
  await markUserLogin(c.env, user.id);

  await writeAudit(c.env, {
    userId: user.id,
    action: "auth.login",
    resourceType: "user",
    resourceId: user.id,
    details: user.username,
    ip,
  });

  return c.json({
    token,
    token_type: "Bearer",
    expires_at: expiresAt,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

/** Endpoints that require an already authenticated caller. */
export const sessionRoutes = new Hono<AppBindings>();

sessionRoutes.post("/logout", async (c) => {
  const principal = getPrincipal(c);
  const authHeader = c.req.header("authorization") || "";
  const bearer = /^bearer\s+(.+)$/i.exec(authHeader.trim());
  const ip = clientIp((name) => c.req.header(name));

  if (bearer) {
    await deleteSession(c.env, bearer[1].trim());
    await writeAudit(c.env, {
      userId: principal.userId,
      action: "auth.logout",
      resourceType: "user",
      ip,
    });
    return c.json({ ok: true, revoked: true });
  }

  // A shared secret cannot be revoked server-side; report that honestly.
  await writeAudit(c.env, {
    userId: principal.userId,
    action: "auth.logout",
    resourceType: "user",
    details: "shared secret (nothing to revoke)",
    ip,
  });
  return c.json({ ok: true, revoked: false });
});

sessionRoutes.get("/me", async (c) => {
  const principal = getPrincipal(c);
  return c.json({
    kind: principal.kind,
    user_id: principal.userId ?? null,
    username: principal.username ?? null,
    role: principal.role ?? null,
    is_admin: principal.kind === "shared-secret" || principal.role === "admin",
  });
});

export default loginRoutes;
