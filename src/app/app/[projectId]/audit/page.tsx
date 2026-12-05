import type { Metadata } from "next";
import Link from "next/link";
import { expireStaleAudits, listAudits } from "@/lib/data/audits";
import { Badge, Empty, PageHeader, scoreColor, fmt } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { startAuditAction } from "../actions";
import { loadProject } from "../data";

// Server actions on this page (crawls, Google pulls, imports) can run long.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Site audit" };

export default async function AuditIndex({ params }: PageProps<"/app/[projectId]/audit">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  await expireStaleAudits(project.id);
  const audits = await listAudits(project.id);

  return (
    <>
      <PageHeader eyebrow="Pillar 2 · Dual engine visibility" title="Site audit">
        One crawl checks what Google needs (speed, rendering, links, robots, canonicals) and what AI engines need (crawler access,
        structured data, entity clarity, answerable content).
      </PageHeader>

      <form action={startAuditAction.bind(null, project.id)} className="card mb-8 grid gap-3 p-5 sm:grid-cols-[1fr_160px_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="startUrl">Start URL</label>
          <input className="input" id="startUrl" name="startUrl" defaultValue={`https://${project.domain}/`} />
        </div>
        <div>
          <label className="label" htmlFor="maxPages">Max pages</label>
          <select className="input" id="maxPages" name="maxPages" defaultValue="50">
            <option value="25">25</option>
            <option value="50">50</option>
            <option value="100">100</option>
            <option value="250">250</option>
          </select>
        </div>
        <SubmitButton pending="Starting…">Run audit</SubmitButton>
      </form>

      {audits.length === 0 ? (
        <Empty title="No audits yet">Run the first one above. A 50 page crawl usually takes under two minutes.</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Started</th><th>Status</th><th>Pages</th><th>Score</th><th /></tr>
            </thead>
            <tbody>
              {audits.map((a) => (
                <tr key={a.id}>
                  <td>{fmt.date(a.created_at)}</td>
                  <td>
                    <Badge tone={a.status === "done" ? "good" : a.status === "failed" ? "bad" : "orange"}>{a.status}</Badge>
                  </td>
                  <td>{a.pages_crawled}</td>
                  <td className={`font-display font-semibold ${scoreColor(a.overall)}`}>{a.overall ?? "n/a"}</td>
                  <td className="text-right">
                    <Link className="font-semibold text-orange-deep hover:underline" href={`/app/${project.id}/audit/${a.id}`}>Open</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
