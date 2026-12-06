import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAudit } from "@/lib/data/audits";
import type { Category, Issue } from "@/lib/audit/types";
import { SITEMAP_ONLY_DEPTH } from "@/lib/audit/types";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Badge, Notice, PageHeader, ScoreRing, Stat, fmt } from "@/components/ui";
import { displayPath } from "@/lib/util/url";
import { loadProject } from "../../data";

export const metadata: Metadata = { title: "Audit results" };

const CATEGORIES: { key: Category | "all"; label: string }[] = [
  { key: "all", label: "All issues" },
  { key: "technical", label: "Technical" },
  { key: "content", label: "Content" },
  { key: "schema", label: "Schema" },
  { key: "ai", label: "AI readiness" },
];
const SEVERITY_ORDER = { critical: 0, warning: 1, notice: 2 } as const;
const SEVERITY_TONE = { critical: "bad", warning: "warn", notice: "plain" } as const;

export default async function AuditDetail({ params, searchParams }: PageProps<"/app/[projectId]/audit/[auditId]">) {
  const { projectId, auditId } = await params;
  const { cat } = await searchParams;
  const project = await loadProject(projectId);
  const audit = await getAudit(project.id, auditId);
  if (!audit) notFound();
  const base = `/app/${project.id}/audit/${audit.id}`;

  if (audit.status === "queued" || audit.status === "running") {
    return (
      <>
        <AutoRefresh />
        <PageHeader eyebrow="Audit running" title={`Crawling ${audit.start_url}`} />
        <div className="card p-6">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-semibold">{audit.pages_crawled} of up to {audit.max_pages} pages</span>
            <span className="text-muted">{audit.status === "queued" ? "Starting" : "Checking pages, robots, sitemap and speed"}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#ececf0]">
            <div className="h-full rounded-full bg-orange transition-all" style={{ width: `${Math.max(4, (audit.pages_crawled / audit.max_pages) * 100)}%` }} />
          </div>
          <p className="mt-4 text-sm text-ink-soft">You can leave this page. The audit keeps running and results show up in the audit list.</p>
        </div>
      </>
    );
  }

  if (audit.status === "failed" || !audit.result) {
    return (
      <>
        <PageHeader eyebrow="Audit failed" title={audit.start_url} />
        <Notice tone="bad">{audit.error ?? "The audit did not finish."}</Notice>
        <Link href={`/app/${project.id}/audit`} className="btn-ghost mt-4">Back to audits</Link>
      </>
    );
  }

  const r = audit.result;
  const active = (typeof cat === "string" ? cat : "all") as Category | "all";
  const issues = r.issues
    .filter((i) => active === "all" || i.category === active)
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.pages.length - a.pages.length);
  const counts = (c: Category | "all") => r.issues.filter((i) => c === "all" || i.category === c).length;
  const blockedAi = r.robots.crawlerAccess.filter((c) => !c.allowed);

  return (
    <>
      <PageHeader
        eyebrow={`Audit · ${fmt.date(audit.created_at)}`}
        title={r.startUrl}
        actions={
          <>
            <Link href={`/app/${project.id}/fixes`} className="btn-ghost">Track fixes</Link>
            <a href={`${base}/pdf`} className="btn-dark">Download PDF</a>
          </>
        }
      >
        {r.stats.pagesCrawled} pages crawled. Scores weigh issue severity by how many pages each one touches.
      </PageHeader>

      <section className="card mb-6 flex flex-wrap justify-around gap-6 p-6">
        <ScoreRing score={r.scores.overall} label="Overall" size={110} />
        <ScoreRing score={r.scores.technical} label="Technical" />
        <ScoreRing score={r.scores.content} label="Content" />
        <ScoreRing score={r.scores.schema} label="Schema" />
        <ScoreRing score={r.scores.ai} label="AI readiness" />
      </section>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Avg response" value={`${fmt.int(r.stats.avgResponseMs)} ms`} hint={`${r.stats.brokenPages} broken, ${r.stats.noindexPages} noindex`} />
        <Stat
          label="Mobile performance"
          value={r.pageSpeed?.performance ?? "n/a"}
          hint={r.pageSpeed?.lcpMs ? `LCP ${(r.pageSpeed.lcpMs / 1000).toFixed(1)}s · CLS ${r.pageSpeed.cls?.toFixed(2) ?? "n/a"}` : r.pageSpeed?.error ? (/quota/i.test(r.pageSpeed.error) ? "Google PageSpeed quota reached. Add a PAGESPEED_API_KEY." : r.pageSpeed.error.slice(0, 120)) : "PageSpeed not run"}
        />
        <Stat label="Schema types" value={r.schemaSummary.typesFound.length} hint={r.schemaSummary.typesFound.slice(0, 4).join(", ") || "None found"} />
        <Stat label="AI crawlers blocked" value={blockedAi.length} hint={blockedAi.length ? blockedAi.map((b) => b.agent).join(", ") : "All allowed"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <div className="mb-4 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Link
                key={c.key}
                href={c.key === "all" ? base : `${base}?cat=${c.key}`}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${active === c.key ? "border-ink bg-ink text-cream" : "border-line bg-paper text-ink-soft hover:border-ink"}`}
              >
                {c.label} <span className="opacity-60">{counts(c.key)}</span>
              </Link>
            ))}
          </div>
          {issues.length === 0 ? (
            <Notice tone="good">No issues in this category. Nice.</Notice>
          ) : (
            <ul className="space-y-3">
              {issues.map((issue) => (
                <IssueCard key={issue.rule} issue={issue} />
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="mb-3 font-display font-semibold">Crawler access</h3>
            <ul className="space-y-2 text-sm">
              {r.robots.crawlerAccess.map((c) => (
                <li key={c.agent} className="flex items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold">{c.agent}</span> <span className="text-muted">· {c.engine}</span>
                  </span>
                  <Badge tone={c.allowed ? "good" : "bad"}>{c.allowed ? "Allowed" : "Blocked"}</Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="card space-y-2 p-5 text-sm">
            <h3 className="mb-1 font-display font-semibold">Discovery files</h3>
            <p className="flex justify-between"><span>robots.txt</span><Badge tone={r.robots.found ? "good" : "warn"}>{r.robots.found ? "Found" : "Missing"}</Badge></p>
            <p className="flex justify-between"><span>XML sitemap</span><Badge tone={r.sitemap.found ? "good" : "warn"}>{r.sitemap.found ? `${fmt.int(r.sitemap.urlCount)} URLs` : "Missing"}</Badge></p>
            <p className="flex justify-between"><span>llms.txt</span><Badge tone={r.llmsTxt.found ? "good" : "plain"}>{r.llmsTxt.found ? "Found" : "Not found"}</Badge></p>
          </div>
          <Link href={`/app/${project.id}/schema`} className="card block p-5 text-sm hover:border-ink">
            <h3 className="mb-1 font-display font-semibold">Fix schema gaps</h3>
            <p className="text-ink-soft">Generate Organization, LocalBusiness, Service and Product JSON-LD in the schema builder →</p>
          </Link>
        </aside>
      </div>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl font-semibold">Pages</h2>
        <div className="card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Page</th><th>Status</th><th>Depth</th><th>Inlinks</th><th>Words</th><th>Schema</th><th>Title</th></tr>
            </thead>
            <tbody>
              {r.pages.slice(0, 200).map((p) => (
                <tr key={p.url}>
                  <td className="max-w-[260px] truncate font-mono text-xs" title={p.url}>{displayPath(p.url)}</td>
                  <td><Badge tone={p.status >= 200 && p.status < 300 ? "good" : p.status >= 400 || p.status === 0 ? "bad" : "warn"}>{p.status || "err"}</Badge></td>
                  <td>{p.depth === SITEMAP_ONLY_DEPTH ? "orphan" : p.depth}</td>
                  <td>{p.inlinks}</td>
                  <td>{fmt.int(p.wordCount)}</td>
                  <td className="text-xs">{[...new Set(p.jsonLd.flatMap((b) => b.types))].join(", ") || <span className="text-muted">none</span>}</td>
                  <td className="max-w-[280px] truncate text-xs" title={p.title}>{p.title || <span className="text-bad">missing</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function IssueCard({ issue }: { issue: Issue }) {
  return (
    <li className="card">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <Badge tone={SEVERITY_TONE[issue.severity]}>{issue.severity}</Badge>
              <span className="text-xs font-medium text-muted">{issue.category === "ai" ? "AI readiness" : issue.category}</span>
            </div>
            <p className="font-semibold text-ink">{issue.title}</p>
          </div>
          <span className="shrink-0 text-sm text-muted">{issue.siteWide ? "Site wide" : `${issue.pages.length} page${issue.pages.length === 1 ? "" : "s"}`}</span>
        </summary>
        <div className="space-y-3 border-t border-line px-4 py-4 text-sm">
          <p><strong>Why it matters:</strong> <span className="text-ink-soft">{issue.why}</span></p>
          <p><strong>Fix:</strong> <span className="text-ink-soft">{issue.fix}</span></p>
          {issue.pages.length > 0 && (
            <ul className="max-h-48 overflow-auto rounded-lg bg-mist p-3 font-mono text-xs">
              {issue.pages.slice(0, 50).map((p) => (
                <li key={p} className="truncate">{p}</li>
              ))}
              {issue.pages.length > 50 && <li className="text-muted">and {issue.pages.length - 50} more</li>}
            </ul>
          )}
        </div>
      </details>
    </li>
  );
}
