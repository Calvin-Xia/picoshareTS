import type { Env } from "../types";
import { boolFromSetting } from "../utils";

export async function getSettings(env: Env): Promise<{ storeForever: boolean; defaultDays: number }> {
  const storeForeverRow = await env.DB.prepare(
    "SELECT value FROM settings WHERE key = 'store_forever'"
  ).first<{ value: string }>();
  const defaultDaysRow = await env.DB.prepare(
    "SELECT value FROM settings WHERE key = 'default_expiration_days'"
  ).first<{ value: string }>();

  return {
    storeForever: boolFromSetting(storeForeverRow?.value ?? null),
    defaultDays: Number.parseInt(defaultDaysRow?.value ?? "30", 10) || 30,
  };
}

export async function updateSettings(
  env: Env,
  data: { storeForever?: boolean; defaultDays?: number }
): Promise<void> {
  const stmts = [];
  if (data.storeForever !== undefined) {
    stmts.push(
      env.DB.prepare(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('store_forever', ?)"
      ).bind(data.storeForever ? "1" : "0")
    );
  }
  if (data.defaultDays !== undefined) {
    stmts.push(
      env.DB.prepare(
        "INSERT OR REPLACE INTO settings (key, value) VALUES ('default_expiration_days', ?)"
      ).bind(String(data.defaultDays))
    );
  }
  if (stmts.length > 0) {
    await env.DB.batch(stmts);
  }
}
