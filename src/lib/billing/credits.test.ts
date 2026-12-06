import { test } from "node:test";
import assert from "node:assert/strict";
import { createSqliteAdapter } from "@/lib/db/sqlite";
import { dbRun, newId, nowIso, useDbForTests as setTestDb } from "@/lib/db/client";
import { createUser } from "@/lib/data/users";
import { createProject } from "@/lib/data/projects";
import {
  authorizeAudit,
  authorizeIntentMap,
  authorizeNewSite,
  billingSummary,
  grantCredits,
  grantFounder,
  recordAuditCharge,
  recordIntentMapCharge,
  refundFailedAudit,
} from "./credits";

async function setupUser(email: string) {
  await setTestDb(await createSqliteAdapter(":memory:"));
  return createUser({ email, password: "long enough" });
}

async function audit(userId: string, projectId: string, pages: number) {
  const d = await authorizeAudit(userId, pages);
  if (!d.ok) return d;
  const id = newId();
  await dbRun("INSERT INTO audits (id, project_id, status, start_url, max_pages, pages_crawled, created_at) VALUES (?, ?, 'queued', 'https://a.com/', ?, 0, ?)", [id, projectId, d.maxPages, nowIso()]);
  await recordAuditCharge(userId, id, d.charge);
  return { ...d, id };
}

test("beta mode keeps everything unlimited but still records usage", async () => {
  delete process.env.BILLING_MODE;
  const u = await setupUser("beta@example.com");
  const p = await createProject(u.id, { domain: "a.com" });
  for (let i = 0; i < 3; i++) assert.equal((await audit(u.id, p.id, 300)).ok, true);
  assert.equal((await authorizeNewSite(u.id)).ok, true);
  const s = await billingSummary(u.id);
  assert.equal(s.credits, 0);
  assert.equal(s.freeAuditsLeft, 1, "beta runs don't use up the free audit");
});

test("free plan limits, credits and refunds", async () => {
  process.env.BILLING_MODE = "live";
  try {
    const u = await setupUser("free@example.com");
    const p = await createProject(u.id, { domain: "a.com" });
    assert.equal((await authorizeNewSite(u.id)).ok, false, "free plan has 1 site");

    const big = await authorizeAudit(u.id, 300);
    assert.equal(big.ok, false, "free audits are capped at 50 pages");

    const first = await audit(u.id, p.id, 50);
    assert.equal(first.ok && first.charge, "free");
    const second = await authorizeAudit(u.id, 50);
    assert.ok(!second.ok && /used this month/.test(second.error));

    await refundFailedAudit((first as { id: string }).id);
    await refundFailedAudit((first as { id: string }).id);
    assert.equal((await billingSummary(u.id)).freeAuditsLeft, 1, "a failed audit gives the free run back, once");

    await grantCredits(u.id, 3, "purchase");
    assert.equal((await authorizeNewSite(u.id)).ok, true, "buyers get unlimited sites");
    const paid = await audit(u.id, p.id, 300);
    assert.equal(paid.ok && paid.charge, "credit");
    assert.equal((await billingSummary(u.id)).credits, 2);
    await refundFailedAudit((paid as { id: string }).id);
    assert.equal((await billingSummary(u.id)).credits, 3);

    // Intent maps: 3 free, then 1 credit turns into 5.
    for (let i = 0; i < 4; i++) {
      const d = await authorizeIntentMap(u.id);
      assert.ok(d.ok);
      await recordIntentMapCharge(u.id, newId(), d.charge);
    }
    const s = await billingSummary(u.id);
    assert.equal(s.freeMapsLeft, 0);
    assert.equal(s.credits, 2);
    assert.equal(s.maps, 4);
  } finally {
    delete process.env.BILLING_MODE;
  }
});

test("founders are unlimited", async () => {
  process.env.BILLING_MODE = "live";
  try {
    const u = await setupUser("founder@example.com");
    await grantFounder(u.id);
    const p = await createProject(u.id, { domain: "a.com" });
    for (let i = 0; i < 3; i++) assert.equal((await audit(u.id, p.id, 300)).ok, true);
    assert.equal((await authorizeNewSite(u.id)).ok, true);
  } finally {
    delete process.env.BILLING_MODE;
  }
});
