import type { FetchLike } from "@/lib/audit/fetcher";
import { classifyQuery, PAGE_TYPE_INFO, type Classification, type Intent, type PageType } from "./classify";
import { expandSeed } from "./suggest";
import { coreTokens, normalizeQuery, slugify, stem, titleCase } from "./text";

export type KeywordInput = {
  query: string;
  /** Real demand when known (Search Console impressions). */
  impressions?: number;
  clicks?: number;
  position?: number;
  /** Autocomplete position, 0 = top. Used when no impressions exist. */
  suggestRank?: number;
  source: "autocomplete" | "search-console" | "manual";
};

export type MappedKeyword = KeywordInput & Classification & { weight: number };

export type Cluster = {
  id: string;
  name: string;
  primary: string;
  pageType: PageType;
  intent: Intent;
  stage: Classification["stage"];
  url: string;
  title: string;
  h1: string;
  schema: string[];
  keywords: MappedKeyword[];
  questions: string[];
  weight: number;
  priority: "high" | "medium" | "low";
  /** True when Search Console shows the site already ranks for this cluster. */
  existingCoverage: boolean;
  linksTo: string[];
};

export type IntentMap = {
  seed: string;
  location: string | null;
  generatedAt: string;
  keywordCount: number;
  hub: { name: string; url: string; title: string };
  clusters: Cluster[];
  intentMix: Record<Intent, number>;
  navigation: { label: string; url: string; children: { label: string; url: string }[] }[];
  sources: { autocomplete: number; searchConsole: number; manual: number };
};

/** Words that change intent but not topic. Stripped before clustering. */
const GENERIC = new Set(
  [
    "best", "top", "cheap", "affordable", "cost", "costs", "price", "prices", "pricing", "much", "near", "me",
    "nearby", "good", "review", "reviews", "rated", "company", "companies", "service", "services", "local",
    "professional", "2024", "2025", "2026", "average", "free", "estimate", "quote", "quotes",
  ].map(stem),
);

function weightOf(k: KeywordInput): number {
  if (k.impressions !== undefined) return Math.max(1, k.impressions);
  // Autocomplete rank 0..9 → weight 10..1.
  return Math.max(1, 10 - (k.suggestRank ?? 9));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  return inter / (a.size + b.size - inter);
}

/** Page types that can share one page (a FAQ answer can live on its guide). */
const MERGE_GROUP: Record<PageType, string> = {
  service: "service",
  pricing: "pricing",
  comparison: "comparison",
  guide: "guide",
  faq: "guide",
  location: "location",
  product: "product",
  brand: "brand",
};

export function clusterKeywords(
  keywords: KeywordInput[],
  seed: string,
  context: { brandTerms?: string[]; locations?: string[] } = {},
): { clusters: Cluster[]; mapped: MappedKeyword[] } {
  const seedTokens = new Set(coreTokens(seed));
  const deduped = new Map<string, KeywordInput>();
  for (const k of keywords) {
    const q = normalizeQuery(k.query);
    if (!q) continue;
    const prev = deduped.get(q);
    if (!prev) {
      deduped.set(q, { ...k, query: q });
      continue;
    }
    // Search Console data wins over autocomplete; impressions add up across sources.
    const merged = k.source === "search-console" ? { ...prev, ...k } : { ...k, ...prev };
    const impressions = (prev.impressions ?? 0) + (k.impressions ?? 0);
    deduped.set(q, { ...merged, query: q, impressions: impressions || undefined });
  }

  const mapped: MappedKeyword[] = [...deduped.values()]
    .map((k) => ({ ...k, ...classifyQuery(k.query, context), weight: weightOf(k) }))
    .sort((a, b) => b.weight - a.weight || a.query.length - b.query.length);

  type Working = { topic: Set<string>; group: string; members: MappedKeyword[] };
  const working: Working[] = [];
  const locationTokens = new Set((context.locations ?? []).flatMap((l) => coreTokens(l)));
  for (const k of mapped) {
    const topic = new Set(
      coreTokens(k.query, seedTokens).filter((t) => !GENERIC.has(t) && !locationTokens.has(t)),
    );
    const group = MERGE_GROUP[k.pageType];
    let best: Working | null = null;
    let bestScore = 0;
    for (const c of working) {
      if (c.group !== group) continue;
      const score = jaccard(topic, c.topic);
      if (score > bestScore) {
        best = c;
        bestScore = score;
      }
    }
    if (best && bestScore >= 0.5) {
      best.members.push(k);
    } else {
      working.push({ topic, group, members: [k] });
    }
  }

  const seedLabel = titleCase(normalizeQuery(seed));
  const seedSlug = slugify(seed);
  const usedUrls = new Set<string>();

  const clusters: Cluster[] = working.map((w, i) => {
    const members = w.members;
    const primaryKw = members[0];
    // Dominant page type by weight (a guide cluster with one FAQ stays a guide).
    const byType = new Map<PageType, number>();
    for (const m of members) byType.set(m.pageType, (byType.get(m.pageType) ?? 0) + m.weight);
    const pageType = [...byType.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const info = PAGE_TYPE_INFO[pageType];
    const topicWords = [...w.topic];

    const place = context.locations?.[0];
    const genericSuffix =
      pageType === "pricing" ? "cost" : pageType === "location" && place ? slugify(place) : pageType;
    const name =
      topicWords.length > 0
        ? titleCase(primaryKw.query)
        : pageType === "location" && place
          ? `${seedLabel} in ${titleCase(place)}`
          : `${seedLabel} ${info.label.toLowerCase()}`;
    const slugBase =
      topicWords.length > 0
        ? slugify(primaryKw.query)
        : pageType === "service"
          ? seedSlug
          : `${seedSlug}-${genericSuffix}`;
    let url = info.section ? `/${info.section}/${slugBase}` : `/${slugBase}`;
    if (pageType === "brand") url = "/about";
    let n = 2;
    while (usedUrls.has(url)) url = `${url.replace(/-\d+$/, "")}-${n++}`;
    usedUrls.add(url);

    const weight = members.reduce((sum, m) => sum + m.weight, 0);
    const commercialBoost = pageType === "service" || pageType === "pricing" || pageType === "location" ? 1.5 : 1;
    return {
      id: `c${i + 1}`,
      name,
      primary: primaryKw.query,
      pageType,
      intent: primaryKw.intent,
      stage: primaryKw.stage,
      url,
      title: titleCase(primaryKw.query).slice(0, 60),
      h1: titleCase(primaryKw.query),
      schema: info.schema,
      keywords: members,
      questions: members.filter((m) => m.question).map((m) => m.query).slice(0, 8),
      weight: Math.round(weight * commercialBoost),
      priority: "low",
      existingCoverage: members.some((m) => m.source === "search-console" && (m.position ?? 99) <= 20),
      linksTo: [],
    };
  });

  clusters.sort((a, b) => b.weight - a.weight);
  const top = clusters[0]?.weight ?? 1;
  for (const c of clusters) {
    c.priority = c.weight >= top * 0.5 ? "high" : c.weight >= top * 0.2 ? "medium" : "low";
  }
  return { clusters, mapped };
}

function buildLinks(clusters: Cluster[], hubUrl: string) {
  for (const c of clusters) {
    const siblings = clusters
      .filter((o) => o.id !== c.id && o.pageType === c.pageType)
      .slice(0, 3)
      .map((o) => o.url);
    // Funnel links: research pages point toward the money pages.
    const money =
      c.stage !== "decision"
        ? clusters.filter((o) => o.stage === "decision" && o.id !== c.id).slice(0, 2).map((o) => o.url)
        : [];
    c.linksTo = [...new Set([hubUrl, ...siblings, ...money])];
  }
}

function buildNavigation(clusters: Cluster[], hub: IntentMap["hub"]) {
  const sections = new Map<string, Cluster[]>();
  for (const c of clusters) {
    if (c.pageType === "brand") continue;
    const label = PAGE_TYPE_INFO[c.pageType].section || "pages";
    sections.set(label, [...(sections.get(label) ?? []), c]);
  }
  const order = ["services", "pricing", "locations", "compare", "guides", "faq", "products"];
  return [
    { label: hub.name, url: hub.url, children: [] },
    ...[...sections.entries()]
      .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
      .map(([section, items]) => ({
        label: titleCase(section),
        url: `/${section}`,
        children: items.slice(0, 8).map((c) => ({ label: c.name, url: c.url })),
      })),
  ];
}

export function buildIntentMapFromKeywords(
  seed: string,
  keywords: KeywordInput[],
  context: { location?: string; brandTerms?: string[] } = {},
): IntentMap {
  const locations = context.location ? [context.location] : [];
  const { clusters, mapped } = clusterKeywords(keywords, seed, { brandTerms: context.brandTerms, locations });
  const hub = {
    name: titleCase(normalizeQuery(seed)),
    url: `/${slugify(seed)}`,
    title: `${titleCase(normalizeQuery(seed))}: Services, Costs and Answers`.slice(0, 60),
  };
  // The hub absorbs the bare seed cluster so it isn't duplicated.
  const seedCluster = clusters.find((c) => c.url === `/services/${slugify(seed)}`);
  if (seedCluster) seedCluster.url = hub.url;
  buildLinks(clusters, hub.url);

  const intentMix: Record<Intent, number> = {
    transactional: 0,
    commercial: 0,
    informational: 0,
    navigational: 0,
    local: 0,
  };
  for (const k of mapped) intentMix[k.intent] += 1;

  return {
    seed: normalizeQuery(seed),
    location: context.location ?? null,
    generatedAt: new Date().toISOString(),
    keywordCount: mapped.length,
    hub,
    clusters,
    intentMix,
    navigation: buildNavigation(clusters, hub),
    sources: {
      autocomplete: mapped.filter((k) => k.source === "autocomplete").length,
      searchConsole: mapped.filter((k) => k.source === "search-console").length,
      manual: mapped.filter((k) => k.source === "manual").length,
    },
  };
}

/** Full pipeline: Autocomplete expansion + optional Search Console and manual keywords. */
export async function buildIntentMap(input: {
  seed: string;
  location?: string;
  brandTerms?: string[];
  manualKeywords?: string[];
  searchConsoleRows?: { query: string; impressions: number; clicks: number; position: number | null }[];
  fetchImpl?: FetchLike;
  deep?: boolean;
}): Promise<IntentMap> {
  const suggestions = await expandSeed(input.seed, {
    location: input.location,
    fetchImpl: input.fetchImpl,
    deep: input.deep,
  });
  const seedTokens = coreTokens(input.seed);
  const relevant = (q: string) => {
    const t = new Set(coreTokens(q));
    return seedTokens.some((s) => t.has(s));
  };
  const keywords: KeywordInput[] = [
    { query: input.seed, source: "manual", suggestRank: 0 },
    ...suggestions.map((s) => ({ query: s.query, suggestRank: s.rank, source: "autocomplete" as const })),
    ...(input.manualKeywords ?? []).map((q) => ({ query: q, source: "manual" as const, suggestRank: 3 })),
    ...(input.searchConsoleRows ?? [])
      .filter((r) => relevant(r.query))
      .map((r) => ({
        query: r.query,
        impressions: r.impressions,
        clicks: r.clicks,
        position: r.position ?? undefined,
        source: "search-console" as const,
      })),
  ];
  return buildIntentMapFromKeywords(input.seed, keywords, {
    location: input.location,
    brandTerms: input.brandTerms,
  });
}
