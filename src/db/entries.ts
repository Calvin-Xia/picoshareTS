import type { Env, EntryRow } from "../types";

export async function getEntryById(env: Env, id: string): Promise<EntryRow | null> {
  return env.DB.prepare(
    "SELECT id, filename, content_type, size, upload_time, expiration_time, note, guest_link_id FROM entries WHERE id = ?",
  )
    .bind(id)
    .first<EntryRow>();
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
  },
): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO entries (id, filename, content_type, size, expiration_time, note, guest_link_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      entry.id,
      entry.filename,
      entry.content_type,
      entry.size,
      entry.expiration_time,
      entry.note || null,
      entry.guest_link_id || null,
    )
    .run();
}

export async function deleteEntryById(env: Env, id: string): Promise<void> {
  await env.BUCKET.delete(id);
  await env.DB.prepare("DELETE FROM download_events WHERE entry_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM entries WHERE id = ?").bind(id).run();
}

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
     ORDER BY expiration_time ASC
     LIMIT ?`,
  )
    .bind(nowIso, Math.max(1, Math.min(1000, limit)))
    .all<{ id: string }>();

  const ids = res.results.map((r) => r.id);
  if (ids.length === 0) return 0;

  const r2Results = await Promise.allSettled(ids.map((id) => env.BUCKET.delete(id)));
  const r2Failures = r2Results.filter((r) => r.status === "rejected");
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