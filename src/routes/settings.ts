import { Hono } from "hono";
import type { AppBindings } from "../types";
import { getSettings, updateSettings } from "../db/settings";
import { writeAudit } from "../db/audit";
import { getPrincipal, requireAdmin } from "../middleware/auth";
import { UpdateSettingsSchema, zodErrorMessage } from "../schemas";
import { clientIp } from "../utils";

const app = new Hono<AppBindings>();

app.use("/settings", requireAdmin());

app.get("/settings", async (c) => {
  return c.json(await getSettings(c.env));
});

app.put("/settings", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON body" }, 400);
  }

  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: zodErrorMessage(parsed.error) }, 400);
  }
  if (Object.keys(parsed.data).length === 0) {
    return c.json({ error: "No fields to update" }, 400);
  }

  await updateSettings(c.env, parsed.data);
  await writeAudit(c.env, {
    userId: getPrincipal(c).userId,
    action: "settings.update",
    resourceType: "settings",
    details: JSON.stringify(parsed.data),
    ip: clientIp((name) => c.req.header(name)),
  });

  return c.json(await getSettings(c.env));
});

export default app;
