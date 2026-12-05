import type { PageData } from "./analyze";
import type { CrawlerAccess } from "./robots";
import type { SchemaFinding } from "@/lib/schema/validate";

export type Category = "technical" | "content" | "schema" | "ai";
export type Severity = "critical" | "warning" | "notice";

export type Issue = {
  rule: string;
  category: Category;
  severity: Severity;
  title: string;
  why: string;
  fix: string;
  /** Affected URLs. Empty for site-wide issues. */
  pages: string[];
  siteWide: boolean;
};

export type PageSpeedResult = {
  strategy: "mobile" | "desktop";
  performance: number | null;
  lcpMs: number | null;
  cls: number | null;
  inpMs: number | null;
  tbtMs: number | null;
  fieldDataAvailable: boolean;
  error?: string;
};

/** Depth for pages found only in the sitemap (no internal link reached them). */
export const SITEMAP_ONLY_DEPTH = 99;

export type CrawledPage = PageData & { depth: number; inlinks: number; inSitemap: boolean };

export type AuditResult = {
  startUrl: string;
  crawledAt: string;
  pages: CrawledPage[];
  issues: Issue[];
  scores: Record<Category, number> & { overall: number };
  robots: { found: boolean; sitemaps: string[]; crawlerAccess: CrawlerAccess[] };
  sitemap: { found: boolean; urlCount: number; sources: string[] };
  llmsTxt: { found: boolean; bytes: number };
  schemaSummary: { typesFound: string[]; pagesWithSchema: number; findings: (SchemaFinding & { page: string })[] };
  pageSpeed: PageSpeedResult | null;
  stats: {
    pagesCrawled: number;
    avgResponseMs: number;
    avgWords: number;
    brokenPages: number;
    noindexPages: number;
    blockedByRobots: string[];
  };
};
