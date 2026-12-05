/** One async interface over SQLite (local dev) and Postgres (production). */
export type SqlValue = string | number | null;

export interface DbAdapter {
  exec(sql: string): Promise<void>;
  get<T>(sql: string, params?: SqlValue[]): Promise<T | undefined>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
}

/** Convert `?` placeholders to Postgres `$1, $2, …`. */
export function toPositionalSql(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}
