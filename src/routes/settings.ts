import { Hono } from "hono";
import type { Env } from "../types";
import { getSettings, updateSettings } from "../db/settings";

const app = new Hono<{ Bindings: Env }>();

app.get("/settings", async (c) => {
  const settings = await getSettings(c.env);
  return c.json(settings);
});

app.put("/settings", async (c) => {
  const body = await c.req.json();
  await updateSettings(c.env, body);
  return c.json({ ok: true });
});

export default app;