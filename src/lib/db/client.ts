import type { DbAdapter, SqlValue } from "./adapter";
import { SCHEMA_STATEMENTS } from "./schema";

declare global {
  var __sfdDb: Promise<DbAdapter> | undefined;
}

async function connect(): Promise<DbAdapter> {
  const url = process.env.DATABASE_URL;
  const db = url
    ? (await import("./postgres")).createPostgresAdapter(url)
    : await (await import("./sqlite")).createSqliteAdapter();
  for (const statement of SCHEMA_STATEMENTS) await db.exec(statement);
  return db;
}

export function getDb(): Promise<DbAdapter> {
  global.__sfdDb ??= connect();
  return global.__sfdDb;
}

/** Test hook: point the app at a fresh adapter (e.g. in-memory SQLite). */
export async function useDbForTests(db: DbAdapter): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) await db.exec(statement);
  global.__sfdDb = Promise.resolve(db);
}

export async function dbGet<T>(sql: string, params?: SqlValue[]) {
  return (await getDb()).get<T>(sql, params);
}
export async function dbAll<T>(sql: string, params?: SqlValue[]) {
  return (await getDb()).all<T>(sql, params);
}
export async function dbRun(sql: string, params?: SqlValue[]) {
  return (await getDb()).run(sql, params);
}

export function newId(): string {
  return crypto.randomUUID();
}
export function nowIso(): string {
  return new Date().toISOString();
}
