import type { Metadata } from "next";
import Link from "next/link";
import { trackingSnippet } from "@/lib/attribution/snippet";
import { appUrl } from "@/lib/google/oauth";
import { Badge, Empty, Notice, PageHeader, Stat, fmt } from "@/components/ui";
import { CopyBlock } from "@/components/CopyBlock";
import { displayPath } from "@/lib/util/url";
import { loadAttribution, loadProject } from "../data";

export const metadata: Metadata = { title: "Revenue attribution" };

const CHANNEL_LABEL: Record<string, string> = {
  ai: "AI engines",
  organic: "Organic search",
  paid: "Paid search",
  local: "Local / Maps",
  social: "Social",
  email: "Email",
  referral: "Referral",
  direct: "Direct",
};

export default async function AttributionPage({ params }: PageProps<"/app/[projectId]/attribution">) {
  const { projectId } = await params;
  const project = await loadProject(projectId);
  const { report, leads, hasGa4, hasGscPages } = await loadAttribution(project.id);
  const snippet = trackingSnippet(`${appUrl()}/api/leads/${project.lead_key}`);
  const hasData = report.totals.conversions > 0 || leads.length > 0;
  const maxChannel = Math.max(1, ...report.byChannel.map((c) => c.conversions + c.leads));

  return (
    <>
      <PageHeader eyebrow="Pillar 4 · Revenue attribution" title="Revenue, not rankings">
        Which queries, AI answers and landing pages actually produce leads and sales. Rankings and traffic that never convert are
        listed separately so they stop getting the credit.
      </PageHeader>

      {!hasData ? (
        <div className="mb-10">
          <Empty
            title="No conversion data yet"
            action={<Link className="btn-primary" href={`/app/${project.id}/settings`}>Connect GA4 and Search Console</Link>}
          >
            Install the lead tracking snippet below, connect GA4, or import a GA4 landing page export. Search Console query and page
            data turns page level conversions into query level revenue.
          </Empty>
        </div>
      ) : (
        <>
          <Notice>{report.method}</Notice>
          {!hasGscPages && hasGa4 && (
            <p className="mt-2 text-sm text-warn">Search Console data has no page column, so queries can&apos;t be credited yet. Sync via Google or export queries with pages.</p>
          )}

          <div className="my-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Organic conversions" value={fmt.int(report.totals.organicConversions)} hint={`of ${fmt.int(report.totals.conversions)} total`} />
            <Stat label="Organic revenue" value={fmt.money(report.totals.organicRevenue)} hint={`of ${fmt.money(report.totals.revenue)} total`} />
            <Stat label="Tracked leads" value={fmt.int(leads.length)} hint="From the snippet" />
            <Stat
              label="AI engine leads"
              value={fmt.int(report.byAiEngine.reduce((a, b) => a + b.leads, 0))}
              hint={report.byAiEngine.map((e) => e.engine).join(", ") || "None yet"}
            />
          </div>

          <div className="mb-10 grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-4 font-display font-semibold">By channel</h2>
              <ul className="space-y-3 text-sm">
                {report.byChannel.map((c) => (
                  <li key={c.channel}>
                    <div className="mb-1 flex justify-between">
                      <span className="font-semibold">{CHANNEL_LABEL[c.channel] ?? c.channel}</span>
                      <span className="text-ink-soft">
                        {fmt.int(c.conversions)} conv{c.leads ? ` · ${c.leads} leads` : ""}{c.revenue ? ` · ${fmt.money(c.revenue)}` : ""}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ececf0]">
                      <div
                        className={`h-full rounded-full ${c.channel === "organic" || c.channel === "ai" ? "bg-orange" : "bg-ink/40"}`}
                        style={{ width: `${((c.conversions + c.leads) / maxChannel) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="mb-4 font-display font-semibold">AI citations that converted</h2>
              {report.byAiEngine.length === 0 ? (
                <p className="text-sm text-ink-soft">
                  No leads from ChatGPT, Perplexity, Gemini, Copilot or Claude yet. The snippet tags them automatically by referrer.
                </p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {report.byAiEngine.map((e) => (
                    <li key={e.engine} className="flex justify-between py-2">
                      <span className="font-semibold">{e.engine}</span>
                      <span>{e.leads} lead{e.leads === 1 ? "" : "s"}{e.value ? ` · ${fmt.money(e.value)}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="mb-10 grid gap-6 xl:grid-cols-2">
            <section>
              <h2 className="mb-3 font-display text-xl font-semibold">Queries that make money</h2>
              <div className="card overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>Query</th><th>Clicks</th><th>Conv</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {report.queries.slice(0, 25).map((q) => (
                      <tr key={q.query}>
                        <td className="font-medium">{q.query}</td>
                        <td>{fmt.int(q.clicks)}</td>
                        <td>{q.conversions.toFixed(1)}</td>
                        <td>{fmt.money(q.revenue)}</td>
                      </tr>
                    ))}
                    {report.queries.length === 0 && <tr><td colSpan={4} className="text-ink-soft">Needs Search Console query and page data.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
            <section>
              <h2 className="mb-3 font-display text-xl font-semibold">Landing pages</h2>
              <div className="card overflow-x-auto">
                <table className="data-table">
                  <thead><tr><th>Page</th><th>Sessions</th><th>Conv</th><th>Rate</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {report.pages.slice(0, 25).map((p) => (
                      <tr key={p.page}>
                        <td className="max-w-[220px] truncate font-mono text-xs" title={p.page}>{displayPath(p.page)}</td>
                        <td>{fmt.int(p.organicSessions)}</td>
                        <td>{fmt.int(p.conversions)}</td>
                        <td>{p.conversionRate.toFixed(1)}%</td>
                        <td>{fmt.money(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {report.vanity.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-1 font-display text-xl font-semibold">Vanity queries</h2>
              <p className="mb-3 text-sm text-ink-soft">High visibility, zero conversions. Fix the page&apos;s offer or stop reporting these as wins.</p>
              <div className="flex flex-wrap gap-2">
                {report.vanity.slice(0, 30).map((q) => (
                  <Badge key={q.query}>{q.query} · {fmt.int(q.impressions)} impr</Badge>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 font-display text-xl font-semibold">Lead tracking snippet</h2>
          <p className="mb-3 text-sm text-ink-soft">
            Paste before <code className="font-mono">&lt;/body&gt;</code> on {project.domain}. It remembers the first landing page,
            referrer and UTM tags, then records a lead on any form submit. No cookies, no personal data. Set a lead value with{" "}
            <code className="font-mono">data-sfd-value=&quot;250&quot;</code> on a form, or call <code className="font-mono">sfd.lead(250)</code>.
          </p>
          <CopyBlock code={snippet} label="Tracking snippet" />
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl font-semibold">Recent leads</h2>
          {leads.length === 0 ? (
            <p className="text-sm text-ink-soft">None yet. Submit a test form on your site after installing the snippet.</p>
          ) : (
            <div className="card overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>When</th><th>Channel</th><th>Landing page</th><th>Value</th></tr></thead>
                <tbody>
                  {leads.slice(0, 15).map((l) => (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap text-xs">{fmt.date(l.created_at)}</td>
                      <td><Badge tone={l.channel === "ai" || l.channel === "organic" ? "orange" : "plain"}>{l.ai_engine ?? CHANNEL_LABEL[l.channel]}</Badge></td>
                      <td className="max-w-[200px] truncate font-mono text-xs">{l.landing_page ? displayPath(l.landing_page) : "n/a"}</td>
                      <td>{l.value ? fmt.money(l.value) : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
