import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAttribution, pageKey } from "./attribute";
import { classifyVisit } from "./channel";

test("classifies visits, splitting out AI engines", () => {
  assert.deepEqual(classifyVisit({ referrer: "https://chatgpt.com/" }), { channel: "ai", aiEngine: "ChatGPT" });
  assert.deepEqual(classifyVisit({ utmSource: "chatgpt.com" }), { channel: "ai", aiEngine: "ChatGPT" });
  assert.deepEqual(classifyVisit({ referrer: "https://www.perplexity.ai/search?q=x" }), { channel: "ai", aiEngine: "Perplexity" });
  assert.equal(classifyVisit({ referrer: "https://www.google.com/" }).channel, "organic");
  assert.equal(classifyVisit({ referrer: "https://www.google.com/", utmMedium: "cpc" }).channel, "paid");
  assert.equal(classifyVisit({ utmSource: "gbp", utmMedium: "organic" }).channel, "local");
  assert.equal(classifyVisit({ referrer: "https://www.facebook.com/" }).channel, "social");
  assert.equal(classifyVisit({ referrer: "https://partner.example/" }).channel, "referral");
  assert.equal(classifyVisit({}).channel, "direct");
});

test("normalizes page keys", () => {
  assert.equal(pageKey("https://acme.com/Services/Roofing/?utm=1"), "/services/roofing");
  assert.equal(pageKey("services/roofing"), "/services/roofing");
  assert.equal(pageKey("https://acme.com/"), "/");
});

test("splits page conversions across queries by click share (GA4 source)", () => {
  const report = buildAttribution({
    queryClicks: [
      { query: "roof repair", page: "https://acme.com/repair", clicks: 75, impressions: 1000 },
      { query: "fix roof leak", page: "https://acme.com/repair/", clicks: 25, impressions: 400 },
      { query: "roofing jokes", page: "https://acme.com/blog/jokes", clicks: 40, impressions: 5000 },
    ],
    landing: [
      { page: "/repair", channel: "Organic Search", sessions: 200, conversions: 8, revenue: 4000 },
      { page: "/repair", channel: "Paid Search", sessions: 50, conversions: 2, revenue: 900 },
      { page: "/blog/jokes", channel: "Organic Search", sessions: 300, conversions: 0, revenue: 0 },
    ],
    leads: [
      { landingPage: "/repair", channel: "ai", aiEngine: "ChatGPT", value: 500 },
      { landingPage: "/repair", channel: "organic", aiEngine: null, value: 100 },
    ],
  });

  const repair = report.queries.find((q) => q.query === "roof repair")!;
  assert.equal(repair.conversions, 6);
  assert.equal(repair.revenue, 3000);
  assert.equal(report.queries.find((q) => q.query === "fix roof leak")!.revenue, 1000);
  assert.equal(report.totals.organicRevenue, 4000, "GA4 present: captured leads are not double counted");
  assert.equal(report.totals.revenue, 4900);
  assert.deepEqual(report.byAiEngine, [{ engine: "ChatGPT", leads: 1, value: 500 }]);
  assert.equal(report.vanity[0].query, "roofing jokes");
  assert.equal(report.pages[0].conversionRate, 4);
});

test("uses captured leads as conversions when there is no GA4 data", () => {
  const report = buildAttribution({
    queryClicks: [{ query: "roof repair", page: "/repair", clicks: 10, impressions: 100 }],
    landing: [],
    leads: [
      { landingPage: "/repair?utm_source=google", channel: "organic", aiEngine: null, value: 300 },
      { landingPage: "/", channel: "ai", aiEngine: "Perplexity", value: 200 },
    ],
  });
  assert.equal(report.totals.conversions, 2);
  assert.equal(report.queries[0].revenue, 300);
  assert.equal(report.byChannel.find((c) => c.channel === "ai")?.leads, 1);
});
