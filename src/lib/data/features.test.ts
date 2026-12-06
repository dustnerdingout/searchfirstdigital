import { test } from "node:test";
import assert from "node:assert/strict";
import { createSqliteAdapter } from "@/lib/db/sqlite";
import { dbGet, useDbForTests as setTestDb } from "@/lib/db/client";
import { createUser } from "./users";
import { createProject } from "./projects";
import { fixProgress, listFixes, setFixStatus, syncFixes } from "./fixes";
import { createMentionRun, getMentionRun, listKeys, runMentions, saveKey } from "./mentions";
import { getBranding, logoFromFile, saveBranding } from "./branding";
import { parseGemini, parseOpenAI, parsePerplexity } from "@/lib/mentions/engines";
import { hostOf, isMentioned } from "@/lib/mentions/analyze";
import { auditPdf, mentionsPdf } from "@/lib/reports/pdf";
import type { Issue } from "@/lib/audit/types";

const issue = (rule: string, pages: number, severity: Issue["severity"] = "warning"): Issue => ({
  rule,
  category: "technical",
  severity,
  title: `Issue ${rule}`,
  why: "Because.",
  fix: "Do the thing.",
  pages: Array.from({ length: pages }, (_, i) => `https://a.com/${i}`),
  siteWide: false,
});

test("fix tracker: audits open, verify and reopen issues", async () => {
  await setTestDb(await createSqliteAdapter(":memory:"));
  const u = await createUser({ email: "fix@example.com", password: "long enough" });
  const p = await createProject(u.id, { domain: "a.com" });
  await syncFixes(p.id, "a1", [issue("title", 5), issue("alt", 3), issue("h1", 2)]);
  assert.equal((await listFixes(p.id)).length, 3);

  await setFixStatus(p.id, "title", "ready");
  await setFixStatus(p.id, "alt", "ready");
  await setFixStatus(p.id, "h1", "ignored");
  await assert.rejects(setFixStatus(p.id, "title", "fixed"), /Only an audit/);

  // Second audit: title gone, alt still on 1 page, a new issue appears.
  await syncFixes(p.id, "a2", [issue("alt", 1), issue("speed", 1, "critical")]);
  await syncFixes(p.id, "a2", [issue("alt", 1), issue("speed", 1, "critical")]);
  const byRule = new Map((await listFixes(p.id)).map((f) => [f.rule, f]));
  assert.equal(byRule.get("title")!.status, "fixed");
  assert.equal(byRule.get("alt")!.status, "open");
  assert.match(byRule.get("alt")!.note!, /Still found.*3 to 1/);
  assert.equal(byRule.get("h1")!.status, "ignored", "ignored issues stay ignored");
  assert.equal(byRule.get("speed")!.status, "open");
  assert.deepEqual(fixProgress([...byRule.values()]), { fixed: 1, total: 3, ready: 0, percent: 33 });

  // A fixed issue that comes back reopens.
  await syncFixes(p.id, "a3", [issue("title", 2)]);
  const title = (await listFixes(p.id)).find((f) => f.rule === "title")!;
  assert.equal(title.status, "open");
  assert.match(title.note!, /Came back/);
});

test("engine responses parse into text and sources", () => {
  const o = parseOpenAI({
    output: [
      { type: "web_search_call" },
      { type: "message", content: [{ type: "output_text", text: "Try Acme Plumbing.", annotations: [{ type: "url_citation", url: "https://acme.com/", title: "Acme" }, { type: "url_citation", url: "https://acme.com/", title: "Acme" }] }] },
    ],
  });
  assert.equal(o.text, "Try Acme Plumbing.");
  assert.equal(o.sources.length, 1);

  const g = parseGemini({
    candidates: [{ content: { parts: [{ text: "Acme " }, { text: "is good." }] }, groundingMetadata: { groundingChunks: [{ web: { uri: "https://vertexaisearch.cloud.google.com/grounding-api-redirect/xyz", title: "yelp.com" } }] } }],
  });
  assert.equal(g.text, "Acme is good.");
  assert.equal(hostOf(g.sources[0]), "yelp.com", "Gemini redirect links use the title's domain");

  const p1 = parsePerplexity({ choices: [{ message: { content: "Hi" } }], search_results: [{ url: "https://www.bbb.org/x", title: "BBB" }] });
  assert.equal(hostOf(p1.sources[0]), "bbb.org");
  const p2 = parsePerplexity({ choices: [{ message: { content: "Hi" } }], citations: ["https://a.com/"] });
  assert.equal(p2.sources[0].url, "https://a.com/");
});

test("brand matching avoids partial words", () => {
  assert.equal(isMentioned("Call Acme Plumbing today", ["Acme Plumbing"], "acmeplumbing.com"), true);
  assert.equal(isMentioned("See acmeplumbing.com", ["Acme Plumbing"], "acmeplumbing.com"), true);
  assert.equal(isMentioned("Try Acmex Plumbers", ["Acme"], "acme.com"), false);
});

test("mention runs use the owner's keys and survive engine errors", async () => {
  await setTestDb(await createSqliteAdapter(":memory:"));
  const u = await createUser({ email: "ai@example.com", password: "long enough" });
  const p = await createProject(u.id, { domain: "acme.com" });
  await saveKey(u.id, "openai", "sk-test-0000000000000000000000001234");
  await saveKey(u.id, "perplexity", "pplx-test-00000000000000000000005678");
  assert.deepEqual((await listKeys(u.id)).map((k) => k.hint).sort(), ["1234", "5678"]);
  const stored = await dbGet<{ key_enc: string }>("SELECT key_enc FROM ai_keys WHERE provider = 'openai'");
  assert.ok(!stored!.key_enc.includes("sk-test"), "keys are encrypted at rest");

  const id = await createMentionRun(p.id, ["Acme"], ["best plumber?", "water heater?"]);
  const calls: string[] = [];
  await runMentions(id, u.id, p.domain, async (engine, key, q) => {
    calls.push(`${engine}:${key.slice(-4)}:${q}`);
    if (engine === "perplexity") throw new Error("The API key was rejected. Check it in your account settings.");
    return { text: q.startsWith("best") ? "Acme is great" : "Try Bob's", sources: [{ url: "https://acme.com/a", title: "" }, { url: "https://yelp.com/b", title: "" }] };
  });
  const run = await getMentionRun(p.id, id);
  assert.equal(run!.status, "done");
  assert.equal(calls.filter((c) => c.startsWith("perplexity")).length, 1, "stops asking with a rejected key");
  assert.ok(calls.includes("openai:1234:best plumber?"));
  const openai = run!.result!.summary.find((s) => s.engine === "openai")!;
  assert.deepEqual([openai.answered, openai.mentioned, openai.cited], [2, 2, 2]);
  assert.equal(run!.result!.summary.find((s) => s.engine === "perplexity")!.answered, 0);
  assert.equal(run!.result!.topSources.find((t) => t.host === "acme.com")!.you, true);

  const pdf = await mentionsPdf(run!.result!, { branding: null, whiteLabel: false });
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
});

test("branding and audit PDF", async () => {
  await setTestDb(await createSqliteAdapter(":memory:"));
  const u = await createUser({ email: "brand@example.com", password: "long enough" });
  await assert.rejects(logoFromFile(new File([new Uint8Array([1, 2, 3])], "x.gif")), /PNG or JPG/);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const logo = await logoFromFile(new File([png], "logo.png"));
  await saveBranding(u.id, { company: "Acme Marketing", website: "acme.co", email: null, phone: null, color: "#123ABC" }, logo);
  await saveBranding(u.id, { company: "Acme Marketing", website: "acme.co", email: null, phone: null, color: "nope" });
  const b = await getBranding(u.id);
  assert.equal(b!.color, null);
  assert.ok(b!.logo_data!.startsWith("data:image/png"), "logo kept when not re-uploaded");

  const pdf = await auditPdf(
    {
      startUrl: "https://a.com/",
      crawledAt: "",
      pages: [],
      issues: [issue("title", 7, "critical")],
      scores: { overall: 72, technical: 80, content: 60, schema: 50, ai: 90 },
      robots: { found: true, sitemaps: [], crawlerAccess: [{ agent: "GPTBot", engine: "OpenAI", purpose: "Training", allowed: false }] },
      sitemap: { found: true, urlCount: 10, sources: [] },
      llmsTxt: { found: false, bytes: 0 },
      schemaSummary: { typesFound: [], pagesWithSchema: 0, findings: [] },
      pageSpeed: null,
      stats: { pagesCrawled: 7, avgResponseMs: 100, avgWords: 300, brokenPages: 0, noindexPages: 0, blockedByRobots: [] },
    },
    "a.com",
    { branding: b, whiteLabel: true },
    [],
  );
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
});
