import { channelFromGa4Group, type Channel } from "./channel";

export type PageQueryClicks = { query: string; page: string; clicks: number; impressions: number };
export type LandingConversions = { page: string; channel: string | null; sessions: number; conversions: number; revenue: number };
export type CapturedLead = { landingPage: string | null; channel: Channel; aiEngine: string | null; value: number };

export type AttributedQuery = {
  query: string;
  clicks: number;
  impressions: number;
  conversions: number;
  revenue: number;
  pages: string[];
};

export type AttributedPage = {
  page: string;
  organicSessions: number;
  conversions: number;
  revenue: number;
  conversionRate: number;
  topQueries: string[];
};

export type AttributionReport = {
  totals: { conversions: number; revenue: number; organicConversions: number; organicRevenue: number };
  byChannel: { channel: Channel; conversions: number; revenue: number; leads: number }[];
  byAiEngine: { engine: string; leads: number; value: number }[];
  pages: AttributedPage[];
  queries: AttributedQuery[];
  /** High-visibility queries that produce nothing: the vanity metrics. */
  vanity: AttributedQuery[];
  method: string;
};

/** Match "/services/roofing", "https://site.com/services/roofing/?utm=x" etc. to one key. */
export function pageKey(page: string): string {
  let path = page.trim();
  try {
    path = new URL(path).pathname;
  } catch {
    path = path.split("?")[0].split("#")[0];
  }
  if (!path.startsWith("/")) path = `/${path}`;
  return path.length > 1 ? path.replace(/\/+$/, "").toLowerCase() : "/";
}

/**
 * Query-level attribution:
 * 1. Organic conversions per landing page come from GA4 (organic channel rows), or from captured
 *    leads tagged organic when there is no GA4 data.
 * 2. Each page's conversions are split across the queries that sent it clicks, in proportion
 *    to Search Console clicks (GA4 can't see queries; Search Console can't see conversions).
 */
export function buildAttribution(input: {
  queryClicks: PageQueryClicks[];
  landing: LandingConversions[];
  leads: CapturedLead[];
}): AttributionReport {
  const byChannel = new Map<Channel, { conversions: number; revenue: number; leads: number }>();
  const bump = (c: Channel, conv: number, rev: number, leads = 0) => {
    const cur = byChannel.get(c) ?? { conversions: 0, revenue: 0, leads: 0 };
    byChannel.set(c, { conversions: cur.conversions + conv, revenue: cur.revenue + rev, leads: cur.leads + leads });
  };

  const pageStats = new Map<string, { sessions: number; conversions: number; revenue: number }>();
  const addPage = (key: string, sessions: number, conversions: number, revenue: number) => {
    const cur = pageStats.get(key) ?? { sessions: 0, conversions: 0, revenue: 0 };
    pageStats.set(key, { sessions: cur.sessions + sessions, conversions: cur.conversions + conversions, revenue: cur.revenue + revenue });
  };

  // GA4 rows without a channel are treated as organic only if there is no channel data at all.
  const hasChannelData = input.landing.some((l) => l.channel);
  for (const row of input.landing) {
    const channel = channelFromGa4Group(row.channel) ?? (hasChannelData ? "referral" : "organic");
    bump(channel, row.conversions, row.revenue);
    if (channel === "organic") addPage(pageKey(row.page), row.sessions, row.conversions, row.revenue);
  }

  // When GA4 data exists it already counts these form fills, so captured leads only add the
  // AI-engine detail GA4 can't see. Without GA4, captured leads are the conversion source.
  const leadsAreConversions = input.landing.length === 0;
  const aiEngines = new Map<string, { leads: number; value: number }>();
  for (const lead of input.leads) {
    if (leadsAreConversions) {
      bump(lead.channel, 1, lead.value, 1);
      if (lead.channel === "organic" && lead.landingPage) addPage(pageKey(lead.landingPage), 0, 1, lead.value);
    }
    if (lead.channel === "ai") {
      const engine = lead.aiEngine ?? "Other AI";
      const cur = aiEngines.get(engine) ?? { leads: 0, value: 0 };
      aiEngines.set(engine, { leads: cur.leads + 1, value: cur.value + lead.value });
    }
  }

  // Split each page's outcomes across its queries by click share.
  const clicksByPage = new Map<string, number>();
  for (const r of input.queryClicks) {
    const key = pageKey(r.page);
    clicksByPage.set(key, (clicksByPage.get(key) ?? 0) + r.clicks);
  }
  const queries = new Map<string, AttributedQuery>();
  const queriesByPage = new Map<string, { query: string; clicks: number }[]>();
  for (const r of input.queryClicks) {
    const key = pageKey(r.page);
    const stats = pageStats.get(key);
    const pageClicks = clicksByPage.get(key) ?? 0;
    const share = pageClicks > 0 ? r.clicks / pageClicks : 0;
    const q = queries.get(r.query) ?? { query: r.query, clicks: 0, impressions: 0, conversions: 0, revenue: 0, pages: [] };
    q.clicks += r.clicks;
    q.impressions += r.impressions;
    q.conversions += (stats?.conversions ?? 0) * share;
    q.revenue += (stats?.revenue ?? 0) * share;
    if (!q.pages.includes(key)) q.pages.push(key);
    queries.set(r.query, q);
    queriesByPage.set(key, [...(queriesByPage.get(key) ?? []), { query: r.query, clicks: r.clicks }]);
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  const queryList = [...queries.values()].map((q) => ({ ...q, conversions: round(q.conversions), revenue: round(q.revenue) }));

  const pages: AttributedPage[] = [...pageStats.entries()]
    .map(([page, s]) => ({
      page,
      organicSessions: s.sessions,
      conversions: round(s.conversions),
      revenue: round(s.revenue),
      conversionRate: s.sessions > 0 ? round((s.conversions / s.sessions) * 100) : 0,
      topQueries: (queriesByPage.get(page) ?? []).sort((a, b) => b.clicks - a.clicks).slice(0, 3).map((q) => q.query),
    }))
    .sort((a, b) => b.revenue - a.revenue || b.conversions - a.conversions);

  const channels = [...byChannel.entries()]
    .map(([channel, v]) => ({ channel, conversions: round(v.conversions), revenue: round(v.revenue), leads: v.leads }))
    .sort((a, b) => b.revenue - a.revenue || b.conversions - a.conversions);
  const organic = byChannel.get("organic");

  return {
    totals: {
      conversions: round(channels.reduce((s, c) => s + c.conversions, 0)),
      revenue: round(channels.reduce((s, c) => s + c.revenue, 0)),
      organicConversions: round(organic?.conversions ?? 0),
      organicRevenue: round(organic?.revenue ?? 0),
    },
    byChannel: channels,
    byAiEngine: [...aiEngines.entries()].map(([engine, v]) => ({ engine, ...v })).sort((a, b) => b.leads - a.leads),
    pages,
    queries: queryList.filter((q) => q.conversions > 0 || q.revenue > 0).sort((a, b) => b.revenue - a.revenue || b.conversions - a.conversions),
    vanity: queryList
      .filter((q) => q.conversions === 0 && q.impressions >= 100)
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 25),
    method: leadsAreConversions
      ? "Conversions come from leads captured by the tracking snippet. Organic leads per landing page are split across the Search Console queries that sent clicks to that page, in proportion to clicks."
      : "Conversions come from GA4. Organic conversions per landing page are split across the Search Console queries that sent clicks to that page, in proportion to clicks. Captured leads add the AI engine breakdown GA4 can't see.",
  };
}
