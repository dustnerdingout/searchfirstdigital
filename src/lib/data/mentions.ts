import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db/client";
import { decrypt, encrypt } from "@/lib/util/secret";
import { ENGINES, ask, type EngineId } from "@/lib/mentions/engines";
import { buildCell, summarize, type Cell, type MentionResult } from "@/lib/mentions/analyze";

export const MAX_QUESTIONS = 10;

// ── Customer API keys (encrypted at rest, never shown again) ───────────────

export async function listKeys(userId: string): Promise<{ provider: EngineId; hint: string; created_at: string }[]> {
  return dbAll("SELECT provider, hint, created_at FROM ai_keys WHERE user_id = ?", [userId]);
}

export async function saveKey(userId: string, provider: EngineId, key: string): Promise<void> {
  if (!ENGINES.some((e) => e.id === provider)) throw new Error("Unknown provider.");
  const clean = key.trim();
  if (clean.length < 20 || /\s/.test(clean)) throw new Error("That doesn't look like a full API key.");
  await dbRun("DELETE FROM ai_keys WHERE user_id = ? AND provider = ?", [userId, provider]);
  await dbRun("INSERT INTO ai_keys (user_id, provider, key_enc, hint, created_at) VALUES (?, ?, ?, ?, ?)", [
    userId,
    provider,
    encrypt(clean),
    clean.slice(-4),
    nowIso(),
  ]);
}

export async function deleteKey(userId: string, provider: EngineId): Promise<void> {
  await dbRun("DELETE FROM ai_keys WHERE user_id = ? AND provider = ?", [userId, provider]);
}

async function keysFor(userId: string): Promise<Map<EngineId, string>> {
  const rows = await dbAll<{ provider: EngineId; key_enc: string }>("SELECT provider, key_enc FROM ai_keys WHERE user_id = ?", [userId]);
  return new Map(rows.map((r) => [r.provider, decrypt(r.key_enc)]));
}

// ── Runs ───────────────────────────────────────────────────────────────────

export type MentionRun = {
  id: string;
  project_id: string;
  status: "queued" | "running" | "done" | "failed";
  brand: string;
  prompts_json: string;
  result_json: string | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
};

export async function createMentionRun(projectId: string, brand: string[], questions: string[]): Promise<string> {
  const id = newId();
  await dbRun("INSERT INTO mention_runs (id, project_id, status, brand, prompts_json, created_at) VALUES (?, ?, 'queued', ?, ?, ?)", [
    id,
    projectId,
    JSON.stringify(brand),
    JSON.stringify(questions),
    nowIso(),
  ]);
  return id;
}

type Asker = typeof ask;

/** Runs every question on every engine the owner has a key for. Safe to call in the background. */
export async function runMentions(runId: string, userId: string, domain: string, asker: Asker = ask): Promise<void> {
  const run = await dbGet<MentionRun>("SELECT * FROM mention_runs WHERE id = ?", [runId]);
  if (!run) return;
  await dbRun("UPDATE mention_runs SET status = 'running' WHERE id = ?", [runId]);
  try {
    const keys = await keysFor(userId);
    const engines = ENGINES.map((e) => e.id).filter((id) => keys.has(id));
    if (engines.length === 0) throw new Error("Add at least one AI API key in your account settings.");
    const brand = JSON.parse(run.brand) as string[];
    const questions = JSON.parse(run.prompts_json) as string[];
    // Engines run side by side; each engine's questions go one at a time to stay under rate limits.
    const cells = (
      await Promise.all(
        engines.map(async (engine) => {
          const out: Cell[] = [];
          for (const question of questions) {
            try {
              out.push(buildCell(engine, question, await asker(engine, keys.get(engine)!, question), brand, domain));
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error);
              out.push({ engine, question, mentioned: false, cited: false, text: "", sources: [], error: message });
              if (/rejected|out of credit/i.test(message)) {
                // No point asking the rest with a dead key.
                for (const q of questions.slice(out.length)) out.push({ engine, question: q, mentioned: false, cited: false, text: "", sources: [], error: message });
                break;
              }
            }
          }
          return out;
        }),
      )
    ).flat();
    if (cells.every((c) => c.error)) throw new Error(cells[0]?.error ?? "No engine answered.");
    const result = summarize(brand, domain, engines, questions, cells);
    await dbRun("UPDATE mention_runs SET status = 'done', result_json = ?, finished_at = ? WHERE id = ?", [JSON.stringify(result), nowIso(), runId]);
  } catch (error) {
    await dbRun("UPDATE mention_runs SET status = 'failed', error = ?, finished_at = ? WHERE id = ?", [
      error instanceof Error ? error.message : String(error),
      nowIso(),
      runId,
    ]);
  }
}

export async function listMentionRuns(projectId: string) {
  const cutoff = new Date(Date.now() - 15 * 60_000).toISOString();
  await dbRun(
    "UPDATE mention_runs SET status = 'failed', error = 'Stopped before finishing. Run it again.' WHERE project_id = ? AND status IN ('queued', 'running') AND created_at < ?",
    [projectId, cutoff],
  );
  const rows = await dbAll<MentionRun>("SELECT * FROM mention_runs WHERE project_id = ? ORDER BY created_at DESC LIMIT 20", [projectId]);
  return rows.map(parseRun);
}

export async function getMentionRun(projectId: string, runId: string) {
  const row = await dbGet<MentionRun>("SELECT * FROM mention_runs WHERE id = ? AND project_id = ?", [runId, projectId]);
  return row ? parseRun(row) : null;
}

function parseRun(row: MentionRun) {
  return {
    ...row,
    brandList: JSON.parse(row.brand) as string[],
    questions: JSON.parse(row.prompts_json) as string[],
    result: row.result_json ? (JSON.parse(row.result_json) as MentionResult) : null,
  };
}

export async function deleteMentionRun(projectId: string, runId: string) {
  await dbRun("DELETE FROM mention_runs WHERE id = ? AND project_id = ?", [runId, projectId]);
}
