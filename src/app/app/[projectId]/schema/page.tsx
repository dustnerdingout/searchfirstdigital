import type { Metadata } from "next";
import { listSchemaDocs } from "@/lib/data/insights";
import { latestAudit } from "@/lib/data/audits";
import { Badge, PageHeader, fmt } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteSchemaAction } from "../actions";
import { loadProject } from "../data";
import { SchemaBuilder } from "./SchemaBuilder";

export const metadata: Metadata = { title: "Schema" };

export default async function SchemaPage({ params }: PageProps<"/app/[projectId]/schema">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  const [docs, audit] = await Promise.all([listSchemaDocs(project.id), latestAudit(project.id)]);
  const found = audit?.result.schemaSummary.typesFound ?? [];

  return (
    <>
      <PageHeader eyebrow="Pillar 2 · Structured data and entity clarity" title="Schema builder">
        JSON-LD tells Google and AI engines exactly who you are, what you sell and where. Fill in the facts once, paste the output
        into your site, and the entity stays consistent everywhere.
      </PageHeader>

      {audit && (
        <div className="card mb-8 flex flex-wrap items-center gap-2 p-4 text-sm">
          <span className="font-semibold">Found on your site:</span>
          {found.length ? found.map((t) => <Badge key={t} tone="good">{t}</Badge>) : <span className="text-bad">no structured data</span>}
          {!found.includes("Organization") && !found.some((t) => t.includes("Business")) && <Badge tone="bad">Missing Organization</Badge>}
        </div>
      )}

      <SchemaBuilder projectId={project.id} defaults={{ name: project.name === project.domain ? "" : project.name, url: `https://${project.domain}/` }} />

      {docs.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-semibold">Saved schema</h2>
          <div className="space-y-3">
            {docs.map((d) => (
              <details key={d.id} className="card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
                  <span><Badge tone="ink">{d.type}</Badge> <span className="ml-2 font-semibold">{d.name}</span></span>
                  <span className="text-sm text-muted">{fmt.date(d.created_at)}</span>
                </summary>
                <div className="border-t border-line p-4">
                  <pre className="max-h-72 overflow-auto rounded-lg bg-cream p-3 font-mono text-xs">{d.json}</pre>
                  <form action={deleteSchemaAction.bind(null, project.id, d.id)} className="mt-3">
                    <SubmitButton className="btn-ghost" pending="Deleting…">Delete</SubmitButton>
                  </form>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
