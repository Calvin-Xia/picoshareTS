import type { Env, GuestLinkRow } from "../types";

export async function getGuestLinkById(env: Env, id: string): Promise<GuestLinkRow | null> {
  return env.DB.prepare(
    "SELECT id, label, created_time, max_file_bytes, max_file_lifetime_days, max_file_uploads, url_expires, upload_count FROM guest_links WHERE id = ?",
  )
    .bind(id)
    .first<GuestLinkRow>();
}