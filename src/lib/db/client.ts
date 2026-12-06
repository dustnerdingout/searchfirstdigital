import { createHash } from "node:crypto";
import type { DbAdapter, SqlValue } from "./adapter";
import { SCHEMA_STATEMENTS } from "./schema";

declare global {
  var __sfdDb: Promise<DbAdapter> | undefined;
}

async function connect(): Promise<DbAdapter> {
  const url = process.env.DATABASE_URL;
  // Vercel's file system is read only, so the local SQLite fallback can never work there.
  if (!url && process.env.VERCEL) throw new Error("DATABASE_URL is not set for this Vercel environment.");
  const db = url
    ? (await import("./postgres")).createPostgresAdapter(url)
    : await (await import("./sqlite")).createSqliteAdapter();
  await ensureSchema(db);
  return db;
}

const SCHEMA_HASH = createHash("sha256").update(SCHEMA_STATEMENTS.join("\n")).digest("hex").slice(0, 16);

/**
 * Setting up tables used to cost one database round trip per statement on every cold start.
 * Now a cold start does one quick check, and only runs the setup when the schema has changed.
 */
async function ensureSchema(db: DbAdapter): Promise<void> {
  try {
    const row = await db.get<{ hash: string }>("SELECT hash FROM schema_meta WHERE id = 1");
    if (row?.hash === SCHEMA_HASH) return;
  } catch {
    // First run: schema_meta doesn't exist yet.
  }
  // One round trip for the whole batch. Every statement is idempotent, so two instances racing is harmless.
  await db.exec(`${SCHEMA_STATEMENTS.join(";\n")};\nCREATE TABLE IF NOT EXISTS schema_meta (id INTEGER PRIMARY KEY, hash TEXT NOT NULL)`);
  await db.run("DELETE FROM schema_meta WHERE id = 1");
  await db.run("INSERT INTO schema_meta (id, hash) VALUES (1, ?)", [SCHEMA_HASH]);
}

export function getDb(): Promise<DbAdapter> {
  // Don't cache a failed connection, so a fixed setting or a brief outage recovers on the next request.
  global.__sfdDb ??= connect().catch((error) => {
    global.__sfdDb = undefined;
    throw error;
  });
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
