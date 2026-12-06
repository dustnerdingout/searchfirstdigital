import type { Metadata } from "next";
import Link from "next/link";
import { listIntentMaps, queryRows } from "@/lib/data/insights";
import { PageHeader, fmt } from "@/components/ui";
import { loadProject } from "../data";
import { IntentForm } from "./IntentForm";
import { UsageHint } from "@/components/UsageHint";

// Server actions on this page (crawls, Google pulls, imports) can run long.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Intent map" };

export default async function IntentIndex({ params }: PageProps<"/app/[projectId]/intent">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  const [maps, gsc] = await Promise.all([listIntentMaps(project.id), queryRows(project.id, "gsc")]);

  return (
    <>
      <PageHeader eyebrow="Pillar 1 · Intent driven architecture" title="Intent map">
        Start from how people actually search, not from a sitemap someone guessed. We expand your topic with live Google
        suggestions, sort every query by intent, group them into page sized clusters and lay out the URLs and navigation.
      </PageHeader>

      <IntentForm projectId={project.id} hasGsc={gsc.length > 0} hint={<UsageHint userId={project.user_id} kind="map" />} />

      {maps.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-display text-xl font-semibold">Saved maps</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {maps.map((m) => (
              <Link key={m.id} href={`/app/${project.id}/intent/${m.id}`} className="card p-4 hover:border-ink">
                <p className="font-display font-semibold">{m.seed}</p>
                <p className="text-sm text-muted">{m.location ?? "No location"} · {fmt.date(m.created_at)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
