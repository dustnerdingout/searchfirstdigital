import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listProjects } from "@/lib/data/projects";
import { latestAudit } from "@/lib/data/audits";
import { PageHeader, scoreColor, fmt } from "@/components/ui";
import { NewProjectForm } from "./NewProjectForm";

export const metadata: Metadata = { title: "Sites" };

export default async function ProjectsPage({ searchParams }: PageProps<"/app">) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  const projects = await listProjects(user.id);
  const scores = await Promise.all(projects.map((p) => latestAudit(p.id)));

  return (
    <>
      <PageHeader eyebrow={welcome ? "You're in" : "Workspace"} title="Your sites">
        Each site gets its own audit, intent map, query data and lead tracking.
      </PageHeader>

      <section className="card mb-8 p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Add a site</h2>
        <NewProjectForm />
      </section>

      {projects.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => {
            const score = scores[i]?.result.scores.overall ?? null;
            return (
              <Link key={p.id} href={`/app/${p.id}`} className="card group p-5 transition hover:border-ink">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold group-hover:text-orange-deep">{p.name}</p>
                    <p className="truncate text-sm text-muted">{p.domain}</p>
                  </div>
                  <span className={`font-display text-2xl font-semibold ${scoreColor(score)}`}>{score ?? "n/a"}</span>
                </div>
                <p className="mt-4 text-xs text-muted">
                  {scores[i] ? `Last audit ${fmt.date(scores[i]!.created_at)}` : "No audit yet"}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
