import path from "node:path";
import fs from "node:fs";
import type { DbAdapter, SqlValue } from "./adapter";

export async function createSqliteAdapter(file?: string): Promise<DbAdapter> {
  const { default: Database } = await import("better-sqlite3");
  const target = file ?? process.env.SQLITE_PATH ?? path.join(process.cwd(), "data", "sfd.db");
  if (target !== ":memory:") fs.mkdirSync(path.dirname(target), { recursive: true });
  const db = new Database(target);
  if (target !== ":memory:") db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  return {
    async exec(sql) {
      db.exec(sql);
    },
    async get<T>(sql: string, params: SqlValue[] = []) {
      return db.prepare(sql).get(...params) as T | undefined;
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      return db.prepare(sql).all(...params) as T[];
    },
    async run(sql, params = []) {
      db.prepare(sql).run(...params);
    },
  };
}
