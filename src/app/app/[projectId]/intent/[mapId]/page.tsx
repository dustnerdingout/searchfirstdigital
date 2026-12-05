import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIntentMap } from "@/lib/data/insights";
import { PAGE_TYPE_INFO, type Intent } from "@/lib/intent/classify";
import { Badge, PageHeader, Stat, fmt } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteIntentMapAction } from "../../actions";
import { loadProject } from "../../data";

export const metadata: Metadata = { title: "Intent map" };

const INTENT_COLOR: Record<Intent, string> = {
  transactional: "#fb6942",
  commercial: "#f2b84b",
  local: "#1f8a5b",
  informational: "#4a7fa8",
  navigational: "#7c8487",
};

export default async function IntentMapPage({ params }: PageProps<"/app/[projectId]/intent/[mapId]">) {
  const { projectId, mapId } = await params;
  const project = await loadProject(projectId);
  const map = await getIntentMap(project.id, mapId);
  if (!map) notFound();

  const totalIntent = Object.values(map.intentMix).reduce((a, b) => a + b, 0) || 1;
  const priorityTone = { high: "orange", medium: "warn", low: "plain" } as const;

  return (
    <>
      <PageHeader
        eyebrow={`Intent map · ${fmt.date(map.generatedAt)}`}
        title={`${map.seed}${map.location ? ` in ${map.location}` : ""}`}
        actions={
          <form action={deleteIntentMapAction.bind(null, project.id, mapId)}>
            <SubmitButton className="btn-ghost" pending="Deleting…">Delete map</SubmitButton>
          </form>
        }
      >
        {fmt.int(map.keywordCount)} searches grouped into {map.clusters.length} pages under a {map.hub.url} hub.
      </PageHeader>

      <div className="mb-8 grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="card p-4">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Intent mix</p>
          <div className="flex h-3 overflow-hidden rounded-full">
            {(Object.keys(map.intentMix) as Intent[]).map((k) =>
              map.intentMix[k] ? <div key={k} style={{ width: `${(map.intentMix[k] / totalIntent) * 100}%`, background: INTENT_COLOR[k] }} title={`${k}: ${map.intentMix[k]}`} /> : null,
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {(Object.keys(map.intentMix) as Intent[]).map((k) => (
              <li key={k} className="flex items-center gap-1.5 capitalize">
                <span className="size-2.5 rounded-sm" style={{ background: INTENT_COLOR[k] }} /> {k} {map.intentMix[k]}
              </li>
            ))}
          </ul>
        </div>
        <Stat label="Autocomplete" value={map.sources.autocomplete} hint="Live Google suggestions" />
        <Stat label="Search Console" value={map.sources.searchConsole} hint="Queries you already show for" />
        <Stat label="Manual" value={map.sources.manual} hint="Your own keywords" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="card h-fit p-5 lg:sticky lg:top-6">
          <h2 className="mb-3 font-display font-bold">Navigation</h2>
          <p className="mb-2 font-mono text-xs text-muted">{map.hub.url}</p>
          <ul className="space-y-3 text-sm">
            {map.navigation.map((n) => (
              <li key={n.url}>
                <p className="font-semibold">{n.label} <span className="font-mono text-xs font-normal text-muted">{n.url}</span></p>
                <ul className="mt-1 space-y-0.5 border-l-2 border-line pl-3">
                  {n.children.map((c) => (
                    <li key={c.url} className="truncate text-ink-soft" title={c.url}>{c.label}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </aside>

        <section className="space-y-3">
          {map.clusters.map((c) => (
            <details key={c.id} className="card group">
              <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    <Badge tone={priorityTone[c.priority]}>{c.priority} priority</Badge>
                    <Badge>{PAGE_TYPE_INFO[c.pageType].label}</Badge>
                    <Badge tone="plain">{c.stage}</Badge>
                    {c.existingCoverage && <Badge tone="good">Already ranking</Badge>}
                  </div>
                  <p className="font-display text-lg font-bold">{c.name}</p>
                  <p className="font-mono text-xs text-orange-deep">{c.url}</p>
                </div>
                <span className="text-sm text-muted">{c.keywords.length} {c.keywords.length === 1 ? "query" : "queries"}</span>
              </summary>
              <div className="grid gap-5 border-t border-line p-4 text-sm md:grid-cols-2">
                <div className="space-y-2">
                  <p><span className="text-muted">Title tag</span><br /><strong>{c.title}</strong></p>
                  <p><span className="text-muted">H1</span><br /><strong>{c.h1}</strong></p>
                  <p><span className="text-muted">Schema</span><br />{c.schema.join(", ")}</p>
                  {c.linksTo.length > 0 && <p><span className="text-muted">Link to</span><br /><span className="font-mono text-xs">{c.linksTo.join("  ·  ")}</span></p>}
                  {c.questions.length > 0 && (
                    <div>
                      <p className="text-muted">Answer these on the page</p>
                      <ul className="mt-1 list-inside list-disc">
                        {c.questions.slice(0, 6).map((q) => <li key={q}>{q}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
                <div>
                  <p className="mb-1 text-muted">Queries</p>
                  <ul className="max-h-64 space-y-1 overflow-auto">
                    {c.keywords.map((k) => (
                      <li key={k.query} className="flex justify-between gap-2">
                        <span className={k.query === c.primary ? "font-semibold" : ""}>{k.query}</span>
                        <span className="shrink-0 text-xs text-muted">
                          {k.impressions ? `${fmt.int(k.impressions)} impr` : k.source === "autocomplete" ? "suggest" : k.source}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          ))}
        </section>
      </div>
    </>
  );
}
