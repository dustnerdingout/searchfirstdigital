import { syncFixes } from "@/lib/data/fixes";
import { refundFailedAudit } from "@/lib/billing/credits";
import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db/client";
import { crawlSite } from "@/lib/audit/crawler";
import type { AuditResult } from "@/lib/audit/types";
import { friendlyReachError } from "@/lib/util/domain-check";
import { bareHost } from "@/lib/util/url";

export type AuditStatus = "queued" | "running" | "done" | "failed";
export type AuditRow = {
  id: string;
  project_id: string;
  status: AuditStatus;
  start_url: string;
  max_pages: number;
  pages_crawled: number;
  result_json: string | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
};
export type AuditSummary = Omit<AuditRow, "result_json"> & { overall: number | null };

export async function createAudit(projectId: string, startUrl: string, maxPages: number): Promise<string> {
  const id = newId();
  await dbRun(
    "INSERT INTO audits (id, project_id, status, start_url, max_pages, pages_crawled, created_at) VALUES (?, ?, 'queued', ?, ?, 0, ?)",
    [id, projectId, startUrl, maxPages, nowIso()],
  );
  return id;
}

/** Runs the crawl and stores the result. Safe to call in the background. */
export async function runAudit(auditId: string): Promise<void> {
  const audit = await dbGet<AuditRow>("SELECT * FROM audits WHERE id = ?", [auditId]);
  if (!audit) return;
  await dbRun("UPDATE audits SET status = 'running' WHERE id = ?", [auditId]);
  let lastWrite = 0;
  try {
    const result = await crawlSite(audit.start_url, {
      maxPages: audit.max_pages,
      pageSpeedApiKey: process.env.PAGESPEED_API_KEY,
      onProgress: async (crawled) => {
        if (Date.now() - lastWrite > 1500) {
          lastWrite = Date.now();
          await dbRun("UPDATE audits SET pages_crawled = ? WHERE id = ?", [crawled, auditId]);
        }
      },
    });
    // If the start page itself could not be fetched, scoring it would be misleading.
    const start = result.pages[0];
    if (result.pages.every((p) => p.status === 0)) {
      const host = bareHost(audit.start_url);
      throw new Error(start?.error ? friendlyReachError(start.error, host) : `We couldn't load ${host}.`);
    }
    await dbRun(
      "UPDATE audits SET status = 'done', pages_crawled = ?, result_json = ?, finished_at = ? WHERE id = ?",
      [result.pages.length, JSON.stringify(result), nowIso(), auditId],
    );
    await syncFixes(audit.project_id, auditId, result.issues).catch((e) => console.error("[fixes] sync failed", auditId, e));
  } catch (error) {
    await dbRun("UPDATE audits SET status = 'failed', error = ?, finished_at = ? WHERE id = ?", [
      error instanceof Error ? error.message : String(error),
      nowIso(),
      auditId,
    ]);    // A failed audit shouldn't cost anything.
    await refundFailedAudit(auditId).catch((e) => console.error("[billing] refund failed", auditId, e));
  }
}

export async function listAudits(projectId: string): Promise<AuditSummary[]> {
  const rows = await dbAll<AuditRow>("SELECT * FROM audits WHERE project_id = ? ORDER BY created_at DESC LIMIT 20", [projectId]);
  return rows.map(({ result_json, ...rest }) => ({
    ...rest,
    overall: result_json ? (JSON.parse(result_json) as AuditResult).scores.overall : null,
  }));
}

export async function getAudit(projectId: string, auditId: string): Promise<(AuditRow & { result: AuditResult | null }) | null> {
  const row = await dbGet<AuditRow>("SELECT * FROM audits WHERE id = ? AND project_id = ?", [auditId, projectId]);
  if (!row) return null;
  return { ...row, result: row.result_json ? (JSON.parse(row.result_json) as AuditResult) : null };
}

export async function latestAudit(projectId: string) {
  const row = await dbGet<AuditRow>(
    "SELECT * FROM audits WHERE project_id = ? AND status = 'done' ORDER BY created_at DESC LIMIT 1",
    [projectId],
  );
  return row ? { ...row, result: JSON.parse(row.result_json!) as AuditResult } : null;
}

/** Mark audits stuck in running/queued for over 15 minutes as failed (e.g. the server restarted). */
export async function expireStaleAudits(projectId: string): Promise<void> {
  const cutoff = new Date(Date.now() - 15 * 60_000).toISOString();
  const stale = await dbAll<{ id: string }>(
    "SELECT id FROM audits WHERE project_id = ? AND status IN ('queued', 'running') AND created_at < ?",
    [projectId, cutoff],
  );
  if (stale.length === 0) return;
  await dbRun(
    "UPDATE audits SET status = 'failed', error = 'Audit stopped before finishing. Run it again.' WHERE project_id = ? AND status IN ('queued', 'running') AND created_at < ?",
    [projectId, cutoff],
  );
  for (const { id } of stale) await refundFailedAudit(id);
}
