import { test } from "node:test";
import assert from "node:assert/strict";
import { createSqliteAdapter } from "@/lib/db/sqlite";
import { useDbForTests } from "@/lib/db/client";
import { authenticate, createUser } from "./users";
import { createProject, getProjectByLeadKey, listProjects, updateProject } from "./projects";
import { insertLead, landingRows, listImports, listLeads, queryRows, saveImport } from "./insights";
import { decodeSession, encodeSession } from "@/lib/auth/session";

test("users, projects, imports and leads round trip", async () => {
  await useDbForTests(await createSqliteAdapter(":memory:"));

  const user = await createUser({ email: " Owner@Example.com ", password: "correct horse" });
  assert.equal(user.email, "owner@example.com");
  await assert.rejects(createUser({ email: "owner@example.com", password: "another pass" }), /already exists/);
  assert.equal((await authenticate("OWNER@example.com", "correct horse"))?.id, user.id);
  assert.equal(await authenticate("owner@example.com", "wrong password"), null);

  const project = await createProject(user.id, { domain: "https://www.acme-plumbing.com/about" });
  assert.equal(project.domain, "acme-plumbing.com");
  assert.equal((await listProjects(user.id)).length, 1);
  assert.equal((await getProjectByLeadKey(project.lead_key))?.id, project.id);

  // 500 rows forces several chunks through the multi-row insert.
  const rows = Array.from({ length: 500 }, (_, i) => ({
    source: "gsc" as const, query: `query ${i}`, page: "/", clicks: i, impressions: i * 10, position: 5, cost: 0, conversions: 0, revenue: 0,
  }));
  await saveImport(project.id, { kind: "gsc", queryRows: rows, landingRows: [], skipped: 0 }, "gsc.csv");
  await saveImport(project.id, { kind: "gsc", queryRows: rows.slice(0, 10), landingRows: [], skipped: 0 }, "gsc2.csv");
  assert.equal((await queryRows(project.id, "gsc")).length, 10, "re-import replaces the previous one");
  await saveImport(project.id, {
    kind: "ga4", queryRows: [], skipped: 0,
    landingRows: [{ source: "ga4", page: "/", channel: "Organic Search", sessions: 40, conversions: 3, revenue: 900 }],
  }, null);
  assert.equal((await landingRows(project.id)).length, 1);
  assert.equal((await listImports(project.id)).length, 2);

  await insertLead(project.id, {
    landing_page: "/", referrer: "https://chatgpt.com/", utm_source: null, utm_medium: null, utm_campaign: null,
    utm_term: null, channel: "ai", ai_engine: "ChatGPT", value: 250, label: "Quote form",
  });
  assert.equal((await listLeads(project.id))[0].ai_engine, "ChatGPT");
});

test("session tokens are signed and expire", () => {
  const token = encodeSession("user-1", 1_000);
  assert.equal(decodeSession(token, 2_000), "user-1");
  assert.equal(decodeSession(token + "x", 2_000), null);
  assert.equal(decodeSession(token, 1_000 + 31 * 86_400_000), null);
});

test("sessions carry a password stamp", () => {
  const token = encodeSession("user-1", 1_000, "stamp-a");
  assert.equal(decodeSession(token, 2_000), "user-1");
});

test("a site's domain can be corrected without losing its data", async () => {
  await useDbForTests(await createSqliteAdapter(":memory:"));
  const owner = await createUser({ email: "fix@example.com", password: "long enough" });
  const other = await createUser({ email: "other@example.com", password: "long enough" });
  const project = await createProject(owner.id, { domain: "searchfirstdigtial.com" });
  assert.equal(project.name, "searchfirstdigtial.com");
  const fixed = await updateProject(owner.id, project.id, { domain: "https://www.searchfirstdigital.com/" });
  assert.equal(fixed.domain, "searchfirstdigital.com");
  assert.equal(fixed.name, "searchfirstdigital.com", "a default name follows the domain");
  assert.equal(fixed.lead_key, project.lead_key, "the snippet keeps working");
  const renamed = await updateProject(owner.id, project.id, { domain: "searchfirstdigital.com", name: "My site" });
  assert.equal(renamed.name, "My site");
  await assert.rejects(updateProject(other.id, project.id, { domain: "evil.com" }), "only the owner can edit");
});
