import { Hono } from "hono";
import type { Env } from "../types";

const app = new Hono<{ Bindings: Env }>();

app.get("/system-info", async (c) => {
  const entryStats = await c.env.DB.prepare(
    "SELECT COALESCE(SUM(size), 0) AS total, COUNT(*) AS count FROM entries",
  ).first<{ total: number; count: number }>();
  const guestStats = await c.env.DB.prepare(
    "SELECT COUNT(*) AS count FROM guest_links",
  ).first<{ count: number }>();
  const downloadStats = await c.env.DB.prepare(
    "SELECT COUNT(*) AS count FROM download_events",
  ).first<{ count: number }>();

  return c.json({
    upload_data_bytes: Number(entryStats?.total || 0),
    db_entry_count: Number(entryStats?.count || 0),
    db_guest_link_count: Number(guestStats?.count || 0),
    download_count: Number(downloadStats?.count || 0),
  });
});

export default app;