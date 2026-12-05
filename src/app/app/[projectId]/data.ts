import "server-only";
import { cache } from "react";
import { requireUser } from "@/lib/auth/session";
import { getOwnedProject } from "@/lib/data/projects";
import { landingRows, listImports, listLeads, queryRows } from "@/lib/data/insights";
import { buildQueryMatrix, channelCoverage, findOpportunities } from "@/lib/queries/matrix";
import { buildAttribution } from "@/lib/attribution/attribute";

/** Session + ownership check, deduped across layout and page in one request. */
export const loadProject = cache(async (projectId: string) => {
  const user = await requireUser();
  return getOwnedProject(user.id, projectId);
});

export const loadQueryIntel = cache(async (projectId: string) => {
  const [rows, imports] = await Promise.all([queryRows(projectId), listImports(projectId)]);
  const records = buildQueryMatrix(rows);
  const kinds = new Set(imports.map((i) => i.kind));
  const opportunities = findOpportunities(records, { hasLocalData: kinds.has("local"), hasYoutubeData: kinds.has("youtube") });
  return { records, opportunities, coverage: channelCoverage(records), imports, kinds };
});

export const loadAttribution = cache(async (projectId: string) => {
  const [gsc, landing, leads] = await Promise.all([queryRows(projectId, "gsc"), landingRows(projectId), listLeads(projectId, 5000)]);
  const report = buildAttribution({
    queryClicks: gsc.filter((r) => r.page).map((r) => ({ query: r.query, page: r.page!, clicks: r.clicks, impressions: r.impressions })),
    landing,
    leads: leads.map((l) => ({ landingPage: l.landing_page, channel: l.channel, aiEngine: l.ai_engine, value: l.value })),
  });
  return { report, leads, hasGsc: gsc.length > 0, hasGscPages: gsc.some((r) => r.page), hasGa4: landing.length > 0 };
});
