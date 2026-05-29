import { Hono } from "hono";
import type { Env } from "../types";
import { generateID, parseExpirationDays, expirationToISO } from "../utils";
import { z } from "@hono/zod-openapi";

const UpdateEntrySchema = z.object({
  filename: z.string().min(1).max(255).optional(),
  note: z.string().max(1000).optional(),
  deleteAfterExpiration: z.boolean().optional(),
  expirationDays: z.number().int().min(1).max(365).optional(),
});

const app = new Hono<{ Bindings: Env }>();

app.post("/entry", async (c) => {
  const fd = await c.req.formData();
  const file = fd.get("file") as File | null;
  const pastedText = (fd.get("pastedText") as string | null)?.trim() || "";

  if (!file && !pastedText) {
    return c.json({ error: "file or pastedText is required" }, 400);
  }

  const id = generateID();
  const note = ((fd.get("note") as string | null) || "").trim() || null;
  const expirationDays = parseExpirationDays((fd.get("expirationDays") as string | null) || null);
  const expiration = expirationToISO(expirationDays);

  let filename = `paste-${id}.txt`;
  let contentType = "text/plain";
  let size = 0;

  if (file) {
    filename = file.name;
    contentType = file.type || "application/octet-stream";
    size = file.size;
    await c.env.BUCKET.put(id, file.stream(), { httpMetadata: { contentType } });
  } else {
    const bytes = new TextEncoder().encode(pastedText);
    size = bytes.byteLength;
    await c.env.BUCKET.put(id, bytes, { httpMetadata: { contentType } });
  }

  await c.env.DB.prepare(
    "INSERT INTO entries (id, filename, content_type, size, expiration_time, note) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(id, filename, contentType, size, expiration, note)
    .run();

  return c.json({ id, filename });
});

app.get("/entries", async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT
       e.id,
       e.filename,
       e.content_type,
       e.size,
       e.upload_time,
       e.expiration_time,
       e.note,
       COALESCE(d.count, 0) AS download_count
     FROM entries e
     LEFT JOIN (
       SELECT entry_id, COUNT(*) AS count
       FROM download_events
       GROUP BY entry_id
     ) d ON d.entry_id = e.id
     ORDER BY e.upload_time DESC`,
  ).all();
  return c.json(res.results);
});

app.get("/entry/:id", async (c) => {
  const id = c.req.param("id");
  const entry = await c.env.DB.prepare(
    `SELECT
       e.id,
       e.filename,
       e.content_type,
       e.size,
       e.upload_time,
       e.expiration_time,
       e.note,
       COALESCE(d.count, 0) AS download_count
     FROM entries e
     LEFT JOIN (
       SELECT entry_id, COUNT(*) AS count
       FROM download_events
       GROUP BY entry_id
     ) d ON d.entry_id = e.id
     WHERE e.id = ?`,
  ).bind(id).first();
  if (!entry) return c.json({ error: "Not Found" }, 404);
  return c.json(entry);
});

app.get("/entry/:id/downloads", async (c) => {
  const id = c.req.param("id");
  const uniqueIps = c.req.query("uniqueIps") === "1";

  let events: unknown[];
  if (uniqueIps) {
    const res = await c.env.DB.prepare(
      `SELECT MAX(downloaded_at) AS downloaded_at, ip, user_agent
       FROM download_events WHERE entry_id = ?
       GROUP BY ip ORDER BY downloaded_at DESC`
    ).bind(id).all();
    events = res.results;
  } else {
    const res = await c.env.DB.prepare(
      `SELECT downloaded_at, ip, user_agent
       FROM download_events WHERE entry_id = ?
       ORDER BY downloaded_at DESC`
    ).bind(id).all();
    events = res.results;
  }

  const totalRes = await c.env.DB.prepare(
    "SELECT COUNT(*) as count FROM download_events WHERE entry_id = ?"
  ).bind(id).first<{ count: number }>();

  return c.json({ total: Number(totalRes?.count || 0), events });
});

app.put("/entry/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json();

  const parsed = UpdateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0].message }, 400);
  }

  const updates: string[] = [];
  const values: unknown[] = [];

  if (parsed.data.filename !== undefined) {
    updates.push("filename = ?");
    values.push(parsed.data.filename);
  }
  if (parsed.data.note !== undefined) {
    updates.push("note = ?");
    values.push(parsed.data.note);
  }
  if (parsed.data.deleteAfterExpiration !== undefined) {
    updates.push("delete_after_expiration = ?");
    values.push(parsed.data.deleteAfterExpiration ? 1 : 0);
  }
  if (parsed.data.expirationDays !== undefined) {
    updates.push("expiration_time = ?");
    values.push(expirationToISO(parsed.data.expirationDays));
  }

  if (updates.length === 0) {
    return c.json({ error: "No fields to update" }, 400);
  }

  values.push(id);
  await c.env.DB.prepare(
    `UPDATE entries SET ${updates.join(", ")} WHERE id = ?`
  ).bind(...values).run();

  return c.json({ ok: true });
});

app.delete("/entry/:id", async (c) => {
  const id = c.req.param("id");
  await c.env.BUCKET.delete(id);
  await c.env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?").bind(id).run();
  await c.env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

export default app;