import { analyzePage } from "./analyze";
import { CRAWLER_USER_AGENT, fetchResource, type FetchLike } from "./fetcher";
import { crawlerAccess, isAllowed, parseRobots, type ParsedRobots } from "./robots";
import { parseSitemap } from "./sitemap";
import { runPageSpeed } from "./pagespeed";
import { runRules, scoreIssues } from "./rules";
import { SITEMAP_ONLY_DEPTH, type AuditResult, type CrawledPage, type PageSpeedResult } from "./types";
import { looksLikePage, sameSite, toStartUrl, urlKey } from "@/lib/util/url";
import { validateJsonLd } from "@/lib/schema/validate";

export type CrawlOptions = {
  maxPages?: number;
  concurrency?: number;
  fetchImpl?: FetchLike;
  pageSpeedApiKey?: string;
  /** Skip the PageSpeed call (tests, or when offline). */
  skipPageSpeed?: boolean;
  onProgress?: (crawled: number, queued: number) => void | Promise<void>;
};

async function loadSitemapUrls(
  origin: string,
  robots: ParsedRobots | null,
  fetchImpl: FetchLike | undefined,
  limit: number,
): Promise<{ urls: string[]; sources: string[]; found: boolean }> {
  const queue = robots?.sitemaps.length ? [...robots.sitemaps] : [`${origin}/sitemap.xml`];
  const seen = new Set<string>();
  const urls: string[] = [];
  const sources: string[] = [];
  let found = false;
  while (queue.length && seen.size < 10 && urls.length < limit * 5) {
    const next = queue.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    const res = await fetchResource(next, { fetchImpl, timeoutMs: 15_000 });
    if (res.status !== 200 || !res.body.includes("<")) continue;
    const parsed = parseSitemap(res.body);
    if (parsed.urls.length || parsed.childSitemaps.length) {
      found = true;
      sources.push(next);
    }
    urls.push(...parsed.urls);
    queue.push(...parsed.childSitemaps);
  }
  return { urls, sources, found };
}

/** Crawl a site breadth-first and produce a full dual-engine audit. */
export async function crawlSite(input: string, options: CrawlOptions = {}): Promise<AuditResult> {
  const startUrl = toStartUrl(input);
  const maxPages = Math.max(1, Math.min(options.maxPages ?? 50, 500));
  const concurrency = Math.max(1, Math.min(options.concurrency ?? 4, 8));
  const fetchImpl = options.fetchImpl;
  const origin = new URL(startUrl).origin;

  const robotsRes = await fetchResource(`${origin}/robots.txt`, { fetchImpl, timeoutMs: 10_000 });
  const robots =
    robotsRes.status === 200 && !/html/i.test(robotsRes.contentType) ? parseRobots(robotsRes.body) : null;

  const llmsRes = await fetchResource(`${origin}/llms.txt`, { fetchImpl, timeoutMs: 10_000 });
  const llmsFound = llmsRes.status === 200 && llmsRes.body.trim().length > 0 && !/html/i.test(llmsRes.contentType);

  const sitemap = await loadSitemapUrls(origin, robots, fetchImpl, maxPages);
  const sitemapKeys = new Set(sitemap.urls.map((u) => urlKey(u)));

  const queued = new Map<string, { url: string; depth: number }>();
  const pages = new Map<string, CrawledPage>();
  const inlinks = new Map<string, number>();
  const blockedByRobots: string[] = [];
  const queue: { url: string; depth: number }[] = [];

  const enqueue = (url: string, depth: number) => {
    if (!sameSite(url, startUrl) || !looksLikePage(url)) return;
    const key = urlKey(url);
    if (queued.has(key)) return;
    const path = `${new URL(url).pathname}${new URL(url).search}`;
    if (robots && !isAllowed(robots, CRAWLER_USER_AGENT, path)) {
      if (blockedByRobots.length < 50) blockedByRobots.push(url);
      return;
    }
    queued.set(key, { url, depth });
    queue.push({ url, depth });
  };

  enqueue(startUrl, 0);
  // Sitemap URLs join at SITEMAP_ONLY_DEPTH; real depth is corrected if found via links.
  for (const url of sitemap.urls.slice(0, maxPages * 2)) enqueue(url, SITEMAP_ONLY_DEPTH);

  let active = 0;
  const worker = async () => {
    while (pages.size < maxPages) {
      if (!queue.length) {
        if (active === 0) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
        continue;
      }
      // Prefer link-discovered pages (lowest depth) so the crawl mirrors site structure.
      queue.sort((a, b) => a.depth - b.depth);
      const item = queue.shift()!;
      const key = urlKey(item.url);
      if (pages.has(key)) continue;
      active += 1;
      const res = await fetchResource(item.url, { fetchImpl }).finally(() => {
        active -= 1;
      });
      const data = analyzePage(res);
      const page: CrawledPage = {
        ...data,
        // A link may have lowered this page's depth while it was in flight.
        depth: Math.min(item.depth, queued.get(key)?.depth ?? item.depth),
        inlinks: 0,
        inSitemap: sitemapKeys.has(key),
      };
      if (pages.size >= maxPages) break;
      pages.set(key, page);
      for (const link of data.internalLinks) {
        const linkKey = urlKey(link.href);
        if (linkKey !== key) inlinks.set(linkKey, (inlinks.get(linkKey) ?? 0) + 1);
        const crawledTarget = pages.get(linkKey);
        if (crawledTarget && crawledTarget.depth > item.depth + 1) crawledTarget.depth = item.depth + 1;
        const existing = queued.get(linkKey);
        if (existing && existing.depth > item.depth + 1) {
          existing.depth = item.depth + 1;
          const pending = queue.find((q) => urlKey(q.url) === linkKey);
          if (pending) pending.depth = item.depth + 1;
        }
        enqueue(link.href, item.depth + 1);
      }
      await options.onProgress?.(pages.size, queue.length);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));

  const crawled = [...pages.entries()].map(([key, page]) => ({
    ...page,
    inlinks: inlinks.get(key) ?? 0,
  }));

  let pageSpeed: PageSpeedResult | null = null;
  if (!options.skipPageSpeed) {
    pageSpeed = await runPageSpeed(startUrl, {
      apiKey: options.pageSpeedApiKey,
      fetchImpl,
    });
  }

  const robotsSummary = {
    found: robots !== null,
    sitemaps: robots?.sitemaps ?? [],
    crawlerAccess: crawlerAccess(robots),
  };
  const sitemapSummary = { found: sitemap.found, urlCount: sitemap.urls.length, sources: sitemap.sources };
  const llmsTxt = { found: llmsFound, bytes: llmsFound ? llmsRes.bytes : 0 };

  const issues = runRules({
    startUrl,
    pages: crawled,
    robots: robotsSummary,
    sitemap: sitemapSummary,
    llmsTxt,
    pageSpeed,
  });

  if (pageSpeed && pageSpeed.performance !== null && pageSpeed.performance < 50) {
    issues.push({
      rule: "poor-pagespeed",
      category: "technical",
      severity: "warning",
      title: `Mobile performance score is ${pageSpeed.performance}/100`,
      why: "Slow mobile pages lose rankings and visitors, especially on Core Web Vitals.",
      fix: "Compress images, defer non-critical scripts, and cut unused CSS and JS on the home page first.",
      pages: [startUrl],
      siteWide: false,
    });
  }

  const ok = crawled.filter((p) => p.status >= 200 && p.status < 300);
  const typesFound = new Set<string>();
  const findings: AuditResult["schemaSummary"]["findings"] = [];
  for (const page of ok) {
    for (const block of page.jsonLd) {
      block.types.forEach((t) => typesFound.add(t));
      if (!block.parseError) {
        for (const f of validateJsonLd(block.raw)) findings.push({ ...f, page: page.url });
      }
    }
    page.microdataTypes.forEach((t) => typesFound.add(t));
  }

  const avg = (values: number[]) =>
    values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

  return {
    startUrl,
    crawledAt: new Date().toISOString(),
    pages: crawled,
    issues,
    scores: scoreIssues(issues, Math.max(1, ok.length)),
    robots: robotsSummary,
    sitemap: sitemapSummary,
    llmsTxt,
    schemaSummary: {
      typesFound: [...typesFound].sort(),
      pagesWithSchema: ok.filter((p) => p.jsonLd.length > 0 || p.microdataTypes.length > 0).length,
      findings,
    },
    pageSpeed,
    stats: {
      pagesCrawled: crawled.length,
      avgResponseMs: avg(ok.map((p) => p.timeMs)),
      avgWords: avg(ok.map((p) => p.wordCount)),
      brokenPages: crawled.filter((p) => p.status >= 400 || p.status === 0).length,
      noindexPages: ok.filter((p) => /noindex/.test(p.metaRobots) || /noindex/i.test(p.xRobotsTag)).length,
      blockedByRobots,
    },
  };
}
