import type { Metadata } from "next";
import Link from "next/link";
import { latestAudit } from "@/lib/data/audits";
import { STATUS_LABEL, fixProgress, listFixes, syncFixes, type Fix, type FixStatus } from "@/lib/data/fixes";
import { Badge, Empty, PageHeader } from "@/components/ui";
import { loadProject } from "../data";
import { StatusSelect } from "./StatusSelect";

export const metadata: Metadata = { title: "Fixes" };

const SEVERITY_ORDER = { critical: 0, warning: 1, notice: 2 } as const;
const SEVERITY_TONE = { critical: "bad", warning: "warn", notice: "plain" } as const;
const GROUPS: { status: FixStatus; hint: string }[] = [
  { status: "ready", hint: "Run a new audit to confirm these." },
  { status: "working", hint: "In progress." },
  { status: "open", hint: "Not started yet." },
  { status: "fixed", hint: "Confirmed gone by an audit." },
  { status: "ignored", hint: "Left out of your progress." },
];

export default async function FixesPage({ params }: PageProps<"/app/[projectId]/fixes">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  let fixes = await listFixes(project.id);
  if (fixes.length === 0) {
    // Sites audited before the tracker existed: start from the latest audit.
    const latest = await latestAudit(project.id);
    if (latest) {
      await syncFixes(project.id, latest.id, latest.result.issues, latest.finished_at ?? latest.created_at);
      fixes = await listFixes(project.id);
    }
  }
  const p = fixProgress(fixes);

  return (
    <>
      <PageHeader
        eyebrow="Fix tracker"
        title="Fixes"
        actions={<Link href={`/app/${project.id}/audit`} className="btn-primary px-5 py-2.5">Run an audit to check</Link>}
      >
        Every issue from your audits becomes a task. Mark what you&apos;re working on. When a new audit no longer finds an issue, it
        moves to Fixed on its own.
      </PageHeader>

      {fixes.length === 0 ? (
        <Empty title="Nothing to track yet" action={<Link href={`/app/${project.id}/audit`} className="btn-primary">Run your first audit</Link>}>
          Run a site audit and its issues show up here as tasks.
        </Empty>
      ) : (
        <>
          <section className="card mb-8 p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-ink-soft">Progress</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">
                  {p.fixed} of {p.total} fixed
                </p>
              </div>
              {p.ready > 0 && (
                <p className="text-sm text-orange-deep">
                  {p.ready} ready to check. <Link href={`/app/${project.id}/audit`} className="font-medium underline underline-offset-2">Run an audit</Link>
                </p>
              )}
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#ececf0]" role="progressbar" aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-good transition-all" style={{ width: `${p.percent}%` }} />
            </div>
          </section>

          <div className="space-y-8">
            {GROUPS.map(({ status, hint }) => {
              const rows = fixes
                .filter((f) => f.status === status)
                .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.pages_last - a.pages_last);
              if (rows.length === 0) return null;
              return (
                <section key={status}>
                  <h2 className="flex items-baseline gap-2 text-lg font-semibold">
                    {STATUS_LABEL[status]} <span className="text-sm font-normal text-muted">{rows.length} · {hint}</span>
                  </h2>
                  <ul className="card mt-3 divide-y divide-line">
                    {rows.map((f) => (
                      <FixRow key={f.rule} fix={f} projectId={project.id} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function FixRow({ fix, projectId }: { fix: Fix; projectId: string }) {
  const pages = fix.site_wide ? "Site wide" : fix.status === "fixed" ? `Was on ${fix.pages_first} page${fix.pages_first === 1 ? "" : "s"}` : fix.pages_last !== fix.pages_first ? `${fix.pages_first} → ${fix.pages_last} pages` : `${fix.pages_last} page${fix.pages_last === 1 ? "" : "s"}`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={SEVERITY_TONE[fix.severity]}>{fix.severity}</Badge>
          <span className="text-xs text-muted">{fix.category === "ai" ? "AI readiness" : fix.category} · {pages}</span>
        </div>
        <p className="mt-1 font-medium text-ink">{fix.title}</p>
        {fix.note && <p className="mt-0.5 text-sm text-ink-soft">{fix.note}</p>}
      </div>
      <div className="flex items-center gap-3">
        {fix.last_audit_id && fix.status !== "fixed" && (
          <Link href={`/app/${projectId}/audit/${fix.last_audit_id}`} className="text-sm text-ink-soft hover:text-ink">How to fix</Link>
        )}
        {fix.status === "fixed" ? <Badge tone="good">Fixed</Badge> : <StatusSelect projectId={projectId} rule={fix.rule} status={fix.status} label={fix.title} />}
      </div>
    </li>
  );
}
