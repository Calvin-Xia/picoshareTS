import { Hono } from "hono";
import type { AppBindings } from "../types";
import {
  createEntry,
  deleteEntriesByIds,
  deleteEntryById,
  getEntryById,
  listDownloadEvents,
  listEntries,
  updateEntry,
} from "../db/entries";
import { writeAudit } from "../db/audit";
import { getPrincipal } from "../middleware/auth";
import { DEFAULTS } from "../config";
import { maxUploadBytes } from "../config";
import { DeleteEntriesSchema, UpdateEntrySchema, zodErrorMessage } from "../schemas";
import {
  clientIp,
  expirationToISO,
  generateID,
  isFileLike,
  parseExpirationDays,
  sanitizeContentType,
  sanitizeFilename,
  truncate,
} from "../utils";

const app = new Hono<AppBindings>();

/** Rejects obviously oversized bodies before the multipart parser buffers them. */
function rejectOversizedBody(contentLength: string | undefined, limit: number): boolean {
  if (!contentLength) return false;
  const size = Number.parseInt(contentLength, 10);
  if (!Number.isFinite(size)) return false;
  return size > limit;
}

app.post("/entry", async (c) => {
  const limit = maxUploadBytes(c.env);

  if (rejectOversizedBody(c.req.header("content-length"), limit + 1024 * 1024)) {
    return c.json({ error: `Request body is too large (max ${limit} bytes)` }, 413);
  }

  let fd: FormData;
  try {
    fd = await c.req.formData();
  } catch {
    return c.json({ error: "Expected multipart/form-data" }, 400);
  }

  const fileEntry = fd.get("file");
  const upload = isFileLike(fileEntry) && fileEntry.size > 0 ? fileEntry : null;
  const pastedText = ((fd.get("pastedText") as string | null) || "").trim();

  if (!upload && !pastedText) {
    return c.json({ error: "file or pastedText is required" }, 400);
  }
  if (upload && upload.size > limit) {
    return c.json({ error: `File is too large (max ${limit} bytes)` }, 413);
  }

  const id = generateID();
  const note = truncate(((fd.get("note") as string | null) || "").trim(), DEFAULTS.maxNoteLength) || null;
  const expirationDays = parseExpirationDays((fd.get("expirationDays") as string | null) || null);
  const expiration = expirationToISO(expirationDays);

  let filename: string;
  let contentType: string;
  let size: number;

  if (upload) {
    filename = sanitizeFilename(upload.name, `upload-${id}`);
    contentType = sanitizeContentType(upload.type);
    size = upload.size;
    await c.env.BUCKET.put(id, upload.stream(), { httpMetadata: { contentType } });
  } else {
    filename = sanitizeFilename(`paste-${id}.txt`, `paste-${id}.txt`);
    contentType = "text/plain";
    const bytes = new TextEncoder().encode(pastedText);
    size = bytes.byteLength;
    await c.env.BUCKET.put(id, bytes, { httpMetadata: { contentType } });
  }

  // Files that carry an expiration are purged once they expire; the edit view can
  // keep them around by clearing the "delete after expiration" flag.
  await createEntry(c.env, {
    id,
    filename,
    content_type: contentType,
    size,
    expiration_time: expiration,
    note,
    delete_after_expiration: expiration !== null,
  });

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "entry.upload",
    resourceType: "entry",
    resourceId: id,
    details: `${filename} (${size} bytes)`,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ id, filename, size, expiration_time: expiration }, 201);
});

app.get("/entries", async (c) => {
  const limit = Math.min(Math.max(Number(c.req.query("limit") || 100), 1), DEFAULTS.maxPageSize);
  const offset = Math.max(Number(c.req.query("offset") || 0), 0);
  const search = (c.req.query("search") || "").trim().slice(0, 200);
  const rawStatus = c.req.query("status");
  const status = rawStatus === "active" || rawStatus === "expired" ? rawStatus : "all";

  const { items, total } = await listEntries(c.env, {
    limit,
    offset,
    search: search || undefined,
    status,
  });

  return c.json({ items, total, limit, offset });
});

app.get("/entry/:id", async (c) => {
  const id = c.req.param("id");
  const entry = await getEntryById(c.env, id, true);
  if (!entry) return c.json({ error: "Not Found" }, 404);
  return c.json(entry);
});

app.get("/entry/:id/downloads", async (c) => {
  const id = c.req.param("id");
  const entry = await getEntryById(c.env, id);
  if (!entry) return c.json({ error: "Not Found" }, 404);

  const uniqueIps = c.req.query("uniqueIps") === "1";
  const limit = Math.min(Math.max(Number(c.req.query("limit") || 200), 1), DEFAULTS.maxPageSize);
  const offset = Math.max(Number(c.req.query("offset") || 0), 0);

  const { total, events } = await listDownloadEvents(c.env, id, { uniqueIps, limit, offset });
  return c.json({ total, events, uniqueIps, limit, offset });
});

app.put("/entry/:id", async (c) => {
  const id = c.req.param("id");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = UpdateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const fields: Parameters<typeof updateEntry>[2] = {};
  if (parsed.data.filename !== undefined) {
    fields.filename = sanitizeFilename(parsed.data.filename, "untitled");
  }
  if (parsed.data.note !== undefined) {
    fields.note = parsed.data.note ? truncate(parsed.data.note, DEFAULTS.maxNoteLength) : null;
  }
  if (parsed.data.deleteAfterExpiration !== undefined) {
    fields.delete_after_expiration = parsed.data.deleteAfterExpiration;
  }
  if (parsed.data.expirationDays !== undefined) {
    // 0 (or null) clears the expiration instead of failing validation.
    const days = parsed.data.expirationDays || null;
    fields.expiration_time = expirationToISO(days);
    if (days === null) fields.delete_after_expiration = false;
  }

  if (Object.keys(fields).length === 0) {
    return c.json({ error: "No fields to update" }, 400);
  }

  const updated = await updateEntry(c.env, id, fields);
  if (!updated) return c.json({ error: "Not Found" }, 404);

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "entry.update",
    resourceType: "entry",
    resourceId: id,
    details: Object.keys(fields).join(", "),
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ ok: true });
});

app.delete("/entry/:id", async (c) => {
  const id = c.req.param("id");
  const entry = await getEntryById(c.env, id);
  if (!entry) return c.json({ error: "Not Found" }, 404);

  await deleteEntryById(c.env, id);
  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "entry.delete",
    resourceType: "entry",
    resourceId: id,
    details: entry.filename,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ ok: true });
});

app.delete("/entries", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = DeleteEntriesSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const ids = [...new Set(parsed.data.ids)];
  const deleted = await deleteEntriesByIds(c.env, ids);

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "entry.bulk_delete",
    resourceType: "entry",
    details: `${deleted} entries: ${ids.slice(0, 20).join(", ")}`,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ ok: true, deleted });
});

export default app;
