import { cors } from "hono/cors";
import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import type { Env } from "./types";
import { ensureSchemaOnce } from "./db/schema";
import { authMiddleware } from "./middleware/auth";
import { rateLimit } from "./middleware/rate-limit";
import { getEntryById, deleteEntryById } from "./db/entries";
import { isExpired } from "./utils";
import { htmlPage } from "./templates/admin";
import entriesRoutes from "./routes/entries";
import guestLinksRoutes from "./routes/guest-links";
import settingsRoutes from "./routes/settings";
import systemRoutes from "./routes/system";
import usersRoutes from "./routes/users";
import auditRoutes from "./routes/audit";
import guestUploadRoutes from "./routes/guest-upload";

const app = new OpenAPIHono<{ Bindings: Env }>();

app.use("*", async (c, next) => {
  await ensureSchemaOnce(c.env);
  await next();
});

app.use("*", cors());

// Public file download route
app.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!id.startsWith("-")) {
    return c.html(htmlPage());
  }
  
  const fileId = id.slice(1);
  const entry = await getEntryById(c.env, fileId);
  if (!entry) return c.text("Not Found", 404);
  if (isExpired(entry.expiration_time)) {
    await deleteEntryById(c.env, fileId);
    return c.text("File expired", 410);
  }

  const obj = await c.env.BUCKET.get(fileId);
  if (!obj) return c.text("Not Found", 404);

  try {
    c.executionCtx.waitUntil(
      c.env.DB.prepare(
        "INSERT INTO download_events(entry_id, ip, user_agent) VALUES (?, ?, ?)",
      )
        .bind(fileId, c.req.header("cf-connecting-ip"), c.req.header("user-agent"))
        .run()
    );
  } catch {
    // Ignore if executionCtx is not available (e.g., in tests)
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  const encodedFilename = encodeURIComponent(entry.filename)
    .replace(/['()]/g, escape)
    .replace(/\*/g, "%2A");
  headers.set("Content-Disposition", `inline; filename*=UTF-8''${encodedFilename}`);
  if (entry.content_type) headers.set("Content-Type", entry.content_type);
  return new Response(obj.body, { headers });
});

// Public file preview route
app.get("/_preview/:id", async (c) => {
  const id = c.req.param("id");
  const entry = await getEntryById(c.env, id);
  if (!entry) return c.text("Not Found", 404);
  if (isExpired(entry.expiration_time)) {
    await deleteEntryById(c.env, id);
    return c.text("File expired", 410);
  }

  const obj = await c.env.BUCKET.get(id);
  if (!obj) return c.text("Not Found", 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Content-Disposition", "inline");
  if (entry.content_type) headers.set("Content-Type", entry.content_type);
  return new Response(obj.body, { headers });
});

// Protected API routes
app.use("/api/*", (c, next) => authMiddleware(c.env.PS_SHARED_SECRET)(c, next));
app.use("/api/*", rateLimit({ windowMs: 60_000, limit: 100 }));

// OpenAPI documentation (behind auth)
app.doc("/api/doc", {
  openapi: "3.1.0",
  info: {
    title: "PicoShare API",
    version: "1.0.0",
    description: "Lightweight file sharing service API",
  },
});

app.get("/api/ui", swaggerUI({ url: "/api/doc" }));

app.route("/api", entriesRoutes);
app.route("/api", guestLinksRoutes);
app.route("/api", settingsRoutes);
app.route("/api", systemRoutes);
app.route("/api", usersRoutes);
app.route("/api", auditRoutes);

// Guest upload routes
app.use("/guest/*", rateLimit({ windowMs: 60_000, limit: 30 }));
app.route("/guest", guestUploadRoutes);

// Admin SPA fallback
app.get("*", async (c) => {
  return c.html(htmlPage());
});

export default app;

