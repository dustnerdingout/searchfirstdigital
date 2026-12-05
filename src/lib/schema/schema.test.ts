import { test } from "node:test";
import assert from "node:assert/strict";
import { generateJsonLd, toScriptTag } from "./generate";
import { validateJsonLd, validateJsonLdText } from "./validate";

test("generates a complete LocalBusiness that validates cleanly", () => {
  const json = generateJsonLd("LocalBusiness", {
    name: "Acme Roofing",
    url: "https://acme.com",
    telephone: "+1-555-123-4567",
    image: "https://acme.com/photo.jpg",
    streetAddress: "12 Main St",
    addressLocality: "Austin",
    addressRegion: "TX",
    postalCode: "78701",
    addressCountry: "US",
    openingHours: "Mo-Fr 08:00-17:00",
    sameAs: "https://g.page/acme\nhttps://linkedin.com/company/acme",
  });
  assert.equal(json["@id"], "https://acme.com/#localbusiness");
  assert.deepEqual(json.sameAs, ["https://g.page/acme", "https://linkedin.com/company/acme"]);
  assert.deepEqual(validateJsonLd(json), []);
});

test("drops empty fields and nested objects", () => {
  const json = generateJsonLd("Product", { name: "Widget" });
  assert.equal("offers" in json, false);
  assert.equal("brand" in json, false);
  const findings = validateJsonLd(json);
  assert.ok(findings.some((f) => f.level === "error" && f.message.includes("offers")));
});

test("builds FAQ questions from 'Question | Answer' lines", () => {
  const json = generateJsonLd("FAQPage", { faq: "How long? | About 2 days.\nbad line\nCost? | It | varies" });
  const entities = json.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
  assert.equal(entities.length, 2);
  assert.equal(entities[1].acceptedAnswer.text, "It | varies");
  assert.deepEqual(validateJsonLd(json), []);
});

test("flags bad URLs, missing context and missing required fields", () => {
  const findings = validateJsonLd({ "@type": "Organization", name: "X", url: "acme.com" });
  const messages = findings.map((f) => f.message).join(" ");
  assert.match(messages, /@context/);
  assert.match(messages, /full URL/);
  assert.match(messages, /sameAs/);
});

test("validates pasted script tags and reports JSON errors", () => {
  const tag = toScriptTag(generateJsonLd("WebSite", { name: "Acme", url: "https://acme.com" }));
  assert.deepEqual(validateJsonLdText(tag).findings, []);
  const broken = validateJsonLdText("{ nope");
  assert.equal(broken.parsed, null);
  assert.equal(broken.findings[0].level, "error");
});

test("script tag escapes closing tags inside values", () => {
  const tag = toScriptTag({ name: "</script><b>" });
  assert.ok(!tag.slice(0, -"</script>".length).includes("</script>"));
});
