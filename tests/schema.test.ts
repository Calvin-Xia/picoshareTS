import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { SCHEMA_MIGRATIONS, SCHEMA_TABLES, SCHEMA_VERSION } from "../src/db/schema";

/**
 * `schema.sql` is what `wrangler d1 execute` (Docker entrypoint) applies, while the
 * worker self-migrates from src/db/schema.ts. The two must describe the same database,
 * otherwise a fresh container and a self-migrated deployment diverge.
 */
const schemaSql = readFileSync("schema.sql", "utf8");

function tableBlocks(sql: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const pattern = /CREATE TABLE IF NOT EXISTS\s+(\w+)\s*\(([\s\S]*?)\n\);/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sql)) !== null) {
    blocks.set(match[1], match[2]);
  }
  return blocks;
}

function columnsOf(block: string): string[] {
  return block
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("--"))
    .map((line) => line.split(/\s+/)[0])
    .filter((name) => name.length > 0);
}

const sqlTables = tableBlocks(schemaSql);

describe("schema.sql <-> ensureSchema parity", () => {
  it("declares every table the worker creates", () => {
    const missing = [];
    for (const statement of SCHEMA_TABLES) {
      const name = /CREATE TABLE IF NOT EXISTS\s+(\w+)/.exec(statement)?.[1];
      expect(name).toBeTruthy();
      if (name && !sqlTables.has(name)) missing.push(name);
    }
    expect(missing).toEqual([]);
  });

  it("declares every column the worker creates", () => {
    const drift: string[] = [];
    for (const statement of SCHEMA_TABLES) {
      const name = /CREATE TABLE IF NOT EXISTS\s+(\w+)/.exec(statement)?.[1];
      if (!name) continue;
      const sqlColumns = new Set(columnsOf(sqlTables.get(name) ?? ""));
      for (const column of columnsOf(statement.replace(/^[\s\S]*?\(/, "").replace(/\)$/, ""))) {
        if (!sqlColumns.has(column)) drift.push(`${name}.${column}`);
      }
    }
    expect(drift).toEqual([]);
  });

  it("covers every column added by a migration", () => {
    const drift: string[] = [];
    for (const migration of SCHEMA_MIGRATIONS) {
      for (const statement of migration.addColumns ?? []) {
        const match = /ALTER TABLE\s+(\w+)\s+ADD COLUMN\s+(\w+)/i.exec(statement);
        expect(match, `unparsable migration: ${statement}`).toBeTruthy();
        if (!match) continue;
        const [, table, column] = match;
        if (!columnsOf(sqlTables.get(table) ?? "").includes(column)) {
          drift.push(`${table}.${column}`);
        }
      }
    }
    expect(drift).toEqual([]);
  });

  it("covers every index created by a migration", () => {
    const missing: string[] = [];
    for (const migration of SCHEMA_MIGRATIONS) {
      for (const statement of migration.statements ?? []) {
        const name = /CREATE INDEX IF NOT EXISTS\s+(\w+)/.exec(statement)?.[1];
        if (name && !schemaSql.includes(name)) missing.push(name);
      }
    }
    expect(missing).toEqual([]);
  });

  it("records the same schema version", () => {
    const version = /INSERT INTO schema_version \(version\) VALUES \((\d+)\)/.exec(schemaSql)?.[1];
    expect(Number(version)).toBe(SCHEMA_VERSION);
  });

  it("applies migrations in ascending order", () => {
    const versions = SCHEMA_MIGRATIONS.map((migration) => migration.version);
    expect(versions).toEqual([...versions].sort((a, b) => a - b));
    expect(new Set(versions).size).toBe(versions.length);
    expect(versions[versions.length - 1]).toBe(SCHEMA_VERSION);
  });

  it("seeds the same settings defaults", () => {
    for (const key of ["store_forever", "default_expiration_days", "retention_days"]) {
      expect(schemaSql).toContain(`'${key}'`);
    }
  });
});
