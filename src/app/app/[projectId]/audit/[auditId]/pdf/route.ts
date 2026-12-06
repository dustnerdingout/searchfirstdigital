import { getAudit } from "@/lib/data/audits";
import { listFixes } from "@/lib/data/fixes";
import { auditPdf, pdfResponse } from "@/lib/reports/pdf";
import { reportContext } from "@/lib/reports/owner";

export const maxDuration = 60;

export async function GET(_req: Request, ctx: RouteContext<"/app/[projectId]/audit/[auditId]/pdf">) {
  const { projectId, auditId } = await ctx.params;
  const { project, brand } = await reportContext(projectId);
  const audit = await getAudit(project.id, auditId);
  if (!audit?.result) return new Response("This audit has no results yet.", { status: 404 });
  const buf = await auditPdf(audit.result, project.domain, brand, await listFixes(project.id));
  return pdfResponse(buf, `${project.domain}-website-audit.pdf`);
}
