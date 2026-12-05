import type { Metadata } from "next";
import Link from "next/link";
import { IMPORT_KINDS, type ImportKind } from "@/lib/queries/csv";
import { OPPORTUNITY_INFO } from "@/lib/queries/matrix";
import { Badge, Empty, PageHeader, Stat, fmt } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { deleteImportAction } from "../actions";
import { loadProject, loadQueryIntel } from "../data";
import { ImportForm } from "./ImportForm";

// Server actions on this page (crawls, Google pulls, imports) can run long.
export const maxDuration = 300;

export const metadata: Metadata = { title: "Query intelligence" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "multi", label: "2+ channels" },
  { key: "paid", label: "Paid" },
  { key: "organic", label: "Organic" },
  { key: "local", label: "Local" },
  { key: "youtube", label: "YouTube" },
] as const;

export default async function QueriesPage({ params, searchParams }: PageProps<"/app/[projectId]/queries">) {
  const { projectId } = await params;
  const { ch } = await searchParams;
  const project = await loadProject(projectId);
  const { records, opportunities, coverage, imports } = await loadQueryIntel(project.id);
  const filter = (typeof ch === "string" ? ch : "all") as (typeof FILTERS)[number]["key"];
  const rows = records.filter((r) =>
    filter === "all" ? true : filter === "multi" ? r.channelCount >= 2 : Boolean(r.channels[filter as "paid" | "organic" | "local" | "youtube"]),
  );
  const base = `/app/${project.id}/queries`;
  const kinds = (Object.keys(IMPORT_KINDS) as ImportKind[]).map((k) => ({ key: k, ...IMPORT_KINDS[k] }));

  return (
    <>
      <PageHeader eyebrow="Pillar 3 · Omnichannel query intelligence" title="Query intelligence">
        Put every channel&apos;s search terms in one table. Where paid ads convert, organic should have a page. Where organic already
        wins, paid can back off. Local and video gaps show up beside them.
      </PageHeader>

      <div className="mb-8 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <ImportForm projectId={project.id} kinds={kinds} />
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display font-semibold">Data sources</h2>
            <Link href={`/app/${project.id}/settings`} className="text-sm font-semibold text-orange-deep hover:underline">Google sync</Link>
          </div>
          {imports.length === 0 ? (
            <p className="text-sm text-ink-soft">Nothing yet. Start with a Search Console export or connect Google in settings.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {imports.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{IMPORT_KINDS[i.kind].label}</p>
                    <p className="truncate text-xs text-muted">{fmt.int(i.row_count)} rows · {fmt.date(i.created_at)}</p>
                  </div>
                  <form action={deleteImportAction.bind(null, project.id, i.id)}>
                    <SubmitButton className="text-xs font-semibold text-muted hover:text-bad" pending="…">Remove</SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {records.length === 0 ? (
        <Empty title="No query data yet">Import at least one export above. Two or more sources unlock cross channel opportunities.</Empty>
      ) : (
        <>
          <div className="mb-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Queries" value={fmt.int(coverage.total)} />
            <Stat label="Organic" value={fmt.int(coverage.organic)} />
            <Stat label="Paid" value={fmt.int(coverage.paid)} />
            <Stat label="Local" value={fmt.int(coverage.local)} />
            <Stat label="YouTube" value={fmt.int(coverage.youtube)} />
            <Stat label="Multi channel" value={fmt.int(coverage.multiChannel)} />
          </div>

          <section className="mb-10">
            <h2 className="mb-3 font-display text-xl font-semibold">Opportunities <span className="text-muted">{opportunities.length}</span></h2>
            {opportunities.length === 0 ? (
              <p className="text-sm text-ink-soft">No gaps flagged with the current data. Adding Google Ads search terms usually surfaces the biggest ones.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {opportunities.slice(0, 30).map((o, i) => (
                  <div key={`${o.type}-${o.query}-${i}`} className="card p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="orange">{OPPORTUNITY_INFO[o.type].pillar}</Badge>
                      <span className="text-xs font-semibold text-ink-soft">{o.impactLabel}</span>
                    </div>
                    <p className="font-semibold">{o.title}</p>
                    <p className="mt-1 text-sm text-ink-soft">{o.detail}</p>
                    <p className="mt-2 text-sm"><strong>Do this:</strong> {o.action}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold">Query matrix</h2>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <Link
                    key={f.key}
                    href={f.key === "all" ? base : `${base}?ch=${f.key}`}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${filter === f.key ? "border-ink bg-ink text-cream" : "border-line bg-paper text-ink-soft hover:border-ink"}`}
                  >
                    {f.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="card overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Query</th><th>Intent</th><th>Org. clicks</th><th>Org. pos</th><th>Paid cost</th><th>Paid conv</th><th>Map pos</th><th>YT views</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 200).map((r) => (
                    <tr key={r.query}>
                      <td className="max-w-[280px] font-medium">{r.query}</td>
                      <td className="text-xs capitalize text-ink-soft">{r.intent}</td>
                      <td>{r.channels.organic ? fmt.int(r.channels.organic.clicks) : <Dash />}</td>
                      <td>{r.channels.organic ? fmt.pos(r.channels.organic.position) : <Dash />}</td>
                      <td>{r.channels.paid ? fmt.money(r.channels.paid.cost) : <Dash />}</td>
                      <td>{r.channels.paid ? fmt.int(r.channels.paid.conversions) : <Dash />}</td>
                      <td>{r.channels.local ? fmt.pos(r.channels.local.position) : <Dash />}</td>
                      <td>{r.channels.youtube ? fmt.int(r.channels.youtube.views) : <Dash />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > 200 && <p className="mt-2 text-xs text-muted">Showing the top 200 of {fmt.int(rows.length)} by business value.</p>}
          </section>
        </>
      )}
    </>
  );
}

function Dash() {
  return <span className="text-[#c7c7cc]">·</span>;
}
