import Link from "next/link";
import { latestAudit } from "@/lib/data/audits";
import { listIntentMaps } from "@/lib/data/insights";
import { Badge, PageHeader, ScoreRing, fmt } from "@/components/ui";
import { loadAttribution, loadProject, loadQueryIntel } from "./data";

export default async function OverviewPage({ params }: PageProps<"/app/[projectId]">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  const [audit, maps, intel, attribution] = await Promise.all([
    latestAudit(project.id),
    listIntentMaps(project.id),
    loadQueryIntel(project.id),
    loadAttribution(project.id),
  ]);
  const base = `/app/${project.id}`;
  const scores = audit?.result.scores;
  const critical = audit?.result.issues.filter((i) => i.severity === "critical").length ?? 0;

  const steps = [
    { done: maps.length > 0, label: "Map search demand for your main service", href: `${base}/intent` },
    { done: Boolean(audit), label: "Run a site audit (technical, schema, AI access)", href: `${base}/audit` },
    { done: intel.kinds.has("gsc"), label: "Connect Search Console or upload its export", href: `${base}/settings` },
    { done: intel.kinds.has("ads") || intel.kinds.has("local") || intel.kinds.has("youtube"), label: "Add paid, local or YouTube data", href: `${base}/queries` },
    { done: attribution.leads.length > 0 || attribution.hasGa4, label: "Install lead tracking or add GA4", href: `${base}/attribution` },
  ];
  const remaining = steps.filter((s) => !s.done);

  return (
    <>
      <PageHeader eyebrow="Overview" title={project.name}>
        Four pillars, one question: does search demand turn into revenue for {project.domain}?
      </PageHeader>

      {remaining.length > 0 && (
        <section className="card mb-8 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Setup checklist</h2>
            <span className="text-sm text-muted">{steps.length - remaining.length} of {steps.length} done</span>
          </div>
          <ul className="divide-y divide-line">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className={`flex items-center gap-2.5 ${s.done ? "text-muted line-through" : "text-ink"}`}>
                  <span className={`grid size-5 place-items-center rounded-full text-[0.65rem] font-bold ${s.done ? "bg-good text-white" : "border border-line"}`}>
                    {s.done ? "✓" : ""}
                  </span>
                  {s.label}
                </span>
                {!s.done && <Link href={s.href} className="font-semibold text-orange-deep hover:underline">Start</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <PillarCard n="1" title="Intent driven architecture" href={`${base}/intent`} cta={maps.length ? "Open maps" : "Build a map"}>
          {maps.length ? (
            <p className="text-sm text-ink-soft">
              {maps.length} intent map{maps.length > 1 ? "s" : ""}. Latest: <strong className="text-ink">{maps[0].seed}</strong>
              {maps[0].location ? ` in ${maps[0].location}` : ""}.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">Turn one service into a full site plan: clusters, URLs, page types and navigation, built from real searches.</p>
          )}
        </PillarCard>

        <PillarCard n="2" title="Dual engine visibility" href={`${base}/audit`} cta={audit ? "View audit" : "Run audit"}>
          {scores ? (
            <div className="flex flex-wrap items-center gap-5">
              <ScoreRing score={scores.overall} label="Overall" size={84} />
              <ul className="space-y-1 text-sm">
                <li>Technical <strong>{scores.technical}</strong></li>
                <li>Content <strong>{scores.content}</strong></li>
                <li>Schema <strong>{scores.schema}</strong></li>
                <li>AI readiness <strong>{scores.ai}</strong></li>
              </ul>
              {critical > 0 && <Badge tone="bad">{critical} critical</Badge>}
            </div>
          ) : (
            <p className="text-sm text-ink-soft">Crawl the site for speed, rendering, links, robots, canonicals, structured data and AI crawler access.</p>
          )}
        </PillarCard>

        <PillarCard n="3" title="Omnichannel query intelligence" href={`${base}/queries`} cta="Open query intel">
          {intel.records.length ? (
            <p className="text-sm text-ink-soft">
              {fmt.int(intel.records.length)} queries across {intel.kinds.size} source{intel.kinds.size > 1 ? "s" : ""}.{" "}
              <strong className="text-ink">{intel.opportunities.length} opportunities</strong> found
              {intel.opportunities[0] ? `, led by “${intel.opportunities[0].query}”.` : "."}
            </p>
          ) : (
            <p className="text-sm text-ink-soft">See where paid converts but organic is missing, where you pay for clicks you already win, and local and video gaps.</p>
          )}
        </PillarCard>

        <PillarCard n="4" title="Revenue attribution" href={`${base}/attribution`} cta="Open revenue">
          {attribution.report.totals.conversions > 0 || attribution.leads.length > 0 ? (
            <p className="text-sm text-ink-soft">
              <strong className="text-ink">{fmt.int(attribution.report.totals.organicConversions)}</strong> organic conversions
              {attribution.report.totals.organicRevenue > 0 && <> worth <strong className="text-ink">{fmt.money(attribution.report.totals.organicRevenue)}</strong></>}
              . {fmt.int(attribution.leads.length)} tracked leads.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">Tie queries, AI citations and landing pages to leads and sales instead of rankings and traffic.</p>
          )}
        </PillarCard>
      </div>
    </>
  );
}

function PillarCard({ n, title, href, cta, children }: { n: string; title: string; href: string; cta: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col p-5">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid size-7 place-items-center rounded-md bg-ink font-display text-sm font-semibold text-cream">{n}</span>
        <h2 className="font-display text-lg font-semibold">{title}</h2>
      </div>
      <div className="flex-1">{children}</div>
      <Link href={href} className="mt-4 self-start text-sm font-semibold text-orange-deep hover:underline">
        {cta} →
      </Link>
    </section>
  );
}
