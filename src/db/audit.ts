import type { Env } from "../types";
import { LIMITS } from "../config";
import { truncate } from "../utils";

export type AuditAction =
  | "auth.login"
  | "auth.login_failed"
  | "auth.logout"
  | "entry.upload"
  | "entry.update"
  | "entry.delete"
  | "entry.bulk_delete"
  | "entry.purge_expired"
  | "guest_link.create"
  | "guest_link.delete"
  | "guest.upload"
  | "settings.update"
  | "user.create"
  | "user.update"
  | "user.delete";

export type AuditEntry = {
  userId?: string | null;
  action: AuditAction;
  resourceType?: string | null;
  resourceId?: string | null;
  details?: string | null;
  ip?: string | null;
};

/**
 * Appends an audit row. Auditing must never take down the request it describes, so
 * failures are logged and swallowed.
 */
export async function writeAudit(env: Env, entry: AuditEntry): Promise<void> {
  try {
    await env.DB.prepare(
      `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        entry.userId ?? null,
        entry.action,
        entry.resourceType ?? null,
        entry.resourceId ?? null,
        entry.details ? truncate(entry.details, LIMITS.maxAuditDetailsLength) : null,
        entry.ip ? truncate(entry.ip, 64) : null,
      )
      .run();
  } catch (error) {
    console.warn("[audit] failed to write entry", entry.action, error);
  }
}

export type AuditLogRow = {
  id: number;
  user_id: string | null;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  details: string | null;
  ip: string | null;
  created_at: string;
};

export async function listAuditLogs(
  env: Env,
  options: { limit?: number; offset?: number; action?: string; userId?: string } = {},
): Promise<{ items: AuditLogRow[]; total: number }> {
  const filters: string[] = [];
  const bindings: unknown[] = [];
  if (options.action) {
    filters.push("action = ?");
    bindings.push(options.action);
  }
  if (options.userId) {
    filters.push("user_id = ?");
    bindings.push(options.userId);
  }
  const where = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

  const rows = await env.DB.prepare(
    `SELECT id, user_id, action, resource_type, resource_id, details, ip, created_at
     FROM audit_logs
     ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
  )
    .bind(...bindings, options.limit ?? 100, options.offset ?? 0)
    .all<AuditLogRow>();

  const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS count FROM audit_logs ${where}`)
    .bind(...bindings)
    .first<{ count: number }>();

  return { items: rows.results ?? [], total: Number(totalRow?.count ?? 0) };
}

/** Trims the audit trail so a busy deployment cannot grow it without bound. */
export async function pruneAuditLogs(env: Env, keepDays = 90, maxRows = 20000): Promise<number> {
  const cutoff = new Date(Date.now() - keepDays * 24 * 60 * 60 * 1000).toISOString();
  const oldRows = await env.DB.prepare("DELETE FROM audit_logs WHERE created_at < ?")
    .bind(cutoff)
    .run();

  const overflow = await env.DB.prepare(
    `DELETE FROM audit_logs
     WHERE id IN (
       SELECT id FROM audit_logs ORDER BY id DESC LIMIT -1 OFFSET ?
     )`,
  )
    .bind(maxRows)
    .run();

  return Number(oldRows.meta?.changes ?? 0) + Number(overflow.meta?.changes ?? 0);
}
