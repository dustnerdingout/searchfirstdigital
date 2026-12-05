import type { SqlValue } from "@/lib/db/adapter";
import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db/client";
import type { IntentMap } from "@/lib/intent/map";
import type { ImportKind, LandingRowInput, ParsedImport, QueryRowInput } from "@/lib/queries/csv";
import type { Channel } from "@/lib/attribution/channel";

// ── Intent maps ────────────────────────────────────────────────────────────
export async function saveIntentMap(projectId: string, map: IntentMap): Promise<string> {
  const id = newId();
  await dbRun("INSERT INTO intent_maps (id, project_id, seed, location, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    id,
    projectId,
    map.seed,
    map.location,
    JSON.stringify(map),
    nowIso(),
  ]);
  return id;
}

export async function listIntentMaps(projectId: string) {
  return dbAll<{ id: string; seed: string; location: string | null; created_at: string }>(
    "SELECT id, seed, location, created_at FROM intent_maps WHERE project_id = ? ORDER BY created_at DESC LIMIT 30",
    [projectId],
  );
}

export async function getIntentMap(projectId: string, id: string): Promise<IntentMap | null> {
  const row = await dbGet<{ result_json: string }>("SELECT result_json FROM intent_maps WHERE id = ? AND project_id = ?", [id, projectId]);
  return row ? (JSON.parse(row.result_json) as IntentMap) : null;
}

export async function deleteIntentMap(projectId: string, id: string) {
  await dbRun("DELETE FROM intent_maps WHERE id = ? AND project_id = ?", [id, projectId]);
}

/** Multi-row INSERT in chunks (works on SQLite and Postgres). */
async function insertMany(target: string, width: number, rows: SqlValue[][]) {
  const chunk = Math.floor(900 / width);
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const placeholders = slice.map(() => `(${Array(width).fill("?").join(", ")})`).join(", ");
    await dbRun(`INSERT INTO ${target} VALUES ${placeholders}`, slice.flat());
  }
}

// ── Imports ────────────────────────────────────────────────────────────────
/**
 * Store an import. A new import of the same kind replaces the previous one, so the
 * dashboard always reflects the latest export rather than double counting.
 */
export async function saveImport(projectId: string, parsed: ParsedImport, filename: string | null, replace = true): Promise<string> {
  if (replace) await dbRun("DELETE FROM imports WHERE project_id = ? AND kind = ?", [projectId, parsed.kind]);
  const importId = newId();
  const count = parsed.kind === "ga4" ? parsed.landingRows.length : parsed.queryRows.length;
  await dbRun("INSERT INTO imports (id, project_id, kind, filename, row_count, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    importId,
    projectId,
    parsed.kind,
    filename,
    count,
    nowIso(),
  ]);
  await insertMany(
    "query_rows (id, project_id, import_id, source, query, page, clicks, impressions, position, cost, conversions, revenue)",
    12,
    (parsed.queryRows as QueryRowInput[]).map((r) => [
      newId(), projectId, importId, r.source, r.query, r.page, r.clicks, r.impressions, r.position, r.cost, r.conversions, r.revenue,
    ]),
  );
  await insertMany(
    "landing_rows (id, project_id, import_id, source, page, channel, sessions, conversions, revenue)",
    9,
    (parsed.landingRows as LandingRowInput[]).map((r) => [
      newId(), projectId, importId, r.source, r.page, r.channel, r.sessions, r.conversions, r.revenue,
    ]),
  );
  return importId;
}

export async function listImports(projectId: string) {
  return dbAll<{ id: string; kind: ImportKind; filename: string | null; row_count: number; created_at: string }>(
    "SELECT * FROM imports WHERE project_id = ? ORDER BY created_at DESC",
    [projectId],
  );
}

export async function deleteImport(projectId: string, importId: string) {
  await dbRun("DELETE FROM imports WHERE id = ? AND project_id = ?", [importId, projectId]);
}

export async function queryRows(projectId: string, source?: ImportKind) {
  return source
    ? dbAll<QueryRowInput>("SELECT * FROM query_rows WHERE project_id = ? AND source = ?", [projectId, source])
    : dbAll<QueryRowInput>("SELECT * FROM query_rows WHERE project_id = ?", [projectId]);
}

export async function landingRows(projectId: string) {
  return dbAll<LandingRowInput>("SELECT * FROM landing_rows WHERE project_id = ?", [projectId]);
}

// ── Leads ──────────────────────────────────────────────────────────────────
export type LeadRow = {
  id: string;
  landing_page: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  channel: Channel;
  ai_engine: string | null;
  value: number;
  label: string | null;
  created_at: string;
};

export async function insertLead(projectId: string, lead: Omit<LeadRow, "id" | "created_at">) {
  await dbRun(
    "INSERT INTO leads (id, project_id, landing_page, referrer, utm_source, utm_medium, utm_campaign, utm_term, channel, ai_engine, value, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      newId(),
      projectId,
      lead.landing_page,
      lead.referrer,
      lead.utm_source,
      lead.utm_medium,
      lead.utm_campaign,
      lead.utm_term,
      lead.channel,
      lead.ai_engine,
      lead.value,
      lead.label,
      nowIso(),
    ],
  );
}

export async function listLeads(projectId: string, limit = 500) {
  return dbAll<LeadRow>("SELECT * FROM leads WHERE project_id = ? ORDER BY created_at DESC LIMIT ?", [projectId, limit]);
}

// ── Google connection ──────────────────────────────────────────────────────
export type GoogleConnection = {
  project_id: string;
  refresh_token: string;
  gsc_property: string | null;
  ga4_property: string | null;
  connected_at: string;
};

export async function getGoogleConnection(projectId: string) {
  return dbGet<GoogleConnection>("SELECT * FROM google_connections WHERE project_id = ?", [projectId]);
}

export async function saveGoogleConnection(projectId: string, encryptedRefreshToken: string) {
  await dbRun("DELETE FROM google_connections WHERE project_id = ?", [projectId]);
  await dbRun("INSERT INTO google_connections (project_id, refresh_token, connected_at) VALUES (?, ?, ?)", [
    projectId,
    encryptedRefreshToken,
    nowIso(),
  ]);
}

export async function setGoogleProperties(projectId: string, gsc: string | null, ga4: string | null) {
  await dbRun("UPDATE google_connections SET gsc_property = ?, ga4_property = ? WHERE project_id = ?", [gsc, ga4, projectId]);
}

export async function deleteGoogleConnection(projectId: string) {
  await dbRun("DELETE FROM google_connections WHERE project_id = ?", [projectId]);
}

// ── Saved schema ───────────────────────────────────────────────────────────
export async function saveSchemaDoc(projectId: string, type: string, name: string, json: string) {
  await dbRun("INSERT INTO schema_docs (id, project_id, type, name, json, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    newId(),
    projectId,
    type,
    name,
    json,
    nowIso(),
  ]);
}

export async function listSchemaDocs(projectId: string) {
  return dbAll<{ id: string; type: string; name: string; json: string; created_at: string }>(
    "SELECT * FROM schema_docs WHERE project_id = ? ORDER BY created_at DESC",
    [projectId],
  );
}

export async function deleteSchemaDoc(projectId: string, id: string) {
  await dbRun("DELETE FROM schema_docs WHERE id = ? AND project_id = ?", [id, projectId]);
}
