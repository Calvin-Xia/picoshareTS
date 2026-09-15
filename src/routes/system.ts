import { Hono } from "hono";
import type { AppBindings } from "../types";
import { getEntryStats } from "../db/entries";
import { countGuestLinks } from "../db/guest-links";
import { listSessions } from "../db/sessions";
import { getSchemaVersion } from "../db/schema";
import { APP_VERSION, DEFAULTS, maxUploadBytes } from "../config";

const app = new Hono<AppBindings>();

app.get("/system-info", async (c) => {
  const [stats, guestLinks, sessions, schemaVersion] = await Promise.all([
    getEntryStats(c.env),
    countGuestLinks(c.env),
    listSessions(c.env),
    getSchemaVersion(c.env),
  ]);

  return c.json({
    upload_data_bytes: stats.totalBytes,
    db_entry_count: stats.entryCount,
    db_guest_link_count: guestLinks,
    download_count: stats.downloadCount,
    expired_entry_count: stats.expiredCount,
    active_session_count: sessions.length,
    version: APP_VERSION,
    schema_version: schemaVersion,
    max_upload_bytes: maxUploadBytes(c.env),
    default_expiration_days: DEFAULTS.defaultExpirationDays,
  });
});

export default app;
