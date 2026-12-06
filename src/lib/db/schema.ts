/**
 * Portable schema: TEXT ids, TEXT ISO timestamps, REAL/INTEGER numbers.
 * Runs on both SQLite and Postgres. Append new statements; each must be idempotent.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    lead_key TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS projects_user_idx ON projects(user_id)`,
  `CREATE TABLE IF NOT EXISTS audits (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    start_url TEXT NOT NULL,
    max_pages INTEGER NOT NULL,
    pages_crawled INTEGER NOT NULL DEFAULT 0,
    result_json TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    finished_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS audits_project_idx ON audits(project_id)`,
  `CREATE TABLE IF NOT EXISTS intent_maps (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    seed TEXT NOT NULL,
    location TEXT,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS intent_maps_project_idx ON intent_maps(project_id)`,
  `CREATE TABLE IF NOT EXISTS imports (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    filename TEXT,
    row_count INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS query_rows (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    import_id TEXT NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    query TEXT NOT NULL,
    page TEXT,
    clicks REAL NOT NULL DEFAULT 0,
    impressions REAL NOT NULL DEFAULT 0,
    position REAL,
    cost REAL NOT NULL DEFAULT 0,
    conversions REAL NOT NULL DEFAULT 0,
    revenue REAL NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS query_rows_project_idx ON query_rows(project_id, source)`,
  `CREATE TABLE IF NOT EXISTS landing_rows (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    import_id TEXT NOT NULL REFERENCES imports(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    page TEXT NOT NULL,
    channel TEXT,
    sessions REAL NOT NULL DEFAULT 0,
    conversions REAL NOT NULL DEFAULT 0,
    revenue REAL NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS landing_rows_project_idx ON landing_rows(project_id)`,
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    landing_page TEXT,
    referrer TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_term TEXT,
    channel TEXT NOT NULL,
    ai_engine TEXT,
    value REAL NOT NULL DEFAULT 0,
    label TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS leads_project_idx ON leads(project_id)`,
  `CREATE TABLE IF NOT EXISTS google_connections (
    project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
    refresh_token TEXT NOT NULL,
    gsc_property TEXT,
    ga4_property TEXT,
    connected_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS schema_docs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS password_resets_user_idx ON password_resets(user_id)`,
  `CREATE TABLE IF NOT EXISTS credit_ledger (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL,
    ref TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS credit_ledger_user_idx ON credit_ledger(user_id, kind)`,
  `CREATE INDEX IF NOT EXISTS credit_ledger_ref_idx ON credit_ledger(ref)`,
  `CREATE TABLE IF NOT EXISTS user_plans (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    ref TEXT,
    granted_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fixes (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    rule TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    severity TEXT NOT NULL,
    status TEXT NOT NULL,
    pages_first INTEGER NOT NULL,
    pages_last INTEGER NOT NULL,
    site_wide INTEGER NOT NULL DEFAULT 0,
    first_audit_id TEXT,
    last_audit_id TEXT,
    note TEXT,
    updated_at TEXT NOT NULL,
    verified_at TEXT,
    PRIMARY KEY (project_id, rule)
  )`,
  `CREATE TABLE IF NOT EXISTS branding (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    company TEXT,
    website TEXT,
    email TEXT,
    phone TEXT,
    color TEXT,
    logo_data TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS mention_runs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    brand TEXT NOT NULL,
    prompts_json TEXT NOT NULL,
    result_json TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    finished_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS mention_runs_project_idx ON mention_runs(project_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS ai_keys (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    key_enc TEXT NOT NULL,
    hint TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, provider)
  )`,
];
