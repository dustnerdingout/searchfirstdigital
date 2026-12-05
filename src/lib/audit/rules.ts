import { validateJsonLd } from "@/lib/schema/validate";
import { LOCAL_TYPES } from "@/lib/schema/definitions";
import { urlKey } from "@/lib/util/url";
import { SITEMAP_ONLY_DEPTH, type AuditResult, type Category, type CrawledPage, type Issue, type Severity } from "./types";

type RuleInput = Omit<AuditResult, "issues" | "scores" | "stats" | "schemaSummary" | "crawledAt">;

type Draft = Omit<Issue, "pages" | "siteWide"> & { pages?: string[] };

const isIndexablePage = (p: CrawledPage) =>
  p.status >= 200 && p.status < 300 && !p.error && /html/i.test(p.contentType || "html");

const noindex = (p: CrawledPage) => /noindex/.test(p.metaRobots) || /noindex/i.test(p.xRobotsTag);

function pageRule(
  pages: CrawledPage[],
  test: (p: CrawledPage) => boolean,
  draft: Omit<Draft, "pages">,
): Issue | null {
  const hits = pages.filter(test).map((p) => p.url);
  return hits.length ? { ...draft, pages: hits, siteWide: false } : null;
}

function siteRule(condition: boolean, draft: Omit<Draft, "pages">): Issue | null {
  return condition ? { ...draft, pages: [], siteWide: true } : null;
}

function duplicates(pages: CrawledPage[], pick: (p: CrawledPage) => string): string[] {
  const groups = new Map<string, string[]>();
  for (const p of pages) {
    const value = pick(p).trim().toLowerCase();
    if (!value) continue;
    groups.set(value, [...(groups.get(value) ?? []), p.url]);
  }
  return [...groups.values()].filter((urls) => urls.length > 1).flat();
}

export function runRules(input: RuleInput): Issue[] {
  const all = input.pages;
  const ok = all.filter(isIndexablePage);
  const indexable = ok.filter((p) => !noindex(p));
  const home = all.find((p) => p.depth === 0);
  const issues: (Issue | null)[] = [];
  const brokenUrls = new Set(all.filter((p) => p.status >= 400 || p.status === 0).map((p) => urlKey(p.url)));

  // ── Technical ────────────────────────────────────────────────────────────
  issues.push(
    pageRule(all, (p) => p.status >= 400 || p.status === 0, {
      rule: "broken-page",
      category: "technical",
      severity: "critical",
      title: "Pages return errors",
      why: "Search engines drop error pages and AI crawlers can't cite them. Links pointing here waste authority.",
      fix: "Restore the page or 301 redirect it to the closest live page, then update internal links.",
    }),
    pageRule(ok, (p) => p.internalLinks.some((l) => brokenUrls.has(urlKey(l.href))), {
      rule: "links-to-broken",
      category: "technical",
      severity: "warning",
      title: "Internal links point to broken pages",
      why: "Dead internal links leak crawl budget and frustrate visitors.",
      fix: "Update or remove links to the broken URLs listed in this audit.",
    }),
    pageRule(all, (p) => p.redirects.length > 1, {
      rule: "redirect-chain",
      category: "technical",
      severity: "warning",
      title: "Redirect chains",
      why: "Each hop slows crawling and dilutes link signals.",
      fix: "Point links and redirects straight at the final URL in one hop.",
    }),
    pageRule(ok, noindex, {
      rule: "noindex",
      category: "technical",
      severity: "warning",
      title: "Pages set to noindex",
      why: "These pages are hidden from search and AI answers. Fine for thank-you or login pages, harmful anywhere else.",
      fix: "Remove `noindex` from any page you want found.",
    }),
    pageRule(indexable, (p) => !p.canonical, {
      rule: "missing-canonical",
      category: "technical",
      severity: "notice",
      title: "No canonical tag",
      why: "Without a canonical, duplicate URL versions (tracking parameters, trailing slashes) can compete with each other.",
      fix: 'Add `<link rel="canonical" href="…">` pointing to the preferred URL.',
    }),
    pageRule(
      indexable,
      (p) => !!p.canonical && urlKey(p.canonical) !== urlKey(p.finalUrl),
      {
        rule: "canonical-elsewhere",
        category: "technical",
        severity: "notice",
        title: "Canonical points to a different URL",
        why: "The page asks engines to index another URL instead. Correct for duplicates, a ranking killer if accidental.",
        fix: "Confirm each of these is meant to defer to its canonical target. Otherwise make it self-referencing.",
      },
    ),
    pageRule(ok, (p) => p.timeMs > 1500, {
      rule: "slow-response",
      category: "technical",
      severity: "warning",
      title: "Slow server response (over 1.5s)",
      why: "Slow responses hurt Core Web Vitals and reduce how many pages crawlers fetch.",
      fix: "Add caching or a CDN, and check hosting and heavy server-side work on these pages.",
    }),
    pageRule(ok, (p) => !p.viewport, {
      rule: "no-viewport",
      category: "technical",
      severity: "warning",
      title: "Not mobile friendly (no viewport tag)",
      why: "Google indexes the mobile version of your site first.",
      fix: 'Add `<meta name="viewport" content="width=device-width, initial-scale=1">`.',
    }),
    pageRule(ok, (p) => p.wordCount < 50 && p.scriptCount >= 8, {
      rule: "js-dependent",
      category: "technical",
      severity: "warning",
      title: "Content may depend on JavaScript to render",
      why: "Most AI crawlers do not run JavaScript, so they see an almost empty page.",
      fix: "Server-render or pre-render key content so it's in the initial HTML.",
    }),
    pageRule(ok, (p) => p.depth > 3 && p.depth !== SITEMAP_ONLY_DEPTH, {
      rule: "deep-page",
      category: "technical",
      severity: "notice",
      title: "Pages buried more than 3 clicks deep",
      why: "Deep pages get crawled less and are treated as less important.",
      fix: "Link to these from hub pages or navigation so they're within 3 clicks of the home page.",
    }),
    pageRule(indexable, (p) => p.inSitemap && p.inlinks === 0 && p.depth !== 0, {
      rule: "orphan-page",
      category: "technical",
      severity: "warning",
      title: "Orphan pages (in sitemap, no internal links)",
      why: "Pages nobody links to look unimportant and rarely rank.",
      fix: "Add contextual links from related pages in the same topic cluster.",
    }),
    siteRule(!input.sitemap.found, {
      rule: "no-sitemap",
      category: "technical",
      severity: "warning",
      title: "No XML sitemap found",
      why: "Sitemaps help engines discover new and updated pages quickly.",
      fix: "Publish /sitemap.xml and reference it in robots.txt.",
    }),
    siteRule(input.sitemap.found && input.robots.sitemaps.length === 0, {
      rule: "sitemap-not-in-robots",
      category: "technical",
      severity: "notice",
      title: "Sitemap not listed in robots.txt",
      why: "Listing it in robots.txt lets every crawler find it, not just ones you submit to.",
      fix: "Add `Sitemap: https://yourdomain.com/sitemap.xml` to robots.txt.",
    }),
  );

  // ── Content ──────────────────────────────────────────────────────────────
  const dupTitles = new Set(duplicates(indexable, (p) => p.title));
  const dupDescriptions = new Set(duplicates(indexable, (p) => p.metaDescription));
  issues.push(
    pageRule(indexable, (p) => !p.title, {
      rule: "missing-title",
      category: "content",
      severity: "critical",
      title: "Missing title tag",
      why: "The title is the strongest on-page relevance signal and the headline in search results.",
      fix: "Write a unique title that leads with the main query the page should rank for.",
    }),
    pageRule(indexable, (p) => p.title.length > 60, {
      rule: "long-title",
      category: "content",
      severity: "notice",
      title: "Titles longer than 60 characters",
      why: "Long titles get cut off in results.",
      fix: "Keep titles near 50 to 60 characters with the main query first.",
    }),
    pageRule(indexable, (p) => dupTitles.has(p.url), {
      rule: "duplicate-title",
      category: "content",
      severity: "warning",
      title: "Duplicate titles",
      why: "Pages with the same title compete for the same queries (cannibalization).",
      fix: "Give each page a distinct title tied to its own search intent.",
    }),
    pageRule(indexable, (p) => !p.metaDescription, {
      rule: "missing-description",
      category: "content",
      severity: "warning",
      title: "Missing meta description",
      why: "Engines write their own snippet, often a poor one, which lowers click-through.",
      fix: "Write a 140 to 160 character description that answers the query and gives a reason to click.",
    }),
    pageRule(indexable, (p) => dupDescriptions.has(p.url), {
      rule: "duplicate-description",
      category: "content",
      severity: "notice",
      title: "Duplicate meta descriptions",
      why: "Repeated descriptions make pages look interchangeable.",
      fix: "Write a unique description per page.",
    }),
    pageRule(indexable, (p) => p.h1s.length === 0, {
      rule: "missing-h1",
      category: "content",
      severity: "warning",
      title: "Missing H1 heading",
      why: "The H1 tells people and machines what the page is about.",
      fix: "Add one H1 that states the page topic in plain words.",
    }),
    pageRule(indexable, (p) => p.h1s.length > 1, {
      rule: "multiple-h1",
      category: "content",
      severity: "notice",
      title: "More than one H1",
      why: "Multiple H1s blur the main topic.",
      fix: "Keep one H1 and turn the rest into H2s.",
    }),
    pageRule(indexable, (p) => p.depth !== 0 && p.wordCount > 0 && p.wordCount < 250, {
      rule: "thin-content",
      category: "content",
      severity: "notice",
      title: "Thin content (under 250 words)",
      why: "Short pages rarely answer a query fully, so they struggle to rank or get cited.",
      fix: "Expand with specifics: process, pricing factors, FAQs, proof. Or merge into a stronger page.",
    }),
    pageRule(indexable, (p) => p.images.some((i) => i.alt === null), {
      rule: "missing-alt",
      category: "content",
      severity: "notice",
      title: "Images missing alt text",
      why: "Alt text feeds image search and accessibility tools.",
      fix: "Describe each meaningful image in a short phrase. Use empty alt for decorative images.",
    }),
    pageRule(indexable, (p) => !p.lang, {
      rule: "missing-lang",
      category: "content",
      severity: "notice",
      title: "Missing language attribute",
      why: "Helps engines serve the page to the right audience.",
      fix: 'Add `lang="en"` (or your language) to the `<html>` tag.',
    }),
  );

  // ── Schema & entity clarity ──────────────────────────────────────────────
  const allTypes = new Set(ok.flatMap((p) => [...p.jsonLd.flatMap((b) => b.types), ...p.microdataTypes]));
  const hasOrg = [...allTypes].some((t) => t === "Organization" || t === "Corporation" || LOCAL_TYPES.has(t));
  const homeTypes = new Set(home ? home.jsonLd.flatMap((b) => b.types) : []);
  issues.push(
    pageRule(ok, (p) => p.jsonLd.some((b) => b.parseError), {
      rule: "invalid-jsonld",
      category: "schema",
      severity: "critical",
      title: "Broken JSON-LD (won't parse)",
      why: "Engines ignore the whole block, so none of its facts count.",
      fix: "Fix the JSON syntax. Use the Schema tool to validate before publishing.",
    }),
    pageRule(ok, (p) => p.jsonLd.some((b) => !b.parseError && validateJsonLd(b.raw).some((f) => f.level === "error")), {
      rule: "schema-errors",
      category: "schema",
      severity: "warning",
      title: "Structured data missing required properties",
      why: "Incomplete schema isn't eligible for rich results and gives AI engines partial facts.",
      fix: "Open the Schema tab for the exact missing properties per page.",
    }),
    siteRule(!hasOrg, {
      rule: "no-organization",
      category: "schema",
      severity: "warning",
      title: "No Organization or LocalBusiness schema",
      why: "Without it, engines guess who runs the site. This is the main source of AI mistakes about a business.",
      fix: "Add Organization (or LocalBusiness) JSON-LD to the home page with name, logo, contact and sameAs profiles.",
    }),
    siteRule(!!home && !homeTypes.has("WebSite"), {
      rule: "no-website-schema",
      category: "schema",
      severity: "notice",
      title: "No WebSite schema on the home page",
      why: "Helps Google show the correct site name.",
      fix: "Add WebSite JSON-LD with your site name and URL.",
    }),
    siteRule(
      hasOrg &&
        !ok.some((p) =>
          p.jsonLd.some((b) => {
            const raw = JSON.stringify(b.raw ?? "");
            return raw.includes('"sameAs"');
          }),
        ),
      {
        rule: "no-sameas",
        category: "schema",
        severity: "warning",
        title: "Organization schema has no sameAs profiles",
        why: "sameAs links connect your site to profiles AI engines already trust, so they can confirm the facts.",
        fix: "List Google Business Profile, LinkedIn, social and directory profiles in sameAs.",
      },
    ),
  );

  // ── AI answer-engine readiness ──────────────────────────────────────────
  const blockedSearch = input.robots.crawlerAccess.filter(
    (c) => !c.allowed && ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot", "ChatGPT-User"].includes(c.agent),
  );
  const blockedTraining = input.robots.crawlerAccess.filter(
    (c) => !c.allowed && !blockedSearch.includes(c),
  );
  const questionPages = indexable.filter((p) => p.questionHeadings > 0).length;
  issues.push(
    siteRule(blockedSearch.length > 0, {
      rule: "ai-search-blocked",
      category: "ai",
      severity: "critical",
      title: `robots.txt blocks ${blockedSearch.map((c) => c.agent).join(", ")}`,
      why: "Blocked engines can't read or cite your pages in their answers.",
      fix: "Remove the Disallow rules for these user agents in robots.txt.",
    }),
    siteRule(blockedTraining.length > 0, {
      rule: "ai-training-blocked",
      category: "ai",
      severity: "notice",
      title: `robots.txt blocks AI training bots (${blockedTraining.map((c) => c.agent).join(", ")})`,
      why: "A valid business choice. It can reduce how well models know your brand over time.",
      fix: "Keep the block if intentional. Otherwise allow these agents.",
    }),
    siteRule(!input.llmsTxt.found, {
      rule: "no-llms-txt",
      category: "ai",
      severity: "notice",
      title: "No llms.txt file",
      why: "An emerging convention that gives AI tools a clean summary and map of your key pages.",
      fix: "Publish /llms.txt with a short description of the business and links to your most important pages.",
    }),
    siteRule(ok.length > 0 && !ok.some((p) => p.hasPhone || p.hasAddress), {
      rule: "no-contact-facts",
      category: "ai",
      severity: "warning",
      title: "No phone number or address found in page text",
      why: "AI engines cross-check business facts. Missing contact details make the business harder to verify.",
      fix: "Show the phone and address in plain text in the footer or contact page, matching your Google Business Profile.",
    }),
    siteRule(indexable.length >= 3 && questionPages / indexable.length < 0.2, {
      rule: "few-question-headings",
      category: "ai",
      severity: "notice",
      title: "Few question-style headings",
      why: "AI answers are built from passages that directly answer a question. Question headings make those passages easy to lift.",
      fix: "Add H2s phrased as real customer questions, each followed by a direct 2 to 3 sentence answer.",
    }),
    pageRule(indexable, (p) => !p.openGraph["og:title"] && !p.openGraph["og:description"], {
      rule: "missing-open-graph",
      category: "ai",
      severity: "notice",
      title: "No Open Graph tags",
      why: "Controls how pages appear when shared and gives machines a clean summary.",
      fix: "Add og:title, og:description and og:image.",
    }),
  );

  return issues.filter((i): i is Issue => i !== null);
}

const WEIGHT: Record<Severity, number> = { critical: 18, warning: 7, notice: 2 };

export function scoreIssues(issues: Issue[], pageCount: number): AuditResult["scores"] {
  const categories: Category[] = ["technical", "content", "schema", "ai"];
  const scores = {} as Record<Category, number>;
  for (const category of categories) {
    let penalty = 0;
    for (const issue of issues.filter((i) => i.category === category)) {
      const share = issue.siteWide ? 1 : 0.35 + 0.65 * Math.min(1, issue.pages.length / Math.max(1, pageCount));
      penalty += WEIGHT[issue.severity] * share;
    }
    scores[category] = Math.max(0, Math.round(100 - penalty));
  }
  const overall = Math.round(
    scores.technical * 0.3 + scores.content * 0.25 + scores.schema * 0.2 + scores.ai * 0.25,
  );
  return { ...scores, overall };
}
