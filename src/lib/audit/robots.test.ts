import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowed, parseRobots } from "./robots";
import { parseSitemap } from "./sitemap";

test("longest matching rule wins and Allow breaks ties", () => {
  const robots = parseRobots(`
User-agent: *
Disallow: /shop
Allow: /shop/public
Disallow: /*.pdf$
`);
  assert.equal(isAllowed(robots, "AnyBot", "/shop/cart"), false);
  assert.equal(isAllowed(robots, "AnyBot", "/shop/public/item"), true);
  assert.equal(isAllowed(robots, "AnyBot", "/files/a.pdf"), false);
  assert.equal(isAllowed(robots, "AnyBot", "/files/a.pdf?x=1"), true);
  assert.equal(isAllowed(robots, "AnyBot", "/"), true);
});

test("a specific user-agent group overrides the wildcard group", () => {
  const robots = parseRobots(`
User-agent: *
Disallow:

User-agent: GPTBot
User-agent: CCBot
Disallow: /
`);
  assert.equal(isAllowed(robots, "GPTBot", "/"), false);
  assert.equal(isAllowed(robots, "CCBot", "/a"), false);
  assert.equal(isAllowed(robots, "Googlebot", "/a"), true);
});

test("collects sitemap lines", () => {
  const robots = parseRobots("Sitemap: https://a.com/s1.xml\nUser-agent: *\nDisallow: /x\nsitemap: https://a.com/s2.xml");
  assert.deepEqual(robots.sitemaps, ["https://a.com/s1.xml", "https://a.com/s2.xml"]);
});

test("parses urlsets and sitemap indexes", () => {
  const index = parseSitemap(
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://a.com/1.xml</loc></sitemap></sitemapindex>`,
  );
  assert.deepEqual(index.childSitemaps, ["https://a.com/1.xml"]);
  const single = parseSitemap(`<urlset><url><loc> https://a.com/ </loc></url></urlset>`);
  assert.deepEqual(single.urls, ["https://a.com/"]);
  assert.deepEqual(parseSitemap("not xml <<").urls, []);
});
