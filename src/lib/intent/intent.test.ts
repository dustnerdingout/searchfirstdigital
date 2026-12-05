import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyQuery } from "./classify";
import { buildIntentMap, buildIntentMapFromKeywords } from "./map";
import { expansionPrompts } from "./suggest";
import { slugify, stem } from "./text";
import type { FetchLike } from "@/lib/audit/fetcher";

test("classifies common query shapes", () => {
  assert.equal(classifyQuery("roof repair near me").intent, "local");
  assert.equal(classifyQuery("roof repair austin", { locations: ["Austin"] }).pageType, "location");
  assert.equal(classifyQuery("how much does roof repair cost").pageType, "pricing");
  assert.equal(classifyQuery("how to fix a leaking roof").intent, "informational");
  assert.equal(classifyQuery("best roofing companies").pageType, "comparison");
  assert.equal(classifyQuery("metal vs shingle roof").intent, "commercial");
  assert.equal(classifyQuery("roof replacement").pageType, "service");
  assert.equal(classifyQuery("acme roofing login", { brandTerms: ["acme"] }).intent, "navigational");
});

test("stems and slugs predictably", () => {
  assert.equal(stem("roofers"), "roofer");
  assert.equal(stem("repairs"), "repair");
  assert.equal(slugify("How Much Does Roof Repair Cost?"), "how-much-does-roof-repair-cost");
});

test("builds clusters, URLs, and internal links from keywords", () => {
  const map = buildIntentMapFromKeywords(
    "roof repair",
    [
      { query: "roof repair", source: "manual", suggestRank: 0 },
      { query: "roof repair cost", source: "autocomplete", suggestRank: 0 },
      { query: "roof repair price", source: "autocomplete", suggestRank: 2 },
      { query: "how much does roof repair cost", source: "autocomplete", suggestRank: 1 },
      { query: "roof leak repair", source: "autocomplete", suggestRank: 1 },
      { query: "roof leak repair cost", source: "autocomplete", suggestRank: 4 },
      { query: "how to repair a roof leak", source: "autocomplete", suggestRank: 2 },
      { query: "roof repair near me", source: "autocomplete", suggestRank: 0 },
      { query: "best roof repair companies", source: "autocomplete", suggestRank: 3 },
      { query: "flat roof repair", source: "autocomplete", suggestRank: 2 },
      { query: "roof repair austin", source: "search-console", impressions: 900, clicks: 20, position: 8 },
    ],
    { location: "Austin" },
  );

  assert.equal(map.hub.url, "/roof-repair");
  const urls = map.clusters.map((c) => c.url);
  assert.equal(new Set(urls).size, urls.length, "URLs are unique");

  const pricing = map.clusters.filter((c) => c.pageType === "pricing");
  const genericPricing = pricing.find((c) => c.keywords.some((k) => k.query === "roof repair cost"))!;
  assert.ok(genericPricing.keywords.some((k) => k.query === "how much does roof repair cost"));
  assert.ok(genericPricing.keywords.some((k) => k.query === "roof repair price"));
  assert.equal(genericPricing.url, "/pricing/roof-repair-cost");

  const local = map.clusters.find((c) => c.pageType === "location")!;
  assert.ok(local.keywords.some((k) => k.query === "roof repair austin"));
  assert.ok(local.keywords.some((k) => k.query === "roof repair near me"));
  assert.equal(local.url, "/locations/roof-repair-austin");
  assert.equal(local.existingCoverage, true);
  assert.equal(map.clusters[0], local, "Search Console impressions outrank autocomplete");

  const guide = map.clusters.find((c) => c.pageType === "guide")!;
  assert.ok(guide.linksTo.includes("/roof-repair"), "links to the hub");
  assert.ok(guide.linksTo.some((u) => map.clusters.find((c) => c.url === u)?.stage === "decision"), "links toward money pages");

  assert.ok(map.navigation.some((n) => n.label === "Pricing"));
  assert.equal(map.sources.searchConsole, 1);
});

test("expands a seed through autocomplete and keeps only relevant Search Console rows", async () => {
  const fakeFetch: FetchLike = async (input) => {
    const q = new URL(input).searchParams.get("q") ?? "";
    const suggestions = q === "dog grooming" ? ["dog grooming near me", "dog grooming prices"] : q.startsWith("how") ? ["how to groom a dog at home"] : [];
    return new Response(JSON.stringify([q, suggestions]), { headers: { "content-type": "application/json" } });
  };
  const map = await buildIntentMap({
    seed: "dog grooming",
    fetchImpl: fakeFetch,
    deep: false,
    searchConsoleRows: [
      { query: "dog grooming tips", impressions: 50, clicks: 2, position: 14 },
      { query: "cat litter", impressions: 500, clicks: 1, position: 30 },
    ],
  });
  const all = map.clusters.flatMap((c) => c.keywords.map((k) => k.query));
  assert.ok(all.includes("dog grooming near me"));
  assert.ok(all.includes("dog grooming tips"));
  assert.ok(!all.includes("cat litter"));
  assert.ok(expansionPrompts("dog grooming", "Denver").includes("dog grooming denver"));
});

test("survives autocomplete being unavailable", async () => {
  const failing: FetchLike = async () => {
    throw new Error("offline");
  };
  const map = await buildIntentMap({ seed: "tax prep", fetchImpl: failing, deep: false, manualKeywords: ["tax prep cost"] });
  assert.equal(map.keywordCount, 2);
});
