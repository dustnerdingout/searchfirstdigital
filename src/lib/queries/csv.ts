import Papa from "papaparse";

export type ImportKind = "gsc" | "ads" | "ga4" | "local" | "youtube";

export const IMPORT_KINDS: Record<ImportKind, { label: string; how: string }> = {
  gsc: {
    label: "Google Search Console",
    how: "Search Console → Performance → Search results → Export → Download CSV. Use the Queries table, or a query + page export for page-level detail.",
  },
  ads: {
    label: "Google Ads search terms",
    how: "Google Ads → Insights and reports → Search terms → Download (CSV). Include Cost, Conversions and Conv. value columns.",
  },
  ga4: {
    label: "GA4 landing pages",
    how: "GA4 → Reports → Engagement → Landing page → Share → Download CSV. Add Session default channel group as a secondary dimension if you can.",
  },
  local: {
    label: "Local map pack ranks",
    how: "Export from your rank tracker (BrightLocal, Local Falcon, Whitespark…) with keyword and map pack position columns.",
  },
  youtube: {
    label: "YouTube search terms",
    how: "YouTube Studio → Analytics → Advanced mode → Traffic source: YouTube search → Export current view (CSV).",
  },
};

export type QueryRowInput = {
  source: ImportKind;
  query: string;
  page: string | null;
  clicks: number;
  impressions: number;
  position: number | null;
  cost: number;
  conversions: number;
  revenue: number;
};

export type LandingRowInput = {
  source: "ga4";
  page: string;
  channel: string | null;
  sessions: number;
  conversions: number;
  revenue: number;
};

export type ParsedImport =
  | { kind: Exclude<ImportKind, "ga4">; queryRows: QueryRowInput[]; landingRows: []; skipped: number }
  | { kind: "ga4"; queryRows: []; landingRows: LandingRowInput[]; skipped: number };

/** "1,234" → 1234, "$12.50" → 12.5, "3.4%" → 3.4, "--" → 0. */
export function parseNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? "")
    .replace(/[^\d.,-]/g, "")
    .replace(/,(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const ALIASES: Record<string, string[]> = {
  query: ["top queries", "query", "queries", "search term", "search terms", "search query", "keyword", "keywords", "search keyword"],
  page: ["page", "top pages", "landing page", "landing page plus query string", "url", "final url", "page path"],
  clicks: ["clicks", "url clicks"],
  impressions: ["impressions", "impr", "views", "impr."],
  position: ["position", "average position", "avg position", "map pack position", "local pack position", "map rank", "rank", "local rank", "grid rank"],
  cost: ["cost", "spend", "amount spent"],
  conversions: ["conversions", "conv", "key events", "all conversions", "leads"],
  revenue: ["conv value", "conversion value", "total revenue", "revenue", "purchase revenue", "all conv value"],
  sessions: ["sessions", "users", "total users"],
  channel: ["session default channel group", "default channel group", "channel", "session primary channel group"],
};

function mapHeaders(headers: string[]): Partial<Record<keyof typeof ALIASES, string>> {
  const mapping: Partial<Record<keyof typeof ALIASES, string>> = {};
  for (const [field, aliases] of Object.entries(ALIASES)) {
    const match = headers.find((h) => aliases.map(norm).includes(norm(h)));
    if (match) mapping[field as keyof typeof ALIASES] = match;
  }
  return mapping;
}

/** Guess what kind of export a CSV is from its headers. */
export function detectKind(headers: string[]): ImportKind | null {
  const set = new Set(headers.map(norm));
  const any = (...names: string[]) => names.some((n) => set.has(norm(n)));
  if (any("landing page", "landing page plus query string") && any("sessions", "key events", "users")) return "ga4";
  if (any("search term", "keyword") && any("cost", "conv value", "conversions")) return "ads";
  if (any("map pack position", "local pack position", "map rank", "local rank", "grid rank")) return "local";
  if (any("top queries", "query") && any("impressions", "position")) return "gsc";
  if (any("search term") && any("views")) return "youtube";
  return null;
}

/** Strip preamble lines some exports add above the header row (GA4, Ads). */
function trimPreamble(text: string): string {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  const start = lines.findIndex((l) => !l.startsWith("#") && l.split(",").length >= 2);
  return lines.slice(Math.max(0, start)).join("\n");
}

export function parseImport(text: string, forcedKind?: ImportKind): ParsedImport {
  const parsed = Papa.parse<Record<string, string>>(trimPreamble(text), {
    header: true,
    skipEmptyLines: true,
  });
  const headers = parsed.meta.fields ?? [];
  const kind = forcedKind ?? detectKind(headers);
  if (!kind) {
    throw new Error(
      `Couldn't tell what this export is. Columns found: ${headers.slice(0, 8).join(", ") || "none"}.`,
    );
  }
  const h = mapHeaders(headers);
  const get = (row: Record<string, string>, field: keyof typeof ALIASES) => (h[field] ? row[h[field]!] : undefined);
  let skipped = 0;

  if (kind === "ga4") {
    if (!h.page) throw new Error("GA4 export needs a Landing page column.");
    const landingRows: LandingRowInput[] = [];
    for (const row of parsed.data) {
      const page = String(get(row, "page") ?? "").trim();
      if (!page || /^(total|grand total)/i.test(page) || page === "(not set)") {
        skipped += 1;
        continue;
      }
      landingRows.push({
        source: "ga4",
        page,
        channel: get(row, "channel")?.trim() || null,
        sessions: parseNumber(get(row, "sessions")),
        conversions: parseNumber(get(row, "conversions")),
        revenue: parseNumber(get(row, "revenue")),
      });
    }
    return { kind, landingRows, queryRows: [], skipped };
  }

  if (!h.query) throw new Error("This export needs a query, keyword, or search term column.");
  const queryRows: QueryRowInput[] = [];
  for (const row of parsed.data) {
    const query = String(get(row, "query") ?? "").trim().toLowerCase();
    if (!query || /^(total|grand total)/i.test(query) || query === "(other)") {
      skipped += 1;
      continue;
    }
    const position = h.position ? parseNumber(get(row, "position")) : null;
    queryRows.push({
      source: kind,
      query,
      page: get(row, "page")?.trim() || null,
      clicks: parseNumber(get(row, "clicks")),
      impressions: parseNumber(get(row, "impressions")),
      position: position && position > 0 ? position : null,
      cost: parseNumber(get(row, "cost")),
      conversions: parseNumber(get(row, "conversions")),
      revenue: parseNumber(get(row, "revenue")),
    });
  }
  return { kind, queryRows, landingRows: [], skipped };
}
