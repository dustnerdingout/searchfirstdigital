import { googleApi } from "./oauth";
import type { LandingRowInput, ParsedImport, QueryRowInput } from "@/lib/queries/csv";

// ── Search Console ─────────────────────────────────────────────────────────
export async function listGscSites(token: string): Promise<string[]> {
  const json = await googleApi<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(
    token,
    "https://www.googleapis.com/webmasters/v3/sites",
  );
  return (json.siteEntry ?? []).filter((s) => s.permissionLevel !== "siteUnverifiedUser").map((s) => s.siteUrl);
}

function dateRange(days: number) {
  const end = new Date(Date.now() - 2 * 86_400_000); // GSC data lags ~2 days
  const start = new Date(end.getTime() - (days - 1) * 86_400_000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { startDate: fmt(start), endDate: fmt(end) };
}

/** Pull query + page rows for the last N days (up to 25k rows). */
export async function fetchGscRows(token: string, siteUrl: string, days = 90): Promise<ParsedImport> {
  const json = await googleApi<{ rows?: { keys: string[]; clicks: number; impressions: number; position: number }[] }>(
    token,
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    { ...dateRange(days), dimensions: ["query", "page"], rowLimit: 25_000, dataState: "final" },
  );
  const queryRows: QueryRowInput[] = (json.rows ?? []).map((r) => ({
    source: "gsc",
    query: r.keys[0],
    page: r.keys[1] ?? null,
    clicks: r.clicks,
    impressions: r.impressions,
    position: r.position,
    cost: 0,
    conversions: 0,
    revenue: 0,
  }));
  return { kind: "gsc", queryRows, landingRows: [], skipped: 0 };
}

// ── GA4 ────────────────────────────────────────────────────────────────────
export async function listGa4Properties(token: string): Promise<{ id: string; name: string }[]> {
  const json = await googleApi<{
    accountSummaries?: { displayName: string; propertySummaries?: { property: string; displayName: string }[] }[];
  }>(token, "https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200");
  return (json.accountSummaries ?? []).flatMap((a) =>
    (a.propertySummaries ?? []).map((p) => ({ id: p.property, name: `${a.displayName} / ${p.displayName}` })),
  );
}

/** Landing page × default channel group with sessions, key events and revenue. */
export async function fetchGa4Rows(token: string, property: string, days = 90): Promise<ParsedImport> {
  if (!/^properties\/\d+$/.test(property)) throw new Error("Pick a GA4 property first.");
  const { startDate, endDate } = dateRange(days);
  const json = await googleApi<{ rows?: { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[] }>(
    token,
    `https://analyticsdata.googleapis.com/v1beta/${property}:runReport`,
    {
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: "landingPagePlusQueryString" }, { name: "sessionDefaultChannelGroup" }],
      metrics: [{ name: "sessions" }, { name: "keyEvents" }, { name: "totalRevenue" }],
      limit: 25_000,
    },
  );
  const landingRows: LandingRowInput[] = (json.rows ?? []).map((r) => ({
    source: "ga4",
    page: r.dimensionValues[0].value || "/",
    channel: r.dimensionValues[1].value || null,
    sessions: Number(r.metricValues[0].value) || 0,
    conversions: Number(r.metricValues[1].value) || 0,
    revenue: Number(r.metricValues[2].value) || 0,
  }));
  return { kind: "ga4", queryRows: [], landingRows, skipped: 0 };
}
