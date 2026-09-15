import type { Env, GuestLinkRow } from "../types";

const GUEST_LINK_COLUMNS =
  "id, label, created_time, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires, upload_count";

export type GuestLinkWithUsage = GuestLinkRow & { entry_count: number };

export async function getGuestLinkById(env: Env, id: string): Promise<GuestLinkRow | null> {
  return env.DB.prepare(`SELECT ${GUEST_LINK_COLUMNS} FROM guest_links WHERE id = ?`)
    .bind(id)
    .first<GuestLinkRow>();
}

export async function listGuestLinks(env: Env): Promise<GuestLinkWithUsage[]> {
  const res = await env.DB.prepare(
    `SELECT g.${GUEST_LINK_COLUMNS.split(", ").join(", g.")},
       (SELECT COUNT(*) FROM entries e WHERE e.guest_link_id = g.id) AS entry_count
     FROM guest_links g
     ORDER BY g.created_time DESC, g.id DESC`,
  ).all<GuestLinkWithUsage>();
  return res.results ?? [];
}

export async function createGuestLink(
  env: Env,
  link: {
    id: string;
    label: string | null;
    max_file_bytes: number | null;
    max_file_lifetime_days: number | null;
    max_file_uploads: number | null;
    url_expires: string | null;
  },
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO guest_links
       (id, label, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      link.id,
      link.label,
      link.max_file_bytes,
      link.max_file_lifetime_days,
      link.max_file_uploads,
      link.url_expires,
    )
    .run();
}

export async function updateGuestLink(
  env: Env,
  id: string,
  link: {
    label: string | null;
    max_file_bytes: number | null;
    max_file_lifetime_days: number | null;
    max_file_uploads: number | null;
    url_expires: string | null;
  },
): Promise<void> {
  await env.DB.prepare(
    `UPDATE guest_links
     SET label = ?, max_file_bytes = ?, max_file_lifetime_days = ?, max_file_uploads = ?, url_expires = ?
     WHERE id = ?`,
  )
    .bind(
      link.label,
      link.max_file_bytes,
      link.max_file_lifetime_days,
      link.max_file_uploads,
      link.url_expires,
      id,
    )
    .run();
}

export async function deleteGuestLink(env: Env, id: string): Promise<void> {
  await env.DB.prepare("DELETE FROM guest_links WHERE id = ?").bind(id).run();
}

export async function countGuestLinks(env: Env): Promise<number> {
  const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM guest_links")
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}

/**
 * Atomically claims `count` upload slots.
 *
 * Returns false when the link is gone or the claim would exceed `max_file_uploads`.
 * Doing the comparison inside the UPDATE avoids the read-then-write race that let two
 * concurrent guests share the last slot.
 */
export async function reserveUploadSlots(env: Env, id: string, count: number): Promise<boolean> {
  const res = await env.DB.prepare(
    `UPDATE guest_links
     SET upload_count = COALESCE(upload_count, 0) + ?
     WHERE id = ?
       AND (max_file_uploads IS NULL OR COALESCE(upload_count, 0) + ? <= max_file_uploads)`,
  )
    .bind(count, id, count)
    .run();
  return Number(res.meta?.changes ?? 0) === 1;
}

/** Gives claimed slots back when an upload fails after the claim. */
export async function releaseUploadSlots(env: Env, id: string, count: number): Promise<void> {
  if (count <= 0) return;
  await env.DB.prepare(
    `UPDATE guest_links
     SET upload_count = MAX(0, COALESCE(upload_count, 0) - ?)
     WHERE id = ?`,
  )
    .bind(count, id)
    .run();
}

export async function countGuestLinkUploads(env: Env, id: string): Promise<number> {
  const row = await env.DB.prepare("SELECT COALESCE(upload_count, 0) AS count FROM guest_links WHERE id = ?")
    .bind(id)
    .first<{ count: number }>();
  return Number(row?.count ?? 0);
}
