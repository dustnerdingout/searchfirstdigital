"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { deleteProject, getOwnedProject, updateProject } from "@/lib/data/projects";
import { domainExists } from "@/lib/util/domain-check";
import { createAudit, runAudit } from "@/lib/data/audits";
import { setFixStatus, type FixStatus } from "@/lib/data/fixes";
import { MAX_QUESTIONS, createMentionRun, deleteMentionRun, listKeys, runMentions } from "@/lib/data/mentions";
import { authorizeAudit, authorizeIntentMap, recordAuditCharge, recordIntentMapCharge } from "@/lib/billing/credits";
import {
  deleteGoogleConnection,
  deleteImport,
  deleteIntentMap,
  deleteSchemaDoc,
  getGoogleConnection,
  queryRows,
  saveImport,
  saveIntentMap,
  saveSchemaDoc,
  setGoogleProperties,
} from "@/lib/data/insights";
import { buildIntentMap } from "@/lib/intent/map";
import { IMPORT_KINDS, parseImport, type ImportKind } from "@/lib/queries/csv";
import { accessTokenFor } from "@/lib/google/oauth";
import { fetchGa4Rows, fetchGscRows } from "@/lib/google/data";
import { validateJsonLdText } from "@/lib/schema/validate";
import { bareHost, toStartUrl } from "@/lib/util/url";

export type ActionState = { error?: string; ok?: string };

/** Every action re-checks the session and project ownership. */
async function owned(projectId: string) {
  const user = await requireUser();
  return { user, project: await getOwnedProject(user.id, projectId) };
}

const message = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

// ── Pillar 2: audit ────────────────────────────────────────────────────────
export async function startAuditAction(projectId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { user, project } = await owned(projectId);
  const decision = await authorizeAudit(user.id, Number(form.get("maxPages")) || 50);
  if (!decision.ok) return { error: decision.error };
  let auditId: string;
  try {
    const startUrl = toStartUrl(String(form.get("startUrl") || project.domain));
    auditId = await createAudit(project.id, startUrl, decision.maxPages);
    await recordAuditCharge(user.id, auditId, decision.charge);
  } catch (error) {
    return { error: message(error, "Could not start the audit. Try again.") };
  }
  after(() => runAudit(auditId));
  redirect(`/app/${project.id}/audit/${auditId}`);
}

// ── Pillar 1: intent ───────────────────────────────────────────────────────
const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);

export async function buildIntentMapAction(projectId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { user, project } = await owned(projectId);
  const seed = String(form.get("seed") ?? "").trim();
  if (seed.length < 2) return { error: "Enter the main service or topic, e.g. “water heater repair”." };
  const decision = await authorizeIntentMap(user.id);
  if (!decision.ok) return { error: decision.error };

  // Search Console demand, merged by query, keeps the map grounded in what the site already earns.
  const gsc = new Map<string, { query: string; impressions: number; clicks: number; position: number | null }>();
  for (const r of await queryRows(project.id, "gsc")) {
    const cur = gsc.get(r.query) ?? { query: r.query, impressions: 0, clicks: 0, position: r.position };
    gsc.set(r.query, { ...cur, impressions: cur.impressions + r.impressions, clicks: cur.clicks + r.clicks });
  }

  let id: string;
  try {
    const map = await buildIntentMap({
      seed,
      location: String(form.get("location") ?? "").trim() || undefined,
      brandTerms: lines(form.get("brand")),
      manualKeywords: lines(form.get("keywords")),
      searchConsoleRows: [...gsc.values()],
      deep: form.get("deep") === "on",
    });
    id = await saveIntentMap(project.id, map);
    await recordIntentMapCharge(user.id, id, decision.charge);
  } catch (error) {
    return { error: message(error, "Could not build the map. Try again.") };
  }
  redirect(`/app/${project.id}/intent/${id}`);
}

export async function deleteIntentMapAction(projectId: string, mapId: string) {
  const { project } = await owned(projectId);
  await deleteIntentMap(project.id, mapId);
  redirect(`/app/${project.id}/intent`);
}

// ── Pillar 3: imports ──────────────────────────────────────────────────────
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export async function importCsvAction(projectId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { project } = await owned(projectId);
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file to upload." };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "That file is over 15 MB. Export a shorter date range." };
  const kindValue = String(form.get("kind") ?? "auto");
  const forced = kindValue in IMPORT_KINDS ? (kindValue as ImportKind) : undefined;
  try {
    const parsed = parseImport(await file.text(), forced);
    const count = parsed.queryRows.length + parsed.landingRows.length;
    if (count === 0) return { error: "No usable rows found. Check that the file has a header row." };
    await saveImport(project.id, parsed, file.name);
    revalidatePath(`/app/${project.id}`, "layout");
    return { ok: `Imported ${count.toLocaleString("en-US")} rows as ${IMPORT_KINDS[parsed.kind].label}.` };
  } catch (error) {
    return { error: message(error, "Could not read that file.") };
  }
}

export async function deleteImportAction(projectId: string, importId: string) {
  const { project } = await owned(projectId);
  await deleteImport(project.id, importId);
  revalidatePath(`/app/${project.id}`, "layout");
}

// ── Pillar 2: schema ───────────────────────────────────────────────────────
export async function saveSchemaAction(projectId: string, input: { type: string; name: string; json: string }): Promise<ActionState> {
  const { project } = await owned(projectId);
  const { parsed } = validateJsonLdText(input.json);
  if (!parsed) return { error: "The JSON-LD is not valid JSON." };
  await saveSchemaDoc(project.id, input.type.slice(0, 60), (input.name || input.type).slice(0, 120), input.json.slice(0, 100_000));
  revalidatePath(`/app/${project.id}/schema`);
  return { ok: "Saved." };
}

export async function deleteSchemaAction(projectId: string, id: string) {
  const { project } = await owned(projectId);
  await deleteSchemaDoc(project.id, id);
  revalidatePath(`/app/${project.id}/schema`);
}

// ── Google ─────────────────────────────────────────────────────────────────
export async function setGooglePropertiesAction(projectId: string, form: FormData) {
  const { project } = await owned(projectId);
  const gsc = String(form.get("gsc") ?? "") || null;
  const ga4 = String(form.get("ga4") ?? "") || null;
  await setGoogleProperties(project.id, gsc, ga4);
  revalidatePath(`/app/${project.id}/settings`);
}

export async function syncGoogleAction(projectId: string): Promise<ActionState> {
  const { project } = await owned(projectId);
  const conn = await getGoogleConnection(project.id);
  if (!conn) return { error: "Connect Google first." };
  if (!conn.gsc_property && !conn.ga4_property) return { error: "Pick a Search Console site or GA4 property first." };
  try {
    const token = await accessTokenFor(conn.refresh_token);
    const done: string[] = [];
    if (conn.gsc_property) {
      const gsc = await fetchGscRows(token, conn.gsc_property);
      await saveImport(project.id, gsc, `Search Console API (${conn.gsc_property})`);
      done.push(`${gsc.queryRows.length.toLocaleString("en-US")} Search Console rows`);
    }
    if (conn.ga4_property) {
      const ga4 = await fetchGa4Rows(token, conn.ga4_property);
      await saveImport(project.id, ga4, `GA4 API (${conn.ga4_property})`);
      done.push(`${ga4.landingRows.length.toLocaleString("en-US")} GA4 landing page rows`);
    }
    revalidatePath(`/app/${project.id}`, "layout");
    return { ok: `Pulled ${done.join(" and ")} (last 90 days).` };
  } catch (error) {
    return { error: message(error, "Google sync failed.") };
  }
}

export async function disconnectGoogleAction(projectId: string) {
  const { project } = await owned(projectId);
  await deleteGoogleConnection(project.id);
  revalidatePath(`/app/${project.id}/settings`);
}

export async function updateSiteAction(projectId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { user, project } = await owned(projectId);
  const raw = String(form.get("domain") ?? "").trim();
  if (!raw) return { error: "Enter the site's domain." };
  let host: string;
  try {
    host = bareHost(toStartUrl(raw));
  } catch {
    return { error: "That doesn't look like a website address." };
  }
  if (host !== project.domain && !(await domainExists(host))) {
    return { error: `We couldn't find ${host}. Check the spelling and make sure the site is live.` };
  }
  const updated = await updateProject(user.id, project.id, { name: String(form.get("name") ?? ""), domain: host });
  revalidatePath(`/app/${project.id}`, "layout");
  revalidatePath("/app");
  return { ok: host === project.domain ? "Saved." : `Saved. This site now uses ${updated.domain}.` };
}

export async function deleteProjectAction(projectId: string, form: FormData) {
  const { user, project } = await owned(projectId);
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== project.domain.toLowerCase()) {
    redirect(`/app/${project.id}/settings?error=confirm`);
  }
  await deleteProject(user.id, project.id);
  redirect("/app");
}

// ── Fix tracker ────────────────────────────────────────────────────────────
export async function setFixStatusAction(projectId: string, rule: string, status: string) {
  const { project } = await owned(projectId);
  await setFixStatus(project.id, rule, status as FixStatus);
  revalidatePath(`/app/${project.id}/fixes`);
}

// ── AI mentions ────────────────────────────────────────────────────────────
export async function startMentionRunAction(projectId: string, _prev: ActionState, form: FormData): Promise<ActionState> {
  const { user, project } = await owned(projectId);
  const brand = lines(form.get("brand")).slice(0, 5);
  const questions = String(form.get("questions") ?? "")
    .split("\n")
    .map((q) => q.trim())
    .filter((q) => q.length > 3);
  if (brand.length === 0) return { error: "Add your business name so we can spot it in answers." };
  if (questions.length === 0) return { error: "Add at least one question, one per line." };
  if (questions.length > MAX_QUESTIONS) return { error: `Up to ${MAX_QUESTIONS} questions per check.` };
  if ((await listKeys(user.id)).length === 0) return { error: "Add an AI API key in your account first." };
  const runId = await createMentionRun(project.id, brand, questions);
  after(() => runMentions(runId, user.id, project.domain));
  redirect(`/app/${project.id}/ai-mentions/${runId}`);
}

export async function deleteMentionRunAction(projectId: string, runId: string) {
  const { project } = await owned(projectId);
  await deleteMentionRun(project.id, runId);
  redirect(`/app/${project.id}/ai-mentions`);
}
