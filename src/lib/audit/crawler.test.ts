import { test } from "node:test";
import assert from "node:assert/strict";
import { crawlSite } from "./crawler";
import type { FetchLike } from "./fetcher";

type Fixture = { status?: number; type?: string; body?: string; location?: string };

function fakeSite(routes: Record<string, Fixture>): FetchLike {
  return async (input: string) => {
    const url = new URL(input);
    const route = routes[`${url.pathname}${url.search}`];
    if (!route) return new Response("not found", { status: 404, headers: { "content-type": "text/html" } });
    const headers = new Headers({ "content-type": route.type ?? "text/html; charset=utf-8" });
    if (route.location) headers.set("location", route.location);
    return new Response(route.body ?? "", { status: route.status ?? 200, headers });
  };
}

const layout = (title: string, body: string, head = "") => `<!doctype html><html lang="en"><head>
<title>${title}</title><meta name="viewport" content="width=device-width">
<meta name="description" content="${title} description that is long enough to be useful for searchers.">
${head}</head><body>${body}<footer>Call (555) 123-4567</footer></body></html>`;

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");

const SITE: Record<string, Fixture> = {
  "/robots.txt": {
    type: "text/plain",
    body: "User-agent: *\nDisallow: /private\n\nUser-agent: PerplexityBot\nDisallow: /\n\nSitemap: https://example.com/sitemap.xml",
  },
  "/sitemap.xml": {
    type: "application/xml",
    body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      <url><loc>https://example.com/</loc></url>
      <url><loc>https://example.com/services</loc></url>
      <url><loc>https://example.com/orphan</loc></url>
    </urlset>`,
  },
  "/": {
    body: layout(
      "Home",
      `<h1>Home</h1><a href="/services">Services</a><a href="/about">About</a><a href="/old">Old</a>
       <a href="/private/x">Private</a><a href="/missing">Missing</a><p>${words(400)}</p>`,
      `<link rel="canonical" href="https://example.com/">
       <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Ex","url":"https://example.com"}</script>`,
    ),
  },
  "/services": {
    body: layout("Services", `<h1>Services</h1><h2>How much does it cost?</h2><p>${words(300)}</p><img src="a.png">`),
  },
  "/about": { body: layout("Services", `<h1>About</h1><h1>Again</h1><p>${words(100)}</p>`) },
  "/old": { status: 301, location: "/old2" },
  "/old2": { status: 301, location: "/services" },
  "/orphan": { body: layout("Orphan", `<h1>Orphan</h1><p>${words(300)}</p>`) },
  "/private/x": { body: layout("Private", "<h1>Private</h1>") },
};

test("crawls a site and flags the expected issues", async () => {
  const result = await crawlSite("example.com", { fetchImpl: fakeSite(SITE), skipPageSpeed: true });
  const rules = new Set(result.issues.map((i) => i.rule));
  const paths = result.pages.map((p) => new URL(p.url).pathname).sort();

  assert.deepEqual(paths, ["/", "/about", "/missing", "/old", "/orphan", "/services"]);
  assert.ok(result.stats.blockedByRobots.some((u) => u.includes("/private")), "respects robots.txt");
  assert.equal(result.sitemap.found, true);
  assert.equal(result.robots.crawlerAccess.find((c) => c.agent === "PerplexityBot")?.allowed, false);
  assert.equal(result.robots.crawlerAccess.find((c) => c.agent === "Googlebot")?.allowed, true);

  for (const expected of [
    "broken-page",
    "links-to-broken",
    "redirect-chain",
    "duplicate-title",
    "multiple-h1",
    "thin-content",
    "missing-alt",
    "orphan-page",
    "ai-search-blocked",
    "no-llms-txt",
    "no-sameas",
    "no-website-schema",
  ]) {
    assert.ok(rules.has(expected), `expected rule ${expected}`);
  }
  assert.ok(!rules.has("no-organization"), "Organization schema was present");
  assert.ok(!rules.has("no-contact-facts"), "phone number was present");

  const orphan = result.pages.find((p) => p.url.endsWith("/orphan"))!;
  assert.equal(orphan.inlinks, 0);
  assert.equal(orphan.inSitemap, true);

  for (const value of Object.values(result.scores)) {
    assert.ok(value >= 0 && value <= 100);
  }
  assert.ok(result.scores.ai < 100);
});

test("respects the page limit", async () => {
  const result = await crawlSite("https://example.com", {
    fetchImpl: fakeSite(SITE),
    skipPageSpeed: true,
    maxPages: 2,
  });
  assert.equal(result.pages.length, 2);
});

test("handles a site with no robots.txt or sitemap", async () => {
  const result = await crawlSite("https://example.com", {
    fetchImpl: fakeSite({ "/": { body: layout("Only", `<h1>Only</h1><p>${words(300)}</p>`) } }),
    skipPageSpeed: true,
  });
  const rules = new Set(result.issues.map((i) => i.rule));
  assert.equal(result.robots.found, false);
  assert.ok(rules.has("no-sitemap"));
  assert.ok(rules.has("no-organization"));
  assert.ok(result.robots.crawlerAccess.every((c) => c.allowed));
});
