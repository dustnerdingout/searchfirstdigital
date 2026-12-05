import { test } from "node:test";
import assert from "node:assert/strict";
import { detectKind, parseImport, parseNumber } from "./csv";
import { buildQueryMatrix, channelCoverage, findOpportunities } from "./matrix";

test("parses messy numbers", () => {
  assert.equal(parseNumber("1,234"), 1234);
  assert.equal(parseNumber("$1,234.50"), 1234.5);
  assert.equal(parseNumber("3.4%"), 3.4);
  assert.equal(parseNumber("--"), 0);
  assert.equal(parseNumber(""), 0);
});

test("detects export types from headers", () => {
  assert.equal(detectKind(["Top queries", "Clicks", "Impressions", "CTR", "Position"]), "gsc");
  assert.equal(detectKind(["Search term", "Match type", "Clicks", "Impr.", "Cost", "Conversions", "Conv. value"]), "ads");
  assert.equal(detectKind(["Landing page", "Session default channel group", "Sessions", "Key events", "Total revenue"]), "ga4");
  assert.equal(detectKind(["Keyword", "Map pack position", "Location"]), "local");
  assert.equal(detectKind(["Search term", "Views", "Watch time (hours)"]), "youtube");
  assert.equal(detectKind(["foo", "bar"]), null);
});

test("imports a Search Console export and skips totals", () => {
  const parsed = parseImport(
    "﻿Top queries,Clicks,Impressions,CTR,Position\nRoof Repair,10,\"1,000\",1%,7.5\nTotal,10,1000,1%,7.5\n",
  );
  assert.equal(parsed.kind, "gsc");
  assert.equal(parsed.queryRows.length, 1);
  assert.deepEqual(
    { q: parsed.queryRows[0].query, i: parsed.queryRows[0].impressions, p: parsed.queryRows[0].position },
    { q: "roof repair", i: 1000, p: 7.5 },
  );
  assert.equal(parsed.skipped, 1);
});

test("imports GA4 with a preamble", () => {
  const parsed = parseImport(
    "# Landing page report\n# All users\nLanding page,Session default channel group,Sessions,Key events,Total revenue\n/services,Organic Search,100,5,500\n(not set),Direct,4,0,0\n",
  );
  assert.equal(parsed.kind, "ga4");
  assert.equal(parsed.landingRows.length, 1);
  assert.equal(parsed.landingRows[0].channel, "Organic Search");
  assert.throws(() => parseImport("a,b\n1,2"), /Couldn't tell/);
});

test("finds cross-channel opportunities", () => {
  const base = { page: null, clicks: 0, impressions: 0, position: null, cost: 0, conversions: 0, revenue: 0 };
  const records = buildQueryMatrix([
    { ...base, source: "ads", query: "emergency roof repair", clicks: 40, cost: 800, conversions: 6, revenue: 3000 },
    { ...base, source: "gsc", query: "emergency roof repair", clicks: 2, impressions: 300, position: 24 },
    { ...base, source: "ads", query: "roof replacement", clicks: 30, cost: 600 },
    { ...base, source: "gsc", query: "roof replacement", clicks: 90, impressions: 900, position: 2 },
    { ...base, source: "gsc", query: "roof repair cost", page: "/cost", clicks: 30, impressions: 2000, position: 8 },
    { ...base, source: "gsc", query: "roof repair cost", page: "/blog/cost", clicks: 20, impressions: 1500, position: 9 },
    { ...base, source: "gsc", query: "roof repair near me", clicks: 5, impressions: 400, position: 6 },
    { ...base, source: "local", query: "roof repair near me", position: 7 },
    { ...base, source: "gsc", query: "how to patch a roof", clicks: 3, impressions: 800, position: 12 },
    { ...base, source: "youtube", query: "roof inspection", impressions: 50 },
  ]);
  const types = (q: string) =>
    findOpportunities(records, { hasLocalData: true, hasYoutubeData: true })
      .filter((o) => o.query === q)
      .map((o) => o.type);

  assert.deepEqual(types("emergency roof repair"), ["paid-converts-organic-missing"]);
  assert.deepEqual(types("roof replacement"), ["paid-overlaps-top-organic"]);
  assert.ok(types("roof repair cost").includes("cannibalization"));
  assert.ok(types("roof repair cost").includes("striking-distance"));
  assert.ok(types("roof repair near me").includes("local-gap"));
  assert.ok(types("how to patch a roof").includes("video-gap"));

  const cost = records.find((r) => r.query === "roof repair cost")!;
  assert.equal(cost.channels.organic?.clicks, 50);
  assert.equal(cost.channels.organic?.pages[0].page, "/cost");
  assert.equal(channelCoverage(records).multiChannel, 3);
});
