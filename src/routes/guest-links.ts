import { Hono } from "hono";
import type { AppBindings } from "../types";
import {
  createGuestLink,
  deleteGuestLink,
  getGuestLinkById,
  listGuestLinks,
  updateGuestLink,
} from "../db/guest-links";
import { writeAudit } from "../db/audit";
import { getPrincipal } from "../middleware/auth";
import { CreateGuestLinkSchema, UpdateGuestLinkSchema, zodErrorMessage } from "../schemas";
import { clientIp, generateID, truncate } from "../utils";

const app = new Hono<AppBindings>();

app.get("/guest-links", async (c) => {
  return c.json(await listGuestLinks(c.env));
});

app.post("/guest-links", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = CreateGuestLinkSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  const { label, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires } = parsed.data;

  if (url_expires && new Date(url_expires).getTime() <= Date.now()) {
    return c.json({ error: "url_expires must be in the future" }, 400);
  }

  const id = generateID();
  await createGuestLink(c.env, {
    id,
    label: label ? truncate(label.trim(), 255) || null : null,
    max_file_bytes: max_file_bytes ?? null,
    max_file_lifetime_days: max_file_lifetime_days ?? null,
    max_file_uploads: max_file_uploads ?? null,
    url_expires: url_expires ?? null,
  });

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "guest_link.create",
    resourceType: "guest_link",
    resourceId: id,
    details: label || null,
    ip: clientIp((name) => c.req.header(name)),
  });

  const created = await getGuestLinkById(c.env, id);
  return c.json(created ?? { id }, 201);
});

app.put("/guest-links/:id", async (c) => {
  const id = c.req.param("id");
  const existing = await getGuestLinkById(c.env, id);
  if (!existing) return c.json({ error: "Not Found" }, 404);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = UpdateGuestLinkSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }

  await updateGuestLink(c.env, id, {
    label: parsed.data.label ? truncate(parsed.data.label.trim(), 255) || null : null,
    max_file_bytes: parsed.data.max_file_bytes ?? null,
    max_file_lifetime_days: parsed.data.max_file_lifetime_days ?? null,
    max_file_uploads: parsed.data.max_file_uploads ?? null,
    url_expires: parsed.data.url_expires ?? null,
  });

  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "guest_link.create",
    resourceType: "guest_link",
    resourceId: id,
    details: "updated",
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json(await getGuestLinkById(c.env, id));
});

app.delete("/guest-links/:id", async (c) => {
  const id = c.req.param("id");
  const existing = await getGuestLinkById(c.env, id);
  if (!existing) return c.json({ error: "Not Found" }, 404);

  await deleteGuestLink(c.env, id);
  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "guest_link.delete",
    resourceType: "guest_link",
    resourceId: id,
    details: existing.label,
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json({ ok: true });
});

export default app;
