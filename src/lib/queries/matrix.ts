import { classifyQuery, type Intent } from "@/lib/intent/classify";
import { normalizeQuery } from "@/lib/intent/text";
import type { ImportKind, QueryRowInput } from "./csv";

export type ChannelMetrics = {
  organic: { clicks: number; impressions: number; position: number | null; pages: { page: string; clicks: number }[] } | null;
  paid: { clicks: number; cost: number; conversions: number; revenue: number } | null;
  local: { position: number | null } | null;
  youtube: { views: number } | null;
};

export type QueryRecord = {
  query: string;
  intent: Intent;
  channels: ChannelMetrics;
  channelCount: number;
  /** Combined business value: paid conversions + revenue + organic clicks, used for sorting. */
  value: number;
};

export type OpportunityType =
  | "paid-converts-organic-missing"
  | "paid-overlaps-top-organic"
  | "striking-distance"
  | "cannibalization"
  | "local-gap"
  | "video-gap";

export type Opportunity = {
  type: OpportunityType;
  query: string;
  title: string;
  detail: string;
  action: string;
  /** Rough monthly value in currency or clicks, for ranking only. */
  impact: number;
  impactLabel: string;
};

export const OPPORTUNITY_INFO: Record<OpportunityType, { label: string; pillar: string }> = {
  "paid-converts-organic-missing": { label: "Paid winner, no organic page", pillar: "Build content" },
  "paid-overlaps-top-organic": { label: "Paying for clicks you already win", pillar: "Save budget" },
  "striking-distance": { label: "Striking distance (positions 4 to 20)", pillar: "Optimize" },
  cannibalization: { label: "Pages competing for one query", pillar: "Consolidate" },
  "local-gap": { label: "Local intent, weak map pack", pillar: "Local" },
  "video-gap": { label: "Question with no video presence", pillar: "Video" },
};

type Row = Pick<QueryRowInput, "source" | "query" | "page" | "clicks" | "impressions" | "position" | "cost" | "conversions" | "revenue">;

function weightedPosition(rows: Row[]): number | null {
  const withPos = rows.filter((r) => r.position !== null);
  if (!withPos.length) return null;
  const totalImpr = withPos.reduce((s, r) => s + Math.max(1, r.impressions), 0);
  const sum = withPos.reduce((s, r) => s + (r.position ?? 0) * Math.max(1, r.impressions), 0);
  return Math.round((sum / totalImpr) * 10) / 10;
}

/** Merge every imported row into one record per normalized query across channels. */
export function buildQueryMatrix(rows: Row[]): QueryRecord[] {
  const byQuery = new Map<string, Map<ImportKind, Row[]>>();
  for (const row of rows) {
    const q = normalizeQuery(row.query);
    if (!q) continue;
    const sources = byQuery.get(q) ?? new Map<ImportKind, Row[]>();
    sources.set(row.source, [...(sources.get(row.source) ?? []), row]);
    byQuery.set(q, sources);
  }

  const records: QueryRecord[] = [];
  for (const [query, sources] of byQuery) {
    const gsc = sources.get("gsc");
    const ads = sources.get("ads");
    const local = sources.get("local");
    const yt = sources.get("youtube");
    const sum = (list: Row[] | undefined, key: "clicks" | "impressions" | "cost" | "conversions" | "revenue") =>
      (list ?? []).reduce((s, r) => s + r[key], 0);

    const pages = new Map<string, number>();
    for (const r of gsc ?? []) if (r.page) pages.set(r.page, (pages.get(r.page) ?? 0) + r.clicks);

    const channels: ChannelMetrics = {
      organic: gsc
        ? {
            clicks: sum(gsc, "clicks"),
            impressions: sum(gsc, "impressions"),
            position: weightedPosition(gsc),
            pages: [...pages.entries()].map(([page, clicks]) => ({ page, clicks })).sort((a, b) => b.clicks - a.clicks),
          }
        : null,
      paid: ads
        ? { clicks: sum(ads, "clicks"), cost: sum(ads, "cost"), conversions: sum(ads, "conversions"), revenue: sum(ads, "revenue") }
        : null,
      local: local ? { position: weightedPosition(local) } : null,
      youtube: yt ? { views: sum(yt, "impressions") + sum(yt, "clicks") } : null,
    };
    const channelCount = Object.values(channels).filter(Boolean).length;
    const value =
      (channels.paid?.revenue ?? 0) + (channels.paid?.conversions ?? 0) * 50 + (channels.organic?.clicks ?? 0);
    records.push({ query, intent: classifyQuery(query).intent, channels, channelCount, value });
  }
  return records.sort((a, b) => b.value - a.value || a.query.localeCompare(b.query));
}

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Find cross-channel opportunities, highest impact first. */
export function findOpportunities(records: QueryRecord[], options: { hasYoutubeData?: boolean; hasLocalData?: boolean } = {}): Opportunity[] {
  const out: Opportunity[] = [];
  for (const r of records) {
    const { organic, paid, local, youtube } = r.channels;

    if (paid && paid.conversions > 0 && (!organic || organic.position === null || organic.position > 10)) {
      out.push({
        type: "paid-converts-organic-missing",
        query: r.query,
        title: `"${r.query}" converts in Ads but has no first-page organic result`,
        detail: `${paid.conversions} paid conversions for ${money(paid.cost)}${organic?.position ? `. Organic position ${organic.position}.` : ". No organic visibility."}`,
        action: "Build or strengthen a dedicated page for this query. It's proven to convert.",
        impact: paid.cost,
        impactLabel: `${money(paid.cost)} ad spend`,
      });
    }

    if (paid && paid.cost > 0 && organic?.position !== null && organic?.position !== undefined && organic.position <= 3) {
      out.push({
        type: "paid-overlaps-top-organic",
        query: r.query,
        title: `You rank #${Math.round(organic.position)} organically and still pay for "${r.query}"`,
        detail: `${money(paid.cost)} spent on paid clicks for a query you already win organically.`,
        action: "Test lowering bids or pausing this term and watch total (paid + organic) conversions.",
        impact: paid.cost * 0.5,
        impactLabel: `up to ${money(paid.cost * 0.5)} saved`,
      });
    }

    if (organic && organic.position !== null && organic.position > 3 && organic.position <= 20 && organic.impressions >= 50) {
      // Moving to ~position 3 typically lifts CTR to roughly 10%.
      const potential = Math.max(0, Math.round(organic.impressions * 0.1 - organic.clicks));
      if (potential > 0) {
        out.push({
          type: "striking-distance",
          query: r.query,
          title: `"${r.query}" sits at position ${organic.position}`,
          detail: `${organic.impressions.toLocaleString("en-US")} impressions, ${organic.clicks} clicks.`,
          action: "Improve the ranking page: answer the query in the first paragraph, tighten the title, add internal links from related pages.",
          impact: potential,
          impactLabel: `~${potential.toLocaleString("en-US")} more clicks`,
        });
      }
    }

    if (organic && organic.pages.length >= 2) {
      const total = organic.pages.reduce((s, p) => s + p.clicks, 0);
      const competing = organic.pages.filter((p) => total === 0 || p.clicks / total >= 0.15);
      if (competing.length >= 2) {
        out.push({
          type: "cannibalization",
          query: r.query,
          title: `${competing.length} pages split clicks for "${r.query}"`,
          detail: competing.map((p) => `${p.page} (${p.clicks})`).join(", "),
          action: "Pick one page to own this query. Merge or redirect the others and point internal links at the winner.",
          impact: organic.impressions * 0.02,
          impactLabel: `${organic.impressions.toLocaleString("en-US")} impressions at stake`,
        });
      }
    }

    if (options.hasLocalData && r.intent === "local" && (!local || local.position === null || local.position > 3)) {
      out.push({
        type: "local-gap",
        query: r.query,
        title: `Not in the local 3-pack for "${r.query}"`,
        detail: local?.position ? `Map position ${local.position}.` : "No map pack ranking found.",
        action: "Match this phrase in your Google Business Profile categories and services, build a location page, and earn reviews that mention it.",
        impact: (organic?.impressions ?? 0) * 0.05 + (paid?.conversions ?? 0) * 50 + 10,
        impactLabel: "local visibility",
      });
    }

    if (
      options.hasYoutubeData &&
      !youtube &&
      r.intent === "informational" &&
      (organic?.impressions ?? 0) >= 100
    ) {
      out.push({
        type: "video-gap",
        query: r.query,
        title: `People search "${r.query}" and you have no video for it`,
        detail: `${organic!.impressions.toLocaleString("en-US")} Google impressions; no YouTube search traffic.`,
        action: "Record a short answer video, title it with the query, and embed it on the ranking page.",
        impact: (organic?.impressions ?? 0) * 0.01,
        impactLabel: "video + AI Overview visibility",
      });
    }
  }
  return out.sort((a, b) => b.impact - a.impact);
}

export function channelCoverage(records: QueryRecord[]) {
  return {
    total: records.length,
    organic: records.filter((r) => r.channels.organic).length,
    paid: records.filter((r) => r.channels.paid).length,
    local: records.filter((r) => r.channels.local).length,
    youtube: records.filter((r) => r.channels.youtube).length,
    multiChannel: records.filter((r) => r.channelCount >= 2).length,
  };
}
