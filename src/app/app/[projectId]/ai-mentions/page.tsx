import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listKeys, listMentionRuns } from "@/lib/data/mentions";
import { ENGINES } from "@/lib/mentions/engines";
import { Badge, Empty, PageHeader, fmt } from "@/components/ui";
import { loadProject } from "../data";
import { MentionForm } from "./MentionForm";

export const maxDuration = 300;
export const metadata: Metadata = { title: "AI mentions" };

export default async function MentionsIndex({ params }: PageProps<"/app/[projectId]/ai-mentions">) {
  const { projectId } = await params;
  const [project, user] = await Promise.all([loadProject(projectId), requireUser()]);
  const [keys, runs] = await Promise.all([listKeys(user.id), listMentionRuns(project.id)]);
  const engines = ENGINES.filter((e) => keys.some((k) => k.provider === e.id));
  const last = runs[0];

  return (
    <>
      <PageHeader eyebrow="AI visibility" title="AI mentions">
        Ask ChatGPT, Gemini and Perplexity the questions your customers ask, and see whether they mention you, link to you, or
        send people to someone else.
      </PageHeader>

      {engines.length === 0 ? (
        <div className="card mb-8 p-6">
          <p className="font-semibold">Connect an AI account to start</p>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">
            Checks run on your own ChatGPT, Gemini or Perplexity API keys, so the provider bills you directly, usually a few cents
            per check. Add at least one key to get started.
          </p>
          <Link href="/app/account#ai-keys" className="btn-primary mt-4 px-5 py-2.5">Add API keys</Link>
        </div>
      ) : (
        <div className="mb-8">
          <MentionForm
            projectId={project.id}
            brand={last?.brandList.join(", ") ?? (project.name !== project.domain ? project.name : "")}
            questions={last?.questions.join("\n") ?? ""}
            engines={engines.map((e) => e.name).join(", ")}
          />
          {engines.length < ENGINES.length && (
            <p className="mt-2 text-sm text-muted">
              Want more engines? <Link href="/app/account#ai-keys" className="underline underline-offset-2 hover:text-ink">Add more API keys</Link>.
            </p>
          )}
        </div>
      )}

      {runs.length === 0 ? (
        <Empty title="No checks yet">Your first check shows up here. Run the same questions again later to see what changed.</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Started</th><th>Status</th><th>Questions</th><th>Mentioned</th><th /></tr>
            </thead>
            <tbody>
              {runs.map((r) => {
                const s = r.result?.summary ?? [];
                const answered = s.reduce((n, x) => n + x.answered, 0);
                const mentioned = s.reduce((n, x) => n + x.mentioned, 0);
                return (
                  <tr key={r.id}>
                    <td>{fmt.date(r.created_at)}</td>
                    <td><Badge tone={r.status === "done" ? "good" : r.status === "failed" ? "bad" : "orange"}>{r.status}</Badge></td>
                    <td>{r.questions.length}</td>
                    <td>{r.result ? `${mentioned} of ${answered} answers` : "n/a"}</td>
                    <td className="text-right">
                      <Link className="font-semibold text-orange-deep hover:underline" href={`/app/${project.id}/ai-mentions/${r.id}`}>Open</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
