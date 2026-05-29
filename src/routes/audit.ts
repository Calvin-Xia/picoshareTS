import { Hono } from "hono";
import type { Env } from "../types";

const app = new Hono<{ Bindings: Env }>();

app.get("/audit-log", async (c) => {
  const limit = Math.min(Math.max(1, Number(c.req.query("limit") || "100")), 500);
  const offset = Math.max(0, Number(c.req.query("offset") || "0"));
  
  const res = await c.env.DB.prepare(
    `SELECT id, user_id, action, resource_type, resource_id, details, ip, created_at 
     FROM audit_logs 
     ORDER BY created_at DESC 
     LIMIT ? OFFSET ?`
  ).bind(limit, offset).all();
  
  return c.json(res.results);
});

export default app;