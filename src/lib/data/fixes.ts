import { dbAll, dbGet, dbRun, nowIso } from "@/lib/db/client";
import type { Category, Issue, Severity } from "@/lib/audit/types";

/**
 * Fix tracker. Each audit issue (by rule) becomes a task per site.
 * People move tasks between open, working and ready. Only an audit can mark one fixed:
 * when a later audit no longer finds the issue, it's verified. If a "ready" issue is still
 * there, it goes back to open with a note.
 */
export const FIX_STATUSES = ["open", "working", "ready", "fixed", "ignored"] as const;
export type FixStatus = (typeof FIX_STATUSES)[number];
export const SETTABLE: FixStatus[] = ["open", "working", "ready", "ignored"];
export const STATUS_LABEL: Record<FixStatus, string> = {
  open: "To do",
  working: "Working on it",
  ready: "Ready to check",
  fixed: "Fixed",
  ignored: "Won't fix",
};

export type Fix = {
  project_id: string;
  rule: string;
  title: string;
  category: Category;
  severity: Severity;
  status: FixStatus;
  pages_first: number;
  pages_last: number;
  site_wide: number;
  first_audit_id: string | null;
  last_audit_id: string | null;
  note: string | null;
  updated_at: string;
  verified_at: string | null;
};

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Folds a finished audit into the tracker. Safe to run twice for the same audit. */
export async function syncFixes(projectId: string, auditId: string, issues: Issue[], at = nowIso()): Promise<void> {
  const existing = new Map((await listFixes(projectId)).map((f) => [f.rule, f]));
  const seen = new Set<string>();
  for (const issue of issues) {
    seen.add(issue.rule);
    const pages = issue.pages.length;
    const prev = existing.get(issue.rule);
    if (!prev) {
      await dbRun(
        `INSERT INTO fixes (project_id, rule, title, category, severity, status, pages_first, pages_last, site_wide, first_audit_id, last_audit_id, note, updated_at)
         VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, NULL, ?)`,
        [projectId, issue.rule, issue.title, issue.category, issue.severity, pages, pages, issue.siteWide ? 1 : 0, auditId, auditId, at],
      );
      continue;
    }
    if (prev.last_audit_id === auditId) continue;
    let { status, note } = prev;
    if (prev.status === "fixed") {
      status = "open";
      note = `Came back in the audit on ${shortDate(at)}.`;
    } else if (prev.status === "ready") {
      status = "open";
      note = `Still found in the audit on ${shortDate(at)}${pages < prev.pages_last ? `, on fewer pages (${prev.pages_last} to ${pages})` : ""}.`;
    }
    await dbRun(
      `UPDATE fixes SET title = ?, category = ?, severity = ?, status = ?, pages_last = ?, site_wide = ?, last_audit_id = ?, note = ?, updated_at = ?, verified_at = NULL
       WHERE project_id = ? AND rule = ?`,
      [issue.title, issue.category, issue.severity, status, pages, issue.siteWide ? 1 : 0, auditId, note, at, projectId, issue.rule],
    );
  }
  for (const prev of existing.values()) {
    if (seen.has(prev.rule) || prev.status === "fixed" || prev.status === "ignored" || prev.last_audit_id === auditId) continue;
    await dbRun(
      "UPDATE fixes SET status = 'fixed', pages_last = 0, last_audit_id = ?, note = ?, updated_at = ?, verified_at = ? WHERE project_id = ? AND rule = ?",
      [auditId, `Verified by the audit on ${shortDate(at)}.`, at, at, projectId, prev.rule],
    );
  }
}

export async function listFixes(projectId: string): Promise<Fix[]> {
  const rows = await dbAll<Fix>("SELECT * FROM fixes WHERE project_id = ?", [projectId]);
  return rows.map((r) => ({ ...r, pages_first: Number(r.pages_first), pages_last: Number(r.pages_last), site_wide: Number(r.site_wide) }));
}

export async function setFixStatus(projectId: string, rule: string, status: FixStatus): Promise<void> {
  if (!SETTABLE.includes(status)) throw new Error("Only an audit can mark an issue fixed.");
  const row = await dbGet<{ status: FixStatus }>("SELECT status FROM fixes WHERE project_id = ? AND rule = ?", [projectId, rule]);
  if (!row) throw new Error("That issue isn't tracked for this site.");
  if (row.status === "fixed") throw new Error("This one is already verified as fixed.");
  await dbRun("UPDATE fixes SET status = ?, note = NULL, updated_at = ? WHERE project_id = ? AND rule = ?", [status, nowIso(), projectId, rule]);
}

export function fixProgress(fixes: Fix[]) {
  const counted = fixes.filter((f) => f.status !== "ignored");
  const fixed = counted.filter((f) => f.status === "fixed").length;
  return {
    fixed,
    total: counted.length,
    ready: fixes.filter((f) => f.status === "ready").length,
    percent: counted.length ? Math.round((fixed / counted.length) * 100) : 0,
  };
}
