import { cors } from "hono/cors";
import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import type { AppBindings, Env } from "./types";
import { APP_VERSION, LIMITS, allowedOrigins } from "./config";
import { ensureSchemaOnce } from "./db/schema";
import { getSettings } from "./db/settings";
import {
  cleanupExpiredEntries,
  deleteEntryById,
  getEntryById,
  pruneOrphanDownloadEvents,
  purgeStaleExpiredEntries,
  recordDownload,
} from "./db/entries";
import { cleanupExpiredSessions } from "./db/sessions";
import { pruneAuditLogs } from "./db/audit";
import { authMiddleware } from "./middleware/auth";
import { rateLimit } from "./middleware/rate-limit";
import { securityHeaders } from "./middleware/security-headers";
import { htmlPage } from "./templates/admin";
import {
  clientIp,
  contentDisposition,
  isExpired,
  isSafeInlineType,
  parseRangeHeader,
  sanitizeContentType,
  truncate,
} from "./utils";
import { loginRoutes, sessionRoutes } from "./routes/auth";
import entriesRoutes from "./routes/entries";
import guestLinksRoutes from "./routes/guest-links";
import settingsRoutes from "./routes/settings";
import systemRoutes from "./routes/system";
import usersRoutes from "./routes/users";
import auditRoutes from "./routes/audit";
import guestUploadRoutes from "./routes/guest-upload";

const app = new OpenAPIHono<AppBindings>();

// --- Infrastructure middleware -------------------------------------------------

app.use("*", async (c, next) => {
  await ensureSchemaOnce(c.env);
  await next();
});

app.use("*", securityHeaders());

// Cross-origin access is opt-in: the admin SPA and the guest page are same-origin, so
// by default no CORS headers are emitted at all.
app.use("/api/*", (c, next) =>
  cors({
    origin: (origin, ctx) => {
      const list = allowedOrigins(ctx.env as Env);
      return list.includes(origin) ? origin : undefined;
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type", "X-API-Key"],
    exposeHeaders: ["X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After"],
    maxAge: 600,
  })(c, next),
);

// --- Public file routes --------------------------------------------------------

type FileResponseOptions = { preview: boolean };

/**
 * Serves one stored object.
 *
 * HTML/SVG and every other active type are forced to `attachment` and all file
 * responses carry `nosniff` plus a `default-src 'none'; sandbox` CSP, so a crafted
 * upload cannot execute script in the application origin (which would expose the
 * stored admin credential).
 */
async function serveFile(
  c: Context<AppBindings>,
  fileId: string,
  options: FileResponseOptions,
): Promise<Response> {
  if (!fileId) return c.json({ error: "Not Found" }, 404);

  const entry = await getEntryById(c.env, fileId);
  if (!entry) return c.json({ error: "Not Found" }, 404);

  if (isExpired(entry.expiration_time)) {
    if (Number(entry.delete_after_expiration ?? 0) === 1) {
      await deleteEntryById(c.env, fileId);
    }
    return c.json({ error: "File expired" }, 410);
  }

  const contentType = sanitizeContentType(entry.content_type);
  const safeInline = isSafeInlineType(contentType);

  if (options.preview && !safeInline) {
    return c.json({ error: "Preview is not available for this file type" }, 415);
  }

  const rangeHeader = c.req.header("range");
  const isHead = c.req.method === "HEAD";
  const object = await c.env.BUCKET.get(fileId);

  if (!object) return c.json({ error: "Not Found" }, 404);

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Content-Type", contentType);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  headers.set("Accept-Ranges", "bytes");
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  if (object.uploaded instanceof Date) headers.set("Last-Modified", object.uploaded.toUTCString());
  headers.set("Cache-Control", "private, max-age=0, must-revalidate");
  headers.set(
    "Content-Disposition",
    options.preview || safeInline
      ? contentDisposition("inline", entry.filename)
      : contentDisposition("attachment", entry.filename),
  );

  // Conditional GET: share links are viewed repeatedly, so let browsers reuse the copy.
  const ifNoneMatch = c.req.header("if-none-match");
  if (ifNoneMatch && object.httpEtag && ifNoneMatch === object.httpEtag) {
    return new Response(null, { status: 304, headers });
  }

  // A range request needs a second read scoped to the requested slice.
  const range = parseRangeHeader(rangeHeader, entry.size);
  if (range !== null) {
    if (range === "invalid") {
      headers.set("Content-Range", `bytes */${entry.size}`);
      return new Response(null, { status: 416, headers });
    }
    const partial = await c.env.BUCKET.get(fileId, {
      range: { offset: range.offset, length: range.length },
    });
    if (!partial || !("body" in partial)) return c.json({ error: "Not Found" }, 404);

    headers.set(
      "Content-Range",
      `bytes ${range.offset}-${range.offset + range.length - 1}/${entry.size}`,
    );
    headers.set("Content-Length", String(range.length));
    if (isHead) return new Response(null, { status: 206, headers });
    return new Response(partial.body, { status: 206, headers });
  }

  headers.set("Content-Length", String(entry.size));
  if (isHead) return new Response(null, { status: 200, headers });

  if (!options.preview) {
    const ip = clientIp((name) => c.req.header(name));
    const userAgent = truncate(c.req.header("user-agent") || "", LIMITS.maxUserAgentLength) || null;
    try {
      c.executionCtx.waitUntil(recordDownload(c.env, fileId, ip, userAgent));
    } catch {
      // No execution context (unit tests): record inline instead of dropping the event.
      await recordDownload(c.env, fileId, ip, userAgent);
    }
  }

  return new Response(object.body, { status: 200, headers });
}

// --- Authentication ------------------------------------------------------------

// The login endpoint is the credential exchange, so it sits before the shared-secret
// middleware and gets its own rate limit counter.
app.use("/api/login", rateLimit({ windowMs: 60_000, limit: LIMITS.loginRequestsPerMinute, scope: "login" }));
app.route("/api", loginRoutes);

app.use("/api/*", (c, next) => authMiddleware(c.env.PS_SHARED_SECRET)(c, next));
app.use("/api/*", rateLimit({ windowMs: 60_000, limit: LIMITS.apiRequestsPerMinute, scope: "api" }));

app.route("/api", sessionRoutes);

// --- Authenticated API ---------------------------------------------------------

app.doc("/api/doc", {
  openapi: "3.1.0",
  info: {
    title: "PicoShare API",
    version: APP_VERSION,
    description:
      "Lightweight file sharing service API. Authenticate with the shared secret " +
      "(`Authorization: <secret>`, `Authorization: Bearer <secret>` or `X-API-Key`), " +
      "or with a session token from `POST /api/login`.",
  },
});

app.get("/api/ui", swaggerUI({ url: "/api/doc" }));

app.route("/api", entriesRoutes);
app.route("/api", guestLinksRoutes);
app.route("/api", settingsRoutes);
app.route("/api", systemRoutes);
app.route("/api", usersRoutes);
app.route("/api", auditRoutes);

// Unknown API paths must not fall through to the SPA and answer 200 with HTML.
app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

// --- Guest uploads -------------------------------------------------------------

app.use("/guest/*", rateLimit({ windowMs: 60_000, limit: LIMITS.guestRequestsPerMinute, scope: "guest" }));
app.route("/guest", guestUploadRoutes);

// File preview (images and other passively rendered types only).
app.on(["GET", "HEAD"], "/_preview/:id", async (c) =>
  serveFile(c, c.req.param("id") ?? "", { preview: true }),
);

// --- Fallback ------------------------------------------------------------------

function fileIdFromPath(path: string): string | null {
  // Share links are `/-<id>` and `/-<id>/<filename>`.
  if (!path.startsWith("/-")) return null;
  const segment = path.slice(2).split("/")[0];
  if (!segment) return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Single fallback handler: share links download a file, everything else is the admin
 * SPA. Keeping it in one place (instead of `/:id` + `/:id/:filename` patterns) avoids
 * a greedy wildcard shadowing `/api/...` and `/guest/...`.
 */
app.on(["GET", "HEAD"], "*", async (c) => {
  const fileId = fileIdFromPath(c.req.path);
  if (fileId) return serveFile(c, fileId, { preview: false });
  return c.html(htmlPage(c.get("cspNonce") ?? ""));
});

// --- Scheduled maintenance -----------------------------------------------------

/**
 * Nightly/monthly hygiene: expire what asked to be deleted, retain everything else
 * for the configured window, then trim sessions, audit rows and orphaned events.
 */
async function runMaintenance(env: Env): Promise<void> {
  const startedAt = Date.now();
  try {
    const settings = await getSettings(env);
    const nowIso = new Date().toISOString();
    const retentionCutoff = new Date(Date.now() - settings.retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const flagged = await cleanupExpiredEntries(env, nowIso, 500);
    const stale = await purgeStaleExpiredEntries(env, retentionCutoff, 500);
    const sessions = await cleanupExpiredSessions(env);
    const audit = await pruneAuditLogs(env, 90, 20000);
    const events = await pruneOrphanDownloadEvents(env, 1000);

    console.log(
      `[maintenance] finished in ${Date.now() - startedAt}ms ` +
        `expired=${flagged} stale=${stale} sessions=${sessions} audit=${audit} orphan_events=${events}`,
    );
  } catch (error) {
    console.error("[maintenance] failed", error);
  }
}

type Worker = typeof app & {
  scheduled: (event: ScheduledController, env: Env, ctx: ExecutionContext) => void;
};

const worker = app as Worker;
worker.scheduled = (_event, env, ctx) => {
  ctx.waitUntil(runMaintenance(env));
};

export { runMaintenance };
export default worker;
