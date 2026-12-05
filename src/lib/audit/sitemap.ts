import { XMLParser } from "fast-xml-parser";

export type ParsedSitemap = { urls: string[]; childSitemaps: string[] };

const parser = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true });

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

/** Parse a `<urlset>` or `<sitemapindex>` document. Invalid XML yields empty lists. */
export function parseSitemap(xml: string): ParsedSitemap {
  try {
    const doc = parser.parse(xml) as {
      urlset?: { url?: { loc?: string } | { loc?: string }[] };
      sitemapindex?: { sitemap?: { loc?: string } | { loc?: string }[] };
    };
    const urls = asArray(doc.urlset?.url)
      .map((u) => String(u.loc ?? "").trim())
      .filter(Boolean);
    const childSitemaps = asArray(doc.sitemapindex?.sitemap)
      .map((s) => String(s.loc ?? "").trim())
      .filter(Boolean);
    return { urls, childSitemaps };
  } catch {
    return { urls: [], childSitemaps: [] };
  }
}
