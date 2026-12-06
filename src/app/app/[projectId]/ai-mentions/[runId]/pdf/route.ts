import { getMentionRun } from "@/lib/data/mentions";
import { mentionsPdf, pdfResponse } from "@/lib/reports/pdf";
import { reportContext } from "@/lib/reports/owner";

export const maxDuration = 60;

export async function GET(_req: Request, ctx: RouteContext<"/app/[projectId]/ai-mentions/[runId]/pdf">) {
  const { projectId, runId } = await ctx.params;
  const { project, brand } = await reportContext(projectId);
  const run = await getMentionRun(project.id, runId);
  if (!run?.result) return new Response("This check has no results yet.", { status: 404 });
  return pdfResponse(await mentionsPdf(run.result, brand), `${project.domain}-ai-visibility.pdf`);
}
