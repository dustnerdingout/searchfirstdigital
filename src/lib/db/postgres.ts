import { Pool } from "pg";
import { toPositionalSql, type DbAdapter, type SqlValue } from "./adapter";

export function createPostgresAdapter(connectionString: string): DbAdapter {
  const local = /localhost|127\.0\.0\.1/.test(connectionString);
  const pool = new Pool({
    connectionString,
    max: 5,
    ssl: local ? undefined : { rejectUnauthorized: false },
  });

  return {
    async exec(sql) {
      await pool.query(sql);
    },
    async get<T>(sql: string, params: SqlValue[] = []) {
      const result = await pool.query(toPositionalSql(sql), params);
      return result.rows[0] as T | undefined;
    },
    async all<T>(sql: string, params: SqlValue[] = []) {
      const result = await pool.query(toPositionalSql(sql), params);
      return result.rows as T[];
    },
    async run(sql, params = []) {
      await pool.query(toPositionalSql(sql), params);
    },
  };
}
