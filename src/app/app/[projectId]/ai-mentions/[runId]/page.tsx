import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMentionRun } from "@/lib/data/mentions";
import { ENGINES, type EngineId } from "@/lib/mentions/engines";
import { hostOf, isOwnHost, type Cell } from "@/lib/mentions/analyze";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Badge, Notice, PageHeader, fmt } from "@/components/ui";
import { loadProject } from "../../data";
import { deleteMentionRunAction } from "../../actions";

export const metadata: Metadata = { title: "AI mention check" };

const engineName = (id: EngineId) => ENGINES.find((e) => e.id === id)?.name ?? id;

export default async function MentionRunPage({ params }: PageProps<"/app/[projectId]/ai-mentions/[runId]">) {
  const { projectId, runId } = await params;
  const project = await loadProject(projectId);
  const run = await getMentionRun(project.id, runId);
  if (!run) notFound();
  const back = <Link href={`/app/${project.id}/ai-mentions`} className="btn-ghost">All checks</Link>;

  if (run.status === "queued" || run.status === "running") {
    return (
      <>
        <AutoRefresh />
        <PageHeader eyebrow="Check running" title="Asking the AI engines" />
        <div className="card p-6 text-sm text-ink-soft">
          Asking {run.questions.length} question{run.questions.length === 1 ? "" : "s"} with live web search. This usually takes one to
          three minutes. You can leave this page.
        </div>
      </>
    );
  }
  if (run.status === "failed" || !run.result) {
    return (
      <>
        <PageHeader eyebrow="Check failed" title="AI mention check" actions={back} />
        <Notice tone="bad">{run.error ?? "The check did not finish."}</Notice>
        {/rejected|key/i.test(run.error ?? "") && (
          <Link href="/app/account#ai-keys" className="btn-ghost mt-4">Check your API keys</Link>
        )}
      </>
    );
  }

  const r = run.result;
  return (
    <>
      <PageHeader
        eyebrow={`AI mentions · ${fmt.date(run.created_at)}`}
        title={`Is ${r.brand[0]} showing up in AI answers?`}
        actions={
          <>
            {back}
            <a href={`/app/${project.id}/ai-mentions/${run.id}/pdf`} className="btn-dark">Download PDF</a>
          </>
        }
      >
        {r.questions.length} customer question{r.questions.length === 1 ? "" : "s"}, asked on {r.engines.map(engineName).join(", ")} with live web search.
      </PageHeader>

      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        {r.summary.map((s) => (
          <div key={s.engine} className="card p-5">
            <p className="text-sm text-ink-soft">{engineName(s.engine)}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">
              {s.mentioned}<span className="text-lg font-normal text-muted"> of {s.answered}</span>
            </p>
            <p className="mt-1 text-xs text-muted">
              answers mention you · {s.cited} link to your site{s.answered < s.asked ? ` · ${s.asked - s.answered} failed` : ""}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <section className="space-y-4">
          {r.questions.map((q) => (
            <div key={q} className="card">
              <p className="border-b border-line px-4 py-3 font-semibold">{q}</p>
              <ul className="divide-y divide-line">
                {r.cells.filter((c) => c.question === q).map((c) => (
                  <AnswerRow key={c.engine} cell={c} domain={r.domain} />
                ))}
              </ul>
            </div>
          ))}
        </section>
        <aside className="space-y-6">
          <div className="card p-5">
            <h3 className="font-semibold">Sites the AI engines cite most</h3>
            <p className="mt-1 text-xs text-muted">Getting mentioned on these sites is often the fastest way into AI answers.</p>
            <ol className="mt-3 space-y-1.5 text-sm">
              {r.topSources.map((s) => (
                <li key={s.host} className="flex justify-between gap-2">
                  <span className={`truncate ${s.you ? "font-semibold text-good" : ""}`}>{s.host}{s.you ? " (you)" : ""}</span>
                  <span className="shrink-0 text-muted">{s.count}</span>
                </li>
              ))}
              {r.topSources.length === 0 && <li className="text-muted">No sources returned.</li>}
            </ol>
          </div>
          <form action={deleteMentionRunAction.bind(null, project.id, run.id)}>
            <button className="text-sm text-ink-soft hover:text-bad">Delete this check</button>
          </form>
        </aside>
      </div>
    </>
  );
}

function AnswerRow({ cell, domain }: { cell: Cell; domain: string }) {
  return (
    <li>
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="font-medium">{engineName(cell.engine)}</span>
          <span className="flex gap-2">
            {cell.error ? (
              <Badge tone="warn">No answer</Badge>
            ) : (
              <>
                <Badge tone={cell.mentioned ? "good" : "bad"}>{cell.mentioned ? "Mentioned" : "Not mentioned"}</Badge>
                {cell.cited && <Badge tone="good">Links to you</Badge>}
              </>
            )}
          </span>
        </summary>
        <div className="space-y-3 border-t border-line px-4 py-4 text-sm">
          {cell.error ? (
            <p className="text-bad">{cell.error}</p>
          ) : (
            <>
              <p className="whitespace-pre-line text-ink-soft">{cell.text.length > 1500 ? `${cell.text.slice(0, 1500)}…` : cell.text}</p>
              {cell.sources.length > 0 && (
                <div>
                  <p className="font-semibold">Sources</p>
                  <ul className="mt-1 space-y-1">
                    {cell.sources.slice(0, 10).map((s) => {
                      const host = hostOf(s);
                      return (
                        <li key={s.url} className="truncate">
                          <a href={s.url} target="_blank" rel="noreferrer nofollow" className={isOwnHost(host, domain) ? "font-semibold text-good" : "text-orange-deep hover:underline"}>
                            {host}
                          </a>
                          {s.title && s.title !== host && <span className="text-muted"> · {s.title}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </details>
    </li>
  );
}
