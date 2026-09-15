import type { Env } from "../types";
import { boolFromSetting } from "../utils";
import { DEFAULTS } from "../config";

export type Settings = {
  storeForever: boolean;
  defaultDays: number;
  /** Days an expired entry is kept before the cron purges it. */
  retentionDays: number;
};

export const SETTING_KEYS = {
  storeForever: "store_forever",
  defaultDays: "default_expiration_days",
  retentionDays: "retention_days",
} as const;

export async function getSettings(env: Env): Promise<Settings> {
  const res = await env.DB.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const values = new Map((res.results ?? []).map((row) => [row.key, row.value]));

  const defaultDays = Number.parseInt(values.get(SETTING_KEYS.defaultDays) ?? "", 10);
  const retentionDays = Number.parseInt(values.get(SETTING_KEYS.retentionDays) ?? "", 10);

  return {
    storeForever: boolFromSetting(values.get(SETTING_KEYS.storeForever) ?? null),
    defaultDays: Number.isFinite(defaultDays) && defaultDays > 0 ? defaultDays : DEFAULTS.defaultExpirationDays,
    retentionDays: Number.isFinite(retentionDays) && retentionDays > 0 ? retentionDays : DEFAULTS.expiredRetentionDays,
  };
}

export async function updateSettings(
  env: Env,
  data: { storeForever?: boolean; defaultDays?: number; retentionDays?: number },
): Promise<void> {
  const stmts = [];
  if (data.storeForever !== undefined) {
    stmts.push(
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
        .bind(SETTING_KEYS.storeForever, data.storeForever ? "1" : "0"),
    );
  }
  if (data.defaultDays !== undefined) {
    stmts.push(
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
        .bind(SETTING_KEYS.defaultDays, String(data.defaultDays)),
    );
  }
  if (data.retentionDays !== undefined) {
    stmts.push(
      env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
        .bind(SETTING_KEYS.retentionDays, String(data.retentionDays)),
    );
  }
  if (stmts.length > 0) {
    await env.DB.batch(stmts);
  }
}
