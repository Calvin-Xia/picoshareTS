import { Hono } from "hono";
import type { AppBindings } from "../types";
import { listAuditLogs } from "../db/audit";
import { DEFAULTS } from "../config";

const app = new Hono<AppBindings>();

app.get("/audit-log", async (c) => {
  const limit = Math.min(Math.max(Number(c.req.query("limit") || 100), 1), DEFAULTS.maxPageSize);
  const offset = Math.max(Number(c.req.query("offset") || 0), 0);
  const action = (c.req.query("action") || "").trim() || undefined;
  const userId = (c.req.query("userId") || "").trim() || undefined;

  const { items, total } = await listAuditLogs(c.env, { limit, offset, action, userId });
  return c.json({ items, total, limit, offset });
});

app.get("/audit-log/actions", async (c) => {
  const res = await c.env.DB.prepare(
    "SELECT action, COUNT(*) AS count FROM audit_logs GROUP BY action ORDER BY action ASC",
  ).all<{ action: string; count: number }>();
  return c.json(res.results ?? []);
});

export default app;
