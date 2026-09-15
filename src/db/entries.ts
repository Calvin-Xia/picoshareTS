import type { Env, EntryRow } from "../types";

const ENTRY_COLUMNS =
  "id, filename, content_type, size, upload_time, expiration_time, note, guest_link_id, delete_after_expiration";

export type EntryWithCounts = EntryRow & { download_count: number };

export type ListEntriesOptions = {
  limit?: number;
  offset?: number;
  search?: string;
  /** active = not yet expired, expired = past expiration_time, all = everything. */
  status?: "all" | "active" | "expired";
};

export async function getEntryById(
  env: Env,
  id: string,
  withDownloadCount = false,
): Promise<EntryWithCounts | EntryRow | null> {
  if (!withDownloadCount) {
    return env.DB.prepare(`SELECT ${ENTRY_COLUMNS} FROM entries WHERE id = ?`)
      .bind(id)
      .first<EntryRow>();
  }
  return env.DB.prepare(
    `SELECT ${ENTRY_COLUMNS},
       (SELECT COUNT(*) FROM download_events d WHERE d.entry_id = entries.id) AS download_count
     FROM entries WHERE id = ?`,
  )
    .bind(id)
    .first<EntryWithCounts>();
}

export async function listEntries(
  env: Env,
  options: ListEntriesOptions = {},
): Promise<{ items: EntryWithCounts[]; total: number }> {
  const limit = options.limit ?? 100;
  const offset = options.offset ?? 0;
  const nowIso = new Date().toISOString();

  const filters: string[] = [];
  const bindings: unknown[] = [];

  if (options.search) {
    filters.push("(filename LIKE ? ESCAPE '\\' OR IFNULL(note, '') LIKE ? ESCAPE '\\')");
    const pattern = `%${options.search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    bindings.push(pattern, pattern);
  }
  if (options.status === "active") {
    filters.push("(expiration_time IS NULL OR expiration_time > ?)");
    bindings.push(nowIso);
  } else if (options.status === "expired") {
    filters.push("(expiration_time IS NOT NULL AND expiration_time <= ?)");
    bindings.push(nowIso);
  }

  const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

  const rows = await env.DB.prepare(
    `SELECT ${ENTRY_COLUMNS},
       (SELECT COUNT(*) FROM download_events d WHERE d.entry_id = entries.id) AS download_count
     FROM entries
     ${where}
     ORDER BY upload_time DESC, id DESC
     LIMIT ? OFFSET ?`,
  )
    .bind(...bindings, limit, offset)
    .all<EntryWithCounts>();

  const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS count FROM entries ${where}`)
    .bind(...bindings)
    .first<{ count: number }>();

  return { items: rows.results ?? [], total: Number(totalRow?.count ?? 0) };
}

export async function createEntry(
  env: Env,
  entry: {
    id: string;
    filename: string;
    content_type: string;
    size: number;
    expiration_time: string | null;
    note?: string | null;
    guest_link_id?: string | null;
    delete_after_expiration?: boolean;
  },
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO entries
       (id, filename, content_type, size, expiration_time, note, guest_link_id, delete_after_expiration)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      entry.id,
      entry.filename,
      entry.content_type,
      entry.size,
      entry.expiration_time,
      entry.note || null,
      entry.guest_link_id || null,
      entry.delete_after_expiration ? 1 : 0,
    )
    .run();
}

export type UpdateEntryFields = {
  filename?: string;
  note?: string | null;
  /** Explicit null clears the expiration. */
  expiration_time?: string | null;
  delete_after_expiration?: boolean;
};

export async function updateEntry(
  env: Env,
  id: string,
  fields: UpdateEntryFields,
): Promise<boolean> {
  const updates: string[] = [];
  const values: unknown[] = [];

  if (fields.filename !== undefined) {
    updates.push("filename = ?");
    values.push(fields.filename);
  }
  if (fields.note !== undefined) {
    updates.push("note = ?");
    values.push(fields.note);
  }
  if (fields.expiration_time !== undefined) {
    updates.push("expiration_time = ?");
    values.push(fields.expiration_time);
  }
  if (fields.delete_after_expiration !== undefined) {
    updates.push("delete_after_expiration = ?");
    values.push(fields.delete_after_expiration ? 1 : 0);
  }
  if (updates.length === 0) return false;

  // A single statement: `changes` tells us whether the row existed.
  const res = await env.DB.prepare(`UPDATE entries SET ${updates.join(", ")} WHERE id = ?`)
    .bind(...values, id)
    .run();
  return Number(res.meta?.changes ?? 0) > 0;
}

/** Removes the object and every trace of the entry. */
export async function deleteEntryById(env: Env, id: string): Promise<void> {
  await env.BUCKET.delete(id);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?").bind(id),
    env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id),
  ]);
}

/** Deletes many entries with a bounded number of statements instead of N round trips. */
export async function deleteEntriesByIds(env: Env, ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;

  const r2Results = await Promise.allSettled(ids.map((id) => env.BUCKET.delete(id)));
  const failures = r2Results.filter((result) => result.status === "rejected").length;
  if (failures > 0) {
    console.warn(`Failed to delete ${failures} R2 objects`);
  }

  const deleteEvents = env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?");
  const deleteEntry = env.DB.prepare("DELETE FROM entries WHERE id = ?");
  await env.DB.batch(ids.flatMap((id) => [deleteEvents.bind(id), deleteEntry.bind(id)]));
  return ids.length;
}

/**
 * Purges entries that expired and were marked for deletion. Entries that expired
 * without the flag are kept (the link returns 410) so history stays visible until
 * `purgeStaleExpiredEntries` collects them after the retention window.
 */
export async function cleanupExpiredEntries(
  env: Env,
  nowIso = new Date().toISOString(),
  limit = 100,
): Promise<number> {
  const res = await env.DB.prepare(
    `SELECT id
     FROM entries
     WHERE expiration_time IS NOT NULL
       AND expiration_time <= ?
       AND delete_after_expiration = 1
     ORDER BY expiration_time ASC
     LIMIT ?`,
  )
    .bind(nowIso, Math.max(1, Math.min(1000, limit)))
    .all<{ id: string }>();

  const ids = (res.results ?? []).map((row) => row.id);
  if (ids.length === 0) return 0;

  const r2Results = await Promise.allSettled(ids.map((id) => env.BUCKET.delete(id)));
  const r2Failures = r2Results.filter((result) => result.status === "rejected");
  if (r2Failures.length > 0) {
    console.warn(`Failed to delete ${r2Failures.length} R2 objects`);
  }

  const deleteEventsStmt = env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?");
  const deleteEntryStmt = env.DB.prepare("DELETE FROM entries WHERE id = ?");
  const batchStatements = ids.flatMap((id) => [
    deleteEventsStmt.bind(id),
    deleteEntryStmt.bind(id),
  ]);
  await env.DB.batch(batchStatements);

  return ids.length;
}

/** Hard retention cutoff: anything that expired before `cutoffIso` is removed. */
export async function purgeStaleExpiredEntries(
  env: Env,
  cutoffIso: string,
  limit = 200,
): Promise<number> {
  const res = await env.DB.prepare(
    `SELECT id
     FROM entries
     WHERE expiration_time IS NOT NULL
       AND expiration_time <= ?
     ORDER BY expiration_time ASC
     LIMIT ?`,
  )
    .bind(cutoffIso, Math.max(1, Math.min(1000, limit)))
    .all<{ id: string }>();

  const ids = (res.results ?? []).map((row) => row.id);
  if (ids.length === 0) return 0;

  await Promise.allSettled(ids.map((id) => env.BUCKET.delete(id)));

  const deleteEventsStmt = env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?");
  const deleteEntryStmt = env.DB.prepare("DELETE FROM entries WHERE id = ?");
  await env.DB.batch(ids.flatMap((id) => [deleteEventsStmt.bind(id), deleteEntryStmt.bind(id)]));
  return ids.length;
}

export async function getEntryStats(env: Env): Promise<{
  totalBytes: number;
  entryCount: number;
  expiredCount: number;
  downloadCount: number;
}> {
  const nowIso = new Date().toISOString();
  const entryRow = await env.DB.prepare(
    `SELECT COALESCE(SUM(size), 0) AS total,
            COUNT(*) AS count,
            COALESCE(SUM(CASE WHEN expiration_time IS NOT NULL AND expiration_time <= ? THEN 1 ELSE 0 END), 0) AS expired
     FROM entries`,
  )
    .bind(nowIso)
    .first<{ total: number; count: number; expired: number }>();
  const downloadRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM download_events")
    .first<{ count: number }>();

  return {
    totalBytes: Number(entryRow?.total ?? 0),
    entryCount: Number(entryRow?.count ?? 0),
    expiredCount: Number(entryRow?.expired ?? 0),
    downloadCount: Number(downloadRow?.count ?? 0),
  };
}

export async function countEntriesForGuestLink(env: Env, guestLinkId: string): Promise<number> {
  const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM entries WHERE guest_link_id = ?")
    .bind(guestLinkId)
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

export async function recordDownload(
  env: Env,
  id: string,
  ip: string | null,
  userAgent: string | null,
): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO download_events(entry_id, ip, user_agent) VALUES (?, ?, ?)",
  )
    .bind(id, ip, userAgent)
    .run();
}

export type DownloadEvent = {
  downloaded_at: string;
  ip: string | null;
  user_agent: string | null;
};

export async function listDownloadEvents(
  env: Env,
  entryId: string,
  options: { uniqueIps?: boolean; limit?: number; offset?: number } = {},
): Promise<{ total: number; events: DownloadEvent[] }> {
  const limit = options.limit ?? 200;
  const offset = options.offset ?? 0;

  const rows = options.uniqueIps
    ? await env.DB.prepare(
        `SELECT MAX(downloaded_at) AS downloaded_at, ip, user_agent
         FROM download_events WHERE entry_id = ?
         GROUP BY ip ORDER BY downloaded_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(entryId, limit, offset)
        .all<DownloadEvent>()
    : await env.DB.prepare(
        `SELECT downloaded_at, ip, user_agent
         FROM download_events WHERE entry_id = ?
         ORDER BY downloaded_at DESC LIMIT ? OFFSET ?`,
      )
        .bind(entryId, limit, offset)
        .all<DownloadEvent>();

  const totalRow = options.uniqueIps
    ? await env.DB.prepare(
        "SELECT COUNT(DISTINCT ip) AS count FROM download_events WHERE entry_id = ?",
      )
        .bind(entryId)
        .first<{ count: number }>()
    : await env.DB.prepare("SELECT COUNT(*) AS count FROM download_events WHERE entry_id = ?")
        .bind(entryId)
        .first<{ count: number }>();

  return {
    total: Number(totalRow?.count ?? 0),
    events: rows.results ?? [],
  };
}

/** Keeps the events table from growing past its parents after out-of-band maintenance. */
export async function pruneOrphanDownloadEvents(env: Env, limit = 500): Promise<number> {
  const res = await env.DB.prepare(
    `DELETE FROM download_events
     WHERE id IN (
       SELECT d.id FROM download_events d
       LEFT JOIN entries e ON e.id = d.entry_id
       WHERE e.id IS NULL
       LIMIT ?
     )`,
  )
    .bind(Math.max(1, Math.min(5000, limit)))
    .run();
  return Number(res.meta?.changes ?? 0);
}
