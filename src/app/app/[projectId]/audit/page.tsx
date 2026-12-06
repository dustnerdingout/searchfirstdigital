import type { Metadata } from "next";
import Link from "next/link";
import { expireStaleAudits, listAudits } from "@/lib/data/audits";
import { Badge, Empty, PageHeader, scoreColor, fmt } from "@/components/ui";
import { UsageHint } from "@/components/UsageHint";
import { AuditForm } from "./AuditForm";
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

      <AuditForm projectId={project.id} domain={project.domain} hint={<UsageHint userId={project.user_id} kind="audit" />} />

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
