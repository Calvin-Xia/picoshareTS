import { Hono } from "hono";
import type { Env } from "../types";
import { generateID } from "../utils";
import { CreateGuestLinkSchema } from "../schemas";

const app = new Hono<{ Bindings: Env }>();

app.get("/guest-links", async (c) => {
  const res = await c.env.DB.prepare(
    "SELECT id, label, created_time, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires, upload_count FROM guest_links ORDER BY created_time DESC"
  ).all();
  return c.json(res.results);
});

app.post("/guest-links", async (c) => {
  const body = await c.req.json();

  const parsed = CreateGuestLinkSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0].message }, 400);
  }

  const id = generateID();
  const { label, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires } = parsed.data;

  await c.env.DB.prepare(
    "INSERT INTO guest_links (id, label, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(id, label || null, max_file_bytes || null, max_file_lifetime_days || null, max_file_uploads || null, url_expires || null).run();

  return c.json({ id });
});

app.delete("/guest-links/:id", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM guest_links WHERE id = ?").bind(id).run();
  return c.json({ ok: true });
});

export default app;